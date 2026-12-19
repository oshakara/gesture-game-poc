const { existsSync, readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const test = require("node:test");

const read = name => readFileSync(join(__dirname, "../js", name), "utf8");
const source = read("story-order-data.js");
const load = data => vm.runInNewContext(data + "\n" + read("story-order-en.js") +
  "\n({books:STORY_READING_STORIES,pages:storyReadingPages,baseline:baselineStoryReadingPages,expansions:STORY_READER_EXPANSIONS})");
const asPlain = value => JSON.parse(JSON.stringify(value));
const languages = ["ja", "en"];

function fixture(data, art = {}) {
  // Inject test-only data and real-role lookup keys, never to shipping tables.
  const registry = /const STORY_READER_EXPANSIONS = Object\.freeze\(\{[\s\S]*?\n\}\);/;
  assert.match(source, registry);
  return load(source.replace(registry, "const STORY_READER_EXPANSIONS = Object.freeze(" + JSON.stringify(data) + ");") +
    "\nObject.assign(STORY_SCENE_ART, " + JSON.stringify(art) + ");");
}

function checkExpansions(api, imageExists = path => existsSync(join(__dirname,"..",path))) {
  for (const [id, chapter] of Object.entries(api.expansions)) {
    const book = api.books.find(item => item.id === id);
    assert.ok(book, id);
    assert.equal(new Set(chapter.order).size, chapter.order.length, "Duplicate expansion scene: " + id);
    assert.deepEqual([...chapter.order].sort(), Object.keys(chapter.scenes).sort(), id);
    const legacyIds = Array.from(api.baseline(book,"ja"), page => page.id);
    assert.deepEqual(Array.from(chapter.order).filter(scene => legacyIds.includes(scene)), legacyIds, id);
    for (const [scene, entry] of Object.entries(chapter.scenes)) {
      const legacy = legacyIds.includes(scene);
      assert.deepEqual(Object.keys(entry).sort(), legacy ? ["en","ja"] : ["alt","en","ja"],
        "Only JP/EN captions" + (legacy ? "" : " and new alt text") + ": " + id + "/" + scene);
      if (!legacy) assert.deepEqual(Object.keys(entry.alt).sort(), ["en","ja"], id + "/" + scene);
    }
    for (const language of languages) {
      for (const page of api.pages(book,language)) {
        assert.ok(page.caption?.trim() && page.alt?.trim(), "Missing caption or alt: " + id + "/" + page.id);
        assert.ok(page.image && imageExists(page.image), "Unfinished expansion: " + id + "/" + page.id);
      }
    }
  }
}

const newScene = prefix => ({ ja:prefix+" caption-ja", en:prefix+" caption-en", alt:{ja:prefix+" alt-ja",en:prefix+" alt-en"} });

test("The shared Reader expansion hook leaves every unregistered book unchanged", () => {
  const api = load(source);
  assert.equal(api.books.length, 64);
  for (const book of api.books) {
    if (Object.hasOwn(api.expansions, book.id)) continue;
    for (const language of languages) {
      assert.deepEqual(asPlain(api.pages(book, language)), asPlain(api.baseline(book, language)), book.id);
    }
  }
});

test("Read expanded scene art only from its Reader role; preserve baseline image and alt", () => {
  const data = {
    red: { order:["book-open","basket","book-end"], scenes:{
      "book-open": newScene("open"),
      basket: { ja:"new caption-ja", en:"new caption-en" },
      "book-end": newScene("end"),
    }},
    peach: { order:["book-open"], scenes:{ "book-open": newScene("other") }},
  };
  const api = fixture(data, {
    "red/book-open": { reader:"images/story-reader/book-open.webp",shared:"ignored.webp" },
    "red/book-end": { shared:"not-a-reader-picture.webp" },
    "peach/book-open": { reader:"images/story-reader/other.webp" },
  });
  const [red, peach, other] = ["red","peach","bremen"].map(id => api.books.find(b => b.id === id));
  for (const l of languages) {
    const old = api.baseline(red,l).find(p => p.id === "basket");
    assert.deepEqual(asPlain(api.pages(red,l)), [
      {id:"book-open",image:"images/story-reader/book-open.webp",alt:"open alt-"+l,caption:"open caption-"+l},
      {id:"basket",image:old.image,alt:old.alt,caption:"new caption-"+l},
      {id:"book-end",image:null,alt:"end alt-"+l,caption:"end caption-"+l},
    ]);
    assert.deepEqual(asPlain(api.pages(peach,l)), [
      {id:"book-open",image:"images/story-reader/other.webp",alt:"other alt-"+l,caption:"other caption-"+l},
    ]);
    assert.deepEqual(asPlain(api.pages(other,l)), asPlain(api.baseline(other,l)));
  }
});

test("Release guard rejects shadow art, duplicate or missing scenes, and incomplete role data", () => {
  const baseline = load(source);
  const red = baseline.books.find(b => b.id === "red");
  const old = Array.from(baseline.baseline(red,"ja"), page => page.id);
  const valid = () => ({
    red:{ order:["opening", ...old], scenes:{
      opening: newScene("opening"),
      ...Object.fromEntries(old.map(id => [id,{ja:"caption-ja",en:"caption-en"}])),
    }},
  });
  const art = {"red/opening":{reader:"exists.webp"}};
  const acceptFile = () => true;
  checkExpansions(fixture(valid(),art),acceptFile);
  const shadow=valid();
  shadow.red.scenes.opening.image="shadow.webp";
  assert.throws(() => checkExpansions(fixture(shadow,art),acceptFile), /Only JP\/EN captions and new alt text/);
  const legacyAlt=valid();
  legacyAlt.red.scenes[old[0]].alt={ja:"unused-ja",en:"unused-en"};
  assert.throws(() => checkExpansions(fixture(legacyAlt,art),acceptFile), /Only JP\/EN captions/);
  const duplicate=valid();
  duplicate.red.order.push("opening");
  assert.throws(() => checkExpansions(fixture(duplicate,art),acceptFile), /Duplicate expansion scene/);
  const missing=valid();
  missing.red.order.splice(1,1);
  delete missing.red.scenes[old[0]];
  assert.throws(() => checkExpansions(fixture(missing,art),acceptFile));
  assert.throws(() => checkExpansions(fixture(valid()),acceptFile), /Unfinished expansion: red\/opening/);
  assert.throws(() => checkExpansions(fixture(valid(),{"red/opening":{shared:"exists.webp"}}),acceptFile), /Unfinished expansion: red\/opening/);
  assert.throws(() => checkExpansions(fixture(valid(),art),path=>path!=="exists.webp"), /Unfinished expansion: red\/opening/);
  const noCaption=valid();
  noCaption.red.scenes.opening.en="";
  assert.throws(() => checkExpansions(fixture(noCaption,art),acceptFile), /Missing caption or alt: red\/opening/);
});

test("Active expansion chapters are complete and retain every original Reader scene", () => {
  checkExpansions(load(source));
});

function checkUniqueArtKeys(data) {
  const block = data.match(/^const STORY_SCENE_ART = \{\n([\s\S]*?)\n\};/m)?.[1];
  assert.ok(block, "Missing canonical scene-art table");
  const keys = Array.from(block.matchAll(/^ {2}"([^"]+)":/gm), match => match[1]);
  assert.ok(keys.length, "Missing canonical scene-art rows");
  for (const key of keys) assert.equal(keys.indexOf(key), keys.lastIndexOf(key), "Duplicate scene-art key: " + key);
}

test("The canonical scene-art table cannot silently redefine a story/scene row", () => {
  checkUniqueArtKeys(source);
  const duplicate = source.replace("const STORY_SCENE_ART = {\n",
    'const STORY_SCENE_ART = {\n  "aladdin/cave": { "reader": "shadow.webp" },\n');
  assert.notEqual(source, duplicate);
  assert.throws(() => checkUniqueArtKeys(duplicate), /Duplicate scene-art key: aladdin\/cave/);
});
