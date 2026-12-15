(() => {
  const get = id => document.getElementById(id);
  const intro = get("soIntro"), play = get("soPlay"), categories = get("soCategories");
  const slots = get("soSlots"), pool = get("soPool"), counts = get("soCounts");
  const feedback = get("soFeedback"), moveStatus = get("soMoveStatus"), instruction = get("soInstruction");
  const start = get("soStart"), reset = get("soReset"), check = get("soCheck"), choose = get("soChoose");
  const settings = get("soSettings"), settingsToggle = get("soSettingsToggle");
  const selection = get("soSettingsSelection");
  const picker = get("soStoryPick"), next = get("soNext"), leave = get("soLeave");
  const answer = get("soAnswer"), answerTitle = get("soAnswerTitle"), answerSteps = get("soAnswerSteps");
  const answerSource = get("soAnswerSource"), deckStatus = get("soDeckStatus");
  const comparison = document.createElement("details");
  comparison.className = "storyOrderComparison";
  comparison.hidden = true;
  const comparisonTitle = document.createElement("summary");
  const comparisonSteps = document.createElement("ol");
  comparisonSteps.setAttribute("role", "list");
  comparison.append(comparisonTitle, comparisonSteps);
  answerSteps.before(comparison);
  const game = get("game-story-order"), language = get("soLanguage"), pickOrigin = get("soPickOrigin");
  const copy = {
    ja: {
      language: "おはなしの ことば", title: "おはなしならべ",
      intro: "えを みて、はじめから じゅんに ならべよう。",
      category: "おはなしの しゅるい", all: "ぜんぶ", japan: "にほんの むかしばなし",
      world: "せかいの むかしばなし", count: "えの まいすう", cards: n => `${n}まい`,
      parentSettings: "おうちの ひとの せってい", pick: "おはなし", auto: "おまかせ", start: "はじめる", next: "つぎの おはなし",
      restart: "もういちど さいしょから", exhausted: "この しゅるいは おしまい。",
      retry: "やりなおす", check: "こたえあわせ", settings: "せってい",
      another: "さいしょの がめんへ", slots: "ならべた え", pool: "えらぶ え",
      leave: "ならべた えを もどして、せっていに もどる？",
      stay: "つづける", leaveButton: "せっていへ",
      answer: "ただしい じゅんばんを みてみよう。", undo: "おいた えは おすと もどるよ。",
      instruction: "したの えを おして ならべよう。", correct: "せいかい！",
      wrong: "おしい！",
      answerWithMarks: "こたえ。！の ところが ちがったよ。",
      originalOrder: "じぶんの ならべかた",
      changedSpot: n => `${n}ばんめは ちがっていたよ。`,
      place: n => `${n}ばんに ならべたよ。`, undoMove: n => `${n}ばんの えを もどしたよ。`,
      slotCard: (n, description) => `${n}ばん、もどす。 ${description}`,
      poolCard: description => `えらぶ。 ${description}`,
      option: (title, source) => `${title}（${source}）`,
    },
    en: {
      language: "Story language", title: "Story Order",
      intro: "Put the pictures in story order.",
      category: "Stories from", all: "All", japan: "Japan", world: "World",
      count: "How many pictures?", cards: n => `${n} cards`,
      parentSettings: "Grown-up settings", pick: "Story", auto: "Surprise me", start: "Start", next: "Next story",
      restart: "Start over", exhausted: "You played every story here.",
      retry: "Try again", check: "Check order", settings: "Setup", another: "Back to setup",
      slots: "Pictures in order", pool: "Pictures to choose",
      leave: "Clear these pictures and go to setup?", stay: "Keep playing", leaveButton: "Setup",
      answer: "See the pictures in the right order.", undo: "Tap a placed picture to take it back.",
      instruction: "Tap a picture below to put it in order.", correct: "That's right!",
      wrong: "Not quite!",
      answerWithMarks: "Right order. ! shows what changed.",
      originalOrder: "Your order",
      changedSpot: n => `Spot ${n} was different.`,
      place: n => `Placed in spot ${n}.`, undoMove: n => `Took back the picture in spot ${n}.`,
      slotCard: (n, description) => `Take back picture ${n}. ${description}`,
      poolCard: description => `Choose. ${description}`,
      option: title => title,
    },
  };
  const languageKey = "asobi.storyOrder.language.v1";
  let locale = "ja", resultKey = "", lastMove = null;
  try { if (localStorage.getItem(languageKey) === "en") locale = "en"; } catch { /* Default to Japanese. */ }
  function text(key, ...args) {
    const value = copy[locale][key];
    return typeof value === "function" ? value(...args) : value;
  }
  const state = { category: "all", count: null, story: null, cut: [], pool: [], placed: [], submitted: [], changedSpots: [], revealed: false };
  const seenKey = "asobi.storyOrder.seen.v1";
  const seen = new Set();
  try {
    const saved = JSON.parse(sessionStorage.getItem(seenKey));
    if (Array.isArray(saved)) for (const id of saved) if (typeof id === "string") seen.add(id);
  } catch { /* The open page can still track seen stories when storage is blocked. */ }

  const categoryOf = story => story.category === "japan" ? "japan" : "world";
  const localized = story => locale === "en" ? STORY_ORDER_EN[story.id] ?? story : story;
  const titleOf = story => localized(story).title;
  const sourceOf = story => localized(story).sourceLabel || "";
  const sceneText = (scene, story = state.story) => {
    const original = localized(story).scenes[scene];
    // A tab can still have the older story data cached when this script updates.
    const overrides = typeof STORY_POLISHED_SHARED_ALT === "undefined" ? undefined : STORY_POLISHED_SHARED_ALT;
    const alt = overrides?.[story.id + "/" + scene]?.[locale === "en" ? 1 : 0];
    return alt === undefined ? original : [alt, original[1]];
  };
  const captionFor = scene => localized(state.story).cutCaptions?.[state.count]?.[scene] ?? sceneText(scene)[1];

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
    const selected = options.find(story => story.id === picker.value);
    selection.textContent = state.count === undefined ? "" :
      `${text("cards", state.count)} ・ ${selected ? titleOf(selected) : text("auto")}`;
    const exhausted = options.length > 0 && unseenStories(options).length === 0;
    // A title picked by name is a deliberate replay, not a new cycle.
    start.disabled = !options.length;
    start.textContent = exhausted && !picker.value ? text("restart") : text("start");
    deckStatus.hidden = !exhausted;
    deckStatus.textContent = exhausted ? text("exhausted") : "";
  }
  function updatePickOrigin(options = eligible(state.count)) {
    const story = options.find(candidate => candidate.id === picker.value);
    const source = locale === "en" && story ? sourceOf(story) : "";
    pickOrigin.textContent = source;
    pickOrigin.hidden = !source;
  }
  picker.addEventListener("change", () => {
    updatePickOrigin();
    updateAvailability();
  });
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
    picker.replaceChildren(new Option(text("auto"), ""), ...options.map(story => {
      const source = sourceOf(story);
      return new Option(source ? text("option", titleOf(story), source) : titleOf(story), story.id);
    }));
    picker.value = options.some(story => story.id === former) ? former : "";
    picker.disabled = !options.length;
    updatePickOrigin(options);
    updateAvailability(options);
  }
  function updateFeedbackCopy() {
    feedback.replaceChildren();
    if (resultKey) {
      const verdict = document.createElement("strong");
      verdict.className = "storyOrderVerdict";
      verdict.dataset.result = resultKey;
      verdict.textContent = text(resultKey);
      feedback.append(verdict);
      if (!unseenStories().length) {
        const deckNote = document.createElement("span");
        deckNote.className = "storyOrderResultNote";
        deckNote.textContent = ` ${text("exhausted")}`;
        feedback.append(deckNote);
      }
    }
    moveStatus.textContent = lastMove ? text(...lastMove) : "";
  }
  function announceMove(key, position) {
    resultKey = "";
    lastMove = [key, position];
    updateFeedbackCopy();
  }
  function showResult(key) {
    resultKey = key;
    lastMove = null;
    updateFeedbackCopy();
  }
  function updateCardCopy(button, slotNumber) {
    const description = sceneText(button.dataset.scene)[0];
    button.setAttribute("aria-label", slotNumber ? text("slotCard", slotNumber, description) : text("poolCard", description));
    const fallback = button.querySelector(".storyOrderFallback");
    if (fallback) fallback.textContent = description;
  }
  function focusControl(button) {
    button.focus({ preventScroll: matchMedia("(pointer: coarse)").matches });
  }
  function sceneImage(scene) {
    const img = new Image(112, 112);
    img.alt = "";
    img.src = storySceneImagePath(state.story, scene);
    return img;
  }
  function sceneCard(scene, onClick, slotNumber) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "storyOrderCard";
    button.dataset.scene = scene;
    updateCardCopy(button, slotNumber);
    const img = sceneImage(scene);
    const story = state.story;
    img.addEventListener("error", () => {
      const text = document.createElement("span");
      text.className = "storyOrderFallback";
      text.textContent = sceneText(scene, story)[0];
      img.replaceWith(text);
    }, { once: true });
    button.append(img);
    button.disabled = state.revealed;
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
      const slot = placed
        ? sceneCard(placed, () => undo(i), i + 1)
        : emptyCell("storyOrderSlot", String(i + 1));
      if (state.revealed && state.changedSpots[i]) slot.dataset.changed = "";
      slots.append(slot);
      pool.append(state.placed.includes(candidate)
        ? emptyCell("storyOrderVoid")
        : sceneCard(candidate, () => place(candidate)));
    }
    check.hidden = state.revealed;
    check.disabled = state.placed.some(scene => scene === null);
    next.hidden = !state.revealed;
    updatePlayCopy();

    pool.hidden = state.revealed;
    // The illustrated answer below is the accessible list of scenes on this screen.
    slots.setAttribute("aria-hidden", String(state.revealed));
  }
  function updatePlayCopy() {
    next.textContent = text(state.revealed && !unseenStories().length ? "restart" : "next");
    choose.textContent = text(state.revealed ? "another" : "settings");
    instruction.textContent = text(state.revealed ? (state.changedSpots.some(Boolean) ? "answerWithMarks" : "answer")
      : state.placed.some(Boolean) ? "undo" : "instruction");
  }
  function place(scene) {
    const slot = state.placed.indexOf(null);
    if (state.revealed || slot === -1 || state.placed.includes(scene)) return;
    state.placed[slot] = scene;
    draw();
    announceMove("place", slot + 1);
    focusControl(pool.querySelector("button") || check);
  }
  function undo(slot) {
    const scene = state.placed[slot];
    state.placed[slot] = null;
    draw();
    announceMove("undoMove", slot + 1);
    const control = [...pool.querySelectorAll("button")].find(button => button.dataset.scene === scene);
    if (control) focusControl(control);
  }
  function clearAnswer() {
    answer.hidden = true;
    comparison.hidden = true;
    comparison.open = false;
    comparisonSteps.replaceChildren();
    answerTitle.textContent = "";
    answerSource.textContent = "";
    answerSource.hidden = true;
    answerSteps.replaceChildren();
  }
  function showComparison() {
    comparisonTitle.textContent = text("originalOrder");
    for (const [i, scene] of state.submitted.entries()) {
      const item = document.createElement("li");
      item.dataset.scene = scene;
      const picture = sceneImage(scene);
      picture.loading = "lazy";
      picture.alt = sceneText(scene)[0];
      const number = document.createElement("span");
      number.textContent = String(i + 1);
      number.setAttribute("aria-hidden", "true");
      item.append(picture, number);
      comparisonSteps.append(item);
    }
    comparison.hidden = false;
  }
  function showAnswer() {
    answerTitle.textContent = titleOf(state.story);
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
      caption.textContent = captionFor(scene);
      const number = document.createElement("span");
      number.className = "storyOrderAnswerNumber";
      number.textContent = String(i + 1);
      number.setAttribute("aria-hidden", "true");
      item.append(number, figure);
      if (state.changedSpots[i]) {
        const note = document.createElement("span");
        note.className = "srOnly storyOrderChangedSpot";
        note.textContent = text("changedSpot", i + 1);
        item.append(note);
      }
      item.append(caption);
      answerSteps.append(item);
    }
    if (state.changedSpots.some(Boolean)) showComparison();
    answer.hidden = false;
  }
  function restartBoard() {
    state.placed = Array(state.cut.length).fill(null);
    state.submitted = [];
    state.changedSpots = [];
    state.revealed = false;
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
  start.addEventListener("click", startStory);
  next.addEventListener("click", () => {
    if (!state.revealed || next.hidden) return;
    picker.value = "";
    startStory();
  });
  reset.addEventListener("click", restartBoard);
  function showSettings() {
    // Preserve the category and card count, but don't silently start another story.
    state.placed = [];
    state.submitted = [];
    state.changedSpots = [];
    state.revealed = false;
    play.hidden = true;
    intro.hidden = false;
    picker.value = "";
    updatePickOrigin();
    updateAvailability();
    slots.replaceChildren();
    pool.replaceChildren();
    clearAnswer();
    showResult("");
    window.scrollTo(0, 0);
    settings.open = false;
    focusControl(settingsToggle);
  }
  choose.addEventListener("click", () => {
    if (state.revealed || state.placed.every(scene => scene === null)) {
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
    if (state.revealed || state.placed.length !== state.cut.length || state.placed.includes(null)) return;
    // Compare the submitted arrangement before it is replaced by the answer.
    state.submitted = state.placed.slice();
    state.changedSpots = state.submitted.map((scene, index) => scene !== state.cut[index]);
    const correct = !state.changedSpots.some(Boolean);
    state.revealed = true;
    state.placed = state.cut.slice();
    draw();
    showResult(correct ? "correct" : "wrong");
    showAnswer();
    // The first illustrated explanation must clear the fixed controls.
    // Use the actual overlap: card size and translated text affect where it lands.
    answerTitle.focus({ preventScroll: true });
    const firstStep = answerSteps.firstElementChild;
    if (firstStep) {
      const footer = game.querySelector(".storyOrderActions").getBoundingClientRect();
      const overlap = firstStep.getBoundingClientRect().bottom - footer.top;
      const titleRoom = Math.floor(answerTitle.getBoundingClientRect().top - 8);
      if (overlap > 0 && titleRoom > 0) {
        window.scrollBy({ top: Math.min(Math.ceil(overlap + 4), titleRoom), behavior: "instant" });
      }
    }
  });
  function refreshLanguage() {
    game.lang = language.lang = locale;
    game.setAttribute("aria-label", text("title"));
    language.setAttribute("aria-label", text("language"));
    for (const button of language.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", button.dataset.language === locale);
    }
    for (const [selector, key] of [
      ["#soIntro h2", "title"], ["#soIntro > p", "intro"],
      ["#soCategoryLabel", "category"], ["#soCountLabel", "count"],
      ["#soSettingsLabel", "parentSettings"], ["#soStoryPickLabel", "pick"],
      ["#soStart", "start"], ["#soNext", "next"],
      ["#soReset", "retry"], ["#soCheck", "check"],
      ["#soLeaveTitle", "leave"], ["#soLeave [value=stay]", "stay"], ["#soLeave [value=leave]", "leaveButton"],
    ]) game.querySelector(selector).textContent = text(key);
    for (const button of categories.querySelectorAll("button")) button.textContent = text(button.dataset.category);
    for (const button of counts.querySelectorAll("button")) button.textContent = text("cards", button.dataset.count);
    slots.setAttribute("aria-label", text("slots"));
    pool.setAttribute("aria-label", text("pool"));
    updateSettings();
    updatePlayCopy();
    // Update copy in place instead of redrawing the hand, moving focus, or refetching art.
    [...slots.children].forEach((child, i) => {
      if (child.matches("button")) updateCardCopy(child, i + 1);
    });
    pool.querySelectorAll("button").forEach(button => updateCardCopy(button));
    if (!answer.hidden) {
      answerTitle.textContent = titleOf(state.story);
      answerSource.textContent = sourceOf(state.story);
      answerSource.hidden = !answerSource.textContent;
      comparisonTitle.textContent = text("originalOrder");
      for (const row of comparisonSteps.children) row.querySelector("img").alt = sceneText(row.dataset.scene)[0];
      [...answerSteps.children].forEach((row, i) => {
        row.querySelector("p").textContent = captionFor(row.dataset.scene);
        const note = row.querySelector(".storyOrderChangedSpot");
        if (note) note.textContent = text("changedSpot", i + 1);
      });
    }
    updateFeedbackCopy();
  }
  language.addEventListener("click", event => {
    const button = event.target.closest("button[data-language]");
    if (intro.hidden || game.hidden || !button || button.dataset.language === locale) return;
    locale = button.dataset.language;
    try { localStorage.setItem(languageKey, locale); } catch { /* Keep the current page usable. */ }
    refreshLanguage();
  });
  refreshLanguage();
})();
