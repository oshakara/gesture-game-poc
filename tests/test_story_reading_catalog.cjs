const { readFileSync, existsSync } = require("node:fs");
const { resolve } = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const test = require("node:test");

const root = resolve(__dirname, "..");
const src = name => readFileSync(resolve(root, "js", name), "utf8");
const { reading, ordering, en, pages, imagePath } = vm.runInNewContext(
  [src("story-order-data.js"), src("story-order-en.js"),
    "({reading:STORY_READING_STORIES,ordering:STORY_ORDER_STORIES,en:STORY_ORDER_EN,pages:storyReadingPages,imagePath:storySceneImagePath})"].join("\n")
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

test("both locales read every existing five-card cut in order with shared art and captions", () => {
  let total = 0;
  for (const story of reading) {
    assert.ok(story.title && en[story.id]?.title, story.id);
    assert.equal(story.cuts[5].length, 5, story.id);
    assert.equal(new Set(story.cuts[5]).size, 5, story.id);
    for (const lang of ["ja", "en"]) {
      const localized = lang === "ja" ? story : en[story.id];
      assert.equal(pages(story, lang).map(page => page.id).join(), story.cuts[5].join(), story.id);
      for (const page of pages(story, lang)) {
        assert.ok(existsSync(resolve(root, page.image)), page.image);
        assert.ok(page.alt.trim() && page.caption.trim(), story.id);
        assert.equal(page.caption, localized.cutCaptions?.[5]?.[page.id] ?? localized.scenes[page.id][1]);
        if (lang === "ja") assert.doesNotMatch(page.caption, /\p{Script=Han}/u, story.id);
        total++;
      }
    }
  }
  assert.equal(total, 640);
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
    "sarukani-toss.webp",
    "hanasaka-burn.webp",
    "tsuru-peek.webp",
    "kintaro-bridge.webp",
    "kintaro-bank.webp",
    "mitten-bear.webp",
    "tengu-ash.webp",
    "kachikachi-paste.webp",
    "tortoise-start.webp",
    "turnip-out.webp",
    "turnip-plant.webp",
  ];
  for (const filename of legacy) {
    assert.ok(existsSync(resolve(root, "images/story-order", filename)), filename);
    assert.ok(reading.every(story => pages(story).every(page => !page.image.endsWith(filename))), filename);
    assert.ok(ordering.every(story => Object.values(story.cuts).flat().every(id => !imagePath(story.id, id).endsWith(filename))), filename);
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


test("updated illustrations decode from distinct shared story assets", () => {
  const revised = [
    ["sarukani", "toss", "sarukani-toss-clear.webp"],
    ["hanasaka", "burn", "hanasaka-burn-clear.webp"],
    ["tsuru", "peek", "tsuru-peek-clear.webp"],
    ["kintaro", "bridge", "kintaro-bridge-clear.webp"],
    ["kintaro", "bank", "kintaro-bank-clear.webp"],
    ["mitten", "bear", "mitten-bear-clear.webp"],
    ["tengu", "ash", "tengu-ash-clear.webp"],
    ["kachikachi", "paste", "kachikachi-paste-clear.webp"],
  ];
  for (const [storyId, sceneId, filename] of revised) {
    const story = reading.find(s => s.id === storyId);
    const path = `images/story-order/${filename}`;
    assert.equal(imagePath(storyId, sceneId), path);
    for (const lang of ["ja", "en"]) {
      assert.equal(pages(story, lang).find(page => page.id === sceneId).image, path);
    }
    assert.ok(existsSync(resolve(root, path)));
    assert.ok(existsSync(resolve(root, "images/story-order", `${storyId}-${sceneId}.webp`)));
  }
});
