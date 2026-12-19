const { assertSharedCompatibility } = require("./story-art-stable-compat.js");
const polish = require("./story-art-polish-paths.json");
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
    "fox-stork",
    "lesson",
    "7e7ec07f58701ce383f5c0311625e66be1e79762f093dcf0a7c425e404d6e65d",
    "584021e6345142aaeeb068eb9caafb29f48fdfab380b8246aa965e9e783944b0"
  ],
  [
    "kachikachi",
    "sink",
    "cc477cbcdda32a895b52d2e63e5dc1277dbc5fae75c7232b5817fc238d5d73d3",
    "e226cc3d42f2732b26aa4746fb56b207a3fe780e1132c56ff1b58f773e8c95f7"
  ],
  [
    "ugly-duckling",
    "winter",
    "8b11f4551a125a0e18dd22ed2798ef742915af5e7dfcd7f1425ea7ac40dbd4fd",
    "bd45b50ee7d0300daab04be7995cfbd9af8a026cea0b4456bf68ba625cf30354"
  ],
  [
    "three-bears",
    "sleep",
    "2f650dc9483b7af9024c1101bfe6cbcf912c037653f111feaa2ba7b69025cfed",
    "8136ed9bfec2e1d0977679b5e91d7a626295fc6456bb1708c8fff5549b872afc"
  ],
  [
    "three-bears",
    "escape",
    "6fcfe88799747e8bcae26860652ab96adb55254e00821eeebd0bfb382fec218a",
    "c3ac5eb7a9d278fa4e0b4161dfcf029fdbb15bb1dc906bf30cfb13518841ef8b"
  ]
];
const hash = path => createHash("sha256").update(readFileSync(resolve(root, path))).digest("hex");
test("forest-wave cards use verified art in both modes while checking compatibility URLs", () => {
  for (const [storyId, sceneId, oldSha, newSha] of revisions) {
    const story = reading.find(s => s.id === storyId);
    assert.ok(ordering.includes(story), storyId);
    const before = `images/story-order/${storyId}-${sceneId}.webp`;
    const after = `images/story-order/${storyId}-${sceneId}-clear.webp`;
    const key = storyId + "/" + sceneId;
    const active = polish.order[key] ?? after;
    assert.equal(imagePath(story, sceneId), active);
    for (const lang of ["ja", "en"]) {
      assert.equal(pages(story, lang).find(page => page.id === sceneId).image, polish.reader[key] ?? active);
    }
    assertSharedCompatibility(key, readFileSync(resolve(root, before)), oldSha, root);
    assert.equal(hash(after), newSha);
  }
});
