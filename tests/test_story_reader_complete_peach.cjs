const { existsSync, readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const test = require("node:test");

const root = resolve(__dirname, "..");
const read = path => readFileSync(resolve(root, path));
const { reading, ordering, pages, legacyPages } = vm.runInNewContext([
  read("js/story-order-data.js").toString("utf8"), read("js/story-order-en.js").toString("utf8"),
  "({reading:STORY_READING_STORIES,ordering:STORY_ORDER_STORIES,pages:storyReadingPages,legacyPages:baselineStoryReadingPages})",
].join("\n"));

const peach = [
  [
    "river",
    "images/story-reader/peach-river.webp"
  ],
  [
    "home",
    "images/story-order/peach-home-dark-hair.webp"
  ],
  [
    "grow",
    "images/story-reader/peach-grow.webp"
  ],
  [
    "trouble",
    "images/story-reader/peach-trouble.webp"
  ],
  [
    "dumplings",
    "images/story-reader/peach-dumplings.webp"
  ],
  [
    "trip",
    "images/story-order/peach-trip-jinbaori.webp"
  ],
  [
    "friends",
    "images/story-order/peach-friends-jinbaori.webp"
  ],
  [
    "island",
    "images/story-reader/peach-island.webp"
  ],
  [
    "gate",
    "images/story-reader/peach-gate.webp"
  ],
  [
    "oni",
    "images/story-order/peach-oni-surrender-v3.webp"
  ],
  [
    "return",
    "images/story-order/peach-return-jinbaori.webp"
  ]
];

test("Momotaro's complete Reader chapter keeps five published illustration paths and all stable IDs", () => {
  for (const lang of ["ja", "en"]) {
    for (const story of reading) {
      const actual = pages(story, lang);
      const original = legacyPages(story, lang);
      if (story.id !== "peach") assert.deepEqual(actual, original, story.id);
      for (const page of actual) {
        assert.ok(page.image, story.id + "/" + page.id);
        assert.ok(existsSync(resolve(root, page.image)), page.image);
      }
      if (story.id !== "peach") continue;
      assert.deepEqual(Array.from(actual, p => [p.id, p.image]), peach);
      const old = new Map(original.map(p => [p.id, p]));
      for (const page of actual) {
        const expected = old.get(page.id);
        if (expected) assert.deepEqual([page.image, page.alt], [expected.image, expected.alt]);
        assert.ok(page.caption.trim());
        assert.ok(page.alt.trim());
        const bytes = read(page.image);
        assert.equal(bytes.subarray(0, 4).toString(), "RIFF");
        assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
        if (lang === "ja") {
          assert.doesNotMatch(page.caption + page.alt, /\p{Script=Han}/u);
          assert.ok([...page.caption.replace(/\s/g, "")].length <= 60, page.id);
        }
      }
    }
  }
  const order = ordering.find(story => story.id === "peach");
  assert.deepEqual(Array.from(order.cuts[3]), ["home", "oni", "return"]);
  assert.deepEqual(Array.from(order.cuts[4]), ["home", "friends", "oni", "return"]);
  assert.deepEqual(Array.from(order.cuts[5]), ["home", "trip", "friends", "oni", "return"]);
});
