const { assertSharedCompatibility } = require("./story-art-stable-compat.js");
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const root = path.join(__dirname, '..');
const data = fs.readFileSync(path.join(root, 'js/story-order-data.js'), 'utf8');
const context = vm.createContext({});
vm.runInContext(data, context);

const revisions = [
  ["bremen", "stack", "4c511819d529303d9fa47b1afff1583af93ce722da7e2719f3d058ba5896c7c9"],
  ["bremen", "flee", "7f8ebbcfbbadcca31ada57d8f641a0f6fa2cb9fa2d0f61ae5143dd07168ff165"],
  ["cinderella", "fit", "7cb9c53ebcd8ded3764e5c8cf60c9b005ffc1b6c9b809597a30111273c4332c3"],
  ["tortoise", "near", "506c14cc03b0ada48b82397949026bd1cfee858134c41f792b4f926c6f8cab99"],
  ["snow-white", "wake-prince", "f7cfacc5eb8f56e769793c0be420e217f3180704c0d3ad78330aae1ad32c5a0c"],
  ["cinderella", "stairs", "7a8deeb3e5dbcee2327b470248072c87316b11437c8fe83a6221d02fd42ed010"],
];

test('classics use new art URLs with compatible scene art for older open tabs', () => {
  for (const [id, scene, oldSha] of revisions) {
    const asset = `images/story-order/${id}-${scene}`;
    const old = fs.readFileSync(path.join(root, asset + '.webp'));
    const revised = fs.readFileSync(path.join(root, asset + '-clear.webp'));
    assertSharedCompatibility(id + "/" + scene, old, oldSha, root);
    assert.notDeepEqual(revised, old, asset);
    const readerPath = vm.runInContext(`storyReadingPages(STORY_READING_STORIES.find(s => s.id === '${id}'))
      .find(s => s.id === '${scene}').image`, context);
    const orderingPath = vm.runInContext(`storySceneImagePath(STORY_ORDER_STORIES.find(s => s.id === '${id}'), '${scene}')`, context);
    const expected = {"bremen/flee": "images/story-order/bremen-flee-polish-v2.webp", "snow-white/wake-prince": "images/story-order/snow-white-wake-prince.webp", "tortoise/near": "images/story-order/tortoise-near-polish-v2.webp"};
    assert.equal(readerPath, expected[id + "/" + scene] ?? asset + "-clear.webp");
    assert.equal(orderingPath, readerPath);
  }
});
