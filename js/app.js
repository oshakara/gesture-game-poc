// Game switcher plus the four games. Each game owns one <section id="game-...">.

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
    deck = shuffled(activeCards());
    current = null;
    badge.hidden = true;
    img.style.display = "none";
    jpEl.innerHTML = "ジェスチャーで<br>あそぼう！";
    jpEl.style.setProperty("--len", 7);
    enEl.textContent = "";
    hintTxt.textContent = "";
    hintBtn.hidden = true;
    tip.textContent = phrased("ボタンをおしてカードをひいてね");
    updateCount();
    replay(card, "pop");
  }

  filters.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn || btn.dataset.cat === filter) return;
    filter = btn.dataset.cat;
    filters.querySelectorAll("button").forEach(b => b.classList.toggle("active", b === btn));
    reset(); // Changing category rebuilds the deck
  });

  hintBtn.addEventListener("click", () => {
    hintTxt.textContent = phrased(current.hint);
    hintBtn.hidden = true;
  });

  $("gDraw").addEventListener("click", draw);
  $("gReset").addEventListener("click", reset);

  reset();
})();

// ==================== Story-making game ====================
(function storyGame() {
  const grid = $("sGrid"), counts = $("sCounts");
  const deal = makeDeck(STORY_CARDS);
  // Only reuse gesture art reviewed as a clear illustration of the story word.
  const sharedArt = new Set([
    "dog", "cat", "rabbit", "elephant", "frog", "turtle", "fish", "butterfly", "tree", "flower",
  ]);
  let n = 3;

  function showBacks() {
    grid.dataset.n = n;
    grid.innerHTML = "";
    for (let i = 0; i < n; i++) {
      const el = document.createElement("div");
      el.className = "card storyCard back";
      el.textContent = "？";
      grid.appendChild(el);
    }
  }

  function draw() {
    grid.dataset.n = n;
    grid.innerHTML = "";
    const hand = [];
    for (let i = 0; i < n; i++) {
      const c = deal(hand);
      hand.push(c);
      const el = document.createElement("div");
      el.className = "card storyCard pop";
      el.dataset.cat = c.cat;
      el.style.animationDelay = `${i * 0.12}s`;

      const art = document.createElement("div");
      art.className = "art";
      art.textContent = c.emoji; // Keep the placeholder unless an image loads.
      const img = new Image();
      img.alt = plainJp(c.jp);
      img.onload = () => art.replaceChildren(img);
      if (sharedArt.has(c.id)) {
        img.onerror = () => {
          img.onerror = null;
          img.src = `images/${c.id}.png`;
        };
      }
      img.src = `images/story/${c.id}.png`;

      const jp = document.createElement("div");
      jp.className = "jp";
      jp.innerHTML = rubyHtml(c.jp);
      jp.style.setProperty("--len", plainJp(c.jp).length);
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
    counts.querySelectorAll("button").forEach(b => b.classList.toggle("active", b === btn));
    showBacks();
  });

  $("sDraw").addEventListener("click", draw);
  $("sReset").addEventListener("click", showBacks);
  showBacks();
})();

// ==================== Shared by the two quiz games ====================
const QUIZ_LENGTH = 10;

function makeQuizRound(prefix, card, answers, ask, getAnswered, restart) {
  const count = $(prefix + "Count");
  const result = $(prefix + "Result"), summary = $(prefix + "ResultScore");
  const reset = $(prefix + "Reset"), status = $(prefix + "Status");
  let score = 0, total = 0;
  const showCount = () => { count.textContent = `⭐ ${score}/${total}`; };
  const advance = makeAdvance(() => {
    if (total < QUIZ_LENGTH) return ask();
    const moveFocus = focusStillOnAnswer(getAnswered());
    card.classList.add("quizFinished");
    answers.hidden = true;
    result.hidden = false;
    summary.textContent = `10もん ちゅう ${score}もん せいかい！`;
    reset.textContent = "もういちど";
    if (moveFocus) result.focus();
    else status.textContent = summary.textContent;
  });

  function start() {
    advance.cancel();
    score = total = 0;
    showCount();
    result.hidden = true;
    answers.hidden = false;
    card.classList.remove("quizFinished");
    reset.textContent = "リセット";
    restart();
    ask();
  }

  reset.addEventListener("click", start);
  start();
  return {
    answer(correct) {
      total++;
      if (correct) score++;
      showCount();
      advance.after(correct);
    },
  };
}

// Shows ⭕ or ❌ on the card and announces the result to screen readers; null clears both.
function showMark(el, status, correct, detail = "") {
  el.textContent = correct === null ? "" : correct ? "⭕" : "❌";
  status.textContent = correct === null ? "" : (correct ? "せいかい。" : "ざんねん。") + detail;
  if (correct !== null) replay(el, "pop");
}

// After an answer the next question comes up by itself: sooner when it was right,
// later when it was wrong so there is time to look at the correct answer.
const ADVANCE_MS = { right: 650, wrong: 1000 };

function makeAdvance(ask) {
  let timer = null;
  return {
    after(correct) { timer = setTimeout(ask, correct ? ADVANCE_MS.right : ADVANCE_MS.wrong); },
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
// The character is seen from the front or from behind, flag in one hand.
(function leftRightGame() {
  const card = $("lCard"), figBox = $("lFig"), mark = $("lMark");
  const jpEl = $("lJp"), enEl = $("lEn"), answers = $("lAnswers");
  const buttons = [...answers.querySelectorAll("button")];
  const dealChar = makeDeck(CHARACTERS);
  const flagPoses = POSES.filter(p => p.base === "flag");
  const ANSWER = {
    left:  { jp: [["左手","ひだりて"]], en: "Left hand" },
    right: { jp: [["右手","みぎて"]],   en: "Right hand" },
  };
  const status = $("lStatus");
  let pose = null, answered = null;

  function ask() {
    pose = flagPoses[Math.floor(Math.random() * flagPoses.length)];
    figBox.replaceChildren(figureEl(dealChar(), pose, Math.random() < 0.5));
    showMark(mark, status, null);
    jpEl.innerHTML = "";
    enEl.textContent = "";
    buttons.forEach(b => { b.disabled = false; b.classList.remove("right", "wrong"); });
    if (focusStillOnAnswer(answered)) answered.focus();
    answered = null;
    replay(card, "pop");
  }

  answers.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled) return;
    const correct = btn.dataset.side === pose.side;
    answered = document.activeElement === btn ? btn : null;
    buttons.forEach(b => {
      b.disabled = true;
      if (b.dataset.side === pose.side) b.classList.add("right");
      else if (b === btn) b.classList.add("wrong");
    });
    showMark(mark, status, correct, `こたえは${pose.side === "right" ? "みぎて" : "ひだりて"}。`);
    jpEl.innerHTML = rubyHtml(ANSWER[pose.side].jp);
    enEl.textContent = ANSWER[pose.side].en;
    round.answer(correct);
  });

  const round = makeQuizRound("l", card, answers, ask, () => answered, () => {
    answered = null;
  });
})();

// ==================== Mirror game ====================
// The character stands facing the mirror, so we see their back and the mirror
// shows their front. A raised limb stays on the same side of the picture.
(function mirrorGame() {
  const card = $("mCard"), figBox = $("mFig"), mirror = $("mMirror"), mark = $("mMark");
  const options = $("mOptions");
  const dealChar = makeDeck(CHARACTERS);
  const dealPose = makeDeck(POSES);
  const status = $("mStatus");
  let ch = null, answer = null, answered = null;

  function ask() {
    ch = dealChar();
    const pose = dealPose();
    // Front-view pictures put the character's right on the viewer's left, so the
    // reflection is the front view of the opposite-side pose.
    answer = mirrorPose(pose);

    // The reflection, the un-mirrored front view (the classic mistake), then other poses.
    const picks = [answer];
    if (!pose.symmetric) picks.push(pose);
    for (const p of shuffled(POSES)) {
      if (picks.length === 3) break;
      if (!picks.some(q => q.id === p.id)) picks.push(p);
    }

    figBox.replaceChildren(figureEl(ch, pose, true));
    mirror.innerHTML = `<span class="mirrorQ">？</span>`;
    showMark(mark, status, null);
    const refocus = focusStillOnAnswer(answered); // Checked before the old buttons go
    answered = null;
    options.innerHTML = "";
    shuffled(picks).forEach((p, i) => {
      const btn = document.createElement("button");
      btn.className = "option";
      btn.dataset.pose = p.id;
      const number = document.createElement("span");
      number.className = "srOnly";
      number.textContent = `${i + 1}番。`;
      btn.append(number, figureEl(ch, p, false));
      options.appendChild(btn);
    });
    if (refocus) options.firstElementChild.focus();
    replay(card, "pop");
  }

  options.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled) return;
    const correct = btn.dataset.pose === answer.id;
    answered = document.activeElement === btn ? btn : null;
    options.querySelectorAll("button").forEach(b => {
      b.disabled = true;
      if (b.dataset.pose === answer.id) b.classList.add("right");
      else if (b === btn) b.classList.add("wrong");
    });
    mirror.replaceChildren(figureEl(ch, answer, false));
    showMark(mark, status, correct);
    round.answer(correct);
  });

  const round = makeQuizRound("m", card, options, ask, () => answered, () => {
    answered = null;
  });
})();

// ==================== Game switcher ====================
(function switcher() {
  const select = $("gameSelect");
  const ids = [...select.options].map(o => o.value);

  function show(id) {
    if (!ids.includes(id)) id = ids[0];
    ids.forEach(g => { $(`game-${g}`).hidden = g !== id; });
    select.value = id;
    document.title = select.selectedOptions[0].textContent.replace(/^\S+\s/, "");
    if (location.hash.slice(1) !== id) history.replaceState(null, "", `#${id}`);
  }

  select.addEventListener("change", () => show(select.value));
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));
  show(location.hash.slice(1));
})();
