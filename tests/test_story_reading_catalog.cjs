const { readFileSync, existsSync } = require("node:fs");
const { resolve } = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const test = require("node:test");
const { createHash } = require("node:crypto");

const root = resolve(__dirname, "..");
const src = name => readFileSync(resolve(root, "js", name), "utf8");
const { reading, ordering, en, pages, imagePath, drafts, edition, descriptions, legacyPages, expansions } = vm.runInNewContext(
  [src("story-order-data.js"), src("story-order-en.js"),
    "({reading:STORY_READING_STORIES,ordering:STORY_ORDER_STORIES,en:STORY_ORDER_EN,pages:storyReadingPages,imagePath:storySceneImagePath,drafts:STORY_READER_STRUCTURE, edition:STORY_POLISHED_READER_ART, legacyPages:legacyStoryReadingPages, expansions:STORY_READER_EXPANDED_DRAFTS, descriptions:{...STORY_POLISHED_SHARED_ALT,...STORY_POLISHED_READER_ALT}})"].join("\n")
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

test("the earlier 64-title Reader data and its 51 reader-only illustrations stay intact", () => {
  assert.equal(Object.keys(drafts).length, 42);
  for (const id of Object.keys(drafts)) assert.ok(reading.some(story => story.id === id), id);
  const newImages = new Set();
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
    for (const lang of ["ja", "en"]) {
      const localized = lang === "ja" ? story : en[story.id];
      const locale = lang === "ja" ? 0 : 1;
      const chapter = legacyPages(story, lang);
      assert.equal(chapter.map(page => page.id).join(), order.join(), story.id);
      for (const page of chapter) {
        const proposed = draft?.new?.[page.id]?.[locale];
        assert.ok(page.alt.trim() && page.caption.trim(), story.id);
        if (lang === "ja") assert.doesNotMatch(page.caption + page.alt, /\p{Script=Han}/u, story.id);
        const key = story.id + "/" + page.id;
        if (proposed) {
          assert.equal(page.image, edition[key] ?? `images/story-reader/${story.id}-${page.id}-v1.webp`, story.id);
          const data = readFileSync(resolve(root, page.image));
          assert.equal(data.subarray(0, 4).toString(), "RIFF");
          assert.equal(data.subarray(8, 12).toString(), "WEBP");
          assert.equal(page.alt, descriptions[key]?.[locale] ?? proposed[0], story.id);
          if (lang === "ja") {
            assert.ok(!newImages.has(page.image), page.image);
            newImages.add(page.image);
          }
        } else {
          assert.equal(page.image, edition[key] ?? imagePath(story, page.id));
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
  assert.equal(newImages.size, 51);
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
  const expanded = { ...base, id: "test-book", reading: [...base.cuts[5], "extra"],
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
  assert.equal(legacyPages(kaguya).map(page => page.id).join(), "find,grow,task,moon,return");
  assert.match(legacyPages(kaguya)[2].caption, /にせもの/);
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


test("long-form batches retain legacy scenes and change only the intended Reader books", () => {
  assert.equal(Object.keys(expansions).join(), "peach,urashima,kaguya,snow-white,red,three-pigs");
  const target = {
    peach: [11, 5, "home,trip,friends,oni,return"],
    urashima: [11, 6, "shore,ride,welcome,gift,strangers,smoke"],
    kaguya: [15, 5, "find,grow,task,moon,return"],
    "snow-white": [12, 5, "mirror,cottage,apple,coffin,wake-prince,wedding"],
    red: [11, 6, "basket,flowers,grandma,bed,snore,hug"],
    "three-pigs": [11, 6, "straw,wood,straw-falls,blow,brick,safe-pot,safe"],
  };
  let total = 0;
  for (const story of reading) {
    const {id} = story;
    for (const lang of ["ja", "en"]) {
      const chapter = pages(story, lang);
      const previous = legacyPages(story, lang);
      if (lang === "ja") total += chapter.length;
      if (!Object.hasOwn(target, id)) {
        assert.deepEqual(chapter, previous, id);
        continue;
      }
      const [count, pictures, legacyIds] = target[id];
      assert.equal(chapter.length, count, id);
      assert.equal(chapter.filter(page => page.image).length, pictures, id);
      assert.equal(chapter.filter(page => previous.some(old => old.id === page.id)).map(page => page.id).join(), legacyIds, id);
      assert.equal(new Set(chapter.map(page => page.id)).size, count, id);
      for (const page of chapter) {
        assert.ok(page.alt.trim() && page.caption.trim(), page.id);
        if (page.image) {
          const old = previous.find(item => item.id === page.id);
          assert.equal(page.image, old.image, page.id);
          assert.equal(page.alt, old.alt, page.id);
          assert.ok(existsSync(resolve(root, page.image)), page.image);
        } else {
          assert.equal(page.image, null, page.id);
        }
        if (lang === "ja") {
          assert.doesNotMatch(page.caption + page.alt, /\p{Script=Han}/u);
          assert.ok([...page.caption.replace(/\s/g, "")].length <= 60, page.id);
        }
      }
    }
    assert.equal(pages(story, "ja").map(page => page.id).join(), pages(story, "en").map(page => page.id).join(), id);
  }
  assert.equal(total, 407);
  for (const [id, beats] of Object.entries({
    peach: { river: /どんぶらこ/, dumplings: /きびだんご/, oni: /たからものを かえしました/ },
    urashima: { shore: /うみへ かえして/, homesick: /うちが こいしく/, gift: /けっして あけないで/, strangers: /なんびゃくねん.*みっか/, open: /あけては いけない/, smoke: /おじいさん/ },
    kaguya: { find: /ちいさな おんなのこ/, gold: /きんが でる/, "false-branch": /にせもの/, farewell: /ありがとう/, return: /はごろも.*くもの うえの のりもの/ },
    "snow-white": { forest: /うらやましくて.*かわいそうに おもい.*にがしました/, disguise: /もりで くらしている/, "wake-prince": /おうじさま.*めを さましました/ },
    red: { flowers: /」と おおかみが いいました/, hug: /おなかから たすけだしました/ },
    "three-pigs": { straw: /わら/, wood: /きの いた/, brick: /なんども/, "build-brick": /れんが/, "safe-pot": /なべに おちました/, safe: /にげていきました/ },
  })) {
    const chapter = pages(reading.find(story => story.id === id));
    for (const [scene, wording] of Object.entries(beats)) assert.match(chapter.find(page => page.id === scene).caption, wording, id);
  }
  const kaguya = reading.find(story => story.id === "kaguya");
  const urashima = reading.find(story => story.id === "urashima");
  const caption = (story, page, locale) => pages(story, locale).find(item => item.id === page).caption;
  assert.doesNotMatch(caption(kaguya, "find", "ja"), /てのひら/);
  assert.doesNotMatch(caption(kaguya, "find", "en"), /palm/);
  assert.match(caption(kaguya, "return", "en"), /hagoromo robe.*carriage on a cloud/);
  assert.match(caption(urashima, "strangers", "en"), /hundreds of years.*three days/);
  assert.doesNotMatch(caption(urashima, "open", "ja"), /てがかり/);
  assert.doesNotMatch(caption(urashima, "open", "en"), /clue/);
  const snow = pages(reading.find(story => story.id === "snow-white"));
  assert.doesNotMatch(snow.map(page => page.caption).join(), /キス|くちづけ|かけら|めいじました|いきていると/);
  const englishSnow = pages(reading.find(story => story.id === "snow-white"), "en");
  assert.match(englishSnow.find(page => page.id === "forest").caption, /jealous.*felt sorry.*let her go/);
  assert.match(englishSnow.find(page => page.id === "disguise").caption, /lived in the woods/);
});
