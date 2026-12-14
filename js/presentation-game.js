// Speech prompts are local cards; this mode never records or scores answers.
// Give the child a person, object or scene to picture first. Ask for one
// detail at a time instead of abstract reasons or general descriptions.
const PRESENTATION_CARDS = [
  { id: "train-ride", category: "memory", art: "train", prompt: "でんしゃに のった とき、なにが みえた？", questions: ["どこに いった？", "だれと のった？"], en: { prompt: "What did you see on a train ride?", questions: ["Where did you go?", "Who went with you?"] } },
  { id: "rainy-day", category: "memory", art: "umbrella", prompt: "あめの ひに、なにを して あそんだ？", questions: ["どこで あそんだ？", "どんな おとが きこえた？"], en: { prompt: "What did you play on a rainy day?", questions: ["Where did you play?", "What sounds did you hear?"] } },
  { id: "cooking-together", category: "memory", art: "curry", prompt: "おうちで、なにか いっしょに つくった？", questions: ["なにを いれた？", "どんな あじだった？"], en: { prompt: "What did you help cook at home?", questions: ["What did you put in it?", "How did it taste?"] } },
  { id: "helping-at-home", category: "memory", art: "broom", prompt: "おうちで、どんな おてつだいを した？", questions: ["まず、なにを した？", "おわった とき、どう おもった？"], en: { prompt: "How did you help at home?", questions: ["What did you do first?", "How did you feel when you finished?"] } },
  { id: "favorite-toy", category: "favorite", art: "teddy", prompt: "よく あそぶ おもちゃは なに？", questions: ["どんな かたち？", "それで どうやって あそぶ？"], en: { prompt: "Which toy do you play with a lot?", questions: ["What does it look like?", "How do you play with it?"] } },
  { id: "favorite-song", category: "favorite", art: "piano", prompt: "すきな うたは なに？", questions: ["どこで きいた？", "だれと うたいたい？"], en: { prompt: "What's a song you like?", questions: ["Where did you hear it?", "Who would you sing it with?"] } },
  { id: "favorite-clothes", category: "favorite", art: "hat", prompt: "すきな ふくや ぼうしは なに？", questions: ["どんな いろ？", "どこに きて いきたい？"], en: { prompt: "What clothes or hat do you like best?", questions: ["What color is it?", "Where would you wear it?"] } },
  { id: "favorite-vehicle", category: "favorite", art: "firetruck", prompt: "すきな のりものは なに？", questions: ["どこが すき？", "どこで みた ことが ある？"], en: { prompt: "What's your favorite vehicle?", questions: ["What do you like about it?", "Where have you seen it?"] } },
  { id: "underwater-trip", category: "imagine", art: "submarine", prompt: "うみの なかを みられたら、なにを みたい？", questions: ["どんな いろだと おもう？", "だれと いっしょに みたい？"], en: { prompt: "What would you look for under the sea?", questions: ["What color might it be?", "Who would you go with?"] } },
  { id: "castle-guest", category: "imagine", art: "castle", prompt: "おしろに よばれたら、なにを したい？", questions: ["さいしょに どこを みる？", "だれに あいたい？"], en: { prompt: "What would you do if you visited a castle?", questions: ["What would you look at first?", "Who would you like to meet?"] } },
  { id: "letter-to-someone", category: "imagine", art: "letter", prompt: "だれかに てがみを かくなら、だれに おくる？", questions: ["なにを つたえたい？", "どんな えを かく？"], en: { prompt: "If you wrote a letter, who would get it?", questions: ["What would you tell them?", "What picture would you draw?"] } },
  { id: "treehouse", category: "imagine", art: "tree", prompt: "きの うえに いえを つくったら、なにを する？", questions: ["どうやって のぼる？", "なにを もって いく？"], en: { prompt: "What would you do in a treehouse?", questions: ["How would you climb up?", "What would you take with you?"] } },

  { id: "summer", category: "memory", art: "sea", prompt: "なつやすみ、なにを して あそんだ？", questions: ["だれと あそんだ？", "なにが いちばん たのしかった？"], en: { prompt: "What did you do for fun over summer break?", questions: ["Who did you play with?", "What was the most fun?"] } },
  { id: "outing", category: "memory", art: "backpack", prompt: "さいきん おでかけしたのは、どこ？", questions: ["そこで なにを した？", "また いったら、なにを したい？"], en: { prompt: "Where did you go recently?", questions: ["What did you do there?", "What would you do if you went back?"] } },
  { id: "laugh", category: "memory", art: "bubbles", prompt: "さいきん、なにが おもしろくて わらった？", questions: ["だれと いっしょに いた？", "そのあと、どう なった？"], en: { prompt: "What made you laugh recently?", questions: ["Who were you with?", "What happened next?"] } },
  { id: "making", category: "memory", art: "scissors", prompt: "このまえ、なにを つくった？", questions: ["かみや ねんど、なにを つかった？", "つくった ものを、だれに みせたい？"], en: { prompt: "What did you make the other day?", questions: ["What did you use? Paper? Clay?", "Who would you like to show it to?"] } },
  { id: "trying", category: "memory", art: "bicycle", prompt: "このまえ、なにを れんしゅうした？", questions: ["どこで れんしゅうした？", "どこが むずかしかった？"], en: { prompt: "What did you practice the other day?", questions: ["Where did you practice?", "What was hard about it?"] } },
  { id: "gift", category: "memory", art: "present", prompt: "さいきん、だれかを よろこばせた？", questions: ["だれに、なにを した？", "こんどは、なにを してあげたい？"], en: { prompt: "Did you make someone happy recently?", questions: ["Who was it, and what did you do?", "What would you like to do for them next time?"] } },

  { id: "food", category: "favorite", art: "onigiri", prompt: "いちばん すきな たべものは？", questions: ["どんな あじが する？", "だれと いっしょに たべたい？"], en: { prompt: "What's your favorite food?", questions: ["What does it taste like?", "Who would you like to eat it with?"] } },
  { id: "family-food", category: "favorite", art: "bento", prompt: "おうちの ひとが すきな たべものは？", questions: ["おとうさんや おかあさん、だれの こと？", "いっしょに たべるなら、どこで たべたい？"], en: { prompt: "What food does someone in your family like?", questions: ["Who are you thinking of? Mom? Dad? Someone else?", "Where would you like to eat it together?"] } },
  { id: "animal", category: "favorite", art: "dog", prompt: "すきな どうぶつは なに？", questions: ["その どうぶつは、どこが すき？", "どんな こえで なくかな？"], en: { prompt: "What animal do you like?", questions: ["What do you like about it?", "What sound does it make?"] } },
  { id: "play", category: "favorite", art: "ball", prompt: "おそとで どんな あそびを するのが すき？", questions: ["ふだんは だれと あそぶ？", "いちばん たのしいのは、どんな とき？"], en: { prompt: "What do you like to play outside?", questions: ["Who do you usually play with?", "When is it the most fun?"] } },
  { id: "story", category: "favorite", art: "book", prompt: "なんども よみたい えほんは ある？", questions: ["だれが でてくる えほん？", "どの ページが すき？"], en: { prompt: "Is there a picture book you want to read again and again?", questions: ["Who's in the story?", "Which page do you like best?"] } },
  { id: "place", category: "favorite", art: "park", prompt: "こうえんで、なにを するのが すき？", questions: ["こうえんに なにが ある？", "さいしょに どこへ いく？"], en: { prompt: "What do you like to do at the park?", questions: ["What's at the park?", "Where do you go first?"] } },

  { id: "rocket", category: "imagine", art: "rocket", prompt: "つきに いけたら、なにを したい？", questions: ["だれと いきたい？", "なにを もって いく？"], en: { prompt: "What would you do if you could go to the moon?", questions: ["Who would you go with?", "What would you bring?"] } },
  { id: "shop", category: "imagine", art: "cake", prompt: "ケーキやさんなら、なにを つくる？", questions: ["どんな くだものを のせる？", "だれに たべて ほしい？"], en: { prompt: "If you had a cake shop, what would you make?", questions: ["What fruit would you put on top?", "Who would you like to try it?"] } },
  { id: "magic", category: "imagine", art: "fairy", prompt: "まほうで、なにを だしたい？", questions: ["どんな いろや かたち？", "だれに みせたい？"], en: { prompt: "What would you make appear with magic?", questions: ["What color and shape would it be?", "Who would you show it to?"] } },
  { id: "island", category: "imagine", art: "island", prompt: "じぶんの しまに、なにを つくりたい？", questions: ["しまの どこに つくる？", "だれを しまに よびたい？"], en: { prompt: "What would you build on your own island?", questions: ["Where on the island would you build it?", "Who would you invite to your island?"] } },
  { id: "talk", category: "imagine", art: "dolphin", prompt: "イルカと はなせたら、なにを きく？", questions: ["イルカは なんて こたえるかな？", "イルカと なにを してみたい？"], en: { prompt: "If you could talk to a dolphin, what would you ask?", questions: ["What do you think it would say?", "What would you like to do with it?"] } },
  { id: "house", category: "imagine", art: "house", prompt: "じぶんだけの へやに、なにを おきたい？", questions: ["かべは なにいろに する？", "そこで なにを して あそぶ？"], en: { prompt: "What would you put in a room of your own?", questions: ["What color would you make the walls?", "What would you play there?"] } },
];

// 512px sprites: [left, top, right, bottom, optical x, optical y].
// Bounds use visible alpha (at least 112); focal points blend 65% bounds midpoint
// with 35% alpha-weighted center. Keep the same reference through either UI state.
const PRESENTATION_ART_FIT = {
  train: [54, 146, 458, 366, 250, 257],
  umbrella: [67, 55, 444, 457, 257, 242],
  curry: [53, 115, 458, 397, 256, 256],
  broom: [109, 54, 403, 458, 259, 272],
  teddy: [104, 54, 408, 458, 257, 256],
  piano: [65, 54, 446, 458, 259, 258],
  hat: [53, 130, 458, 381, 256, 261],
  firetruck: [66, 112, 447, 408, 258, 260],
  submarine: [54, 85, 458, 426, 251, 270],
  castle: [96, 53, 416, 458, 256, 266],
  letter: [53, 83, 459, 428, 255, 260],
  tree: [84, 54, 427, 458, 256, 253],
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

  function bilingualText(element, ja, en) {
    const primary = document.createElement("span");
    primary.className = "presentationJa";
    primary.textContent = ja;
    const secondary = document.createElement("span");
    secondary.className = "presentationEn";
    secondary.lang = "en";
    secondary.textContent = en;
    element.replaceChildren(primary, secondary);
  }

  function clearLoading() {
    bilingualText(start, "はじめる", "Start");
    bilingualText(restart, "もういちど はじめる", "Play again");
    bilingualText(next, "つぎの おだい", "Next prompt");
    start.removeAttribute("aria-disabled");
    restart.removeAttribute("aria-disabled");
    next.removeAttribute("aria-disabled");
  }

  function hideQuestions() {
    bilingualText(showQuestions, "しつもんを みる", "Show questions");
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
    if (exhausted && activeCategory === "all") {
      bilingualText(get("FinishedNote"), "ぜんぶの おだいを、もういちど あそべるよ。",
        "You can play all the prompts again.");
    } else if (exhausted) {
      bilingualText(get("FinishedNote"), "この しゅるいを もういちど あそぶか、べつの しゅるいを えらべるよ。",
        "Play this category again, or pick another one.");
    }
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
      if (token === generation) bilingualText(action, "よみこみちゅう", "Loading…");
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
    bilingualText(title, card.prompt, card.en.prompt);
    showArt(card.art, image);
    list.replaceChildren(...card.questions.map((question, i) => {
      const item = document.createElement("li");
      bilingualText(item, question, card.en.questions[i]);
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
    if (reveal) bilingualText(showQuestions, "しつもんを とじる", "Hide questions");
    else bilingualText(showQuestions, "しつもんを みる", "Show questions");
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
