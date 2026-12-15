const face = require("./story-art-face-continuity.json");
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {createHash} = require('node:crypto');

const root = path.join(__dirname, '..');
const data = fs.readFileSync(path.join(root, 'js/story-order-data.js'), 'utf8');
const context = vm.createContext({});
vm.runInContext(data, context);

const revisions = [
  ["urashima", "gift", "6aa916f163897391567d028787d1d7df227095ce74222e436a80d634e397a6e6"],
];

test('Urashima uses new art URLs while open tabs retain original bytes', () => {
  for (const [id, scene, oldSha] of revisions) {
    const asset = `images/story-order/${id}-${scene}`;
    const old = fs.readFileSync(path.join(root, asset + '.webp'));
    const revised = fs.readFileSync(path.join(root, asset + '-clear.webp'));
    assert.equal(createHash('sha256').update(old).digest('hex'), oldSha, asset);
    assert.notDeepEqual(revised, old, asset);
    const readerPath = vm.runInContext(`storyReadingPages(STORY_READING_STORIES.find(s => s.id === '${id}'))
      .find(s => s.id === '${scene}').image`, context);
    const orderingPath = vm.runInContext(`storySceneImagePath(STORY_ORDER_STORIES.find(s => s.id === '${id}'), '${scene}')`, context);
    assert.equal(readerPath, face[id + '/' + scene]?.new ?? asset + '-clear.webp');
    assert.equal(orderingPath, readerPath);
  }
});
