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
  const relatedAxes = [
    ["book-thickness", "width-thin", "weather"],
    ["outing", "enter-exit", "bus"],
    ["posture", "sleep", "elevator"],
  ];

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
      const blocked = new Set([...pair.ja, ...pair.en]);
      const safeAxes = pairs.filter(other => other.group === pair.group && other !== pair &&
        ![...other.ja, ...other.en].some(label => blocked.has(label)) &&
        !relatedAxes.some(ids => ids.includes(pair.id) && ids.includes(other.id)));
      const alternatives = shuffle(safeAxes, random)
        .map(other => shuffle(other[language], random).find(label => label !== "あつい"))
        .filter(Boolean);
      const options = [...new Set(alternatives)].slice(0, 2);
      options.splice(locations[i], 0, pair[language][1 - side]);
      return { id: pair.id, word: pair[language][side], answer: pair[language][1 - side],
        options, context: pair.context[language] };
    });
  }

  if (typeof module === "object" && module.exports) module.exports = { pairs, deal };
  if (typeof document !== "object") return;
  const $ = id => document.getElementById(id);
  const section = $("game-opposites");
  if (!section) return;
  const languages = [...$("opLanguages").querySelectorAll("button")];
  const choices = [...$("opChoices").querySelectorAll("button")];
  const copy = {
    ja: {
      title: "はんたいことば", intro: "「おおきい」の はんたいは「ちいさい」。",
      helper: "まだ もじが よめないときは、おうちの ひとと いっしょに よもう。",
      question: "はんたいの ことばは？", start: "はじめる",
      correct: "せいかい！", close: "おしい！", answer: word => "こたえは「" + word + "」。",
      next: "つぎへ", done: "けっかを みる", finish: "おしまい！", replay: "もういちど",
      score: (n, total) => total + "もんの うち " + n + "もん せいかい",
    },
    en: {
      title: "Opposite words", intro: "Big and small are opposites.",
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
    $("opExample").textContent = strings.intro;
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
