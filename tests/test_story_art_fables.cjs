const { assertSharedCompatibility } = require("./story-art-stable-compat.js");
const polish = require("./story-art-polish-paths.json");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const test = require("node:test");

const root = resolve(__dirname, "..");
const source = file => readFileSync(resolve(root, "js", file), "utf8");
const { catalog, quiz, imagePath, readingPages } = vm.runInNewContext(
  [source("story-order-data.js"), source("story-order-en.js"),
    "({catalog:STORY_READING_STORIES,quiz:STORY_ORDER_STORIES,imagePath:storySceneImagePath,readingPages:storyReadingPages})"
  ].join("\n")
);
const replacements = [
  {
    "story": "lion-mouse",
    "scene": "gnaw",
    "old_sha256": "b4dfc80e0eb05a07f95cb5a66b44198e8885951af723f352273de5e095ee3232",
    "new_file": "images/story-order/lion-mouse-gnaw-clear.webp"
  },
  {
    "story": "gold-silver-axe",
    "scene": "silver",
    "old_sha256": "e87682a6d10a82c89e241d1dd114627db6f7e58b88828b7cfdad8ecb1ede4b97",
    "new_file": "images/story-order/gold-silver-axe-silver-clear.webp"
  },
  {
    "story": "bunbuku",
    "scene": "retire",
    "old_sha256": "3a9105b6627b5c49aa0c08525c7071ad3bea8934118aca25b6387b897db03d6f",
    "new_file": "images/story-order/bunbuku-retire-clear.webp"
  },
  {
    "story": "rapunzel",
    "scene": "tower",
    "old_sha256": "f48fa04e6a99e1c35061c6849d86f8cf8a77d69db43fa2df3be5b241fce5c6b9",
    "new_file": "images/story-order/rapunzel-tower-clear.webp"
  },
  {
    "story": "hansel-gretel",
    "scene": "oven",
    "old_sha256": "e1894fbf0db2e120ba7f7ba61ce43e0780fe759bd8f1ce6d8ecb077dba62796e",
    "new_file": "images/story-order/hansel-gretel-oven-clear.webp"
  },
  {
    "story": "sarukani",
    "scene": "allies",
    "old_sha256": "520cbcf17f5824d807f62ac94b4452a4eb3451090e6e89142a9b1e554d02a2fb",
    "new_file": "images/story-order/sarukani-allies-clear.webp"
  },
  {
    "story": "gold-silver-axe",
    "scene": "reward",
    "old_sha256": "931bfe90809771dd43641c7fdd55f0e700fc892096129fec2fe7ec4ebc450702",
    "new_file": "images/story-order/gold-silver-axe-reward-clear.webp"
  }
];

test("fables keep compatible art and share revised paths in both locales", () => {
  for (const { story: id, scene, old_sha256, new_file } of replacements) {
    const story = catalog.find(item => item.id === id);
    assert.ok(story);
    const key = id + "/" + scene;
    const active = polish.order[key] ?? new_file;
    assert.equal(imagePath(story, scene), active);
    assert.equal(quiz.includes(story), id !== "rapunzel");
    const original = readFileSync(resolve(root, "images/story-order", `${id}-${scene}.webp`));
    const compatibility = polish.normalizedShared?.[key];
    if (compatibility) {
      assert.deepEqual(original, readFileSync(resolve(root, compatibility)), key);
    } else {
      assertSharedCompatibility(key, original, old_sha256, root);
    }
    const revised = readFileSync(resolve(root, new_file));
    assert.notDeepEqual(revised, original);
    assert.equal(revised.subarray(0, 4).toString(), "RIFF");
    assert.equal(revised.subarray(8, 12).toString(), "WEBP");
    for (const locale of ["ja", "en"]) {
      assert.equal(readingPages(story, locale).find(page => page.id === scene).image, polish.reader[key] ?? active);
    }
  }
});
