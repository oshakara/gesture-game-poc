const polish = require("./story-art-polish-paths.json");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { createHash } = require("node:crypto");
const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert/strict");
const root = resolve(__dirname, "..");
const src = name => readFileSync(resolve(root, "js", name), "utf8");
const { reading, imagePath, pages } = vm.runInNewContext([
  src("story-order-data.js"), src("story-order-en.js"),
  "({reading: STORY_READING_STORIES, imagePath: storySceneImagePath, pages: storyReadingPages})",
].join("\n"));
const replacements = [
  [
    "kaguya",
    "moon",
    "kaguya-moon-clear.webp",
    "f11c1992b5624125f3b4e5b9f98415779ac87dd3e3bf79c03fb4e3df30982502"
  ],
  [
    "kaguya",
    "return",
    "kaguya-return-clear.webp",
    "2cba35d55353f241173ca4f7fb6ba1415fa1ee235ec8ac581d1c731ed4ada396"
  ],
  [
    "three-pigs",
    "blow",
    "three-pigs-blow-clear.webp",
    "1c87ef8e801fe06ee70c5ead627450b727e7e104bddd7e6a54af904b03e4f708"
  ],
  [
    "omusubi",
    "down",
    "omusubi-down-clear.webp",
    "6d0a78de202c851c8d5682a681dadc815eee640444f8e23e38d1023840dfa72d"
  ]
];
test("farewell and flight illustrations are shared and every replaced image keeps its original bytes", () => {
  for (const [storyId, sceneId, filename, oldSha] of replacements) {
    const story = reading.find(s => s.id === storyId);
    const path = `images/story-order/${filename}`;
    const key = storyId + "/" + sceneId;
    const active = polish.order[key] ?? path;
    assert.equal(imagePath(story, sceneId), active);
    for (const lang of ["ja", "en"]) {
      assert.equal(pages(story, lang).find(page => page.id === sceneId).image, polish.reader[key] ?? active);
    }
    const bytes = readFileSync(resolve(root, "images/story-order", `${storyId}-${sceneId}.webp`));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), oldSha);
    assert.equal(readFileSync(resolve(root, path)).subarray(8,12).toString(), "WEBP");
  }
});
