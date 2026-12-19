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
    "ofuda",
    "escape",
    "ofuda-escape-clear.webp",
    "d91cfc35cbaaca00310d8a21d9cffb7e19b268176eac13355cfc35ff80e993c2"
  ],
  [
    "ofuda",
    "river",
    "ofuda-river-clear.webp",
    "fae69dbda77fc7e00d1a5ed600b0246969b18ce3fb5d1f7f0ac1e6e4d620bbb5"
  ],
  [
    "ofuda",
    "sand",
    "ofuda-sand-clear.webp",
    "e2c75df6fc49e7cd3a0bdc33ff193b633d809a666b1fc0fe46a941840facf8fc"
  ],
  [
    "chikara",
    "monster",
    "chikara-monster-clear.webp",
    "e23305036ddd8d489a862726df48cf408bc6934e30e3de29a48b97ba4d42456c"
  ],
  [
    "midas",
    "ears",
    "midas-ears-clear.webp",
    "5b750f6f6f4d86518c7bc9eecbd5b0baf3db35cba06c88935c580453fdf46ad4"
  ],
  [
    "midas",
    "reeds",
    "midas-reeds-clear.webp",
    "d3bd2da2e1d22df0b45ba01ab98617ad4fc0a3c5fe20d3992742308072e500b5"
  ],
  [
    "midas",
    "reveal",
    "midas-reveal-clear.webp",
    "64d8203ce87da1053a7440c55ae8c6606d9445a09ab701187881c9ae827b5121"
  ]
];
test("world story revisions are shared and every replaced image keeps its original bytes", () => {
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
    const compatibility = polish.normalizedShared?.[key];
    if (compatibility) {
      assert.deepEqual(bytes, readFileSync(resolve(root, compatibility)), key);
    } else {
      assert.equal(createHash("sha256").update(bytes).digest("hex"), oldSha);
    }
    assert.equal(readFileSync(resolve(root, path)).subarray(8,12).toString(), "WEBP");
  }
});
