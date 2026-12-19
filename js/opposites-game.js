/* One question per relationship. Both directions remain available on replay. */
(function () {
  "use strict";
  const pairs = `
front-back|place|まえ|うしろ|front|back|ものの ばしょ|Where things are
right-left|place|みぎ|ひだり|right|left|むき|Directions
up-down|place|うえ|した|above|below|ものの ばしょ|Where things are
vertical-horizontal|place|たて|よこ|vertical|horizontal|せんの むき|Which way the line goes
book-thickness|quality|あつい|うすい|thick|thin|ほん|A book
depth|quality|ふかい|あさい|deep|shallow|プール|A swimming pool
distance|quality|とおい|ちかい|far|near
height|quality|たかい|ひくい|high|low|たな|A shelf
length|quality|ながい|みじかい|long|short
light|quality|あかるい|くらい|bright|dark|へや|A room
new-old|quality|あたらしい|ふるい|new|old|くつ|Shoes
quantity|quality|おおい|すくない|many|few|りんごの かず|How many apples
size|quality|おおきい|ちいさい|big|small
space|quality|ひろい|せまい|wide|narrow|みち|A road
speed|quality|はやい|おそい|fast|slow|かけっこ|A race
strength|quality|つよい|よわい|strong|weak|かぜ|Wind
texture|quality|かたい|やわらかい|hard|soft
weather|quality|あつい|さむい|hot|cold|てんき|Weather
weight|quality|おもい|かるい|heavy|light|にもつ|Bags you carry
width-thin|quality|ふとい|ほそい|thick|thin|ひも|String
bend|action|まげる|のばす|bend|straighten|ひじ|Your elbow
bus|action|のる|おりる|get on|get off|バス|A bus
door|action|あける|しめる|open|close|ドア|A door
elevator|action|あがる|さがる|go up|go down|エレベーター|An elevator
enter-exit|action|はいる|でる|go in|come out|へや|A room
motion|action|うごく|とまる|move|stop|くるま|A car
outing|action|いく|かえる|go out|come home|おでかけ|Going out
posture|action|たつ|すわる|stand up|sit down
shoes|action|はく|ぬぐ|put on|take off|くつ|Shoes
sleep|action|ねる|おきる|go to sleep|wake up
age|noun|おとな|こども|adult|child
bookend|noun|はじめ|おわり|beginning|end|おはなし|A story
presence|noun|なか|そと|inside|outside|はこ|A box
`.trim().split(String.fromCharCode(10)).map(line => {
    const [id, group, a, b, ea, eb, jaContext = "", enContext = ""] = line.split("|");
    return { id, group, ja: [a, b], en: [ea, eb], context: { ja: jaContext, en: enContext } };
  });
  const roundSize = 10;
  // Each row approves particular card faces for both directions of that
  // question. Never take arbitrary words from the same part of speech.
  // References resolve to the exact Japanese and English wording in the bank.
  const choicePlan = `
front-back|right-left:0 right-left:1 up-down:0 up-down:1
right-left|front-back:0 front-back:1 up-down:0 up-down:1
up-down|front-back:0 front-back:1 right-left:0 right-left:1
vertical-horizontal|front-back:0 front-back:1 right-left:0 right-left:1
book-thickness|new-old:0 new-old:1 weight:0 weight:1 texture:0 texture:1
depth|space:0 space:1 new-old:0 new-old:1 light:0
distance|new-old:0 new-old:1 depth:0 depth:1 strength:0
height|new-old:0 new-old:1 distance:0 distance:1 texture:0
length|texture:0 texture:1 new-old:0 new-old:1 weight:0 weight:1
light|space:0 space:1 distance:0 distance:1 new-old:1
new-old|weight:0 weight:1 texture:0 texture:1 light:0 light:1
quantity|new-old:0 new-old:1 texture:0 texture:1 weight:0 weight:1
size|new-old:0 new-old:1 texture:0 texture:1 light:0 light:1
space|distance:0 distance:1 light:0 light:1 new-old:1
speed|strength:0 strength:1 distance:0 distance:1 new-old:0 new-old:1
strength|distance:0 distance:1 light:0 light:1 new-old:0 new-old:1
texture|length:0 length:1 new-old:0 new-old:1 quantity:0 quantity:1
weather|light:0 light:1 strength:0 strength:1 distance:0 distance:1
weight|new-old:0 new-old:1 texture:0 texture:1 length:0 length:1
width-thin|new-old:0 new-old:1 texture:0 texture:1 weight:0 weight:1
bend|door:0 door:1 shoes:0 shoes:1 sleep:0 sleep:1
bus|bend:0 bend:1 shoes:0 shoes:1 sleep:0 sleep:1
door|bend:0 bend:1 shoes:0 shoes:1 sleep:0 sleep:1
elevator|door:0 door:1 bend:0 bend:1 shoes:0 shoes:1
enter-exit|bend:0 bend:1 shoes:0 shoes:1 sleep:0 sleep:1
motion|door:0 door:1 bend:0 bend:1 shoes:0 shoes:1
outing|door:0 door:1 bend:0 bend:1 sleep:0 sleep:1
posture|door:0 door:1 shoes:0 shoes:1 bend:0 bend:1
shoes|door:0 door:1 bend:0 bend:1 posture:0 posture:1
sleep|door:0 door:1 shoes:0 shoes:1 bend:0 bend:1
age|bookend:0 bookend:1 presence:0 presence:1
bookend|age:0 age:1 presence:0 presence:1
presence|up-down:0 up-down:1 front-back:0 front-back:1
`.trim().split(String.fromCharCode(10)).map(line => {
    const [question, refs] = line.split("|");
    return [question, refs.split(" ").map(ref => {
      const [id, side] = ref.split(":");
      return { id, side: Number(side) };
    })];
  });
  const approved = new Map(choicePlan);
  const byId = new Map(pairs.map(pair => [pair.id, pair]));

  function distractors(id, language) {
    return approved.get(id).map(ref => ({ ...ref, label: byId.get(ref.id)[language][ref.side] }));
  }

  function shuffle(list, random) {
    const result = list.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function deal(language, random = Math.random) {
    const seenLabels = new Set();
    // Don't put both senses of あつい or both EN thick/thin axes in a round.
    const bank = shuffle(pairs, random).filter(pair => {
      const both = [...pair.ja, ...pair.en];
      if (both.some(label => seenLabels.has(label))) return false;
      both.forEach(label => seenLabels.add(label));
      return true;
    });
    const locations = shuffle(Array.from({ length: roundSize }, (_, i) => i % 3), random);
    return bank.slice(0, roundSize).map((pair, i) => {
      const side = Math.floor(random() * 2);
      const pool = shuffle(distractors(pair.id, language), random);
      const first = pool[0], second = pool.find(card => card.id !== first.id && card.label !== first.label);
      const options = [first.label, second.label];
      options.splice(locations[i], 0, pair[language][1 - side]);
      return { id: pair.id, word: pair[language][side], answer: pair[language][1 - side],
        options, context: pair.context[language] };
    });
  }

  if (typeof module === "object" && module.exports) module.exports = { pairs, deal, distractors };
  if (typeof document !== "object") return;
  const $ = id => document.getElementById(id);
  const section = $("game-opposites");
  if (!section) return;
  const languages = [...$("opLanguages").querySelectorAll("button")];
  const choices = [...$("opChoices").querySelectorAll("button")];
  const copy = {
    ja: {
      title: "はんたいことば", intro: ["「おおきい」の はんたいは", "「ちいさい」。"],
      helper: "まだ もじが よめないときは、おうちの ひとと いっしょに よもう。",
      question: "はんたいの ことばは？", start: "はじめる",
      correct: "せいかい！", close: "おしい！", answer: word => "こたえは「" + word + "」。",
      next: "つぎへ", done: "けっかを みる", finish: "おしまい！", replay: "もういちど",
      score: (n, total) => total + "もんの うち " + n + "もん せいかい",
    },
    en: {
      title: "Opposite words", intro: ["Big and small", "are opposites."],
      helper: "Ask a grown-up to read the words with you if you need help.",
      question: "Which word means the opposite?", start: "Start",
      correct: "That's right!", close: "Good try!", answer: word => "The answer is: " + word + ".",
      next: "Next", done: "See results", finish: "You finished!", replay: "Play again",
      score: (n, total) => n + " out of " + total + " correct",
    },
  };
  let language = "ja", questions = [], index = 0, score = 0, answered = false;
  const labels = () => copy[language];
  const show = view => ["opIntro", "opQuiz", "opResults"].forEach(id => { $(id).hidden = id !== view; });
  const focus = node => node.focus({ preventScroll: true });

  function updateIntro() {
    const strings = labels();
    section.lang = language;
    $("opTitle").textContent = strings.title;
    $("opIntroTitle").textContent = strings.title;
    const example = $("opExample");
    example.replaceChildren();
    strings.intro.forEach((segment, i) => {
      if (i) example.append(" ");
      const part = document.createElement("span");
      part.textContent = segment;
      example.append(part);
    });
    $("opHelper").textContent = strings.helper;
    $("opQuestion").textContent = strings.question;
    $("opStart").textContent = strings.start;
    $("opFinish").textContent = strings.finish;
    $("opReplay").textContent = strings.replay;
    languages.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.opLanguage === language)));
  }

  function renderQuestion() {
    const q = questions[index];
    answered = false;
    $("opCount").textContent = (index + 1) + " / " + questions.length;
    $("opPrompt").textContent = q.word;
    $("opContext").textContent = q.context;
    $("opContext").hidden = !q.context;
    $("opFeedback").removeAttribute("data-correct");
    $("opAdvance").hidden = true;
    $("opResultLabel").textContent = "";
    $("opAnswer").textContent = "";
    choices.forEach((button, i) => {
      button.textContent = q.options[i];
      button.disabled = false;
      delete button.dataset.mark;
    });
    show("opQuiz");
    focus($("opQuestion"));
  }

  function start() {
    questions = deal(language);
    index = 0;
    score = 0;
    renderQuestion();
  }

  choices.forEach((button, choiceIndex) => button.addEventListener("click", () => {
    if (answered || !questions[index] || $("opQuiz").hidden) return;
    answered = true;
    const q = questions[index];
    const correct = q.options[choiceIndex] === q.answer;
    if (correct) score++;
    choices.forEach((pick, i) => {
      if (q.options[i] === q.answer) pick.dataset.mark = "correct";
      else if (i === choiceIndex) pick.dataset.mark = "incorrect";
      pick.disabled = true;
    });
    $("opFeedback").dataset.correct = String(correct);
    $("opResultLabel").textContent = correct ? labels().correct : labels().close;
    $("opAnswer").textContent = labels().answer(q.answer);
    $("opAdvance").textContent = index + 1 === questions.length ? labels().done : labels().next;
    $("opAdvance").hidden = false;
    focus($("opAdvance"));
  }));

  $("opAdvance").addEventListener("click", () => {
    if (!answered || $("opQuiz").hidden) return;
    index++;
    if (index < questions.length) return renderQuestion();
    $("opScore").textContent = labels().score(score, questions.length);
    show("opResults");
    focus($("opFinish"));
  });

  languages.forEach(button => button.addEventListener("click", () => {
    language = button.dataset.opLanguage;
    updateIntro();
  }));
  $("opStart").addEventListener("click", start);
  $("opReplay").addEventListener("click", start);
  updateIntro();
})();
