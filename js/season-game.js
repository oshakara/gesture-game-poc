(function seasonGame() {
  const root = document.getElementById("game-season");
  const el = (id) => document.getElementById("season-" + id);
  const filters = el("filters"), start = el("start"), reset = el("reset");
  const prompt = el("prompt"), art = el("art"), tip = el("tip");
  const choices = el("choices"), answers = Array.from(choices.querySelectorAll("button"));
  const result = el("result"), count = el("count"), answerText = el("answer-text"), feedback = el("feedback-title");
  const reveal = el("reveal"), next = el("next"), correctAnswer = el("correct-answer");
  const promptEnglish = el("prompt-en"), feedbackEnglish = el("feedback-en");
  const seasonNames = { spring: "はる", summer: "なつ", autumn: "あき", winter: "ふゆ" };
  const dealer = makeSeasonDealer(SEASON_CARDS);
  let category = "all", phase = "intro", deck = [], index = 0, points = 0;

  let feedbackTimer;
  const FEEDBACK_MS = 5000;

  function dismissFeedback() {
    clearTimeout(feedbackTimer);
    feedbackTimer = undefined;
    if (reveal.open) reveal.close();
  }

  function nextQuestion() {
    if (phase !== "feedback" || !reveal.open) return;
    dismissFeedback();
    if (++index === deck.length) complete(true);
    else showQuestion(true);
  }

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
    dismissFeedback();
    phase = "intro";
    deck = [];
    index = points = 0;
    result.textContent = "";
    feedback.textContent = "";
    feedbackEnglish.textContent = "";
    answerText.textContent = "";
    setArt("season/seasons");
    prompt.textContent = "どの きせつかな？";
    promptEnglish.textContent = "Which season?";
    display({ filters: true, start: true, reset: false, choices: false, result: false,
      count: false, art: true, prompt: true, intro: true, tip: true });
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
    answerText.textContent = "";
    for (const button of answers) {
      button.removeAttribute("aria-disabled");
      button.classList.remove("right", "wrong");
    }
    display({ filters: false, start: false, reset: true, choices: true, result: false,
      count: true, art: true, prompt: true, intro: false, tip: false });
    reset.textContent = "リセット";
    reset.classList.remove("primary");
    reset.classList.add("secondary");
    if (moveFocus) liveFocus(prompt);
  }

  function showScoreStars() {
    const svg = "http://www.w3.org/2000/svg";
    const stars = Array.from({ length: deck.length }, (_, i) => {
      const star = document.createElementNS(svg, "svg");
      star.setAttribute("viewBox", "0 0 24 24");
      star.classList.toggle("earned", i < points);
      const shape = document.createElementNS(svg, "path");
      shape.setAttribute("d", "M12 2.6 14.8 8.6 21.5 9.5 16.6 14 17.9 20.6 12 17.4 6.1 20.6 7.4 14 2.5 9.5 9.2 8.6Z");
      star.append(shape);
      return star;
    });
    el("stars").replaceChildren(...stars);
  }

  function complete(moveFocus) {
    phase = "result";
    result.textContent = deck.length + "もん ちゅう " + points + "もん せいかい！";
    showScoreStars();
    answerText.textContent = "";
    feedback.textContent = "";
    feedbackEnglish.textContent = "";
    reset.textContent = "もういちど";
    reset.classList.remove("secondary");
    reset.classList.add("primary");
    display({ count: false, art: false, prompt: false, choices: false, result: true, tip: true });
    tip.textContent = "ところによって、きせつの ようすは ちがうよ。";
    if (moveFocus) liveFocus(result);
  }

  function begin() {
    dismissFeedback();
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
    feedback.textContent = correct ? "せいかい！" : "おしい！";
    correctAnswer.textContent = "こたえは " + seasonNames[card.season] + "。";
    feedbackEnglish.textContent = "The answer is " + card.season + ".";
    reveal.dataset.correct = String(correct);
    reveal.showModal();
    feedbackTimer = setTimeout(nextQuestion, FEEDBACK_MS);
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
  next.addEventListener("click", nextQuestion);
  // Keep the 5-second or Next flow on Escape instead of leaving a silent dead end.
  reveal.addEventListener("cancel", event => event.preventDefault());
  function leaveFeedback() {
    if (phase === "feedback") showIntro(false);
  }
  root.addEventListener("beforegamehide", leaveFeedback);
  window.addEventListener("pagehide", leaveFeedback);
  // Fit the static cover without drawing a question.
  setArt("season/seasons");
})();
