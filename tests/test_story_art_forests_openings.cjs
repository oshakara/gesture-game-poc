const face = require("./story-art-face-continuity.json");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { createHash } = require("node:crypto");
const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert/strict");
const root = resolve(__dirname, "..");
const src = name => readFileSync(resolve(root, "js", name), "utf8");
const { reading, ordering, imagePath, pages } = vm.runInNewContext([
  src("story-order-data.js"), src("story-order-en.js"),
  "({reading: STORY_READING_STORIES, ordering: STORY_ORDER_STORIES, imagePath: storySceneImagePath, pages: storyReadingPages})",
].join("\n"));
const revisions = [
  [
    "shepherd-wolf",
    "watch",
    "4f465ab427daaa9ef45e5663d2f91449dff5aeb51c6a5a772c7012d7226dcb9d",
    "365ea8db8442ba1449e2c96327d682c2098351686fa7f89076b1faac956dc4fa"
  ],
  [
    "warashibe",
    "straw",
    "2bc3af86d7421f43d5b09097e11891805d89f071bdf66a48672c974c32bc8bfe",
    "b5a640975b8a4c81475f284ca8e098b32ff8b64c3c8f7d7f190f12a198087210"
  ]
];
const hash = path => createHash("sha256").update(readFileSync(resolve(root, path))).digest("hex");
test("forest opening cards use verified art in both modes without changing old files", () => {
  for (const [storyId, sceneId, oldSha, newSha] of revisions) {
    const story = reading.find(s => s.id === storyId);
    assert.ok(ordering.includes(story), storyId);
    const before = `images/story-order/${storyId}-${sceneId}.webp`;
    const after = `images/story-order/${storyId}-${sceneId}-clear.webp`;
    const active = face[storyId + "/" + sceneId]?.new ?? after;
    assert.equal(imagePath(story, sceneId), active);
    for (const lang of ["ja", "en"]) {
      assert.equal(pages(story, lang).find(page => page.id === sceneId).image, active);
    }
    assert.equal(hash(before), oldSha);
    assert.equal(hash(after), newSha);
  }
});
