(() => {
  const get = id => document.getElementById(id);
  const intro = get("soIntro"), play = get("soPlay"), categories = get("soCategories");
  const slots = get("soSlots"), pool = get("soPool"), counts = get("soCounts");
  const feedback = get("soFeedback"), moveStatus = get("soMoveStatus"), instruction = get("soInstruction");
  const start = get("soStart"), reset = get("soReset"), check = get("soCheck"), next = get("soNext");
  const answer = get("soAnswer"), answerTitle = get("soAnswerTitle"), answerSteps = get("soAnswerSteps");
  const state = { category: "all", count: null, story: null, cut: [], pool: [], placed: [], solved: false };
  const seen = new Map();

  function eligible(count) {
    return STORY_ORDER_STORIES.filter(story =>
      (state.category === "all" || story.category === state.category)
      && story.cuts[count]?.length === count);
  }
  function updateCounts() {
    const available = [...counts.querySelectorAll("button")].map(button => Number(button.dataset.count))
      .filter(count => eligible(count).length);
    if (!available.includes(state.count)) {
      state.count = available.includes(4) ? 4 : available[0];
    }
    counts.hidden = available.length < 2;
    for (const button of counts.querySelectorAll("button")) {
      const count = Number(button.dataset.count);
      button.hidden = !available.includes(count);
      button.setAttribute("aria-pressed", count === state.count);
    }
  }
  function announceMove(text) {
    feedback.textContent = "";
    moveStatus.textContent = text;
  }
  function showResult(text) {
    moveStatus.textContent = "";
    feedback.textContent = text;
  }
  function focusControl(button) {
    button.focus({ preventScroll: matchMedia("(pointer: coarse)").matches });
  }
  function sceneImage(scene) {
    const img = new Image(112, 112);
    img.alt = "";
    img.src = `images/story-order/${state.story.id}-${scene}.webp`;
    return img;
  }
  function sceneCard(scene, onClick, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "storyOrderCard";
    button.dataset.scene = scene;
    const alt = state.story.scenes[scene][0];
    button.setAttribute("aria-label", label + alt);
    const img = sceneImage(scene);
    img.addEventListener("error", () => {
      const text = document.createElement("span");
      text.className = "storyOrderFallback";
      text.textContent = alt;
      img.replaceWith(text);
    }, { once: true });
    button.append(img);
    button.disabled = state.solved;
    button.addEventListener("click", onClick);
    return button;
  }
  function emptyCell(className, text = "") {
    const item = document.createElement("span");
    item.className = className;
    item.textContent = text;
    item.setAttribute("aria-hidden", "true");
    return item;
  }
  function draw() {
    slots.replaceChildren();
    pool.replaceChildren();
    for (let i = 0; i < state.cut.length; i++) {
      const placed = state.placed[i], candidate = state.pool[i];
      slots.append(placed
        ? sceneCard(placed, () => undo(i), `${i + 1}ばん、もどす。 `)
        : emptyCell("storyOrderSlot", String(i + 1)));
      pool.append(state.placed.includes(candidate)
        ? emptyCell("storyOrderVoid")
        : sceneCard(candidate, () => place(candidate), "えらぶ。 "));
    }
    check.hidden = state.solved;
    check.disabled = state.placed.some(scene => scene === null);
    next.hidden = !state.solved;
    pool.hidden = state.solved;
    instruction.textContent = state.solved ? "おはなしを よもう。" : "えを おして、じゅんに ならべよう。";
  }
  function place(scene) {
    const slot = state.placed.indexOf(null);
    if (state.solved || slot === -1 || state.placed.includes(scene)) return;
    state.placed[slot] = scene;
    draw();
    announceMove(`${slot + 1}ばんに ならべたよ。`);
    focusControl(pool.querySelector("button") || check);
  }
  function undo(slot) {
    const scene = state.placed[slot];
    state.placed[slot] = null;
    draw();
    announceMove(`${slot + 1}ばんの えを もどしたよ。`);
    const control = [...pool.querySelectorAll("button")].find(button => button.dataset.scene === scene);
    if (control) focusControl(control);
  }
  function clearAnswer() {
    answer.hidden = true;
    answerTitle.textContent = "";
    answerSteps.replaceChildren();
  }
  function showAnswer() {
    answerTitle.textContent = state.story.title;
    for (const [i, scene] of state.cut.entries()) {
      const item = document.createElement("li");
      item.dataset.scene = scene;
      const figure = document.createElement("div");
      figure.className = "storyOrderAnswerArt";
      const picture = sceneImage(scene);
      picture.addEventListener("error", () => figure.remove(), { once: true });
      figure.append(picture);
      const caption = document.createElement("p");
      caption.textContent = state.story.scenes[scene][1];
      const number = document.createElement("span");
      number.className = "storyOrderAnswerNumber";
      number.textContent = String(i + 1);
      number.setAttribute("aria-hidden", "true");
      item.append(number, figure, caption);
      answerSteps.append(item);
    }
    answer.hidden = false;
  }
  function newRound() {
    const available = eligible(state.count);
    if (!available.length) return;
    const key = `${state.category}:${state.count}`;
    const previous = seen.get(key) || new Set();
    let choices = available.filter(story => !previous.has(story.id));
    if (!choices.length) {
      previous.clear();
      choices = available.length > 1 ? available.filter(story => story !== state.story) : available;
    }
    state.story = choices[Math.floor(Math.random() * choices.length)];
    previous.add(state.story.id);
    seen.set(key, previous);
    next.textContent = available.length > 1 ? "つぎの おはなし" : "もういちど";
    state.cut = state.story.cuts[state.count];
    state.pool = shuffled(state.cut);
    if (state.pool.every((scene, index) => scene === state.cut[index])) state.pool.push(state.pool.shift());
    state.placed = Array(state.cut.length).fill(null);
    state.solved = false;
    slots.dataset.count = pool.dataset.count = state.count;
    intro.hidden = true;
    play.hidden = false;
    clearAnswer();
    showResult("");
    draw();
    pool.querySelector("button").focus();
  }
  categories.addEventListener("click", event => {
    const target = event.target.closest("button[data-category]");
    if (!target) return;
    state.category = target.dataset.category;
    for (const button of categories.querySelectorAll("button")) button.setAttribute("aria-pressed", button === target);
    updateCounts();
  });
  counts.addEventListener("click", event => {
    const target = event.target.closest("button[data-count]");
    if (!target || target.hidden) return;
    state.count = Number(target.dataset.count);
    updateCounts();
  });
  start.addEventListener("click", newRound);
  next.addEventListener("click", newRound);
  reset.addEventListener("click", () => {
    state.placed = [];
    state.solved = false;
    play.hidden = true;
    intro.hidden = false;
    clearAnswer();
    showResult("");
    start.focus();
  });
  check.addEventListener("click", () => {
    if (state.solved || state.placed.length !== state.cut.length || state.placed.includes(null)) return;
    if (!state.placed.every((scene, index) => scene === state.cut[index])) {
      showResult("もういちど。えを おすと もどせるよ。");
      focusControl(slots.querySelector("button"));
      return;
    }
    state.solved = true;
    draw();
    showResult("せいかい！");
    showAnswer();
    // Give the answer heading accessible focus without scrolling the board.
    answerTitle.focus({ preventScroll: true });
  });
  updateCounts();
})();
