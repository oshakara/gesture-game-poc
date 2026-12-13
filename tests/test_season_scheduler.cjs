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

test("mixed rounds distribute category and season, rotating across all 12 months", () => {
  for (let seed = 1; seed <= 12; seed++) {
    const d = dealer(cards, seededShuffle(seed));
    const months = new Set();
    const covered = new Set();
    const seasonTotals = {};
    for (let round = 0; round < 30; round++) {
      const deck = Array.from(d.draw("all"));
      assert.equal(new Set(deck.map(c => c.id)).size, 10);
      assert.deepEqual(Object.values(count(deck.map(c => c.season))).sort(), [2,2,3,3]);
      assert.deepEqual(Object.values(count(deck.map(c => c.category))), [2,2,2,2,2]);
      assert.ok(deck.slice(1).every((card, i) => card.season !== deck[i].season));
      deck.forEach(c => {
        d.show("all", c);
        months.add(c.month);
        covered.add(c.id);
        seasonTotals[c.season] = (seasonTotals[c.season] || 0) + 1;
      });
    }
    assert.equal(months.size, 12);
    assert.equal(covered.size, cards.length);
    assert.ok(Math.max(...Object.values(seasonTotals)) - Math.min(...Object.values(seasonTotals)) <= 4);
  }
});

test("months do not outweigh card variety; tied cards follow only shuffled order", () => {
  const catalog = [
    ...Array.from({length:8}, (_,n) => ({ id: "april"+n, category: "flower", season: "spring", month: 4 })),
    ...Array.from({length:2}, (_,n) => ({ id: "march"+n, category: "flower", season: "spring", month: 3 })),
  ];
  const totals = {};
  let repeatedMonthRounds = 0;
  const mixed = catalog.concat(
    ...categories.filter(key => key !== "flower").map(category =>
      seasons.map((season,i) => ({category,season,id:category+i,month:[5,8,11,2][i]}))));
  for (let seed = 1; seed <= 20; seed++) {
    const d = dealer(mixed, seededShuffle(seed));
    const hand = Array.from(d.draw("all"));
    repeatedMonthRounds += hand.filter(c => c.id.startsWith("april")).length === 2;
    hand.filter(c => c.category === "flower").forEach(c => { totals[c.id] = (totals[c.id] || 0) + 1; });
  }
  assert.ok(repeatedMonthRounds > 0);
  assert.ok((totals.march0 || 0) < 12 && (totals.march1 || 0) < 12);

  // With otherwise identical positions in the calendar and no history,
  // the shuffle breaks ties. The scheduler must not inspect any other card
  // metadata when ranking cards, in either all-mode or any category.
  const forward = input => [...input];
  const backward = input => [...input].reverse();
  const tied = categories.flatMap(category =>
    Array.from({length: 12}, (_, i) => new Proxy(
      { id: category + i, category, season: "spring", month: 4 },
      {
        get(card, key) {
          assert.ok(Object.hasOwn(card, key), "unexpected ranking field: " + String(key));
          return card[key];
        },
      })));
  for (const mode of ["all", ...categories]) {
    const idsByCategory = shuffle => {
      const hand = Array.from(dealer(tied, shuffle).draw(mode));
      return Object.fromEntries((mode === "all" ? categories : [mode]).map(category => [
        category, hand.filter(c => c.category === category).map(c => c.id),
      ]));
    };
    const size = mode === "all" ? 2 : 8;
    for (const [shuffle, indices] of [
      [forward, Array.from({length: size}, (_, i) => i)],
      [backward, Array.from({length: size}, (_, i) => 11 - i)],
    ]) {
      for (const [category, ids] of Object.entries(idsByCategory(shuffle))) {
        assert.deepEqual(ids, indices.map(i => category + i));
      }
    }
  }

});

test("category replay keeps broad seasonal variety but does not fix sparse-season cards", () => {
  for (const category of categories) {
    for (let seed = 1; seed <= 12; seed++) {
      const d = dealer(cards, seededShuffle(seed));
      const seen = new Set();
      const eligible = cards.filter(c => c.category === category);
      let previous = new Set(), sharedCounts = [];
      const shown = {};
      for (let round = 0; round < 16; round++) {
        const deck = Array.from(d.draw(category));
        assert.equal(deck.length, 8);
        assert.equal(new Set(deck.map(c => c.id)).size, deck.length);
        assert.ok(deck.every(c => c.category === category));
        assert.ok(new Set(deck.map(c => c.season)).size >= 3, category);
        if (round) sharedCounts.push(deck.filter(c => previous.has(c.id)).length);
        previous = new Set(deck.map(c => c.id));
        deck.forEach(c => { d.show(category, c); seen.add(c.id); shown[c.id] = (shown[c.id] || 0) + 1; });
      }
      assert.equal(seen.size, eligible.length);
      assert.ok(Math.max(...sharedCounts) <= 3, category);
      if (category === "fruit" || category === "life") {
        assert.ok(Math.max(...Object.values(shown)) < 16, category + " has no fixed cards");
        assert.ok(sharedCounts.reduce((a,b) => a+b,0) / sharedCounts.length <= 2, category);
      }
    }
  }
});

const fixture = (id, category, season, month) => ({ id, category, season, month });
const unchanged = input => [...input];

test("fruit additions preserve feasible variety without fixing a rare card in every round", () => {
  // The 15 cards in the merged season catalog; the next two cards are trial
  // shapes, so this regression still runs if the art is reviewed separately.
  const before = new Set(["strawberry", "loquat", "spring-melon", "cherry", "watermelon",
    "peach", "pineapple", "chestnut", "japanese-pear", "persimmon", "koshu-grapes",
    "fuji-apple", "fig", "quince", "mikan"]);
  const baseline = Array.from(cards.filter(c => before.has(c.id)));
  assert.equal(baseline.length, before.size);
  const expanded = baseline.concat([
    fixture("mango-trial", "fruit", "summer", 7),
    fixture("yuzu-trial", "fruit", "winter", 12),
  ]);
  for (const catalog of [baseline, expanded]) {
    for (let seed = 1; seed <= 24; seed++) {
      const rounds = 16, shown = {};
      const d = dealer(catalog, seededShuffle(seed));
      let previous = new Set(), overlap = 0;
      for (let round = 0; round < rounds; round++) {
        const hand = Array.from(d.draw("fruit"));
        assert.equal(hand.length, 8);
        assert.equal(new Set(hand.map(c => c.id)).size, hand.length);
        assert.ok(new Set(hand.map(c => c.season)).size >= 3,
          JSON.stringify({catalog: catalog.length, seed, round, hand: hand.map(c => c.id)}));
        const repeats = hand.filter(c => previous.has(c.id)).length;
        assert.ok(repeats <= 3);
        overlap += repeats;
        previous = new Set(hand.map(c => c.id));
        hand.forEach(c => { d.show("fruit", c); shown[c.id] = (shown[c.id] || 0) + 1; });
      }
      assert.equal(Object.keys(shown).length, catalog.length);
      assert.ok(Math.max(...Object.values(shown)) < rounds, "rare cards must rotate out");
      assert.ok(overlap / (rounds - 1) <= 2);
    }
  }
});

test("two-season categories draw from both feasible seasons without forcing a third", () => {
  const catalog = ["spring", "winter"].flatMap((season, n) =>
    Array.from({length: 6}, (_, i) => fixture(season + i, "event", season, [3, 12][n])));
  const d = dealer(catalog, seededShuffle(8));
  for (let round = 0; round < 12; round++) {
    const hand = Array.from(d.draw("event"));
    assert.equal(hand.length, 8);
    assert.equal(new Set(hand.map(c => c.id)).size, 8);
    assert.deepEqual([...new Set(hand.map(c => c.season))].sort(), ["spring", "winter"]);
    hand.forEach(c => d.show("event", c));
  }
});

test("undersized or empty pools terminate and deduplicate IDs", () => {
  const f = fixture;
  const a = f("a", "event", "winter", 1);
  const b = f("b", "event", "winter", 1);
  const d = dealer([a, b, a], unchanged);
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
