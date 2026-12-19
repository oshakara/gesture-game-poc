const { assertSharedCompatibility } = require("./story-art-stable-compat.js");
const polish = require("./story-art-polish-paths.json");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert/strict");
const root = join(__dirname, "..");
const { library, ordering, art, reader } = vm.runInNewContext([
  readFileSync(join(root, "js/story-order-data.js"), "utf8"),
  readFileSync(join(root, "js/story-order-en.js"), "utf8"),
  "({library:STORY_READING_STORIES,ordering:STORY_ORDER_STORIES,art:storySceneImagePath,reader:storyReadingPages})",
].join("\n"));

test("crane rescue and loom, and the goats' clock scene use the repaired image in both modes", () => {
  const rows = [
    ["tsuru", "rescue", "83d76cca3576538f8165d7a7ba89bba651bbcfa814e5348cdcdca13fae2cdab0"],
    ["tsuru", "loom", "1d044de0481ad1f5787a577fce5b0c9db9372a5c5130d03b0a0a6409e662c819"],
    ["seven-kids", "clock", "a25cc56aef849f5aa2a6018fee0893f1a35162aa25b73365ab0df61693292352"],
  ];
  for (const [id, scene, oldHash] of rows) {
    const originalPath = `images/story-order/${id}-${scene}.webp`;
    const revisedPath = `images/story-order/${id}-${scene}-clear.webp`;
    const original = readFileSync(join(root, originalPath));
    assertSharedCompatibility(id + "/" + scene, original, oldHash, root);
    const revised = readFileSync(join(root, revisedPath));
    assert.equal(revised.toString("ascii", 8, 12), "WEBP");
    const [sort] = ordering.filter(s => s.id === id);
    const [book] = library.filter(s => s.id === id);
    const active = polish.order[id + "/" + scene] ?? revisedPath;
    assert.equal(art(sort, scene), active);
    for (const language of ["ja", "en"]) {
      assert.equal(reader(book, language).find(s => s.id === scene).image, active);
    }
  }
});
