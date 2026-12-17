// Game picker plus the games. Each game owns one <section id="game-...">.

const $ = (id) => document.getElementById(id);

function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Card text may hold \u200b where a long word is allowed to wrap.
function plainJp(segments) {
  return segments.map(([text]) => text).join("").replace(/\u200b/g, "");
}

// Kana sentences have no spaces, so mark the natural places to wrap: after を and
// punctuation, after a quoting と, and before a katakana word or an opening quote.
// Everywhere else the text is kept together by CSS (word-break: keep-all).
function phrased(text) {
  return text
    .replace(/([」！？〜]と)(?=[ぁ-んァ-ヴ])/g, "$1\u200b")
    .replace(/([を、。！？…」〜]+)(?=[^と)）\u200b])/g, "$1\u200b")
    .replace(/([ぁ-ん])(?=[ァ-ヴ「(（])/g, "$1\u200b");
}

function rubyHtml(segments) {
  return segments
    .map(([text, furi]) => furi ? `<ruby>${text}<rt>${furi}</rt></ruby>` : text)
    .join("");
}

function replay(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth; // Retrigger the animation
  el.classList.add(cls);
}

// A deck that deals every item once before reshuffling. A reshuffle never
// repeats the previous item or anything in `avoid` (the hand being dealt).
function makeDeck(items) {
  let pile = [], last = null;
  return (avoid = []) => {
    if (pile.length === 0) pile = shuffled(items);
    let i = pile.length - 1;
    while (i > 0 && (pile[i] === last || avoid.includes(pile[i]))) i--;
    last = pile.splice(i, 1)[0];
    return last;
  };
}

// ==================== Gesture game ====================
(function gestureGame() {
  const card = $("gCard"), badge = $("gBadge"), img = $("gImg");
  const jpEl = $("gJp"), enEl = $("gEn"), tip = $("gTip");
  const hintTxt = $("gHintText"), hintBtn = $("gHintBtn");
  const countEl = $("gCount"), filters = $("gFilters");
  const intro = $("gIntro"), drawButton = $("gDraw"), resetButton = $("gReset");

  let filter = "all";
  let deck = [];
  let current = null;

  const activeCards = () => filter === "all" ? CARDS : CARDS.filter(c => c.cat === filter);

  function updateCount() {
    const total = activeCards().length;
    countEl.textContent = `${total - deck.length}/${total}`;
  }

  img.addEventListener("load", () => { img.style.display = "block"; });

  function draw() {
    if (deck.length === 0) {
      deck = shuffled(activeCards());
      // Do not open the new round with the card just shown.
      if (deck.length > 1 && deck[deck.length - 1] === current) deck.unshift(deck.pop());
    }
    current = deck.pop();

    intro.hidden = true;
    countEl.hidden = false;
    resetButton.hidden = false;
    drawButton.textContent = "カードをひく！";
    badge.hidden = false;
    badge.textContent = current.cat;
    badge.dataset.cat = current.cat;
    jpEl.innerHTML = rubyHtml(current.jp);
    jpEl.style.setProperty("--len", plainJp(current.jp).length);
    enEl.textContent = current.en;
    hintTxt.textContent = "";
    hintBtn.hidden = !current.hint;
    tip.textContent = "";
    updateCount();
    img.style.display = "none";
    img.alt = plainJp(current.jp);
    img.src = `images/${current.id}.png`;
    replay(card, "pop");
  }

  function reset() {
    deck = [];
    current = null;
    intro.hidden = false;
    countEl.hidden = true;
    countEl.textContent = "";
    resetButton.hidden = true;
    drawButton.textContent = "はじめる";
    badge.hidden = true;
    img.style.display = "none";
    img.alt = "";
    img.src = "images/jump.png"; // Decorative cover; it does not draw or count a card.
    if (img.complete && img.naturalWidth) img.style.display = "block";
    jpEl.innerHTML = "ジェスチャーで<br>あそぼう！";
    jpEl.style.setProperty("--len", 7);
    enEl.textContent = "";
    hintTxt.textContent = "";
    hintBtn.hidden = true;
    tip.textContent = phrased("カードの まねを してみよう。");
    replay(card, "pop");
  }

  filters.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn || btn.dataset.cat === filter) return;
    filter = btn.dataset.cat;
    filters.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
    reset(); // Changing category rebuilds the deck
  });

  hintBtn.addEventListener("click", () => {
    hintTxt.textContent = phrased(current.hint);
    hintBtn.hidden = true;
  });

  drawButton.addEventListener("click", draw);
  resetButton.addEventListener("click", () => {
    const moveFocus = document.activeElement === resetButton;
    reset();
    if (moveFocus) drawButton.focus();
  });

  reset();
})();

// ==================== Story-making game ====================
(function storyGame() {
  const grid = $("sGrid"), counts = $("sCounts"), imageStatus = $("sImageStatus");
  const intro = $("sIntro"), drawButton = $("sDraw"), resetButton = $("sReset");
  const deal = makeDeck(STORY_CARDS);
  const covers = ["tiger", "apple", "rocket", "icecream", "pencil"];
  let n = 3;

  function clearHand() {
    grid.dataset.n = n;
    grid.replaceChildren();
    imageStatus.textContent = "";
  }

  function makeStoryTile(index) {
    const tile = document.createElement("li");
    const badge = document.createElement("span");
    badge.className = "storyStep";
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = String(index + 1);
    tile.append(badge);
    return tile;
  }

  function showBacks() {
    clearHand();
    intro.hidden = false;
    resetButton.hidden = true;
    drawButton.textContent = "はじめる";
    for (let i = 0; i < n; i++) {
      const el = makeStoryTile(i);
      el.className = "card storyCard back";
      const cover = document.createElement("img");
      cover.className = "storyCover";
      cover.alt = "";
      cover.src = `images/story/${covers[i]}.png`;
      cover.addEventListener("error", () => cover.remove(), { once: true });
      el.append(cover);
      grid.appendChild(el);
    }
  }

  function draw() {
    clearHand();
    intro.hidden = true;
    resetButton.hidden = false;
    drawButton.textContent = "カードをひく！";
    const hand = [];
    for (let i = 0; i < n; i++) {
      const c = deal(hand);
      hand.push(c);
      const el = makeStoryTile(i);
      el.className = "card storyCard pop";
      el.dataset.cat = c.cat;
      el.style.animationDelay = `${i * 0.12}s`;

      const art = document.createElement("div");
      art.className = "art";
      art.setAttribute("aria-busy", "true");
      const img = new Image();
      img.alt = plainJp(c.jp);
      function settleArt() {
        if (!grid.contains(art)) return false; // The card was cleared by a later draw or reset.
        art.removeAttribute("aria-busy");
        return true;
      }
      img.onload = () => {
        if (settleArt()) art.replaceChildren(img);
      };
      img.onerror = () => {
        if (settleArt() && !imageStatus.textContent) {
          imageStatus.textContent = "えが ひらけませんでした。ページを よみこみなおしてね。";
        }
      };
      img.src = c.art ? `images/${c.art}.png` : `images/story/${c.id}.png`;

      const jp = document.createElement("div");
      jp.className = "jp";
      jp.innerHTML = rubyHtml(c.jp);
      const en = document.createElement("div");
      en.className = "en";
      en.textContent = c.en;

      el.append(art, jp, en);
      grid.appendChild(el);
    }
  }

  counts.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    n = Number(btn.dataset.n);
    counts.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
    showBacks();
  });

  drawButton.addEventListener("click", draw);
  resetButton.addEventListener("click", () => {
    const moveFocus = document.activeElement === resetButton;
    showBacks();
    if (moveFocus) drawButton.focus();
  });
  showBacks();
})();

// ==================== Shared by the two quiz games ====================
const QUIZ_LENGTH = 10;

function renderScoreStars(row, total, points) {
  const svg = "http://www.w3.org/2000/svg";
  const stars = Array.from({ length: total }, (_, i) => {
    const star = document.createElementNS(svg, "svg");
    star.setAttribute("viewBox", "0 0 24 24");
    star.classList.toggle("earned", i < points);
    const shape = document.createElementNS(svg, "path");
    shape.setAttribute("d", "M12 2.6 14.8 8.6 21.5 9.5 16.6 14 17.9 20.6 12 17.4 6.1 20.6 7.4 14 2.5 9.5 9.2 8.6Z");
    star.append(shape);
    return star;
  });
  row.replaceChildren(...stars);
}


function makeQuizRound({ prefix, card, answers, ask, clearQuestion, prepareRound, questionCount, next = null }) {
  const count = $(prefix + "Count");
  const result = $(prefix + "Result"), summary = $(prefix + "ResultScore");
  const reset = $(prefix + "Reset"), status = $(prefix + "Status");
  const begin = $(prefix + "Start"), intro = $(prefix + "Intro");
  const question = card.querySelectorAll("[data-quiz-question]");
  let score = 0, total = 0, answered = null, length = QUIZ_LENGTH;
  const showCount = () => { count.textContent = `${score} / ${total}`; };
  function advanceRound() {
    if (total < length) {
      const previous = answered;
      answered = null;
      return ask(previous);
    }
    const moveFocus = focusStillOnAnswer(answered);
    card.classList.add("quizFinished");
    answers.hidden = true;
    result.hidden = false;
    summary.textContent = `${length}もん ちゅう ${score}もん せいかい！`;
    renderScoreStars($(prefix + "ResultStars"), length, score);
    reset.textContent = "もういちど";
    if (moveFocus) result.focus();
    else status.textContent = summary.textContent;
  }
  const advance = makeAdvance(advanceRound);

  next?.addEventListener("click", () => {
    if (next.closest("[hidden]")) return;
    answered = document.activeElement === next ? next : null;
    next.hidden = true;
    advanceRound();
  });

  function start(moveFocus) {
    advance.cancel();
    if (next) next.hidden = true;
    begin.hidden = true;
    intro.hidden = true;
    count.hidden = false;
    reset.hidden = false;
    question.forEach(el => { el.hidden = false; });
    score = total = 0;
    showCount();
    result.hidden = true;
    answers.hidden = false;
    card.classList.remove("quizFinished");
    reset.textContent = "リセット";
    answered = null;
    prepareRound?.();
    length = questionCount ? questionCount() : QUIZ_LENGTH;
    ask(null);
    if (moveFocus) answers.querySelector("button").focus();
  }

  function showIntro(moveFocus) {
    advance.cancel();
    if (next) next.hidden = true;
    score = total = 0;
    answered = null;
    clearQuestion();
    count.hidden = true;
    count.textContent = "";
    answers.hidden = true;
    question.forEach(el => { el.hidden = true; });
    result.hidden = true;
    summary.textContent = "";
    card.classList.remove("quizFinished");
    reset.hidden = true;
    intro.hidden = false;
    begin.hidden = false;
    if (moveFocus) begin.focus();
  }

  begin.addEventListener("click", () => start(document.activeElement === begin));
  reset.addEventListener("click", () => {
    const moveFocus = document.activeElement === reset;
    if (result.hidden) showIntro(moveFocus);
    else start(moveFocus); // The same control reads もういちど on the result screen.
  });
  return {
    answer(button, correct, manual = false) {
      answered = document.activeElement === button ? button : null;
      total++;
      if (correct) score++;
      showCount();
      if (manual && next) {
        next.hidden = false;
        if (answered) next.focus({ preventScroll: true });
      } else {
        advance.after(correct);
      }
    },
  };
}

// Show short feedback text and announce the result; null clears both.
function showMark(el, status, correct, detail = "") {
  const label = correct === null ? "" : correct ? "せいかい" : "おしい";
  el.textContent = label;
  el.classList.toggle("isCorrect", correct === true);
  el.classList.toggle("isIncorrect", correct === false);
  status.textContent = correct === null ? "" : label + "。" + detail;
  if (correct !== null) replay(el, "pop");
}

// After an answer the next question comes up by itself: sooner when it was right,
// later when it was wrong so there is time to look at the correct answer.
const ADVANCE_MS = { right: 650, wrong: 1000 };

function makeAdvance(ask, delays = ADVANCE_MS) {
  let timer = null;
  return {
    after(correct) { timer = setTimeout(ask, correct ? delays.right : delays.wrong); },
    cancel() { clearTimeout(timer); },
  };
}

// A keyboard player who answered should find focus on the answers again at the next
// question, unless they have since moved it somewhere else. `answered` is the button
// they answered with while it had focus, if any.
function focusStillOnAnswer(answered) {
  const now = document.activeElement;
  return !!answered && (now === answered || now === document.body);
}

// ==================== Left or right game ====================
// The normal flag game stays the default. Hard mode uses wristband poses.
(function leftRightGame() {
  const card = $("lCard"), figBox = $("lFig"), mark = $("lMark");
  const jpEl = $("lJp"), enEl = $("lEn"), answers = $("lAnswers");
  const levels = $("lLevels");
  const cue = $("lHardQuestion");
  const cover = $("lIntro").querySelector("img"), title = $("lIntro").querySelector("h2");
  const canHard = Boolean(levels && cue && cover && title &&
    typeof leftRightHardRound === "function" && typeof hardWristFigure === "function" &&
    typeof hardWristImage === "function" && typeof LEFT_RIGHT_HANDSTANDS !== "undefined");
  const normalCover = cover?.getAttribute("src");
  const buttons = [...answers.querySelectorAll("button")];
  const dealChar = makeDeck(CHARACTERS);
  const flagPoses = POSES.filter(p => p.base === "flag");
  const ANSWER = {
    left:  { jp: [["左手","ひだりて"]], en: "Left hand" },
    right: { jp: [["右手","みぎて"]],   en: "Right hand" },
  };
  const status = $("lStatus");
  let pose = null, level = "normal", hardDeck = [];

  if (canHard) levels.hidden = false;
  if (canHard) levels.addEventListener("click", event => {
    const choice = event.target.closest("button[data-level]");
    if (levels.hidden || !choice) return;
    level = choice.dataset.level;
    levels.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", button === choice));
    const hard = level === "hard";
    cover.src = hard ? hardWristImage(LEFT_RIGHT_HANDSTANDS[0]) : normalCover;
    title.replaceChildren(hard ? "みどりの わを つけた ては" : "はたを もつ ては",
                          document.createElement("br"), "みぎ？ ひだり？");
  });

  function ask(answered) {
    if (level === "hard") {
      pose = hardDeck.pop();
      figBox.replaceChildren(hardWristFigure(pose));
    } else {
      pose = flagPoses[Math.floor(Math.random() * flagPoses.length)];
      figBox.replaceChildren(flagFigureEl(dealChar(), pose, Math.random() < 0.5));
    }
    if (cue) cue.hidden = level !== "hard";
    showMark(mark, status, null);
    jpEl.innerHTML = "";
    enEl.textContent = "";
    buttons.forEach(b => { b.disabled = false; b.classList.remove("right", "wrong"); });
    if (focusStillOnAnswer(answered)) answered.focus();
    replay(card, "pop");
  }

  answers.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!pose || !btn || btn.disabled) return;
    const correct = btn.dataset.side === pose.side;
    round.answer(btn, correct);
    if (cue) cue.hidden = true;
    buttons.forEach(b => {
      b.disabled = true;
      if (b.dataset.side === pose.side) b.classList.add("right");
      else if (b === btn) b.classList.add("wrong");
    });
    showMark(mark, status, correct, `こたえは${pose.side === "right" ? "みぎて" : "ひだりて"}。`);
    jpEl.innerHTML = rubyHtml(ANSWER[pose.side].jp);
    enEl.textContent = ANSWER[pose.side].en;
  });

  const round = makeQuizRound({
    prefix: "l", card, answers, ask,
    prepareRound() {
      if (levels) levels.hidden = true;
      hardDeck = level === "hard" ? leftRightHardRound() : [];
    },
    clearQuestion() {
      pose = null;
      hardDeck = [];
      if (levels) levels.hidden = !canHard;
      if (cue) cue.hidden = true;
      figBox.replaceChildren();
      showMark(mark, status, null);
      jpEl.textContent = enEl.textContent = "";
      buttons.forEach(b => { b.disabled = true; b.classList.remove("right", "wrong"); });
    },
  });
})();

// ==================== Mirror game ====================
// The character stands facing the mirror, so we see their back and the mirror
// shows their front. A raised limb stays on the same side of the picture.
(function mirrorGame() {
  const card = $("mCard"), scene = $("mScene"), figBox = $("mFig"), mirror = $("mMirror"), mark = $("mMark");
  const options = $("mOptions");
  const dealChar = makeDeck(CHARACTERS);
  const dealPose = makeDeck(POSES);
  const status = $("mStatus");
  let ch = null, answer = null, facings = [], positions = [];
  let singleHandOnRight = false, mixedSingleHandOnRight = false;
  const profileMode = $("mProfileMode");
  const profileNext = $("mProfileNext");
  const profileToggle = profileMode?.querySelector("input");
  const profileVariants = Object.freeze(["A", "B", "C", "D"]);
  const profileReflection = Object.freeze({ A: "B", B: "A", C: "D", D: "C" });
  // One complete, verified pair per character and pose. C/D are exact
  // horizontal flips, not separate assets. Never add incomplete pairs here.
  const profileCatalog = Object.freeze([
    {
      id: "kid_m_ea-hand",
      near: "images/people/hard/mirror-profile-a-near.webp",
      far: "images/people/hard/mirror-profile-b-far.webp",
      nearDescription: "てまえの うでを あげている。",
      farDescription: "おくの うでを あげている。",
    },
    {
      id: "kid_f_ea-hand",
      near: "images/people/hard/mirror-profile-girl-a-near.webp",
      far: "images/people/hard/mirror-profile-girl-b-far.webp",
      nearDescription: "てまえの うでを あげている。",
      farDescription: "おくの うでを あげている。",
    },
    {
      id: "adult_f_af-hand",
      near: "images/people/hard/mirror-profile-adult-a-near.webp",
      far: "images/people/hard/mirror-profile-adult-b-far.webp",
      nearDescription: "てまえの うでを あげている。",
      farDescription: "おくの うでを あげている。",
    },
  ]);
  const profileIntro = $("mProfileIntro"), normalIntro = $("mNormalIntro");
  let profileReady = false, profileDeck = [], mixedViews = null, profileAnswer = null, activeProfile = null;

  function syncProfileIntro() {
    if (!profileIntro || !normalIntro) return;
    const chosen = profileAvailable && profileToggle.checked;
    profileIntro.hidden = !chosen;
    normalIntro.hidden = chosen;
  }

  // Only load profile art after opting in. Keep the normal game available
  // on a slow connection or when a cached deployment is missing an asset.
  const profileStart = $("mStart");
  let profileAvailable = Boolean(profileToggle && profileNext &&
    getComputedStyle(profileMode).getPropertyValue("--mirror-profile-mode").trim() === "1");
  let profileLoading = false;
  const profileStartLabel = profileStart.textContent;
  function showProfileLoading(loading) {
    profileStart.disabled = loading;
    profileStart.textContent = loading ? "よみこみちゅう" : profileStartLabel;
  }
  if (profileAvailable) {
    profileMode.hidden = false;
    profileToggle.addEventListener("change", () => {
      syncProfileIntro();
      if (!profileToggle.checked || profileReady) {
        showProfileLoading(false);
        return;
      }
      showProfileLoading(true);
      if (profileLoading) return;
      profileLoading = true;
      const assets = new Set(profileCatalog.flatMap(set => [set.near, set.far]));
      Promise.all([...assets].map(src => new Promise(resolve => {
        const img = new Image();
        img.onload = () => resolve(img.naturalWidth === 400 && img.naturalHeight === 520);
        img.onerror = () => resolve(false);
        img.src = src;
      }))).then(results => {
        profileLoading = false;
        profileReady = results.every(Boolean);
        showProfileLoading(false);
        if (!profileReady) {
          const moveFocus = document.activeElement === profileToggle;
          profileAvailable = false;
          profileToggle.checked = false;
          profileMode.hidden = true;
          syncProfileIntro();
          if (moveFocus && !profileStart.hidden) profileStart.focus();
        }
      });
    });
  }

  function profileFigure(variant, description) {
    const img = document.createElement("img");
    const near = variant === "A" || variant === "C";
    img.className = "mirrorProfileArt";
    img.classList.toggle("isFlipped", variant === "C" || variant === "D");
    img.src = activeProfile[near ? "near" : "far"];
    img.dataset.profileSet = activeProfile.id;
    img.alt = description;
    return img;
  }

  function profileDescription(variant) {
    const left = variant === "C" || variant === "D";
    const near = variant === "A" || variant === "C";
    return (left ? "ひだりむき。" : "みぎむき。") + (near ? activeProfile.nearDescription : activeProfile.farDescription);
  }

  function askProfile(answered) {
    const { set, variant } = profileDeck.pop();
    activeProfile = set;
    profileAnswer = profileReflection[variant];
    answer = null;
    // Each question shuffles all slots independently. An already-used slot
    // tells the player nothing about the last question’s correct position.
    const choices = shuffled(profileVariants.slice());
    scene.classList.remove("isRevealed");
    scene.classList.add("isProfile");
    scene.dataset.questionView = "side";
    options.style.removeProperty("--option-fit-width");
    figBox.replaceChildren(profileFigure(variant, profileDescription(variant)));
    mirror.replaceChildren();
    showMark(mark, status, null);
    const refocus = focusStillOnAnswer(answered);
    options.replaceChildren(...choices.map((choice, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option";
      btn.dataset.choice = choice;
      btn.setAttribute("aria-label", `${i + 1}ばん。${profileDescription(choice)}`);
      btn.append(profileFigure(choice, ""));
      return btn;
    }));
    if (refocus) options.firstElementChild.focus();
    replay(card, "pop");
  }

  function prepareRound() {
    if (profileMode) profileMode.hidden = true;
    if (profileReady && profileToggle.checked) {
      // Make every existing ordinary pose/person and every side question
      // eligible without consuming the default round's separate dealers.
      const ordinary = CHARACTERS.flatMap(person => POSES.map(pose => ({ person, pose })));
      const sampleFacing = view => shuffled(ordinary.slice()).slice(0, 4)
        .map(item => ({ ...item, view }));
      const sidePool = profileCatalog.flatMap(set => profileVariants.map(variant => ({ set, variant })));
      profileDeck = shuffled(sidePool).slice(0, 4);
      mixedSingleHandOnRight = false;
      mixedViews = shuffled([
        ...sampleFacing("front"),
        ...sampleFacing("back"),
        ...profileDeck.map(() => ({ view: "side" })),
      ]);
      return;
    }
    mixedViews = null;
    profileDeck = [];
    facings = shuffled([true, true, true, true, true, false, false, false, false, false]);
    const bonus = shuffled([0, 1, 2, 3]).slice(0, 2);
    positions = shuffled([0, 1, 2, 3, 0, 1, 2, 3, ...bonus]);
  }

  function ask(answered) {
    const mixedQuestion = mixedViews ? mixedViews.pop() : null;
    if (mixedQuestion?.view === "side") return askProfile(answered);
    profileAnswer = activeProfile = null;
    scene.classList.remove("isProfile");
    ch = mixedQuestion ? mixedQuestion.person : dealChar();
    const pose = mixedQuestion ? mixedQuestion.pose : dealPose();
    const back = mixedQuestion ? mixedQuestion.view === "back" : facings.pop();
    scene.dataset.questionView = back ? "back" : "front";
    const question = mirrorChoices(pose, back, mixedQuestion ? mixedSingleHandOnRight : singleHandOnRight);
    if (pose.symmetric) {
      if (mixedQuestion) mixedSingleHandOnRight = !mixedSingleHandOnRight;
      else singleHandOnRight = !singleHandOnRight;
    }
    answer = question.answer;
    const key = mirrorChoiceKey(answer);
    const picks = shuffled(question.choices.filter(choice => mirrorChoiceKey(choice) !== key));
    const slot = mixedViews ? Math.floor(Math.random() * 4) : positions.pop();
    picks.splice(slot, 0, answer);
    options.style.setProperty("--option-fit-width", mirrorOptionFitWidth(ch, picks));

    scene.classList.remove("isRevealed");
    figBox.replaceChildren(anchoredMirrorFigure(ch, pose, back));
    mirror.replaceChildren();
    showMark(mark, status, null);
    const refocus = focusStillOnAnswer(answered); // Checked before the old buttons go
    options.replaceChildren(...picks.map((choice, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option";
      btn.dataset.choice = mirrorChoiceKey(choice);
      const number = document.createElement("span");
      number.className = "srOnly";
      number.textContent = `${index + 1}ばん。`;
      btn.append(number, mirrorOptionFigure(ch, choice));
      return btn;
    }));
    if (refocus) options.firstElementChild.focus();
    replay(card, "pop");
  }

  options.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if ((!answer && !profileAnswer) || !btn || btn.disabled) return;
    const key = profileAnswer || mirrorChoiceKey(answer);
    const correct = btn.dataset.choice === key;
    round.answer(btn, correct, mixedViews !== null);
    options.querySelectorAll("button").forEach(b => {
      b.disabled = true;
      if (b.dataset.choice === key) b.classList.add("right");
      else if (b === btn) b.classList.add("wrong");
    });
    scene.classList.add("isRevealed");
    if (profileAnswer) {
      const detail = profileDescription(profileAnswer);
      mirror.replaceChildren(profileFigure(profileAnswer, detail));
      showMark(mark, status, correct, detail);
    } else {
      mirror.replaceChildren(anchoredMirrorFigure(ch, answer.pose, answer.back));
      showMark(mark, status, correct, describeFigure(answer.pose, answer.back));
    }
  });

  const round = makeQuizRound({
    prefix: "m", card, answers: options, ask, prepareRound, next: profileNext,
    questionCount: () => mixedViews ? mixedViews.length : QUIZ_LENGTH,
    clearQuestion() {
      ch = answer = profileAnswer = activeProfile = null;
      profileDeck = [];
      mixedViews = null;
      delete scene.dataset.questionView;
      options.style.removeProperty("--option-fit-width");
      if (profileMode) profileMode.hidden = !profileAvailable;
      syncProfileIntro();
      scene.classList.remove("isRevealed", "isProfile");
      figBox.replaceChildren();
      mirror.replaceChildren();
      options.replaceChildren();
      showMark(mark, status, null);
    },
  });
})();

// ==================== Game picker ====================
(function picker() {
  const picker = $("gamePicker");
  const home = $("gameHome");
  const tiles = new Map([...picker.querySelectorAll(".gameTile")].map(tile => [tile.dataset.game, tile]));
  let shown = null;
  let returning = false;

  function isPlainClick(event) {
    return !event.defaultPrevented && event.button === 0 &&
      !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  }

  function show(moveFocus) {
    const fragment = location.hash.slice(1);
    const id = tiles.has(fragment) ? fragment : "";
    const previous = shown;
    // Close an outgoing game's modal before moving focus to the destination.
    if (previous && previous !== id) $(`game-${previous}`).dispatchEvent(new Event("beforegamehide"));
    shown = id;

    tiles.forEach((_, game) => { $(`game-${game}`).hidden = game !== id; });
    picker.hidden = Boolean(id);
    home.hidden = !id;
    document.body.toggleAttribute("data-quiz-ui", id === "leftright" || id === "mirror");
    if (id) document.body.dataset.game = id;
    else delete document.body.dataset.game;
    document.querySelector('meta[name="theme-color"]').content =
      getComputedStyle(document.body).getPropertyValue("--paper").trim();
    document.title = id ? tiles.get(id).textContent.trim() : "あそびカード";

    if (moveFocus && previous !== id) {
      const target = id ? $(`game-${id}`) : tiles.get(previous);
      target.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  tiles.forEach((tile, id) => tile.addEventListener("click", event => {
    if (!isPlainClick(event) || shown !== "") return;
    event.preventDefault();
    // Only a tile opened from the chooser has a known safe entry to go back to.
    history.pushState({ asobiPickerGame: id }, "", tile.getAttribute("href"));
    show(true);
  }));

  home.addEventListener("click", event => {
    if (!isPlainClick(event) || !shown) return;
    event.preventDefault();
    if (returning) return;
    if (history.state?.asobiPickerGame === shown && location.hash === `#${shown}`) {
      returning = true;
      history.back();
    } else {
      // A deep link did not necessarily come from this app. Return in place.
      history.replaceState(null, "", location.pathname + location.search);
      show(true);
    }
  });

  function showFromHistory() {
    returning = false;
    show(true);
  }
  window.addEventListener("popstate", showFromHistory);
  window.addEventListener("hashchange", showFromHistory);
  show(false);
})();
