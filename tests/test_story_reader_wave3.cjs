const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const test = require("node:test");

const root = resolve(__dirname, "..");
const read = file => readFileSync(resolve(root, file));
const { reading, ordering, pages, legacyPages } = vm.runInNewContext([
  read("js/story-order-data.js").toString("utf8"),
  read("js/story-order-en.js").toString("utf8"),
  "({reading:STORY_READING_STORIES,ordering:STORY_ORDER_STORIES,pages:storyReadingPages,legacyPages:legacyStoryReadingPages})",
].join("\n"));

// Explicit fixture: the same approved panel never silently becomes a placeholder.
const wave3 = {
  "cinderella": [
    [
      "housework",
      null
    ],
    [
      "invitation",
      "images/story-order/cinderella-invitation.webp"
    ],
    [
      "fairy",
      null
    ],
    [
      "carriage",
      "images/story-order/cinderella-carriage.webp"
    ],
    [
      "deadline",
      null
    ],
    [
      "dance",
      "images/story-order/cinderella-dance.webp"
    ],
    [
      "stairs",
      "images/story-order/cinderella-stairs-clear.webp"
    ],
    [
      "search",
      null
    ],
    [
      "fit",
      "images/story-order/cinderella-fit-clear.webp"
    ],
    [
      "wedding",
      "images/story-reader/cinderella-wedding-v1.webp"
    ]
  ],
  "bremen": [
    [
      "donkey",
      null
    ],
    [
      "dog",
      null
    ],
    [
      "cat",
      null
    ],
    [
      "rooster",
      null
    ],
    [
      "walk",
      "images/story-order/bremen-walk.webp"
    ],
    [
      "peek",
      "images/story-order/bremen-peek.webp"
    ],
    [
      "stack",
      "images/story-order/bremen-stack-clear.webp"
    ],
    [
      "flee",
      "images/story-order/bremen-flee-polish-v2.webp"
    ],
    [
      "meal",
      "images/story-order/bremen-meal.webp"
    ],
    [
      "stay",
      null
    ]
  ],
  "hansel-gretel": [
    [
      "abandon-plan",
      null
    ],
    [
      "stones",
      null
    ],
    [
      "pebbles",
      "images/story-reader/hansel-gretel-pebbles-v1.webp"
    ],
    [
      "trail",
      null
    ],
    [
      "crumbs",
      "images/story-order/hansel-gretel-crumbs.webp"
    ],
    [
      "house",
      "images/story-order/hansel-gretel-house.webp"
    ],
    [
      "taste",
      null
    ],
    [
      "cage",
      "images/story-order/hansel-gretel-cage.webp"
    ],
    [
      "bone",
      null
    ],
    [
      "oven-trick",
      null
    ],
    [
      "oven",
      "images/story-order/hansel-gretel-oven-clear.webp"
    ],
    [
      "rescue",
      null
    ],
    [
      "treasure",
      null
    ],
    [
      "home",
      "images/story-order/hansel-gretel-home.webp"
    ]
  ]
};

test("Reader wave 3 retains 17 published assets, adds 17 explicit placeholders and preserves legacy scene IDs", () => {
  let total = 0, pictured = 0, placeholders = 0;
  for (const story of reading) {
    const expected = wave3[story.id];
    for (const lang of ["ja", "en"]) {
      const chapter = pages(story, lang);
      const original = legacyPages(story, lang);
      if (lang === "ja") total += chapter.length;
      if (!expected) {
        assert.deepEqual(chapter, original, story.id);
        continue;
      }
      assert.deepEqual(Array.from(chapter, p => [p.id, p.image]), expected, story.id);
      assert.equal(new Set(chapter.map(p => p.id)).size, expected.length);
      assert.deepEqual(expected.filter(([, image]) => image).map(([id]) => id), Array.from(original, p => p.id));
      for (const page of chapter) {
        assert.ok(page.alt.trim() && page.caption.trim(), story.id + "/" + page.id);
        if (lang === "ja") {
          assert.doesNotMatch(page.caption + page.alt, /\p{Script=Han}/u);
          assert.ok([...page.caption.replace(/\s/g, "")].length <= 60, page.id);
        }
        if (page.image) {
          const old = original.find(item => item.id === page.id);
          assert.equal(page.image, old.image, page.id);
          assert.equal(page.alt, old.alt, page.id);
          const bytes = read(page.image);
          assert.equal(bytes.subarray(0, 4).toString(), "RIFF");
          assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
          if (lang === "ja") pictured++;
        } else {
          assert.equal(page.image, null, page.id);
          if (lang === "ja") placeholders++;
        }
      }
    }
  }
  assert.equal(total, 388);
  assert.equal(pictured, 17);
  assert.equal(placeholders, 17);
  assert.equal(ordering.length, 45);
  for (const name of Object.keys(wave3)) {
    const book = ordering.find(story => story.id === name);
    assert.ok(book, name);
    for (const count of [3, 4, 5]) {
      assert.equal(book.cuts[count].length, count, name);
      for (const scene of book.cuts[count]) assert.ok(book.scenes[scene], scene);
    }
  }
});

test("Wave 3 captions preserve the speaker, fitting scene and reason for using breadcrumbs in both languages", () => {
  const revised = [
  [
    "cinderella",
    "fit",
    "おねえさんたちには きつい くつが、シンデレラには ぴったり。つかいは、さがしていた ひとだと わかりました。",
    "The slipper was too tight for her stepsisters, but it fit Cinderella perfectly. The messenger knew she was the person he had been sent to find."
  ],
  [
    "bremen",
    "cat",
    "ねずみを とれなくなった ねこも いました。ろばと いぬは「いっしょに おんがくを やろう」と さそいました。",
    "They met a cat who could no longer catch mice. 'Come make music with us,' said the donkey and the dog."
  ],
  [
    "hansel-gretel",
    "trail",
    "とに かぎが かかっていて、こんどは こいしを ひろえませんでした。ヘンゼルは かわりに、みちに パンくずを おとしました。",
    "This time the door was locked, so Hansel could not gather any pebbles. On the way into the woods, he dropped breadcrumbs instead."
  ]
];
  for (const [book, id, japanese, english] of revised) {
    const story = reading.find(item => item.id === book);
    assert.equal(pages(story, "ja").find(item => item.id === id).caption, japanese);
    assert.equal(pages(story, "en").find(item => item.id === id).caption, english);
  }
});
