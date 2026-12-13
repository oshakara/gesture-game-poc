(() => {
  const get = id => document.getElementById(id);
  const intro = get("soIntro"), play = get("soPlay"), categories = get("soCategories");
  const slots = get("soSlots"), pool = get("soPool"), counts = get("soCounts");
  const feedback = get("soFeedback"), moveStatus = get("soMoveStatus"), instruction = get("soInstruction");
  const start = get("soStart"), reset = get("soReset"), check = get("soCheck"), choose = get("soChoose");
  const picker = get("soStoryPick"), next = get("soNext"), leave = get("soLeave");
  const answer = get("soAnswer"), answerTitle = get("soAnswerTitle"), answerSteps = get("soAnswerSteps");
  const answerSource = get("soAnswerSource"), deckStatus = get("soDeckStatus");
  const state = { category: "all", count: null, story: null, cut: [], pool: [], placed: [], solved: false };
  const seenKey = "asobi.storyOrder.seen.v1";
  const cycleLabel = "もういちど さいしょから";
  const seen = new Set();
  try {
    const saved = JSON.parse(sessionStorage.getItem(seenKey));
    if (Array.isArray(saved)) for (const id of saved) if (typeof id === "string") seen.add(id);
  } catch { /* The open page can still track seen stories when storage is blocked. */ }

  const categoryOf = story => story.category === "japan" ? "japan" : "world";
  const sourceOf = story => story.sourceLabel || "";

  function storiesInCategory() {
    return STORY_ORDER_STORIES.filter(story => state.category === "all" || categoryOf(story) === state.category);
  }
  function eligible(count) {
    return storiesInCategory().filter(story => story.cuts[count]?.length === count);
  }
  function unseenStories(options = eligible(state.count)) {
    return options.filter(story => !seen.has(story.id));
  }
  function remember(story) {
    if (seen.has(story.id)) return;
    seen.add(story.id);
    try {
      sessionStorage.setItem(seenKey, JSON.stringify([...seen]));
    } catch { /* A blocked or full store must not prevent play. */ }
  }
  function updateAvailability(options = eligible(state.count)) {
    const exhausted = options.length > 0 && unseenStories(options).length === 0;
    // A title picked by name is a deliberate replay, not a new cycle.
    start.disabled = !options.length;
    start.textContent = exhausted && !picker.value ? cycleLabel : "はじめる";
    deckStatus.hidden = !exhausted;
    deckStatus.textContent = exhausted ? "この しゅるいは おしまい。" : "";
  }
  function updateSettings() {
    const available = [...counts.querySelectorAll("button")].map(button => Number(button.dataset.count))
      .filter(count => eligible(count).length);
    if (!available.includes(state.count)) state.count = available.includes(4) ? 4 : available[0];
    for (const button of counts.querySelectorAll("button")) {
      const count = Number(button.dataset.count);
      button.hidden = !available.includes(count);
      button.setAttribute("aria-pressed", count === state.count);
    }
    const former = picker.value;
    const options = eligible(state.count);
    picker.replaceChildren(new Option("おまかせ", ""), ...options.map(story => {
      const source = sourceOf(story);
      return new Option(source ? `${story.title}（${source}）` : story.title, story.id);
    }));
    picker.value = options.some(story => story.id === former) ? former : "";
    picker.disabled = !options.length;
    updateAvailability(options);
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
    next.textContent = state.solved && !unseenStories().length ? cycleLabel : "つぎの おはなし";
    choose.textContent = state.solved ? "べつの おはなし" : "せってい";

    pool.hidden = state.solved;
    instruction.textContent = state.solved ? "おはなしを よもう。"
      : state.placed.some(Boolean) ? "おいた えは おすと もどるよ。"
      : "したの えを おして ならべよう。";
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
    answerSource.textContent = "";
    answerSource.hidden = true;
    answerSteps.replaceChildren();
  }
  function showAnswer() {
    answerTitle.textContent = state.story.title;
    answerSource.textContent = sourceOf(state.story);
    answerSource.hidden = !answerSource.textContent;
    for (const [i, scene] of state.cut.entries()) {
      const item = document.createElement("li");
      item.dataset.scene = scene;
      const figure = document.createElement("div");
      figure.className = "storyOrderAnswerArt";
      const picture = sceneImage(scene);
      picture.addEventListener("error", () => figure.remove(), { once: true });
      figure.append(picture);
      const caption = document.createElement("p");
      caption.textContent = state.story.cutCaptions?.[state.count]?.[scene] ?? state.story.scenes[scene][1];
      const number = document.createElement("span");
      number.className = "storyOrderAnswerNumber";
      number.textContent = String(i + 1);
      number.setAttribute("aria-hidden", "true");
      item.append(number, figure, caption);
      answerSteps.append(item);
    }
    answer.hidden = false;
  }
  function restartBoard() {
    state.placed = Array(state.cut.length).fill(null);
    state.solved = false;
    slots.dataset.count = pool.dataset.count = state.cut.length;
    intro.hidden = true;
    play.hidden = false;
    clearAnswer();
    showResult("");
    draw();
    window.scrollTo(0, 0);
    focusControl(pool.querySelector("button"));
  }
  function startStory() {
    const available = eligible(state.count);
    if (!available.length) return;
    const selected = available.find(story => story.id === picker.value);
    let choices = unseenStories(available);
    if (!selected && !choices.length) {
      // Only an explicit restart clears history. Card counts share a cycle;
      // a category restart leaves every other category's history alone.
      for (const story of storiesInCategory()) seen.delete(story.id);
      choices = available;
    }
    state.story = selected || choices[Math.floor(Math.random() * choices.length)];
    remember(state.story);
    state.cut = state.story.cuts[state.count];
    state.pool = shuffled(state.cut);
    if (state.pool.every((scene, index) => scene === state.cut[index])) state.pool.push(state.pool.shift());
    restartBoard();
  }
  categories.addEventListener("click", event => {
    const target = event.target.closest("button[data-category]");
    if (!target) return;
    state.category = target.dataset.category;
    for (const button of categories.querySelectorAll("button")) button.setAttribute("aria-pressed", button === target);
    updateSettings();
  });
  counts.addEventListener("click", event => {
    const target = event.target.closest("button[data-count]");
    if (!target || target.hidden) return;
    state.count = Number(target.dataset.count);
    updateSettings();
  });
  picker.addEventListener("change", () => updateAvailability());
  start.addEventListener("click", startStory);
  next.addEventListener("click", () => {
    if (!state.solved || next.hidden) return;
    picker.value = "";
    startStory();
  });
  reset.addEventListener("click", restartBoard);
  function showSettings() {
    // Preserve the category and card count, but don't silently start another story.
    state.placed = [];
    state.solved = false;
    play.hidden = true;
    intro.hidden = false;
    picker.value = "";
    updateAvailability();
    slots.replaceChildren();
    pool.replaceChildren();
    clearAnswer();
    showResult("");
    window.scrollTo(0, 0);
    focusControl(picker);
  }
  choose.addEventListener("click", () => {
    if (state.solved || state.placed.every(scene => scene === null)) {
      showSettings();
    } else {
      leave.returnValue = "stay";
      leave.showModal();
    }
  });
  leave.addEventListener("close", () => {
    if (leave.returnValue === "leave") showSettings();
  });
  function dismissLeave() {
    if (leave.open) leave.close("stay");
  }
  function dismissLeaveOnNavigation() {
    if (location.hash !== "#story-order") dismissLeave();
  }
  // Unblock the picker before the router moves focus on browser Back.
  window.addEventListener("popstate", dismissLeaveOnNavigation, true);
  window.addEventListener("hashchange", dismissLeaveOnNavigation, true);
  window.addEventListener("pagehide", dismissLeave);
  check.addEventListener("click", () => {
    if (state.solved || state.placed.length !== state.cut.length || state.placed.includes(null)) return;
    if (!state.placed.every((scene, index) => scene === state.cut[index])) {
      showResult("もういちど。えを おすと もどせるよ。");
      focusControl(slots.querySelector("button"));
      return;
    }
    state.solved = true;
    draw();
    showResult(unseenStories().length ? "せいかい！" : "せいかい！ この しゅるいは おしまい。");
    showAnswer();
    // Give the answer heading accessible focus without scrolling the board.
    answerTitle.focus({ preventScroll: true });
  });
  updateSettings();
})();
