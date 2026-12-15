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
    "sarukani",
    "toss",
    "sarukani-toss-clear.webp",
    "a583a4329aabd9c9976ab5d0ad8fad213ee1db53a807efcfc67874ff05a57a55"
  ],
  [
    "hanasaka",
    "burn",
    "hanasaka-burn-clear.webp",
    "3e89a88519e29d9aa9e4ffecf11de271f829872e00887a4deedd71dd97b6ab02"
  ],
  [
    "tsuru",
    "peek",
    "tsuru-peek-clear.webp",
    "5336d711f2e271b8bfb96b172ae9e13bae2424c6b0bfc56a0de9bde8ff20d22a"
  ],
  [
    "mitten",
    "bear",
    "mitten-bear-clear-v2.webp",
    "ca62f314be7af170d947d42865ce0c7aa2a2e9c1031f0bd27682815787c32867"
  ],
  [
    "tengu",
    "ash",
    "tengu-ash-clear-v2.webp",
    "767d1847d0b353443d214afbd2da491a58686f1138933d01b9234b4f44954c6d"
  ],
  [
    "kachikachi",
    "paste",
    "kachikachi-paste-clear-v2.webp",
    "d65376aa47a63b26c2f4b0d919808ab1141da1cf4a66d2eed09698bda53b9149"
  ]
];
test("published replacements keep their quiz paths and the legacy files keep their bytes", () => {
  for (const [storyId, sceneId, filename, oldSha] of replacements) {
    const story = reading.find(s => s.id === storyId);
    const path = `images/story-order/${filename}`;
    assert.equal(imagePath(story, sceneId), path);
    // The expanded reader needs all seven animals in its final mitten scene.
    const readerPath = storyId === "mitten" && sceneId === "bear"
      ? "images/story-reader/mitten-bear-all-seven-v1.webp" : path;
    for (const lang of ["ja", "en"]) {
      assert.equal(pages(story, lang).find(page => page.id === sceneId).image, readerPath);
    }
    const bytes = readFileSync(resolve(root, "images/story-order", `${storyId}-${sceneId}.webp`));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), oldSha);
    assert.equal(readFileSync(resolve(root, path)).subarray(8,12).toString(), "WEBP");
  }
});
