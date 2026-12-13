"use strict";
const { readFileSync } = require("node:fs");
const test = require("node:test");
const assert = require("node:assert/strict");
const { runInNewContext } = require("node:vm");
const { cards, dealer } = runInNewContext(
  readFileSync("js/season-cards.js", "utf-8") +
  readFileSync("js/season-dealer.js", "utf-8") +
  "({cards: SEASON_CARDS, dealer: makeSeasonDealer})");
const toJSON = x => JSON.parse(JSON.stringify(x));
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

test("132 unique cards balance category, season and month", () => {
  assert.equal(cards.length, 132);
  assert.equal(new Set(cards.map(c => c.id)).size, cards.length);
  assert.equal(new Set(cards.map(c => c.label)).size, cards.length);
  assert.equal(new Set(cards.map(c => c.image)).size, cards.length);
  assert.deepEqual(count(cards.map(c => c.category)), {event:24, flower:36, life:24, vegetable:24, fruit:24});
  for (const month of Array.from({length: 12}, (_, k) => k + 1)) {
    const selected = cards.filter(c => c.month === month);
    assert.equal(new Set(selected.map(c => c.season)).size, 1);
    assert.equal(selected[0].season, seasons[Math.floor(((month + 9) % 12) / 3)]);
    for (const category of categories) {
      const n = selected.filter(c => c.category === category).length;
      assert.ok(category === "flower" ? [2, 3, 4].includes(n) : n === 2);
    }
  }
  assert.equal(cards.filter(c => c.category === "flower" && !c.plantFocus).length, 33);
  assert.deepEqual(count(cards.filter(c => c.plantFocus).map(c => c.season)),
    {spring:1, autumn:1, winter:1});
  assert.equal(cards.find(c => c.id === "horsetail").category, "flower");
  assert.equal(cards.find(c => c.id === "horsetail").image, "season/horsetail");
  const pear = cards.find(c => c.id === "japanese-pear");
  assert.equal(pear.label, "なし");
  assert.match(pear.note, /なつの おわりから とれる/);
  const balsam = cards.find(c => c.id === "garden-balsam");
  assert.deepEqual([balsam.label, balsam.category, balsam.season, balsam.month],
    ["ほうせんか", "flower", "summer", 8]);
  for (const season of seasons) {
    const selected = cards.filter(c => c.season === season);
    assert.deepEqual(count(selected.map(c => c.category)), {event:6, flower:9, life:6, vegetable:6, fruit:6});
  }
});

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
    for (let round = 0; round < 10; round++) {
      const deck = Array.from(d.draw(category));
      assert.equal(deck.length, 8);
      assert.equal(new Set(deck.map(c => c.month)).size, 8);
      assert.ok(deck.every(c => c.category === category));
      assert.deepEqual(Object.values(count(deck.map(c => c.season))), [2,2,2,2]);
      deck.forEach(c => { d.show(category, c); seen.add(c.id); });
    }
    assert.equal(seen.size, cards.filter(c => c.category === category).length);
  }
});

// Canonical month/category assignments from the editorial catalog. A swap
// across two months could preserve every quota but teach a wrong answer.
test("the published IDs keep their researched month and category", () => {
  const expected = [
    "event:new-year event:seven-herb-porridge flower:adonis flower:coral-berry flower:japanese-daffodil flower:wintersweet fruit:mikan fruit:yellow-lemon life:snow life:visible-breath vegetable:long-leek vegetable:napa-cabbage",
    "event:setsubun event:valentines-day flower:early-plum flower:setsubun-grass fruit:iyokan fruit:kumquat life:gloves life:snow-ropes vegetable:broccoli vegetable:spinach",
    "event:graduation event:hina flower:horsetail flower:rape-blossom flower:sakura flower:white-magnolia fruit:dekopon fruit:hassaku life:cedar-pollen-sneeze life:skylark vegetable:butterbur vegetable:spring-cabbage",
    "event:enrollment event:hanami flower:azalea flower:dandelion flower:tulip fruit:amanatsu fruit:strawberry life:swallow life:tadpoles vegetable:bamboo-shoot vegetable:snow-pea",
    "event:children-day event:mothers-day flower:field-poppy flower:wisteria fruit:loquat fruit:spring-melon life:fresh-leaves life:rice-planting vegetable:broad-bean vegetable:young-onion",
    "event:fathers-day event:reed-ring flower:gardenia flower:hydrangea flower:iris fruit:cherry fruit:green-plum life:fireflies life:rainy-commute vegetable:cucumber vegetable:zucchini",
    "event:sea-day event:tanabata flower:rose-of-sharon flower:tiger-lily flower:water-lily fruit:blueberry fruit:watermelon life:pool-float life:shaved-ice vegetable:corn vegetable:tomato",
    "event:festival event:mountain-day flower:garden-balsam flower:morning-glory flower:sunflower fruit:peach fruit:plum life:cicada-shell life:hand-fan vegetable:edamame vegetable:okra",
    "event:respect-aged-day event:tsukimi flower:bush-clover flower:spider-lily fruit:chestnut fruit:japanese-pear life:bell-cricket life:rice-cutting vegetable:ginger vegetable:peanut",
    "event:halloween event:sports-day flower:cosmos flower:japanese-anemone flower:orange-osmanthus flower:pampas-grass fruit:koshu-grapes fruit:persimmon life:acorn-picking life:red-dragonfly vegetable:burdock vegetable:sweet-potato",
    "event:rooster-fair event:shichi-go-san flower:chrysanthemum flower:leopard-plant flower:thoroughwort fruit:fuji-apple fruit:la-france life:maple life:swan-arrival vegetable:taro vegetable:yam",
    "event:christmas event:new-years-eve flower:camellia flower:loquat-flower flower:poinsettia fruit:kiwi fruit:yuzu life:frost-needles life:kotatsu vegetable:daikon vegetable:lotus-root"
  ];
  for (let month = 1; month <= expected.length; month++) {
    assert.equal(toJSON(cards).filter(c => c.month === month)
      .map(c => c.category + ":" + c.id).sort().join(" "), expected[month - 1]);
  }
});

