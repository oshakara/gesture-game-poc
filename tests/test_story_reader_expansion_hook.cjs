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

test("The shared Reader expansion hook ships with every existing book unchanged", () => {
  const api = load(source);
  assert.equal(api.books.length, 64);
  for (const book of api.books) {
    if (Object.hasOwn(api.expansions, book.id)) continue;
    for (const language of ["ja", "en"]) {
      assert.deepEqual(asPlain(api.pages(book, language)), asPlain(api.baseline(book, language)), book.id);
    }
  }
});

test("One expansion can mix approved paired artwork and additions, independent from other books", () => {
  const data = {
    red: { order:["book-open","basket","book-end"], scenes:{
      "book-open": { ja:["open-ja","open sentence-ja"], en:["open-en","open sentence-en"], image:"images/story-reader/book-open.webp" },
      basket: { ja:["unused-ja","new caption-ja"], en:["unused-en","new caption-en"], reuse:true },
      "book-end": { ja:["end-ja","end sentence-ja"], en:["end-en","end sentence-en"], image:null },
    }},
    peach: { order:["book-open"], scenes:{
      "book-open": { ja:["other-ja","other sentence-ja"], en:["other-en","other sentence-en"], image:"images/story-reader/other.webp" },
    }},
  };
  // Inject fixture entries after the declaration, never into the shipping registry.
  const setup = source.replace(/const STORY_READER_EXPANSIONS = Object\.freeze\(\{[\s\S]*?\n\}\);/,
    "const STORY_READER_EXPANSIONS = Object.freeze(" + JSON.stringify(data) + ");");
  assert.notEqual(source, setup);
  const api = load(setup);
  const red = api.books.find(b => b.id === "red");
  const peach = api.books.find(b => b.id === "peach");
  const other = api.books.find(b => b.id === "bremen");
  for (const l of ["ja","en"]) {
    const old = api.baseline(red,l).find(p => p.id === "basket");
    assert.deepEqual(asPlain(api.pages(red,l)), [
      {id:"book-open",image:"images/story-reader/book-open.webp",alt:"open-"+l,caption:"open sentence-"+l},
      {id:"basket",image:old.image,alt:old.alt,caption:"new caption-"+l},
      {id:"book-end",image:null,alt:"end-"+l,caption:"end sentence-"+l},
    ]);
    assert.deepEqual(asPlain(api.pages(peach,l)), [
      {id:"book-open",image:"images/story-reader/other.webp",alt:"other-"+l,caption:"other sentence-"+l},
    ]);
    assert.deepEqual(asPlain(api.pages(other,l)), asPlain(api.baseline(other,l)));
  }
});

test("Active expansion chapters are complete and retain every original Reader scene", () => {
  const api = load(source);
  for (const [id, chapter] of Object.entries(api.expansions)) {
    const book = api.books.find(item => item.id === id);
    assert.ok(book, id);
    assert.equal(new Set(chapter.order).size, chapter.order.length, id);
    assert.deepEqual([...chapter.order].sort(), Object.keys(chapter.scenes).sort(), id);
    for (const language of ["ja","en"]) {
      const baseline = api.baseline(book,language);
      assert.deepEqual(Array.from(chapter.order).filter(scene => baseline.some(page => page.id === scene)), Array.from(baseline,page => page.id), id);
      for (const page of api.pages(book,language)) {
        assert.ok(page.caption?.trim() && page.alt?.trim(), id + "/" + page.id);
        assert.ok(page.image && existsSync(join(__dirname,"..",page.image)), "Unfinished expansion: " + id + "/" + page.id);
      }
    }
  }
});
