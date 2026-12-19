const checked = require("./story-art-post134-recheck.json");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { createHash } = require("node:crypto");
const vm = require("node:vm");
const test = require("node:test");
const root = resolve(__dirname, "..");
const content = path => readFileSync(resolve(root, path));
const data = vm.runInNewContext([
  content("js/story-order-data.js").toString(), content("js/story-order-en.js").toString(),
  "({stories:STORY_READING_STORIES,read:storyReadingPages,legacyRead:legacyStoryReadingPages,order:storySceneImagePath})"
].join("\n"));
test("rechecked pictures load on separate URLs and preserve both languages and older image files", () => {
  assert.equal(Object.keys(checked).length, 19);
  for (const [key, files] of Object.entries(checked)) {
    const [id, scene] = key.split("/");
    const story = data.stories.find(s => s.id === id);
    assert.equal(createHash("sha256").update(content(files.old)).digest("hex"), files.old_sha256);
    assert.equal(content(files.new).subarray(8, 12).toString(), "WEBP");
    assert.notDeepEqual(content(files.new), content(files.old));
    if (files.prior) assert.equal(createHash("sha256").update(content(files.prior)).digest("hex"), files.prior_sha256);
    for (const language of ["ja", "en"]) {
      const page = data.read(story, language).find(s => s.id === scene);
      if (key === "three-pigs/safe-pot") {
        // The expanded retelling shows an empty steaming pot. The approved
        // falling-wolf art remains part of the original story and quiz.
        const original = data.legacyRead(story, language).find(s => s.id === scene);
        assert.equal(original.image, files.new, key);
        assert.equal(page.image, null, key);
        assert.ok(page.alt.length > 0, key);
      } else {
        assert.equal(page.image, files.new, key);
      }
      assert.ok(page.caption.length > 0);
    }
    if (files.mode === "order") assert.equal(data.order(story, scene), files.new);
    else assert.notEqual(data.order(story, scene), files.new);
  }
});
