"use strict";
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");
const { runInNewContext } = require("node:vm");
const { cards, dealer } = runInNewContext(
  readFileSync(join(__dirname, "../js/season-cards.js"), "utf-8") +
  readFileSync(join(__dirname, "../js/season-dealer.js"), "utf-8") +
  "({cards: SEASON_CARDS, dealer: makeSeasonDealer})");
const seasons = ["spring", "summer", "autumn", "winter"];
const categories = ["event", "flower", "life", "vegetable", "fruit"];
const count = values => values.reduce((a, k) => (a[k] = (a[k] || 0) + 1, a), {});
const seededShuffle = seed => input => {
  const items = Array.from(input);
  for (let i = items.length - 1; i > 0; --i) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    const j = Math.floor((seed / 2 ** 32) * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
};

test("mixed 10-card rounds have 2/category, 3/3/2/2 by season, and no repeated month", () => {
  for (let seed = 1; seed <= 32; seed++) {
    const d = dealer(cards, seededShuffle(seed));
    let aggregate = [];
    for (let round = 0; round < 12; round++) {
      const deck = Array.from(d.draw("all"));
      assert.equal(new Set(deck.map(c => c.id)).size, 10);
      assert.equal(new Set(deck.map(c => c.month)).size, 10);
      assert.deepEqual(Object.values(count(deck.map(c => c.season))).sort(), [2,2,3,3]);
      assert.deepEqual(Object.values(count(deck.map(c => c.category))), [2,2,2,2,2]);
      deck.forEach(c => d.show("all", c));
      aggregate.push(...deck);
      if (round % 2 === 1) {
        assert.equal(new Set(aggregate.map(c => c.month)).size, 12);
        assert.deepEqual(Object.values(count(aggregate.map(c => c.season))).sort(), [5,5,5,5]);
        aggregate = [];
      }
    }
  }
});

test("category rounds visit different months and eventually serve every card", () => {
  for (const category of categories) {
    const d = dealer(cards, seededShuffle(91));
    const seen = new Set();
    const eligible = cards.filter(c => c.category === category && c.quiz !== false);
    const available = count(eligible.map(c => c.season));
    for (let round = 0; round < 16; round++) {
      const deck = Array.from(d.draw(category));
      assert.equal(deck.length, Math.min(8, eligible.length));
      assert.equal(new Set(deck.map(c => c.id)).size, deck.length);
      assert.ok(deck.every(c => c.category === category && c.quiz !== false));
      const allocated = count(deck.map(c => c.season));
      for (const season of Object.keys(available)) {
        assert.ok((allocated[season] || 0) >= Math.min(2, available[season]),
          category + " should keep room for " + season);
      }
      const possibleMonths = seasons.reduce((n, season) => n +
        Math.min(allocated[season] || 0, new Set(eligible.filter(c => c.season === season).map(c => c.month)).size), 0);
      assert.equal(new Set(deck.map(c => c.month)).size, possibleMonths);
      deck.forEach(c => { d.show(category, c); seen.add(c.id); });
    }
    assert.equal(seen.size, eligible.length);
  }
});

const fixture = (id, category, season, month, quiz) => ({ id, category, season, month, quiz });
const unchanged = input => [...input];

test("a constrained month is reserved without losing a feasible balanced mixed hand", () => {
  const f = fixture;
  const catalog = [
    f("flexible", "event", "spring", 3),
    f("alternate", "event", "spring", 4),
    f("constrained", "flower", "spring", 3),
    f("spring", "fruit", "spring", 5),
    f("event-summer", "event", "summer", 6),
    f("life-summer", "life", "summer", 7),
    f("vegetable-summer", "vegetable", "summer", 8),
    f("flower-autumn", "flower", "autumn", 9),
    f("life-autumn", "life", "autumn", 10),
    f("vegetable-winter", "vegetable", "winter", 12),
    f("fruit-winter", "fruit", "winter", 1),
    f("gallery-only", "event", "winter", 2, false),
  ];
  const hand = Array.from(dealer(catalog, unchanged).draw("all"));
  assert.equal(new Set(hand.map(c => c.month)).size, 10);
  assert.ok(hand.some(c => c.id === "alternate"));
  assert.ok(hand.some(c => c.id === "constrained"));
  assert.ok(!hand.some(c => c.id === "gallery-only"));
  assert.deepEqual(Object.values(count(hand.map(c => c.category))), [2,2,2,2,2]);
  assert.ok(hand.slice(1).every((card, i) => card.season !== hand[i].season));
});

test("undersized or empty pools terminate, deduplicate IDs and exclude gallery-only cards", () => {
  const f = fixture;
  const a = f("a", "event", "winter", 1);
  const b = f("b", "event", "winter", 1);
  const d = dealer([a, b, a, f("gallery", "life", "autumn", 9, false)], unchanged);
  for (const category of ["all", "event"]) {
    const hand = Array.from(d.draw(category));
    assert.deepEqual(hand.map(c => c.id), ["a", "b"]);
    assert.deepEqual(hand.map(c => c.month), [1, 1]);
    hand.forEach(c => d.show(category, c));
  }
  assert.deepEqual(Array.from(d.draw("empty")), []);
  assert.deepEqual(Array.from(d.draw("life")), []);
  assert.deepEqual(Array.from(dealer([], unchanged).draw("all")), []);
});

test("replays expose the full scored pool and drawing alone does not mark cards seen", () => {
  const f = fixture;
  const catalog = categories.flatMap((category, i) => [
    f(`spring-${category}`, category, "spring", 3 + i % 3),
    f(`summer-${category}`, category, "summer", 6 + i % 3),
    f(`autumn-${category}`, category, "autumn", 9 + i % 3),
    f(`winter-${category}`, category, "winter", [12, 1, 2][i % 3]),
  ]);
  // Each category and the mixed mode keep separate exposure histories.
  const focused = [
    f("a", "event", "spring", 3), f("b", "event", "spring", 4),
    f("surplus", "event", "spring", 5),
    f("c", "event", "summer", 6), f("d", "event", "summer", 7),
    f("e", "event", "autumn", 9), f("f", "event", "autumn", 10),
    f("g", "event", "winter", 12), f("h", "event", "winter", 1),
  ];
  const d = dealer([...catalog.filter(c => c.category !== "event"), ...focused], unchanged);
  const first = Array.from(d.draw("event"), c => c.id);
  for (let i = 0; i < 40; i++) assert.deepEqual(Array.from(d.draw("event"), c => c.id), first);
  for (const [mode, expected] of [["event", focused.length], ["all", catalog.length - 4 + focused.length]]) {
    const exposed = new Set();
    for (let i = 0; i < 12; i++) {
      const hand = Array.from(d.draw(mode));
      assert.equal(new Set(hand.map(c => c.id)).size, mode === "all" ? 10 : 8);
      hand.forEach(card => { exposed.add(card.id); d.show(mode, card); });
    }
    assert.equal(exposed.size, expected);
  }
});
