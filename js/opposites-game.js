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

  const cardFor = (pair, side, language) => ({ id: pair.id, side, label: pair[language][side] });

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
      const options = [];
      const seen = new Set();
      for (const other of shuffle(safeAxes, random)) {
        const alternate = shuffle([0, 1], random).map(end => cardFor(other, end, language))
          .find(card => card.label !== "あつい" && !seen.has(card.label));
        if (!alternate) continue;
        seen.add(alternate.label);
        options.push(alternate);
        if (options.length === 2) break;
      }
      const answerIndex = locations[i];
      const answerCard = cardFor(pair, 1 - side, language);
      options.splice(answerIndex, 0, answerCard);
      return { id: pair.id, prompt: cardFor(pair, side, language), answer: answerCard.label,
        answerIndex, options, context: pair.context[language] };
    });
  }


  // Draft only: every option shares the prompt's object and comparison context.
  // The two distractors never flip the target axis: they depict neutral
  // positions or retain the prompt's value and change another property.
  const pilotInk = "#332a30";
  const pilotPath = (d, fill = "none", attr = "") => '<path d="' + d + '" fill="' + fill + '" ' + attr + '/>';
  const pilotRect = (x,y,w,h,r,fill,attr = "") => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" '+attr+'/>';
  const pilotSvg = html => '<g stroke="'+pilotInk+'" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">'+html+'</g>';
  const pilotLine = (d) => pilotPath(d,"none",'stroke="#ab8d84" stroke-width="2.3"');
  const pilotColors = {main:"#ea937b", gold:"#f0c463", blue:"#8ec6be", cream:"#fffaed"};
  function pilotArt(id, axis, extra = "plain") {
    const c=pilotColors;
    if (id === "book-thickness") {
      const thick=[24,9,16][axis], x=extra==="wide" ? 14 : 23, w=extra==="wide" ? 72 : 55, y=74-thick;
      return pilotSvg(pilotLine("M12 89h97")
        +pilotPath("M"+x+" "+y+"l"+w+" -14 16 12-"+w+" 14Z",extra==="blue"?c.blue:c.main)
        +pilotPath("M"+x+" "+y+"l16 12v"+thick+"l-16 -12Z",extra==="blue"?"#66a79e":"#d47f69")
        +pilotPath("M"+(x+16)+" "+(y+12)+"l"+w+" -14v"+thick+"l-"+w+" 14Z",c.cream)
        +pilotPath("M"+(x+24)+" "+(y+2)+"l18 -4 9 5-18 4Z",c.gold));
    }
    if (id === "right-left") {
      const [x,y]=extra==="top"?[60,23]:extra==="center"||axis===2?[60,53]:[axis===0?95:25,53];
      return pilotSvg(pilotRect(10,10,100,72,8,c.cream)+pilotLine("M22 53h76M60 24v43M60 82v9m-17 0h34")
        +'<g transform="translate('+x+' '+y+')">'+pilotPath("M0-11l3.6 7.2 8 1.1-5.8 5.7 1.4 8L0 7.3l-7.2 3.8 1.4-8-5.8-5.7 8-1.1Z",c.gold)+'</g>');
    }
    if (id === "quantity") {
      const apples=[[[32,44],[59,44],[87,44],[32,67],[59,67],[87,67]],[[43,57],[77,57]],[[43,43],[77,43],[43,66],[77,66]]][axis];
      return pilotSvg(pilotRect(12,21,96,59,9,c.cream)+apples.map(([x,y]) =>
        '<g transform="translate('+x+' '+y+')">'+pilotPath("M0-7C-13-14 -14 3 -6 8Q-2 10 0 7Q3 10 7 8C16 3 12-14 0-7Z",extra==="green"?c.blue:c.main)
        +pilotPath("M0-7q0-6 3-8m-3 7q4-8 8-5","none",'stroke-width="2.1"')
        +(extra==="spotted"?'<g fill="#8b453c" stroke="none"><circle cx="-4" cy="0" r="1.6"/><circle cx="4" cy="4" r="1.6"/></g>':"")+'</g>').join(""));
    }
    if (id === "length") {
      const end=[103,53,78][axis];
      const whole="M17 58Q "+((end+17)/2)+" 45 "+end+" 58";
      return pilotSvg(pilotLine("M14 75h92")
        +pilotPath(whole,"none",'stroke-width="9"')
        +pilotPath(whole,"none",'stroke="'+(extra==="blue"?c.blue:c.main)+'" stroke-width="5"'+(extra==="striped"?' stroke-dasharray="5 4"':"")));
    }
    if (id === "size") {
      const r=[27,13,20][axis];
      return pilotSvg(pilotLine("M15 83h90")+'<circle cx="60" cy="'+(82-r)+'" r="'+r+'" fill="'+(extra==="blue"?c.blue:c.main)+'"/>'
        +(extra==="spotted"?'<g fill="#8b453c" stroke="none"><circle cx="54" cy="'+(82-r)+'" r="2.4"/><circle cx="65" cy="'+(77-r)+'" r="2.4"/><circle cx="64" cy="'+(87-r)+'" r="2.4"/></g>':""));
    }

    if (id === "vertical-horizontal") {
      const blue=extra==="blue", stripe=extra==="striped";
      return pilotSvg(pilotRect(12,9,96,82,10,c.cream)
        +'<g transform="translate(60 50)'+([' rotate(90)','',' rotate(45)'][axis])+'">'
        +pilotRect(-32,-8,64,16,7,blue?"#7da8df":c.main)
        +(stripe?pilotPath("M-20-5v10m13-10v10m13-10v10m13-10v10","none",'stroke="#fff0cb" stroke-width="3"'):"")
        +'</g>');
    }
    if (id === "up-down") {
      const [x,y]=extra==="touch"?[60,50]:extra==="edge"?[22,50]:[60,[25,75,50][axis]];
      return pilotSvg(pilotRect(10,8,100,84,9,c.cream)
        +pilotPath("M22 50h76","none",'stroke="#977d75" stroke-width="3.5"')
        +'<circle cx="'+x+'" cy="'+y+'" r="10" fill="'+c.gold+'"/>');
    }
    if (id === "space") {
      const x=[21,40,30][axis], w=120-2*x, yellow=extra==="yellow";
      return pilotSvg(pilotRect(10,10,100,82,9,"#dbe9cc")
        +pilotRect(x,13,w,76,1,yellow?"#ecc971":"#e9bf9f")
        +pilotPath("M"+(x+4)+" 16v70m"+(w-8)+"-70v70","none",'stroke="#fff0cb" stroke-width="2.5"')
        +(extra==="dashed"?pilotPath("M60 21v60","none",'stroke="#a26961" stroke-width="3" stroke-dasharray="5 5"'):""));
    }
    if (id === "height") {
      const y=[29,65,47][axis], blue=extra==="blue", striped=extra==="striped";
      return pilotSvg(pilotRect(12,8,96,80,8,c.cream)
        +pilotLine("M20 29v50m0 0h80m-80-13h6m-6-13h6m-6-13h6m-6-13h6")
        +pilotRect(28,y,67,6,3,"#c49272")
        +pilotPath("M51 "+(y-12)+"h18l-3 11H54Z",blue?"#7da8df":c.main)
        +(striped?pilotPath("M55 "+(y-8)+"h10m-9 3h8","none",'stroke="#fff0cb" stroke-width="1.8"'):"")
        +pilotPath("M60 "+(y-13)+"q-4-8-9-8 1 6 9 8q4-8 9-8-1 6-9 8",c.blue));
    }
    if (id === "light") {
      const bright=axis===0, dim=axis===2, blue=extra==="blue", striped=extra==="striped";
      return pilotSvg(pilotRect(10,9,100,83,8,bright?"#ffe5b2":dim?"#b994aa":"#524976")
        +pilotPath("M19 74h83","none",'stroke="'+(bright?"#b48c69":"#82779b")+'" stroke-width="2.5"')
        +pilotPath("M60 14v12m-13 12 6-12h14l6 12Z",bright?"#f8cd63":dim?"#bc986d":"#6a5d83")
        +(bright||dim?pilotPath(bright?"M51 43l-7 11m16-9v12m9-14 7 11":"M60 43v6","none",'stroke="#c78f46" stroke-width="2.5"'):"")
        +pilotRect(44,56,32,17,6,blue?(bright?"#7da8df":"#586d9b"):(bright?c.main:"#875e7f"))
        +(striped?pilotPath("M54 61v7m6-7v7m6-7v7","none",'stroke="'+(bright?"#fff0cb":"#ad8ca3")+'" stroke-width="2"'):""));
    }
    throw new Error("Unknown pilot art: "+id);
  }
  const pilotCases = [
    ["book-thickness", ["ほん","A book"], [["はばが ひろい","Wide","wide"],["あおい","Blue","blue"]]],
    ["right-left", ["ほしの ばしょ","Where the star is"], [["うえ","Top","top"],["まんなか","Center","center"]]],
    ["quantity", ["りんごの かず","How many apples"], [["みどり","Green","green"],["てんてん","Spotted","spotted"]]],
    ["length", ["ひもの ながさ","Length of the string"], [["あおい","Blue","blue"],["しましま","Striped","striped"]]],
    ["size", ["ボールの おおきさ","Size of the ball"], [["あおい","Blue","blue"],["てんてん","Spotted","spotted"]]],
  ];

  const pilotCases2 = [
    ["vertical-horizontal", ["ぼうの むき","Which way the stick goes"], [["あおい","Blue","blue"],["しましま","Striped","striped"]]],
    ["up-down", ["せんと ボール","The line and the ball"], [["せんの まんなか","On the line","touch"],["せんの はし","At the end","edge"]]],
    ["space", ["みちの はば","Width of the path"], [["きいろい","Yellow","yellow"],["てんせん","Dashed","dashed"]]],
    ["height", ["たなの たかさ","Height of the shelf"], [["あおい はち","Blue pot","blue"],["しましまの はち","Striped pot","striped"]]],
    ["light", ["へやの あかるさ","How bright the room is"], [["あおい いす","Blue seat","blue"],["しましまの いす","Striped seat","striped"]]],
  ];
  const pilotNeutral = new Set(["right-left", "up-down"]);

  const neutralBank = [
    ["book-thickness","ほんの あつさ","Thickness of the book","ふつう","Medium"],
    ["right-left","ほしの ばしょ","Where the star is","まんなか","Center"],
    ["quantity","りんごの かず","How many apples","ふつう","Medium"],
    ["length","ひもの ながさ","Length of the string","ふつう","Medium"],
    ["size","ボールの おおきさ","Size of the ball","ふつう","Medium"],
    ["vertical-horizontal","ぼうの むき","Which way the stick goes","ななめ","Diagonal"],
    ["up-down","せんと ボール","The line and the ball","せんに ふれる","On the line"],
    ["space","みち","A path","ふつう","Medium"],
    ["height","たなの たかさ","Height of the shelf","まんなか","Middle"],
    ["light","へやの あかるさ","How bright the room is","うすぐらい","Dim"],
    ["depth","プール","A swimming pool","ふつう","Medium"],
    ["weight","はこの おもさ","Weight of the box","ふつう","Medium"],
    ["width-thin","ひもの ふとさ","Thickness of the cord","ふつう","Medium"],
  ];
  // Test deliberately presents the same three illustrated states for both directions.
  // Neither an outlier among the options nor a color/pattern match identifies the answer.
  function neutralArt(id, state) {
    const c=pilotColors;
    if (id === "depth") {
      const y=[81,57,69][state];
      const water="M14 40H106v"+(y-40)+"H14Z";
      return pilotSvg(pilotPath(water,"#8dc3e1")
        +pilotPath("M14 38v"+(y-38)+"H106V38","none")
        +pilotPath("M19 48q8 4 16 0t16 0 16 0 16 0 16 0","none",'stroke="#35749b" stroke-width="2"')
        +pilotPath("M88 37v"+(y-39)+"m-6-"+(y-42)+"h12m-12 "+(y-42)+"h12","none",'stroke="#375162" stroke-width="2.1"'));
    }
    if (id === "weight") {
      const y=[75,53,64][state], tip=y-20, step=(tip-20)/7;
      const spring="M76 20"+Array.from({length:7},(_,i)=>"l"+(i===0?-4:i===6?4:i%2===0?-8:8)+" "+step).join("")+"v2";
      return pilotSvg(pilotLine("M15 90h90M23 88V16h53")
        +pilotPath("M68 19h16v43H68Z",c.cream)
        +pilotPath("M72 30h8m-8 9h8m-8 9h8","none",'stroke-width="1.7"')
        +pilotPath(spring,"none",'stroke="#8e5f88" stroke-width="2.2"')
        +pilotRect(58,y-18,36,18,4,c.main)
        +pilotPath("M75 "+(y-16)+"v6","none",'stroke="#fff0cb" stroke-width="2.1"'));
    }
    if (id === "width-thin") {
      const w=[22,7,14][state], rope="M16 57Q37 29 60 56T104 56";
      return pilotSvg(pilotLine("M15 83h90")
        +pilotPath(rope,"none",'stroke-width="'+(w+3)+'"')
        +pilotPath(rope,"none",'stroke="'+c.main+'" stroke-width="'+w+'"'));
    }
    return pilotArt(id,state);
  }
  function dealNeutralPilot(language, random) {
    const seen = new Set();
    const bank = shuffle(neutralBank, random).filter(([id]) => {
      const pair=pairs.find(p => p.id===id);
      const words=[...pair.ja,...pair.en];
      if(words.some(w=>seen.has(w))) return false;
      words.forEach(w=>seen.add(w));
      return true;
    }).slice(0,roundSize);
    const positions=shuffle(Array.from({length:bank.length},(_,i)=>i%3),random);
    return bank.map(([id,ja,en,middleJa,middleEn],i)=>{
      const side=Math.floor(random()*2);
      const pair=pairs.find(p=>p.id===id);
      const card=end=>({...cardFor(pair,end,language), key:"plain", art:neutralArt(id,end)});
      const prompt=card(side), answer=card(1-side);
      const options=shuffle([card(side),{ id,side:null,key:"neutral", label:language==="ja"?middleJa:middleEn, art:neutralArt(id,2)}],random);
      options.splice(positions[i],0,answer);
      return {id,prompt,answer:answer.label,answerIndex:positions[i],options,context:language==="ja"?ja:en};
    });
  }
  function dealPilot(language, random = Math.random, wave = 1) {
    if (wave === 3) return dealNeutralPilot(language, random);
    const locations=shuffle([0,1,2,0,1,2,0,1,2,0],random);
    const sequence=shuffle(wave===2?pilotCases2:pilotCases,random);
    const firstSides=sequence.map(() => Math.floor(random()*2));
    return [...sequence,...sequence].map(([id,context,alternatives],index) => {
      const side=(firstSides[index%sequence.length]+(index>=sequence.length?1:0))%2;
      const pair=pairs.find(p => p.id===id);
      const prompt={...cardFor(pair,side,language), key:"plain", art:pilotArt(id,side)};
      const answer={...cardFor(pair,1-side,language), key:"plain", art:pilotArt(id,1-side)};
      const options=shuffle(alternatives.map(([ja,en,key]) => ({
        id, side:pilotNeutral.has(id)?null:side, label:language==="ja"?ja:en, key, art:pilotArt(id,side,key),
      })),random);
      const answerIndex=locations[index];
      options.splice(answerIndex,0,answer);
      return {id,prompt,answer:answer.label,answerIndex,options,context:context[language==="ja"?0:1]};
    });
  }

  if (typeof module === "object" && module.exports) module.exports = { pairs, deal, dealPilot };
  if (typeof document !== "object") return;
  const $ = id => document.getElementById(id);
  const section = $("game-opposites");
  if (!section) return;
  const languages = [...$("opLanguages").querySelectorAll("button")];
  const choices = [...$("opChoices").querySelectorAll("button")];
  function showArt(slot, card) {
    const drawing = card.art ?? window.ASOBI_OPPOSITES_ART?.[card.id]?.[card.side];
    slot.dataset.opPair = card.id;
    slot.dataset.opSide = card.side ?? "neutral";
    slot.dataset.opArtKey = card.key ?? "plain";
    slot.replaceChildren();
    if (typeof drawing !== "string" || !drawing.trim()) return;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 120 100");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    // Only original, bundled artwork from our fixed pair registry goes here.
    svg.innerHTML = drawing;
    slot.append(svg);
  }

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
    $("opPrompt").textContent = q.prompt.label;
    showArt($("opPromptArt"), q.prompt);
    $("opContext").textContent = q.context;
    $("opContext").hidden = !q.context;
    $("opFeedback").removeAttribute("data-correct");
    $("opAdvance").hidden = true;
    $("opResultLabel").textContent = "";
    $("opAnswer").textContent = "";
    choices.forEach((button, i) => {
      const card = q.options[i];
      button.querySelector(".opChoiceWord").textContent = card.label;
      showArt(button.querySelector(".opArt"), card);
      button.disabled = false;
      delete button.dataset.mark;
    });
    show("opQuiz");
    focus($("opQuestion"));
  }

  function start() {
    // Draft evaluation in the actual game UI; default behavior remains unchanged.
    const pilot = new URLSearchParams(window.location.search).get("opposites-pilot");
    questions = ["1","2","3"].includes(pilot) ? dealPilot(language, Math.random, Number(pilot)) : deal(language);
    index = 0;
    score = 0;
    renderQuestion();
  }

  choices.forEach((button, choiceIndex) => button.addEventListener("click", () => {
    if (answered || !questions[index] || $("opQuiz").hidden) return;
    answered = true;
    const q = questions[index];
    const correct = choiceIndex === q.answerIndex;
    if (correct) score++;
    choices.forEach((pick, i) => {
      if (i === q.answerIndex) pick.dataset.mark = "correct";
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
  showArt($("opExampleBig"), { id: "size", side: 0 });
  showArt($("opExampleSmall"), { id: "size", side: 1 });
})();
