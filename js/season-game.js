(function seasonGame() {
  const root = document.getElementById("game-season");
  const el = (id) => document.getElementById("season-" + id);
  const filters = el("filters"), start = el("start"), reset = el("reset");
  const prompt = el("prompt"), art = el("art"), tip = el("tip");
  const choices = el("choices"), answers = Array.from(choices.querySelectorAll("button"));
  const result = el("result"), count = el("count"), answerText = el("answer-text"), feedback = el("feedback");
  const seasonNames = { spring: "はる", summer: "なつ", autumn: "あき", winter: "ふゆ" };
  const promptEnglish = el("prompt-en"), feedbackEnglish = el("feedback-en");
  const seasonEnglish = { spring: "Spring", summer: "Summer", autumn: "Autumn", winter: "Winter" };
  const dealer = makeSeasonDealer(SEASON_CARDS);
  let category = "all", phase = "intro", deck = [], index = 0, points = 0;

  // Leave a little more time to read the seasonal explanation.
  const advance = makeAdvance(() => {
    const moveFocus = choices.contains(document.activeElement);
    if (++index === deck.length) complete(moveFocus);
    else showQuestion(moveFocus);
  }, { right: 2000, wrong: 2000 });


  function display(visibility) {
    for (const [name, shown] of Object.entries(visibility)) {
      el(name === "art" ? "art-slot" : name === "prompt" ? "heading" : name).hidden = !shown;
    }
  }

  function setArt(path) {
    const url = "images/" + path + ".png";
    const fit = SEASON_ART_LAYOUT[path];
    art.classList.toggle("season-measured-art", Boolean(fit));
    if (fit) {
      const keys = ["--w", "--cx", "--cy", "--span-x", "--span-y"];
      keys.forEach((key, i) => art.style.setProperty(key, fit[i]));
    }
    art.style.visibility = "hidden";
    art.addEventListener("load", function show() {
      if (art.getAttribute("src") === url && art.naturalWidth) art.style.visibility = "";
    }, { once: true });
    art.src = url;
    if (art.complete && art.naturalWidth) art.style.visibility = "";
  }

  function liveFocus(node) {
    if (!root.hidden) node.focus({ preventScroll: true });
  }

  function showIntro(moveFocus) {
    advance.cancel();
    phase = "intro";
    deck = [];
    index = points = 0;
    result.textContent = "";
    feedback.textContent = "";
    feedbackEnglish.textContent = "";
    feedbackEnglish.hidden = true;
    answerText.textContent = "";
    setArt("season/seasons");
    prompt.textContent = "どの きせつかな？";
    promptEnglish.textContent = "Which season?";
    display({ filters: true, start: true, reset: false, choices: false, result: false,
      count: false, art: true, prompt: true, intro: true, tip: true, reveal: false });
    tip.textContent = "えを みて、いちばん にあう きせつを えらんでね。";
    if (moveFocus) liveFocus(start);
  }

  function showQuestion(moveFocus) {
    phase = "question";
    const card = deck[index];
    dealer.show(category, card);
    count.textContent = (index + 1) + " / " + deck.length;
    setArt(card.image);
    prompt.textContent = card.label;
    promptEnglish.textContent = SEASON_ENGLISH[card.id] ?? "";
    feedback.textContent = "";
    feedbackEnglish.textContent = "";
    feedbackEnglish.hidden = true;
    answerText.textContent = "";
    for (const button of answers) {
      button.removeAttribute("aria-disabled");
      button.classList.remove("right", "wrong");
    }
    display({ filters: false, start: false, reset: true, choices: true, result: false,
      count: true, art: true, prompt: true, intro: false, tip: false, reveal: true });
    reset.textContent = "リセット";
    reset.classList.remove("primary");
    reset.classList.add("secondary");
    if (moveFocus) liveFocus(prompt);
  }

  function complete(moveFocus) {
    phase = "result";
    result.textContent = deck.length + "もん ちゅう " + points + "もん せいかい！";
    answerText.textContent = "";
    feedback.textContent = "";
    feedbackEnglish.textContent = "";
    feedbackEnglish.hidden = true;
    reset.textContent = "もういちど";
    reset.classList.remove("secondary");
    reset.classList.add("primary");
    display({ count: false, art: false, prompt: false, choices: false, result: true, tip: true, reveal: false });
    tip.textContent = "ところによって、きせつの ようすは ちがうよ。";
    if (moveFocus) liveFocus(result);
  }

  function begin() {
    advance.cancel();
    deck = dealer.draw(category);
    index = points = 0;
    showQuestion(true);
  }

  function answer(button) {
    if (phase !== "question") return;
    phase = "feedback";
    const card = deck[index], correct = button.dataset.season === card.season;
    if (correct) points += 1;
    for (const option of answers) {
      option.setAttribute("aria-disabled", "true");
      option.classList.toggle("right", option.dataset.season === card.season);
      option.classList.toggle("wrong", !correct && option === button);
    }
    answerText.textContent = card.note;
    feedback.textContent = (correct ? "せいかい。" : "おしい。") + "こたえは " + seasonNames[card.season] + "。";
    feedbackEnglish.textContent = (correct ? "Correct: " : "Answer: ") + seasonEnglish[card.season] + ".";
    feedbackEnglish.hidden = false;
    advance.after(correct);
  }

  filters.addEventListener("click", (event) => {
    const chip = event.target.closest("button");
    if (!chip) return;
    category = chip.dataset.category;
    for (const button of filters.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button === chip));
    }
  });
  start.addEventListener("click", begin);
  reset.addEventListener("click", () => phase === "result" ? begin() : showIntro(true));
  answers.forEach(button => button.addEventListener("click", () => answer(button)));
  // Fit the static cover without drawing a question.
  setArt("season/seasons");
})();
