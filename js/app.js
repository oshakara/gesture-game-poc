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

function plainJp(segments) {
  return segments.map(([text]) => text).join("");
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

// A deck that deals every item once before reshuffling.
function makeDeck(items) {
  let pile = [];
  return () => {
    if (pile.length === 0) pile = shuffled(items);
    return pile.pop();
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
    if (deck.length === 0) deck = shuffled(activeCards());
    current = deck.pop();

    badge.hidden = false;
    badge.textContent = current.cat;
    badge.dataset.cat = current.cat;
    jpEl.innerHTML = rubyHtml(current.jp);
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
    enEl.textContent = "";
    hintTxt.textContent = "";
    hintBtn.hidden = true;
    tip.textContent = "ボタンをおしてカードをひいてね";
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
    hintTxt.textContent = current.hint;
    hintBtn.hidden = true;
  });

  $("gDraw").addEventListener("click", draw);
  $("gReset").addEventListener("click", reset);

  deck = shuffled(activeCards());
  updateCount();
})();

// ==================== Story-making game ====================
(function storyGame() {
  const grid = $("sGrid"), tip = $("sTip"), counts = $("sCounts");
  const deal = makeDeck(STORY_CARDS);
  let n = 3;

  const TIP_BEFORE = "カードを ひいて、でてきた えを ぜんぶ つかって おはなしを つくろう";
  const TIP_AFTER  = "えを ぜんぶ つかって おはなしを つくってね。きいている みんなが しんぱんだよ！";

  function showBacks() {
    grid.dataset.n = n;
    grid.innerHTML = "";
    for (let i = 0; i < n; i++) {
      const el = document.createElement("div");
      el.className = "card storyCard back";
      el.textContent = "？";
      grid.appendChild(el);
    }
    tip.textContent = TIP_BEFORE;
  }

  function draw() {
    grid.dataset.n = n;
    grid.innerHTML = "";
    for (let i = 0; i < n; i++) {
      const c = deal();
      const el = document.createElement("div");
      el.className = "card storyCard pop";
      el.dataset.cat = c.cat;
      el.style.animationDelay = `${i * 0.12}s`;

      const art = document.createElement("div");
      art.className = "art";
      art.textContent = c.emoji; // Stands in until images/story/<id>.png exists
      const img = new Image();
      img.alt = plainJp(c.jp);
      img.onload = () => art.replaceChildren(img);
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
    tip.textContent = TIP_AFTER;
  }

  counts.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    n = Number(btn.dataset.n);
    counts.querySelectorAll("button").forEach(b => b.classList.toggle("active", b === btn));
    showBacks();
  });

  $("sDraw").addEventListener("click", draw);
  showBacks();
})();

// ==================== Shared by the two quiz games ====================
function whoHtml(ch) {
  return `${rubyHtml(ch.jp)} <span class="whoEn">${ch.en}</span>`;
}

function makeScore(scoreEl, totalEl) {
  let score = 0, total = 0;
  const show = () => { scoreEl.textContent = score; totalEl.textContent = total; };
  return {
    add(correct) { total++; if (correct) score++; show(); },
    reset() { score = 0; total = 0; show(); },
  };
}

function showFeedback(el, correct, detailHtml) {
  el.className = "feedback " + (correct ? "good" : "bad");
  el.innerHTML = `<strong>${correct ? "⭕ せいかい！" : "❌ ざんねん…"}</strong><span>${detailHtml}</span>`;
}

// ==================== Left or right game ====================
(function leftRightGame() {
  const card = $("lCard"), figBox = $("lFig"), who = $("lWho");
  const feedback = $("lFeedback"), answers = $("lAnswers"), next = $("lNext");
  const buttons = [...answers.querySelectorAll("button")];
  const score = makeScore($("lScore"), $("lTotal"));
  const dealChar = makeDeck(CHARACTERS);
  const flagPoses = POSES.filter(p => p.base === "flag");
  const SIDE = {
    left:  `<ruby>左手<rt>ひだりて</rt></ruby> (Left hand)`,
    right: `<ruby>右手<rt>みぎて</rt></ruby> (Right hand)`,
  };
  let pose = null;

  function ask() {
    const ch = dealChar();
    pose = flagPoses[Math.floor(Math.random() * flagPoses.length)];
    who.innerHTML = whoHtml(ch);
    figBox.replaceChildren(figureEl(ch, pose));
    feedback.className = "feedback";
    feedback.innerHTML = "";
    buttons.forEach(b => { b.disabled = false; b.classList.remove("right", "wrong"); });
    next.classList.add("waiting");
    replay(card, "pop");
  }

  answers.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled) return;
    const correct = btn.dataset.side === pose.side;
    buttons.forEach(b => {
      b.disabled = true;
      if (b.dataset.side === pose.side) b.classList.add("right");
      else if (b === btn) b.classList.add("wrong");
    });
    score.add(correct);
    showFeedback(feedback, correct, `こたえは ${SIDE[pose.side]}`);
    next.classList.remove("waiting");
  });

  next.addEventListener("click", ask);
  $("lReset").addEventListener("click", () => { score.reset(); ask(); });
  ask();
})();

// ==================== Mirror game ====================
(function mirrorGame() {
  const card = $("mCard"), figBox = $("mFig"), who = $("mWho"), mirror = $("mMirror");
  const feedback = $("mFeedback"), options = $("mOptions"), next = $("mNext");
  const score = makeScore($("mScore"), $("mTotal"));
  const dealChar = makeDeck(CHARACTERS);
  const dealPose = makeDeck(POSES);
  let ch = null, pose = null, answer = null;

  // The reflection, the unflipped pose (the classic mistake), and other poses.
  function buildOptions() {
    const picks = [answer];
    if (!pose.symmetric) picks.push(pose);
    for (const p of shuffled(POSES)) {
      if (picks.length === 3) break;
      if (!picks.includes(p)) picks.push(p);
    }
    return shuffled(picks);
  }

  function ask() {
    ch = dealChar();
    pose = dealPose();
    answer = mirrorPose(pose);

    who.innerHTML = whoHtml(ch);
    figBox.replaceChildren(figureEl(ch, pose));
    mirror.innerHTML = `<span class="mirrorQ">？</span>`;
    feedback.className = "feedback";
    feedback.innerHTML = "";
    options.innerHTML = "";
    buildOptions().forEach((p, i) => {
      const btn = document.createElement("button");
      btn.className = "option";
      btn.dataset.pose = p.id;
      btn.setAttribute("aria-label", `こたえ ${i + 1}`);
      btn.appendChild(figureEl(ch, p));
      options.appendChild(btn);
    });
    next.classList.add("waiting");
    replay(card, "pop");
  }

  options.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled) return;
    const correct = btn.dataset.pose === answer.id;
    options.querySelectorAll("button").forEach(b => {
      b.disabled = true;
      if (b.dataset.pose === answer.id) b.classList.add("right");
      else if (b === btn) b.classList.add("wrong");
    });
    mirror.replaceChildren(figureEl(ch, answer));
    score.add(correct);
    showFeedback(feedback, correct, `ポーズ: ${rubyHtml(pose.jp)} (${pose.en})`);
    next.classList.remove("waiting");
  });

  next.addEventListener("click", ask);
  $("mReset").addEventListener("click", () => { score.reset(); ask(); });
  ask();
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
