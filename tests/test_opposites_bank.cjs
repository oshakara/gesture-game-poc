const assert = require("node:assert/strict");
const { test } = require("node:test");
const { pairs, deal } = require("../js/opposites-game.js");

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

for (const language of ["ja", "en"]) test(language + ": 300 seeded rounds are unique, scoreable and varied", () => {
  const covered = new Map();
  for (let seed = 1; seed <= 300; seed++) {
    const questions = deal(language, rng(seed));
    assert.equal(questions.length, 10);
    assert.equal(new Set(questions.map(q => q.id)).size, 10);
    assert.equal(new Set(questions.map(q => q.prompt.label)).size, 10);
    assert(!(questions.some(q => q.id === "book-thickness") && questions.some(q => q.id === "weather")));
    const places = [0, 0, 0];
    for (const q of questions) {
      const pair = pairs.find(p => p.id === q.id), [a, b] = pair[language];
      const word = q.prompt.label;
      const labels = q.options.map(card => card.label);
      assert.deepEqual([word, q.answer].sort(), [a, b].sort());
      assert.equal(q.prompt.label, pair[language][q.prompt.side]);
      assert.equal(q.prompt.id, pair.id);
      for (const card of q.options) {
        const origin = pairs.find(source => source.id === card.id);
        assert(origin);
        assert.equal(card.label, origin[language][card.side]);
      }
      assert.equal(q.options[q.answerIndex].id, q.prompt.id);
      assert.equal(q.options[q.answerIndex].side, 1 - q.prompt.side);
      assert.equal(q.context, pair.context[language]);
      assert.equal(q.options.length, 3);
      assert.equal(new Set(labels).size, 3);
      assert(!labels.includes(word));
      assert.equal(labels.filter(label => label === q.answer).length, 1);
      places[q.answerIndex]++;
      for (const alternate of labels.filter(label => label !== q.answer)) {
        assert.notEqual(alternate, "あつい");
        assert(pairs.some(candidate => candidate.group === pair.group && candidate[language].includes(alternate)));
        const avoid = {
          "width-thin": ["book-thickness", "weather"],
          "book-thickness": ["width-thin", "weather"],
          weather: ["book-thickness", "width-thin"],
          outing: ["enter-exit", "bus"],
          "enter-exit": ["outing", "bus"],
          bus: ["outing", "enter-exit"],
          posture: ["sleep", "elevator"],
          sleep: ["posture", "elevator"],
          elevator: ["posture", "sleep"],
        };
        for (const id of avoid[pair.id] || []) {
          assert(!pairs.find(other => other.id === id)[language].includes(alternate), pair.id + " vs " + id);
        }
      }
      if (!covered.has(q.id)) covered.set(q.id, new Set());
      covered.get(q.id).add(word);
    }
    assert.deepEqual(places, [4, 3, 3]);
  }
  assert.equal(covered.size, pairs.length);
  assert([...covered.values()].every(words => words.size === 2));
});
