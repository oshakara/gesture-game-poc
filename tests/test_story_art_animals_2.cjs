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

test("fables and folktales wave 2 use the repaired image in both modes", () => {
  const rows = [
    ["northwind", "warmth", "9753a6df211582d1965243456963d8c7828904917d362988e038a9600c620294"],
    ["suzume", "choice", "234774897523a50d4cc23feb2cc782a765241a6c98cef4b61ca4806e47c76cf6"],
    ["suzume", "treasure", "618e6bc031fa375ea9dddeba504d9999ed7b39fa32cb352a48177c0d39fbf05c"],
    ["suzume", "monsters", "61456805704a0106e60d6b59737a08693489bb53b86e0d0ce03bba1609aaf125"],
    ["jack-beanstalk", "hen", "ca3f706222a986771233103764be4222aa984a2c8ad28997edcf21e7e43a3ab9"],
    ["jack-beanstalk", "cut", "1618c5bbfb7f008324e427c6fba7bcab53db36b1729380abe15a90dbf9d06051"],
    ["gruff", "troll", "17a04e7ad040fab829eb904922b77cde30b8c1b5b63a0fd79bc193cdc8e262ed"],
  ];
  for (const [id, scene, oldHash] of rows) {
    const originalPath = `images/story-order/${id}-${scene}.webp`;
    const revision = id === "jack-beanstalk" ? "clear-v2" : "clear";
    const revisedPath = `images/story-order/${id}-${scene}-${revision}.webp`;
    const original = readFileSync(join(root, originalPath));
    assertSharedCompatibility(id + "/" + scene, original, oldHash, root);
    const revised = readFileSync(join(root, revisedPath));
    assert.equal(revised.toString("ascii", 8, 12), "WEBP");
    const [sort] = ordering.filter(s => s.id === id);
    const [book] = library.filter(s => s.id === id);
    const key = id + "/" + scene;
    const active = polish.order[key] ?? revisedPath;
    assert.equal(art(sort, scene), active);
    for (const language of ["ja", "en"]) {
      assert.equal(reader(book, language).find(s => s.id === scene).image, polish.reader[key] ?? active);
    }
  }
});
