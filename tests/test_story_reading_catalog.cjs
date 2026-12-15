const { readFileSync, existsSync } = require("node:fs");
const { resolve } = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const test = require("node:test");
const { createHash } = require("node:crypto");

const root = resolve(__dirname, "..");
const src = name => readFileSync(resolve(root, "js", name), "utf8");
const { reading, ordering, en, pages, imagePath, drafts, readerArt } = vm.runInNewContext(
  [src("story-order-data.js"), src("story-order-en.js"),
    "({reading:STORY_READING_STORIES,ordering:STORY_ORDER_STORIES,en:STORY_ORDER_EN,pages:storyReadingPages,imagePath:storySceneImagePath,drafts:STORY_READER_STRUCTURE,readerArt:STORY_READER_ART})"].join("\n")
);

test("all 64 tales are readable; ordering has precisely the 45 approved tales", () => {
  assert.equal(reading.length, 64);
  assert.equal(new Set(reading.map(({id}) => id)).size, 64);
  assert.equal(ordering.length, 45);
  assert.equal(Array.from(ordering, ({id}) => id).join(" "),
    "peach bremen urashima kasa tortoise red cinderella snow-white issun kobutori hanasaka kintaro kaguya three-pigs turnip omusubi " +
    "northwind ant-grasshopper tsuru suzume jack-beanstalk elves-shoemaker gruff seven-kids lion-mouse gold-silver-axe sarukani bunbuku " +
    "mouse-sumo zodiac hansel-gretel fox-stork shepherd-wolf kachikachi warashibe country-town-mouse ugly-duckling three-bears mitten " +
    "midas puss-in-boots aladdin thumbelina little-mermaid tengu");
  assert.ok(ordering.every(story => reading.includes(story)));
});

test("all sixty-four tales are bilingual and 51 new scenes and the revised mitten ending use distinct reader-only URLs", () => {
  assert.equal(Object.keys(drafts).length, 42);
  for (const id of Object.keys(drafts)) assert.ok(reading.some(story => story.id === id), id);
  const newImages = new Set();
  let addedPages = 0;
  const totals = {ja: 0, en: 0};
  for (const story of reading) {
    assert.ok(story.title && en[story.id]?.title, story.id);
    assert.equal(story.cuts[5].length, 5, story.id);
    assert.equal(new Set(story.cuts[5]).size, 5, story.id);
    const draft = drafts[story.id];
    const order = draft?.order ?? story.cuts[5];
    assert.equal(new Set(order).size, order.length, story.id);
    assert.equal(order.filter(id => !draft?.new?.[id]).join(), story.cuts[5].join(), story.id);
    assert.ok(Object.keys(draft?.new ?? {}).every(id => order.includes(id) && !story.scenes[id]));
    assert.ok(Object.keys(draft?.updates ?? {}).every(id => order.includes(id) && story.scenes[id]));
    assert.ok(Object.keys(readerArt[story.id] ?? {}).every(id => order.includes(id) && (draft?.new?.[id] || draft?.artAlt?.[id])));
    for (const lang of ["ja", "en"]) {
      const localized = lang === "ja" ? story : en[story.id];
      const locale = lang === "ja" ? 0 : 1;
      const chapter = pages(story, lang);
      assert.equal(chapter.map(page => page.id).join(), order.join(), story.id);
      for (const page of chapter) {
        const proposed = draft?.new?.[page.id]?.[locale];
        assert.ok(page.alt.trim() && page.caption.trim(), story.id);
        if (lang === "ja") assert.doesNotMatch(page.caption + page.alt, /\p{Script=Han}/u, story.id);
        const altOverride = draft?.artAlt?.[page.id]?.[locale];
        if (proposed || altOverride) {
          assert.equal(page.image, readerArt[story.id]?.[page.id], story.id);
          assert.match(page.image, /^images\/story-reader\/[a-z0-9-]+-v1\.webp$/);
          const data = readFileSync(resolve(root, page.image));
          assert.equal(data.subarray(0, 4).toString(), "RIFF");
          assert.equal(data.subarray(8, 12).toString(), "WEBP");
          assert.equal(page.alt, proposed?.[0] ?? altOverride, story.id);
          if (lang === "ja") {
            assert.ok(!newImages.has(page.image), page.image);
            newImages.add(page.image);
            if (proposed) addedPages++;
          }
        } else {
          assert.equal(page.image, imagePath(story, page.id));
          assert.ok(existsSync(resolve(root, page.image)), page.image);
        }
        totals[lang]++;
        const override = proposed?.[1] ?? draft?.updates?.[page.id]?.[locale];
        assert.equal(page.caption, override ?? localized.cutCaptions?.[5]?.[page.id] ?? localized.scenes[page.id][1]);
        if (override && lang === "ja") {
          assert.ok([...override.replace(/\s/g, "")].length <= 60, story.id + "/" + page.id);
          assert.ok((override.match(/。/g) ?? []).length <= 2, story.id + "/" + page.id);
        }
      }
    }
  }
  assert.equal(addedPages, 51);
  assert.equal(newImages.size, 52);
  assert.deepEqual(totals, {ja: 371, en: 371});
  const legacy = readFileSync(resolve(root, "images/story-order/three-pigs-safe.webp"));
  const legacyBlob = createHash("sha1").update(`blob ${legacy.length}\0`).update(legacy).digest("hex");
  assert.equal(legacyBlob, "c6273c16a972cda43a94fc46518ffbe3782a9382");
  // The owner stopped the one-off Momotaro expansion. Do not silently reintroduce it.
  assert.equal(drafts.peach, undefined);
});

test("expanded books refer to the same characters consistently in English", () => {
  const examples = [
    ["sun-wukong", /Sun Wukong/, /Son Goku|\bGoku\b|\bSanzo\b/],
    ["kamo", /Gonbe/, /Gonbei/],
    ["ofuda", /novice/, /young monk/],
    ["pear-immortal", /traveler/, /sage/],
    ["aladdin", /ring spirit/, /genie/],
  ];
  for (const [id, name, alternate] of examples) {
    const story = reading.find(item => item.id === id);
    const english = pages(story, "en").map(page => page.alt + " " + page.caption).join(" ");
    assert.match(english, name, id);
    assert.doesNotMatch(english, alternate, id);
  }
});

test("reader accepts a longer sequence without changing the quiz cuts", () => {
  const base = reading[0];
  const expanded = { ...base, reading: [...base.cuts[5], "extra"],
    scenes: { ...base.scenes, extra: ["えの せつめい。", "おしまい。"] } };
  assert.equal(pages(expanded).length, 6);
  assert.equal(pages(expanded).at(-1).caption, "おしまい。");
  assert.equal(base.cuts[5].length, 5);
});

test("reading follows published Kaguya and Kintaro, while older tabs retain their art", () => {
  const kaguya = reading.find(story => story.id === "kaguya");
  const kintaro = ordering.find(story => story.id === "kintaro");
  const legacy = [
    "bremen-meet.webp",
    "hanasaka-ash.webp",
    "hanasaka-bloom.webp",
    "hanasaka-dog.webp",
    "hanasaka-mortar.webp",
    "kaguya-arrive.webp",
    "kasa-hats.webp",
    "kasa-sled.webp",
    "peach-river.webp",
    "red-door.webp",
    "snow-white-kiss.webp",
    "snow-white-rest.webp",
    "snow-white-wake.webp",
    "three-pigs-safe.webp",
    "tortoise-start.webp",
    "turnip-out.webp",
    "turnip-plant.webp",
  ];
  for (const filename of legacy) {
    assert.ok(existsSync(resolve(root, "images/story-order", filename)), filename);
    assert.ok(reading.every(story => pages(story).every(page => !page.image?.endsWith(filename))), filename);
    assert.ok(ordering.every(story => Object.values(story.cuts).flat().every(id => !imagePath(story, id).endsWith(filename))), filename);
  }
  assert.equal(pages(kaguya).map(page => page.id).join(), "find,grow,task,moon,return");
  assert.match(pages(kaguya)[2].caption, /にせもの/);
  assert.match(pages(kaguya).at(-1).caption, /はごろも/);
  assert.match(pages(kaguya, "en").at(-1).caption, /hagoromo robe/);
  assert.equal(kintaro.cuts[4].join(), "sumo,bridge,invite,depart");
  assert.match(pages(kintaro, "en").at(-1).caption, /became a samurai/);
});

test("Rapunzel is reading-only; both languages retain blindness, twins and recovery without thorn details", () => {
  const story = reading.find(candidate => candidate.id === "rapunzel");
  assert.ok(story);
  assert.ok(!ordering.includes(story));
  assert.equal(pages(story).length, 5);
  const localizedChecks = [
    ["ja", /めが みえなく/, /ふたご/, /なみだ.*また めが みえる/, /とげ|トゲ/],
    ["en", /lost his sight/, /twins/, /tears.*could see again/, /thorn/i],
  ];
  for (const [lang, lostSight, twins, recovery, thorn] of localizedChecks) {
    const chapter = pages(story, lang);
    assert.match(chapter.find(page => page.id === "wander").caption, lostSight);
    assert.match(chapter.at(-1).caption, twins);
    assert.match(chapter.at(-1).caption, recovery);
    assert.doesNotMatch(chapter.map(page => page.alt + page.caption).join(" "), thorn);
    const localized = lang === "en" ? en.rapunzel : story;
    for (const count of [3, 4]) assert.doesNotMatch(localized.cutCaptions[count].cut, thorn);
  }
});

test("the seven animals illustration replaces only the reader's bear page", () => {
  const story = reading.find(item => item.id === "mitten");
  assert.equal(pages(story).map(page => page.id).join(), "drop,mouse,frog,hare,fox,wolf,boar,bear,return");
  for (const lang of ["ja", "en"]) {
    const {image, alt} = pages(story, lang)[7];
    assert.equal(image, "images/story-reader/mitten-bear-all-seven-v1.webp");
    assert.match(alt, lang === "ja" ? /ななひき/ : /All seven/);
  }
  const oldImage = imagePath(story, "bear");
  assert.equal(oldImage, "images/story-order/mitten-bear-clear-v2.webp");
  const data = readFileSync(resolve(root, oldImage));
  assert.equal(createHash("sha1").update(`blob ${data.length}\0`).update(data).digest("hex"), "cd9271d943b9182aea24336a212eabf3b0e5e46e");
});
