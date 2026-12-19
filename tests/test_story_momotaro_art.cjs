const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {createHash} = require('node:crypto');
const vm = require('node:vm');

const root = resolve(__dirname, '..');
const read = file => readFileSync(resolve(root, file));
const model = vm.runInNewContext([
  read('js/story-order-data.js'), read('js/story-order-en.js'),
  '({books: STORY_READING_STORIES, games: STORY_ORDER_STORIES, path: storySceneImagePath, pages: storyReadingPages})',
].join('\n'));
const image = name => 'images/story-order/peach-' + name + '.webp';

test('Momotaro uses the same costume in both modes and retains older image bytes', () => {
  const game = model.games.find(s => s.id === 'peach');
  const book = model.books.find(s => s.id === 'peach');
  const cuts = {3: ['home', 'oni', 'return'], 4: ['home', 'friends', 'oni', 'return'],
    5: ['home', 'trip', 'friends', 'oni', 'return']};
  assert.equal(JSON.stringify(game.cuts), JSON.stringify(cuts));

  const legacyHome = read(image('home'));
  const darkHair = read(image('home-dark-hair'));
  assert.equal(createHash('sha256').update(legacyHome).digest('hex'), 'd703fdc8308d127744ee1cac1c95f0b35968b4072af07f1b880969bd3ec5700f');
  assert.equal(createHash('sha256').update(darkHair).digest('hex'), '1da75a59152f97db0202fa53d9ff0e82d5d977e2e6ddaca3ed68c2def6254768');
  const legacyFriends = read(image('friends-clear'));
  assert.equal(createHash('sha256').update(legacyFriends).digest('hex'), '89bf5c6f4ac416f7d1a605e027ed24fe1edb1641d9d5e284e4e206cd33f844cf');
  for (const locale of ['ja', 'en']) {
    const pages = model.pages(book, locale).filter(page => page.image);
    assert.equal(JSON.stringify(pages.map(page => page.id)), JSON.stringify(cuts[5]));
    for (const page of pages) {
      const version = page.id === 'home' ? 'home-dark-hair' :
        page.id === 'oni' ? 'oni-surrender-v3' : page.id + '-jinbaori';
      const expected = image(version);
      assert.equal(page.image, expected);
      assert.equal(model.path(game, page.id), expected);
      const bytes = read(expected);
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
      assert.notDeepEqual(bytes, read(image(page.id)));
    }
  }
});
