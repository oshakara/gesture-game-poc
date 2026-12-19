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
    "thumbelina",
    "pad",
    "thumbelina-pad-clear.webp",
    "7dbd3dba3f91362c81afea0e2a02cdae9cd659ff3f753fd934be7611127a7816"
  ],
  [
    "puss-in-boots",
    "river",
    "puss-in-boots-river-clear.webp",
    "060a9c7ac6a381e9f68195dc231d4b7e560bdbc90bae0d3cecf7f662d8e68e84"
  ],
  [
    "aladdin",
    "cave",
    "aladdin-cave-clear.webp",
    "90ef14ca9365c7af9153d25ad088bd30f400f2332bc0753032f80dcd7d9bb14a"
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
