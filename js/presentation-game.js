// Speech prompts are local cards; this mode never records or scores answers.
// Give the child a person, object or scene to picture first. Ask for one
// detail at a time instead of abstract reasons or general descriptions.
const PRESENTATION_CARDS = [
  { id: "summer", category: "memory", art: "sea", prompt: "なつやすみ、なにを して あそんだ？", questions: ["だれと あそんだ？", "なにが いちばん たのしかった？"] },
  { id: "outing", category: "memory", art: "backpack", prompt: "さいきん おでかけしたのは、どこ？", questions: ["そこで なにを した？", "また いったら、なにを したい？"] },
  { id: "laugh", category: "memory", art: "bubbles", prompt: "さいきん、なにが おもしろくて わらった？", questions: ["だれと いっしょに いた？", "そのあと、どう なった？"] },
  { id: "making", category: "memory", art: "scissors", prompt: "このまえ、なにを つくった？", questions: ["かみや ねんど、なにを つかった？", "つくった ものを、だれに みせたい？"] },
  { id: "trying", category: "memory", art: "bicycle", prompt: "このまえ、なにを れんしゅうした？", questions: ["どこで れんしゅうした？", "どこが むずかしかった？"] },
  { id: "gift", category: "memory", art: "present", prompt: "さいきん、だれかを よろこばせた？", questions: ["だれに、なにを した？", "こんどは、なにを してあげたい？"] },

  { id: "food", category: "favorite", art: "onigiri", prompt: "いちばん すきな たべものは？", questions: ["どんな あじが する？", "だれと いっしょに たべたい？"] },
  { id: "family-food", category: "favorite", art: "bento", prompt: "おうちの ひとが すきな たべものは？", questions: ["おとうさんや おかあさん、だれの こと？", "いっしょに たべるなら、どこで たべたい？"] },
  { id: "animal", category: "favorite", art: "dog", prompt: "すきな どうぶつは なに？", questions: ["その どうぶつは、どこが すき？", "どんな こえで なくかな？"] },
  { id: "play", category: "favorite", art: "ball", prompt: "おそとで どんな あそびを するのが すき？", questions: ["ふだんは だれと あそぶ？", "いちばん たのしいのは、どんな とき？"] },
  { id: "story", category: "favorite", art: "book", prompt: "なんども よみたい えほんは ある？", questions: ["だれが でてくる えほん？", "どの ページが すき？"] },
  { id: "place", category: "favorite", art: "park", prompt: "こうえんで、なにを するのが すき？", questions: ["こうえんに なにが ある？", "さいしょに どこへ いく？"] },

  { id: "rocket", category: "imagine", art: "rocket", prompt: "つきに いけたら、なにを したい？", questions: ["だれと いきたい？", "なにを もって いく？"] },
  { id: "shop", category: "imagine", art: "cake", prompt: "ケーキやさんなら、なにを つくる？", questions: ["どんな くだものを のせる？", "だれに たべて ほしい？"] },
  { id: "magic", category: "imagine", art: "fairy", prompt: "まほうで、なにを だしたい？", questions: ["どんな いろや かたち？", "だれに みせたい？"] },
  { id: "island", category: "imagine", art: "island", prompt: "じぶんの しまに、なにを つくりたい？", questions: ["しまの どこに つくる？", "だれを しまに よびたい？"] },
  { id: "talk", category: "imagine", art: "dolphin", prompt: "イルカと はなせたら、なにを きく？", questions: ["イルカは なんて こたえるかな？", "イルカと なにを してみたい？"] },
  { id: "house", category: "imagine", art: "house", prompt: "じぶんだけの へやに、なにを おきたい？", questions: ["かべは なにいろに する？", "そこで なにを して あそぶ？"] },
];

// 512px sprites: [left, top, right, bottom, optical x, optical y].
// Bounds use visible alpha (at least 112); focal points blend 65% bounds midpoint
// with 35% alpha-weighted center. Keep the same reference through either UI state.
const PRESENTATION_ART_FIT = {
  boy: [148, 53, 363, 459, 254, 251],
  sea: [53, 176, 458, 336, 254, 256],
  backpack: [55, 58, 457, 453, 254, 258],
  bubbles: [74, 54, 438, 458, 248, 243],
  scissors: [72, 55, 439, 457, 256, 259],
  bicycle: [52, 87, 459, 425, 261, 265],
  present: [56, 56, 455, 456, 256, 259],
  onigiri: [52, 77, 460, 435, 256, 266],
  dog: [54, 105, 458, 407, 255, 257],
  ball: [58, 54, 454, 458, 256, 256],
  book: [52, 121, 460, 390, 256, 255],
  park: [54, 87, 458, 424, 256, 266],
  bento: [53, 115, 458, 396, 255, 256],
  rocket: [81, 56, 431, 456, 265, 259],
  cake: [88, 54, 424, 458, 256, 264],
  fairy: [54, 59, 458, 452, 257, 253],
  island: [53, 61, 458, 451, 262, 265],
  dolphin: [52, 59, 460, 452, 268, 246],
  house: [53, 63, 459, 448, 258, 264],
};

(function presentationGame() {
  const get = id => document.getElementById("pr" + id);
  const filters = get("Filters");
  const start = get("Start");
  const restart = get("Restart");
  const next = get("Next");
  const reset = get("Reset");
  const showQuestions = get("ShowQuestions");
  const followups = get("Followups");
  const list = get("Questions");
  const intro = get("Intro");
  const title = get("Prompt");
  const game = document.getElementById("game-presentation");
  const coverArt = get("Art"), artFrame = get("ArtFrame");
  let art = coverArt;
  const tag = get("Tag");
  const categoryButtons = Array.from(filters.querySelectorAll("button"));
  const finished = get("Finished"), finishedTitle = get("FinishedTitle");
  const storageKey = "asobi-cards.presentation.v1";
  const cardIds = new Set(PRESENTATION_CARDS.map(card => card.id));
  const categories = new Set(categoryButtons.map(button => button.dataset.category));
  const seen = new Set();
  let activeCategory = "all";
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (Array.isArray(saved?.seen)) {
      saved.seen.filter(id => cardIds.has(id)).forEach(id => seen.add(id));
    }
    if (categories.has(saved?.category)) activeCategory = saved.category;
  } catch { /* Storage may be blocked; the current page still never repeats. */ }
  let pile = null, queued = null, deferred = null;
  let pending = false, generation = 0;

  const availableCards = () => PRESENTATION_CARDS.filter(card =>
    !seen.has(card.id) && (activeCategory === "all" || card.category === activeCategory));
  function saveSession() {
    try { sessionStorage.setItem(storageKey, JSON.stringify({ seen: [...seen], category: activeCategory })); }
    catch { /* Keep in-memory tracking when the browser blocks storage. */ }
  }

  function updateFilters() {
    for (const button of categoryButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.category === activeCategory));
    }
  }

  // Artwork is illustrative, not a reading cue or an answer.
  function showArt(name, image) {
    const [left, top, right, bottom, x, y] = PRESENTATION_ART_FIT[name];
    // Fit around the chosen focal point, not the center of the PNG. Both
    // sides of the artwork keep an inset even when its silhouette is uneven.
    const spanX = 2 * Math.max(x - left, right - x);
    const spanY = 2 * Math.max(y - top, bottom - y);
    artFrame.style.setProperty("--pr-scale-x", 0.94 * 512 / spanX);
    artFrame.style.setProperty("--pr-scale-y", 0.94 * 512 / spanY);
    artFrame.style.setProperty("--pr-focus-x", -100 * x / 512 + "%");
    artFrame.style.setProperty("--pr-focus-y", -100 * y / 512 + "%");
    if (art !== image) {
      art.replaceWith(image);
      art = image;
    }
  }
  coverArt.addEventListener("error", () => { coverArt.hidden = true; });

  function prepareCard(card) {
    const image = new Image(512, 512);
    image.id = coverArt.id;
    image.className = coverArt.className;
    image.alt = "";
    image.decoding = "async";
    image.src = "images/story/" + card.art + ".png";
    return { card, image };
  }

  function clearLoading() {
    start.textContent = "はじめる";
    restart.textContent = "もういちど はじめる";
    next.textContent = "つぎの おだい";
    start.removeAttribute("aria-disabled");
    restart.removeAttribute("aria-disabled");
    next.removeAttribute("aria-disabled");
  }

  function hideQuestions() {
    showQuestions.textContent = "しつもんを みる";
    showQuestions.setAttribute("aria-expanded", "false");
    followups.hidden = true;
  }

  function showStart() {
    generation++;
    pending = false;
    pile = queued = deferred = null;
    clearLoading();
    filters.hidden = false;
    const exhausted = availableCards().length === 0;
    start.hidden = exhausted;
    restart.hidden = !exhausted;
    finished.hidden = !exhausted;
    get("FinishedNote").textContent = activeCategory === "all"
      ? "ぜんぶの おだいを、もういちど あそべるよ。"
      : "この しゅるいを もういちど あそぶか、べつの しゅるいを えらべるよ。";
    get("Playing").hidden = true;
    reset.hidden = true;
    intro.hidden = exhausted;
    title.hidden = true;
    title.textContent = "";
    tag.textContent = exhausted ? "おしまい" : "あそびかた";
    showArt("boy", coverArt);
    hideQuestions();
    list.replaceChildren();
  }

  async function draw() {
    // Multiple taps while waiting all request the same next card.
    if (pending || game.hidden) return;
    if (!queued && !pile.length) {
      showStart();
      finishedTitle.focus({preventScroll: true});
      return;
    }
    pending = true;
    const token = generation;
    const { card, image } = queued || prepareCard(pile.pop());
    queued = null;
    const action = !title.hidden ? next : restart.hidden ? start : restart;
    action.setAttribute("aria-disabled", "true");
    // Cached transitions are fast enough not to show an intermediate label.
    const loading = setTimeout(() => {
      if (token === generation) action.textContent = "よみこみちゅう";
    }, 180);
    let deadline;
    // Decode the actual node to be presented. Missing or stalled art may
    // leave this card's picture empty, but never leave its controls stuck.
    const decoded = await Promise.race([
      image.decode().then(() => true, () => false),
      new Promise(resolve => { deadline = setTimeout(() => resolve(false), 8000); }),
    ]);
    clearTimeout(loading);
    clearTimeout(deadline);
    if (token !== generation || game.hidden) return;
    const commit = () => {
      if (token !== generation || game.hidden) return;
      paintCard(card, image, decoded);
    };
    if (document.hidden) deferred = commit;
    else commit();
  }

  function paintCard(card, image, decoded) {
    image.hidden = !decoded;
    clearLoading();

    filters.hidden = true;
    start.hidden = true;
    restart.hidden = true;
    finished.hidden = true;
    reset.hidden = false;
    get("Playing").hidden = false;
    intro.hidden = true;
    title.hidden = false;

    // Both pieces of the card, including the crop, change in one paint.
    tag.textContent = categoryButtons.find(b => b.dataset.category === card.category).textContent;
    title.textContent = card.prompt;
    showArt(card.art, image);
    list.replaceChildren(...card.questions.map(question => {
      const item = document.createElement("li");
      item.textContent = question;
      return item;
    }));
    hideQuestions();
    if (!game.hidden) title.focus({preventScroll: true});

    // Only a visible card counts, not the next prepared image or a stale decode.
    seen.add(card.id);
    saveSession();
    pending = false;
    queued = pile.length ? prepareCard(pile.pop()) : null;
  }

  filters.addEventListener("click", event => {
    const choice = event.target.closest("button[data-category]");
    if (!choice || filters.hidden || pile) return;
    activeCategory = choice.dataset.category;
    saveSession();
    updateFilters();
    showStart();
  });

  start.addEventListener("click", () => {
    if (pile || start.hidden) return;
    pile = shuffled(availableCards());
    draw();
  });
  restart.addEventListener("click", () => {
    if (game.hidden || pile || pending || restart.hidden || availableCards().length) return;
    // Replaying one category must not make cards from other categories repeat.
    if (activeCategory === "all") seen.clear();
    else for (const card of PRESENTATION_CARDS) {
      if (card.category === activeCategory) seen.delete(card.id);
    }
    saveSession();
    pile = shuffled(availableCards());
    draw();
  });
  next.addEventListener("click", () => { if (pile) draw(); });
  reset.addEventListener("click", () => {
    showStart();
    (start.hidden ? finishedTitle : start).focus();
  });
  showQuestions.addEventListener("click", () => {
    if (!pile || title.hidden) return;
    const reveal = followups.hidden;
    showQuestions.textContent = reveal ? "しつもんを とじる" : "しつもんを みる";
    showQuestions.setAttribute("aria-expanded", String(reveal));
    followups.hidden = !reveal;
    if (reveal) followups.focus({preventScroll: true});
  });
  // Leaving through the in-app chooser or browser history abandons the card.
  new MutationObserver(() => {
    if (game.hidden) showStart();
  }).observe(game, { attributes: true, attributeFilter: ["hidden"] });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && deferred) {
      const commit = deferred;
      deferred = null;
      commit();
    }
  });
  updateFilters();
  showStart();
})();
