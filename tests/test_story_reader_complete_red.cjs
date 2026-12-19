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

const red = [
  [
    "basket",
    "images/story-order/red-basket.webp"
  ],
  [
    "path",
    "images/story-reader/red-path.webp"
  ],
  [
    "meet-wolf",
    "images/story-reader/red-meet-wolf.webp"
  ],
  [
    "flowers",
    "images/story-order/red-flowers.webp"
  ],
  [
    "grandma",
    "images/story-reader/red-grandma-v1.webp"
  ],
  [
    "bed",
    "images/story-order/red-bed.webp"
  ],
  [
    "ears",
    "images/story-reader/red-ears.webp"
  ],
  [
    "mouth",
    "images/story-reader/red-mouth.webp"
  ],
  [
    "snore",
    "images/story-order/red-snore.webp"
  ],
  [
    "hug",
    "images/story-order/red-hug.webp"
  ],
  [
    "promise",
    "images/story-reader/red-promise.webp"
  ]
];

test("Red's complete Reader chapter keeps six published illustration paths and all stable IDs", () => {
  for (const lang of ["ja", "en"]) {
    for (const story of reading) {
      const actual = pages(story, lang);
      const original = legacyPages(story, lang);
      if (story.id !== "red") assert.deepEqual(actual, original, story.id);
      for (const page of actual) {
        assert.ok(page.image, story.id + "/" + page.id);
        assert.ok(existsSync(resolve(root, page.image)), page.image);
      }
      if (story.id !== "red") continue;
      assert.deepEqual(Array.from(actual, p => [p.id, p.image]), red);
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
  const order = ordering.find(story => story.id === "red");
  assert.deepEqual(Array.from(order.cuts[3]), ["basket", "bed", "hug"]);
  assert.deepEqual(Array.from(order.cuts[4]), ["basket", "flowers", "bed", "hug"]);
  assert.deepEqual(Array.from(order.cuts[5]), ["basket", "flowers", "bed", "snore", "hug"]);
});
