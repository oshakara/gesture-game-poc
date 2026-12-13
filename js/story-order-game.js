(() => {
  const stories = [
    { id: "peach", category: "japan", title: "ももたろう", scenes: [
      { id: "river", alt: "かわに おおきな ももが うかび、おばあさんが みつける。" },
      { id: "home", alt: "おじいさんと おばあさんの まえで、ももから あかちゃんが でてくる。" },
      { id: "trip", alt: "おおきくなった おとこのこが、ふたりに てを ふって でかける。" },
    ] },
    { id: "crow", category: "aesop", title: "からすと みずがめ", scenes: [
      { id: "low", alt: "からすが みずがめを のぞく。みずは すくなく、くちばしが とどかない。" },
      { id: "stones", alt: "からすが こいしを みずがめに おとす。" },
      { id: "drink", alt: "こいしで みずが ふちまで あがり、からすが みずを のむ。" },
    ] },
    { id: "bremen", category: "grimm", title: "ブレーメンの おんがくたい", scenes: [
      { id: "walk", alt: "ろば、いぬ、ねこ、にわとりが、あかりの ついた いえに むかって あるく。" },
      { id: "stack", alt: "まどの そとで、ろば、いぬ、ねこ、にわとりが うえに かさなる。" },
      { id: "meal", alt: "よんひきが いえの なかで、パンや くだものを たべる。" },
    ] },
  ];
  const get = id => document.getElementById(id);
  const intro = get("soIntro"), play = get("soPlay"), categories = get("soCategories");
  const slots = get("soSlots"), pool = get("soPool");
  const feedback = get("soFeedback"), moveStatus = get("soMoveStatus");
  const start = get("soStart"), reset = get("soReset"), check = get("soCheck"), next = get("soNext");
  const state = { category: "all", story: null, order: [], placed: [], solved: false };

  function announceMove(text) {
    feedback.textContent = "";
    moveStatus.textContent = text;
  }
  function showResult(text) {
    moveStatus.textContent = "";
    feedback.textContent = text;
  }
  function shuffle(list) {
    const result = [...list];
    for (let i = result.length - 1; i > 0; --i) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function sceneCard(scene, onClick, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "storyOrderCard";
    button.dataset.scene = scene.id;
    button.setAttribute("aria-label", label + scene.alt);
    const img = new Image(112, 112);
    img.alt = "";
    img.src = `images/story-order/${state.story.id}-${scene.id}.webp`;
    img.addEventListener("error", () => {
      const text = document.createElement("span");
      text.className = "storyOrderFallback";
      text.textContent = scene.alt;
      img.replaceWith(text);
    }, { once: true });
    button.append(img);
    button.disabled = state.solved;
    button.addEventListener("click", onClick);
    return button;
  }
  function draw() {
    slots.replaceChildren();
    pool.replaceChildren();
    state.order.forEach((scene, i) => {
      const placed = state.placed[i];
      if (placed) {
        slots.append(sceneCard(placed, () => undo(placed), `${i + 1}ばん、もどす。 `));
      } else {
        const empty = document.createElement("span");
        empty.className = "storyOrderSlot";
        empty.textContent = String(i + 1);
        empty.setAttribute("aria-hidden", "true");
        slots.append(empty);
      }
      if (state.placed.includes(scene)) {
        const vacant = document.createElement("span");
        vacant.className = "storyOrderVoid";
        vacant.setAttribute("aria-hidden", "true");
        pool.append(vacant);
      } else {
        pool.append(sceneCard(scene, () => place(scene), "えらぶ。 "));
      }
    });
    check.hidden = state.solved;
    check.disabled = state.placed.length !== state.order.length;
    next.hidden = !state.solved;
  }
  function place(scene) {
    state.placed.push(scene);
    draw();
    announceMove(`${state.placed.length}ばんに ならべたよ。`);
    (pool.querySelector("button") || check).focus();
  }
  function undo(scene) {
    const position = state.placed.indexOf(scene) + 1;
    state.placed = state.placed.filter(card => card !== scene);
    draw();
    announceMove(`${position}ばんの えを もどしたよ。`);
    [...pool.querySelectorAll("button")].find(button => button.dataset.scene === scene.id)?.focus();
  }
  function newRound() {
    const available = stories.filter(story => state.category === "all" || story.category === state.category);
    const choices = available.length > 1 ? available.filter(story => story !== state.story) : available;
    state.story = choices[Math.floor(Math.random() * choices.length)];
    next.textContent = available.length > 1 ? "つぎの おはなし" : "もういちど";
    state.order = shuffle(state.story.scenes);
    if (state.order.every((scene, index) => scene === state.story.scenes[index])) state.order.push(state.order.shift());
    state.placed = [];
    state.solved = false;
    intro.hidden = true;
    play.hidden = false;
    showResult("");
    draw();
    pool.querySelector("button").focus();
  }
  categories.addEventListener("click", event => {
    const target = event.target.closest("[data-category]");
    if (!target) return;
    state.category = target.dataset.category;
    for (const button of categories.querySelectorAll("button")) button.setAttribute("aria-pressed", button === target);
  });
  start.addEventListener("click", newRound);
  next.addEventListener("click", newRound);
  reset.addEventListener("click", () => {
    state.placed = [];
    state.solved = false;
    play.hidden = true;
    intro.hidden = false;
    showResult("");
    start.focus();
  });
  check.addEventListener("click", () => {
    if (!state.placed.every((scene, index) => scene === state.story.scenes[index])) {
      showResult("もういちど。えを おすと もどせるよ。");
      slots.querySelector("button").focus();
      return;
    }
    state.solved = true;
    draw();
    showResult(`せいかい！ ${state.story.title}。`);
    next.focus();
  });
})();
