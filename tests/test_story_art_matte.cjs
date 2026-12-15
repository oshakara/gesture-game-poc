const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {createHash} = require("node:crypto");
const cases = require("./story-art-matte.json");
const root = path.join(__dirname, "..");
const js = (relative) => fs.readFileSync(path.join(root, relative));

test("matte tears use new active URLs while older open tabs keep their original bytes", () => {
  const context = vm.createContext({});
  for (const name of ["js/story-order-data.js", "js/story-order-en.js"]) {
    vm.runInContext(js(name).toString(), context);
  }
  for (const [key, {old, new: expected, sha}] of Object.entries(cases)) {
    const [id, scene] = key.split("/");
    const paths = vm.runInContext(`(() => {
      const story = STORY_READING_STORIES.find(story => story.id === ${JSON.stringify(id)});
      const scene = ${JSON.stringify(scene)};
      return [storySceneImagePath(story, scene),
        ...["ja", "en"].map(locale => storyReadingPages(story, locale).find(page => page.id === scene).image)];
    })()`, context);
    assert.deepEqual(Array.from(paths), [expected, expected, expected], key);
    assert.equal(createHash("sha256").update(js(old)).digest("hex"), sha, old);
    assert.notDeepEqual(js(old), js(expected), key);
  }
});
