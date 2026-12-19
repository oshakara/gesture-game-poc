const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const vm = require("node:vm");
const migration = require("./story-art-stable-wave5.json");

test("canonical story art preserves the adopted images in both modes and their historical URLs", () => {
  const lookup = vm.runInNewContext([
    ...["js/story-order-data.js", "js/story-order-en.js"].map(name => readFileSync(name, "utf8")),
    "({stories: STORY_READING_STORIES, art: STORY_SCENE_ART, order: storySceneImagePath, reading: storyReadingPages})"
  ].join("\n"));
  for (const [key, {stable, adopted, sha256}] of Object.entries(migration)) {
    const [storyId, sceneId] = key.split("/");
    const story = lookup.stories.find(item => item.id === storyId);
    assert.equal(Object.hasOwn(lookup.art, key), false, key);
    assert.equal(lookup.order(story, sceneId), stable, key);
    for (const locale of ["ja", "en"]) {
      assert.equal(lookup.reading(story, locale).find(page => page.id === sceneId).image, stable, key);
    }
    const legacy = readFileSync(adopted);
    assert.equal(createHash("sha256").update(legacy).digest("hex"), sha256, adopted);
    assert.deepEqual(readFileSync(stable), legacy, stable);
  }
});
