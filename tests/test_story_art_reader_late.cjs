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
    "hamelin",
    "hill",
    "hamelin-hill-clear.webp",
    "780a7c093e1493da22d27d98245c24e7c3b3d30c76a75b5d1ea74fcf51780cd2"
  ],
  [
    "sun-wukong",
    "heaven",
    "sun-wukong-heaven-clear.webp",
    "118b65a1f742f8ba37955950ff39db767287c3af91274209da27165cfcb80a50"
  ],
  [
    "kamo",
    "quilt",
    "kamo-quilt-age.webp",
    "f1094e418b1a88cc7069706193e80dd27d544981a7748b4d0b4ceae58585776a"
  ],
  [
    "snow-queen",
    "tears",
    "snow-queen-tears-clear.webp",
    "645e9c89eeadf12d3a804765fd9643a4eaeb07d9657cc5d07d28003c17529084"
  ],
  [
    "north-wind-cloth",
    "stick",
    "north-wind-cloth-stick-clear.webp",
    "9b934b94353a71fde63b8b96a38d06f38dc8307917955a0d770ccab46888b3b5"
  ]
];
test("reader-late revised illustrations are shared and every replaced image keeps its original bytes", () => {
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

test("the review version of Gonbei's quilt panel remains available unchanged", () => {
  const bytes = readFileSync(resolve(root, "images/story-order", "kamo-quilt-clear.webp"));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), "dd71d37c45eee642589062640e54e1b3a33426b9acb15f9a5c7c97b889846b15");
});
