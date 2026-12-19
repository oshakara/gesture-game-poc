const assert = require("node:assert/strict");
const { test } = require("node:test");
const { pairs, deal, distractors } = require("../js/opposites-game.js");

function rng(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

test("original bank includes the requested 31 relationships and bilingual cues for homophones", () => {
  assert.equal(pairs.length, 33);
  assert.equal(new Set(pairs.map(p => p.id)).size, pairs.length);
  const thick = pairs.find(p => p.id === "book-thickness");
  const weather = pairs.find(p => p.id === "weather");
  assert.deepEqual(thick.ja, ["あつい", "うすい"]);
  assert.deepEqual(weather.ja, ["あつい", "さむい"]);
  assert.match(thick.context.ja, /ほん/);
  assert.match(weather.context.ja, /てんき/);
  assert.notEqual(thick.context.en, weather.context.en);
});

// Exercise every permitted face, not just a statistical sample of selected options.
test("all approved distractor faces are explicit, renderable and avoid reviewed alternate answers", () => {
  const byId = new Map(pairs.map(p => [p.id, p]));
  const prohibited = [
    ["light", "weight"],
    ["space", "width-thin"],
    ["space", "book-thickness"],
    ["book-thickness", "width-thin"],
    ["book-thickness", "weather"],
    ["width-thin", "weather"],
    ["elevator", "bus"],
    ["elevator", "motion"],
    ["outing", "motion"],
    ["enter-exit", "motion"],
    ["outing", "enter-exit"],
    ["outing", "bus"],
    ["enter-exit", "bus"],
    ["posture", "sleep"],
    ["posture", "elevator"],
    ["sleep", "elevator"],
  ];
  const forbiddenLabels = {
    light: { en: ["light"] },
    space: { ja: ["ほそい", "ふとい", "うすい"], en: ["thick", "thin"] },
    "width-thin": { ja: ["ひろい", "せまい"], en: ["wide", "narrow"] },
    elevator: { ja: ["おりる"], en: ["get off"] },
    bus: { ja: ["あがる"], en: ["go up"] },
    motion: { ja: ["いく"], en: ["go in", "go out", "go up"] },
    outing: { ja: ["とまる"], en: ["stop"] },
  };
  for (const pair of pairs) for (const lang of ["ja", "en"]) {
    const allowed = distractors(pair.id, lang);
    assert(allowed.length >= 4, pair.id);
    assert.equal(new Set(allowed.map(card => card.label)).size, allowed.length, pair.id);
    assert(new Set(allowed.map(card => card.id)).size >= 2, pair.id);
    for (const card of allowed) {
      assert([0, 1].includes(card.side));
      assert.equal(card.label, byId.get(card.id)[lang][card.side]);
      assert.notEqual(card.id, pair.id);
      assert(!pair[lang].includes(card.label));
      assert.notEqual(card.label, "あつい");
      assert(!forbiddenLabels[pair.id]?.[lang]?.includes(card.label), pair.id + " / " + card.label);
      assert(!prohibited.some(([a, b]) => pair.id === a && card.id === b || pair.id === b && card.id === a),
        pair.id + " / " + card.id);
    }
  }
});

for (const language of ["ja", "en"]) test(language + ": 1000 rounds sample both directions of all curated questions", () => {
  const covered = new Map();
  for (let seed = 1; seed <= 1000; seed++) {
    const questions = deal(language, rng(seed));
    assert.equal(questions.length, 10);
    assert.equal(new Set(questions.map(q => q.id)).size, 10);
    assert.equal(new Set(questions.map(q => q.word)).size, 10);
    assert(!(questions.some(q => q.id === "book-thickness") && questions.some(q => q.id === "weather")));
    const places = [0, 0, 0];
    for (const q of questions) {
      const pair = pairs.find(p => p.id === q.id), [a, b] = pair[language];
      assert.deepEqual([q.word, q.answer].sort(), [a, b].sort());
      assert.equal(q.context, pair.context[language]);
      assert.equal(q.options.length, 3);
      assert.equal(new Set(q.options).size, 3);
      assert(!q.options.includes(q.word));
      assert.equal(q.options.filter(label => label === q.answer).length, 1);
      places[q.options.indexOf(q.answer)]++;
      const allowed = distractors(pair.id, language);
      const other = q.options.filter(label => label !== q.answer)
        .map(label => allowed.find(card => card.label === label));
      assert(other.every(Boolean), pair.id);
      assert.notEqual(other[0].id, other[1].id, pair.id);
      if (!covered.has(q.id)) covered.set(q.id, new Set());
      covered.get(q.id).add(q.word);
    }
    assert.deepEqual(places, [4, 3, 3]);
  }
  assert.equal(covered.size, pairs.length);
  assert([...covered.values()].every(words => words.size === 2));
});
