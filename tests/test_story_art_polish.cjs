const currentPolish = require("./story-art-polish-paths.json");
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {createHash} = require('node:crypto');
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const root = resolve(__dirname, '..');
const context = vm.createContext({});
vm.runInContext(['js/story-order-data.js', 'js/story-order-en.js'].map(path =>
  readFileSync(resolve(root, path), 'utf8')).join('\n'), context);
const revised = [
  [
    "bremen",
    "flee",
    "order",
    "images/story-order/bremen-flee-polish-v2.webp",
    "images/story-order/bremen-flee-clear.webp",
    "56b90c32f6fe05f80a3080143636266d387a79ca47d8377c89a270e2ce6d955f",
    null
  ],
  [
    "kamo",
    "lift",
    "order",
    "images/story-order/kamo-lift-polish-v2.webp",
    "images/story-order/kamo-lift.webp",
    "1edf7f6d4043a050f9df6b50f3002e3db57e18eea7e5c97e862c9b5bf299b8e8",
    null
  ],
  [
    "chikara",
    "village",
    "reader",
    "images/story-reader/chikara-village-polish-v2.webp",
    "images/story-reader/chikara-village-v1.webp",
    "4f4a04a2dd73277d18fa15cc101e4d94a16f35ab2f9cb6fbfea1478f254d9ece",
    null
  ],
  [
    "sarukani",
    "settle",
    "order",
    "images/story-order/sarukani-settle-polish-v2.webp",
    "images/story-order/sarukani-settle.webp",
    "a52d17817b810ecc73aa37e2ad28553d0847f3382f9f90dec77db081ed2f52d1",
    null
  ],
  [
    "maya",
    "queen",
    "order",
    "images/story-order/maya-queen-polish-v2.webp",
    "images/story-order/maya-queen.webp",
    "2d9ca25cf9e610aef8b88c423003ee42f61e91f5fb6b0d8f942262331163df44",
    null
  ],
  [
    "snow-white",
    "wake-prince",
    "order",
    "images/story-order/snow-white-wake-prince-polish-v2.webp",
    "images/story-order/snow-white-wake-prince-clear.webp",
    "f8912fb8cc7e129539d3bd978ea8abf98a3541e85c2ab2fbe1f93f1fcfec2af5",
    null
  ],
  [
    "kamo",
    "quilt",
    "order",
    "images/story-order/kamo-quilt-polish-v2.webp",
    "images/story-order/kamo-quilt-age.webp",
    "242efe1edf065500274d8daef9bc0fbb769d9e55a0909d1d0a9b48cef99c8dd1",
    null
  ],
  [
    "aladdin",
    "ring-journey",
    "reader",
    "images/story-reader/aladdin-ring-journey-polish-v2.webp",
    "images/story-reader/aladdin-ring-journey-v1.webp",
    "f830ef200837943ba77b560fd9f152df44644fa3fbdd46af0e347c005480e1e2",
    null
  ],
  [
    "tengu",
    "wash",
    "order",
    "images/story-order/tengu-wash-polish-v2.webp",
    "images/story-order/tengu-wash.webp",
    "3db0d64aec4d4481ff59c46211d1c863fc8e501ddeea44b661874f9a555e85f0",
    null
  ],
  [
    "issun",
    "encounter",
    "order",
    "images/story-order/issun-encounter-polish-v2.webp",
    "images/story-order/issun-encounter.webp",
    "7010fbbab32e335e1fa81dcaff4bec711dd7aecdf9ef412db085398b948d97b6",
    null
  ],
  [
    "issun",
    "mallet",
    "order",
    "images/story-order/issun-mallet-polish-v2.webp",
    "images/story-order/issun-mallet.webp",
    "acd97959a025e947f45ac1ba0e76b2af4b43548f5fddbdad2a6572e7d5566503",
    null
  ],
  [
    "kaguya",
    "moon",
    "order",
    "images/story-order/kaguya-moon-polish-v2.webp",
    "images/story-order/kaguya-moon-clear.webp",
    "873016f1d244d5fbb3f4bd67001b635b090fb0143c9caf6716e25f997eca7e90",
    null
  ],
  [
    "warashibe",
    "horse-trade",
    "reader",
    "images/story-reader/warashibe-horse-trade-polish-v2.webp",
    "images/story-reader/warashibe-horse-trade-v1.webp",
    "076e7e4ca215f2aacaf6ac07c2b570cbc21f27158d1b65f8bdf8fee6c7462481",
    null
  ],
  [
    "kaguya",
    "task",
    "order",
    "images/story-order/kaguya-task-polish-v2.webp",
    "images/story-order/kaguya-task.webp",
    "19c9932cc845f084b0bc6adec4a3008244017247384c91f9654543eb404556c5",
    null
  ],
  [
    "kaguya",
    "return",
    "order",
    "images/story-order/kaguya-return-polish-v2.webp",
    "images/story-order/kaguya-return-clear.webp",
    "1f25a453f1329cf99340ada19e49255632740d00148068e3f31c89e6a06c6e2e",
    null
  ],
  [
    "north-wind-cloth",
    "cloth",
    "order",
    "images/story-order/north-wind-cloth-cloth-polish-v2.webp",
    "images/story-order/north-wind-cloth-cloth.webp",
    "dc7e98d85db83004e1a8460d55db183e24111669502d780853c0d3b0127de17a",
    null
  ],
  [
    "pancake",
    "escape",
    "order",
    "images/story-order/pancake-escape-polish-v2.webp",
    "images/story-order/pancake-escape-expression-v3.webp",
    "b661f605aa069d40b380887cfd891d85488151f286fbaa03b53c0281575a0869",
    null
  ],
  [
    "swan-lake",
    "spell",
    "reader",
    "images/story-reader/swan-lake-spell-polish-v2.webp",
    "images/story-reader/swan-lake-spell-v1.webp",
    "a9e383ca817ae1599549f748781cbf875dfcb56f8f371e6364118d84285ab801",
    null
  ],
  [
    "blue-bird",
    "give-bird",
    "reader",
    "images/story-reader/blue-bird-give-bird-polish-v2.webp",
    "images/story-reader/blue-bird-give-bird-v1.webp",
    "905a452bebbde53baa26efeef1ba62cc834d9d57f164b1a1e25d76b86bb7973d",
    null
  ],
  [
    "sun-wukong",
    "release",
    "reader",
    "images/story-reader/sun-wukong-release-polish-v2.webp",
    "images/story-reader/sun-wukong-release-v1.webp",
    "bd4442b8e21548a19a86a744b37716e920f4f86e7fa7ce9d38422f5a2a26b16c",
    null
  ],
  [
    "seven-kids",
    "rescue",
    "reader",
    "images/story-reader/seven-kids-rescue-polish-v2.webp",
    "images/story-reader/seven-kids-rescue-v1.webp",
    "9225dd6bbe9ed9a9c920eb42d548b9aa10811d083906df67381005b1af484ba6",
    [
      "おおかみは ねむっている。おかあさんやぎは、こやぎたちを むかえる。",
      "The wolf is asleep while the mother goat reaches out to welcome her kids."
    ]
  ],
  [
    "seven-kids",
    "well",
    "reader",
    "images/story-reader/seven-kids-well-polish-v2.webp",
    "images/story-reader/seven-kids-well-v1.webp",
    "b3e241e1afb4675ce9cf8c1b69da57ad5784b4f519353c4104fd0189ad59479e",
    null
  ],
  [
    "three-pigs",
    "wood",
    "reader",
    "images/story-reader/three-pigs-wood-polish-v2.webp",
    "images/story-order/three-pigs-wood.webp",
    "2fb0b3ac5349f8a1536e9a7f8c32ae3a91b772d6749f4233f2f34af5408bb2b0",
    [
      "みどりの ふくの こぶたが、いえに きの いたを はめる。",
      "The little pig in green fits a wooden plank into the house."
    ]
  ],
  [
    "ant-grasshopper",
    "ask",
    "order",
    "images/story-order/ant-grasshopper-ask-polish-v2.webp",
    "images/story-order/ant-grasshopper-ask.webp",
    "dc11652bae216371d6428c47dd17cc8607224410f2c12c4395ed44d49e70517c",
    null
  ],
  [
    "kachikachi",
    "paste",
    "order",
    "images/story-order/kachikachi-paste-polish-v2.webp",
    "images/story-order/kachikachi-paste-clear-v2.webp",
    "7ada51bf6e03f76e11e0d0d91a948d0076ca0678391c9db9803d425bd90d1be1",
    null
  ],
  [
    "three-wishes",
    "choice",
    "reader",
    "images/story-reader/three-wishes-choice-polish-v2.webp",
    "images/story-order/three-wishes-choice.webp",
    "9b5891482cbba6b7554c08bfd307c8b5c356fec795a00f2c91af5d91b8d8b9ea",
    null
  ],
  [
    "tortoise",
    "finish",
    "order",
    "images/story-order/tortoise-finish-polish-v2.webp",
    "images/story-order/tortoise-finish.webp",
    "55aba8ba441453e862bad6105fa630efd5a3c38bb41cdc49b627271d43bccbe6",
    null
  ],
  [
    "tortoise",
    "near",
    "order",
    "images/story-order/tortoise-near-polish-v2.webp",
    "images/story-order/tortoise-near-clear.webp",
    "fc15ebe731ecee15b1d0a11697cb3719e86449825b7fedad2a72c1476b43d8fe",
    null
  ],
  [
    "hanasaka",
    "fail",
    "order",
    "images/story-order/hanasaka-fail-polish-v2.webp",
    "images/story-order/hanasaka-fail.webp",
    "243119ccb15b1af0c396536a46dd8c42987dc300cb6266ed813e2516ad84295a",
    null
  ],
  [
    "mouse-sumo",
    "eat",
    "reader",
    "images/story-reader/mouse-sumo-eat-polish-v2.webp",
    "images/story-reader/mouse-sumo-eat-v1.webp",
    "1c3b607da66f1f767a2afc16114a9a22fe37c8fca6486bced7998874d2216825",
    null
  ],
  [
    "aladdin",
    "return",
    "reader",
    "images/story-reader/aladdin-return-polish-v2.webp",
    "images/story-order/aladdin-return.webp",
    "cf57891ba41c869d62a97bed6de787116ecd3098db1af3949718efd102dff43e",
    [
      "もどってきた きゅうでんの かいだんの まえで、アラジンと おひめさまが よろこぶ。そばに ランプの まじんが いる。",
      "Aladdin and the princess celebrate at the foot of the returned palace steps, with the lamp spirit beside them."
    ]
  ],
  [
    "tiger-persimmon",
    "prowl",
    "order",
    "images/story-order/tiger-persimmon-prowl-polish-v2.webp",
    "images/story-order/tiger-persimmon-prowl.webp",
    "9d15a89f05f84a5db1011fb3a7e9f11ebbbb1315107452f2d7576d43aa42df59",
    null
  ],
  [
    "tiger-persimmon",
    "rider",
    "order",
    "images/story-order/tiger-persimmon-rider-polish-v2.webp",
    "images/story-order/tiger-persimmon-rider.webp",
    "31f5e7218b577f741f529c996c555e01babfaf27764c5f7c586268aaf76aebef",
    null
  ],
  [
    "tiger-persimmon",
    "flee",
    "order",
    "images/story-order/tiger-persimmon-flee-polish-v2.webp",
    "images/story-order/tiger-persimmon-flee.webp",
    "ca19ad629ad3ef0f5332188aafe090e37afef73c11ae80d13158667decdaed33",
    null
  ],
  [
    "pear-immortal",
    "empty",
    "order",
    "images/story-order/pear-immortal-empty-polish-v2.webp",
    "images/story-order/pear-immortal-empty.webp",
    "3183f5722dcbd81b26ce272418f16d0170475201cfa369d2d690adf180a0a37b",
    null
  ],
  [
    "sun-wukong",
    "heaven",
    "order",
    "images/story-order/sun-wukong-heaven-polish-v2.webp",
    "images/story-order/sun-wukong-heaven-clear.webp",
    "36d80daf43e77b11efcf8fe524086fa4cb20f23d201e51df4eb1ee9d136ce47e",
    null
  ],
  [
    "north-wind-cloth",
    "stick",
    "order",
    "images/story-order/north-wind-cloth-stick-polish-v2.webp",
    "images/story-order/north-wind-cloth-stick-clear.webp",
    "b4b9ce885661f3b8209559f48acc994ec63a40fc68c8995d8edd7670a378a087",
    null
  ],
  [
    "fox-stork",
    "lesson",
    "order",
    "images/story-order/fox-stork-lesson-polish-v2.webp",
    "images/story-order/fox-stork-lesson-clear.webp",
    "584021e6345142aaeeb068eb9caafb29f48fdfab380b8246aa965e9e783944b0",
    [
      "きつねは ふきげんな かおで うでを くみ、つるは はねを ひろげて はなしを する。",
      "The fox folds its arms and frowns. The stork spreads one wing as it speaks."
    ]
  ],
  [
    "ofuda",
    "river",
    "order",
    "images/story-order/ofuda-river-polish-v2.webp",
    "images/story-order/ofuda-river-clear.webp",
    "9e7f413f5d96a8aa3cabc258d37baf7923999607b4d889c6c991e7ed1dc3cbee",
    null
  ],
  [
    "ofuda",
    "sand",
    "order",
    "images/story-order/ofuda-sand-polish-v2.webp",
    "images/story-order/ofuda-sand-clear.webp",
    "e1534cf6c807b18b671b39b2f79a228c5f21b3a04109b374b9b8e7f260a4a5c1",
    null
  ],
  [
    "ofuda",
    "temple",
    "order",
    "images/story-order/ofuda-temple-polish-v2.webp",
    "images/story-order/ofuda-temple.webp",
    "0bc4398cdb74b279ea65b80e41f403d53f8c748723be19d1a353cc58bb9a625e",
    null
  ],
  [
    "chikara",
    "monster",
    "order",
    "images/story-order/chikara-monster-polish-v2.webp",
    "images/story-order/chikara-monster-clear.webp",
    "b5922ddb648da1cc4aecfb89bae6856b68a483df127e98c54b8148e183c1091b",
    null
  ],
  [
    "rapunzel",
    "tears",
    "order",
    "images/story-order/rapunzel-tears-matte-v3.webp",
    "images/story-order/rapunzel-tears.webp",
    "e20be5ad0d19dcf22ed0fca85958f5166eb1e38e1583bbf541de672f2e808063",
    null
  ],
  [
    "ugly-duckling",
    "winter",
    "order",
    "images/story-order/ugly-duckling-winter-polish-v2.webp",
    "images/story-order/ugly-duckling-winter-clear.webp",
    "bd45b50ee7d0300daab04be7995cfbd9af8a026cea0b4456bf68ba625cf30354",
    null
  ],
  [
    "pinocchio",
    "sea",
    "order",
    "images/story-order/pinocchio-sea-polish-v2.webp",
    "images/story-order/pinocchio-sea.webp",
    "492a8c276fc43ba2d94af0caa53617ae4dd7ecfa27f1f8c3896bbfda73c5a32e",
    null
  ],
  [
    "pinocchio",
    "rescue",
    "order",
    "images/story-order/pinocchio-rescue-polish-v2.webp",
    "images/story-order/pinocchio-rescue.webp",
    "7cf816e947ef105c83f00a68d12b18beb915c640c9bcb2a8506f98089e110f15",
    null
  ],
  [
    "thumbelina",
    "pad",
    "order",
    "images/story-order/thumbelina-pad-polish-v2.webp",
    "images/story-order/thumbelina-pad-clear.webp",
    "13981cf8bfe5c16f5c1d5cab901305db81ece0ebfc54af089d038928c9b6b19b",
    null
  ],
  [
    "tengu",
    "peek",
    "order",
    "images/story-order/tengu-peek-polish-v2.webp",
    "images/story-order/tengu-peek.webp",
    "a45859adcc8e60b9259bb59d9564f4e9cb5ac17add6cec6ec5e43572236a0df3",
    null
  ],
  [
    "tengu",
    "swap",
    "order",
    "images/story-order/tengu-swap-polish-v2.webp",
    "images/story-order/tengu-swap.webp",
    "66b640fa373e1a48518534839ba04da82e2f6ac0ebb32bc48467a7aae3f66d7f",
    null
  ],
  [
    "gruff",
    "goal",
    "order",
    "images/story-order/gruff-goal-polish-v2.webp",
    "images/story-order/gruff-goal.webp",
    "c7c4798c050d8336c897dfa47545154a40e00e3c6a645b46bb104731a7730ad7",
    null
  ],
  [
    "gruff",
    "small",
    "order",
    "images/story-order/gruff-small-polish-v2.webp",
    "images/story-order/gruff-small.webp",
    "3f8aa39ae19980e9df21ec4a5c143798faf64109e4adf0ce3f12362b70bacf89",
    null
  ],
  [
    "gruff",
    "middle",
    "order",
    "images/story-order/gruff-middle-polish-v2.webp",
    "images/story-order/gruff-middle.webp",
    "62d00eaa5517c1e045c2737db48abf69043bd7371733f3a1275b7eeaf4e50433",
    null
  ],
  [
    "gruff",
    "troll",
    "order",
    "images/story-order/gruff-troll-polish-v2.webp",
    "images/story-order/gruff-troll-clear.webp",
    "79a39cc20f283a33bac6a6ce1d64b48abf895dc04c9c29dfe91fcb89eb562318",
    null
  ],
  [
    "lion-mouse",
    "spare",
    "order",
    "images/story-order/lion-mouse-spare-polish-v2.webp",
    "images/story-order/lion-mouse-spare.webp",
    "b5d703874a48e35bcbf21df73d75f16b5f74b845cc45d5375785a19b555da4c2",
    null
  ],
  [
    "lion-mouse",
    "net",
    "order",
    "images/story-order/lion-mouse-net-polish-v2.webp",
    "images/story-order/lion-mouse-net.webp",
    "7b9ddea405a48e0fcd6801764312986a2f8bebac4c7a39f9232ff26c2abbafc0",
    null
  ],
  [
    "lion-mouse",
    "gnaw",
    "order",
    "images/story-order/lion-mouse-gnaw-polish-v2.webp",
    "images/story-order/lion-mouse-gnaw-clear.webp",
    "3787d1c3b11a9c5e8fb2145c7047d754d6bf46082afbd116b94a46b3e139d261",
    null
  ],
  [
    "tsuru",
    "peek",
    "order",
    "images/story-order/tsuru-peek-polish-v2.webp",
    "images/story-order/tsuru-peek-clear.webp",
    "6beb01bbc69988698a84deeb73081a69029f6145d15e2d4dcab8bd49d562aa58",
    null
  ]
];
test('illustration paths load their intended art in both languages', () => {
  for (const [id, scene, use, current, previous, hash, alt] of revised) {
    const old = readFileSync(resolve(root, previous));
    assert.equal(createHash('sha256').update(old).digest('hex'), hash, previous);
    const art = readFileSync(resolve(root, current));
    assert.equal(art.subarray(8,12).toString(), 'WEBP', current);
    assert.notDeepEqual(old, art, current);
    const story = vm.runInContext(`STORY_READING_STORIES.find(s => s.id === '${id}')`, context);
    const scenePath = vm.runInContext('storySceneImagePath', context)(story, scene);
    const key = id + "/" + scene;
    const activeOrder = currentPolish.order[key] ?? current;
    const activeReader = currentPolish.reader[key] ?? activeOrder;
    assert.equal(scenePath === activeOrder, use === 'order');
    const pages = vm.runInContext('storyReadingPages', context);
    for (const [locale, i] of [['ja',0], ['en',1]]) {
      const p = pages(story, locale).find(item => item.id === scene);
      assert.equal(p.image, activeReader, `${id}/${scene}`);
      if (alt) assert.equal(p.alt, alt[i]);
    }
  }
});

test('pancake escape uses its stable scene path with byte-identical adopted art', () => {
  const stable = 'images/story-order/pancake-escape.webp';
  const bytes = readFileSync(resolve(root, stable));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),
    'b661f605aa069d40b380887cfd891d85488151f286fbaa03b53c0281575a0869');
  const resolved = vm.runInContext(`(() => {
    const story = STORY_READING_STORIES.find(s => s.id === 'pancake');
    return {
      shared: storySceneImagePath(story, 'escape'),
      ja: storyReadingPages(story, 'ja').find(p => p.id === 'escape').image,
      en: storyReadingPages(story, 'en').find(p => p.id === 'escape').image,
      orderPlayable: STORY_ORDER_STORIES.some(s => s.id === story.id),
      hasOverride: Object.hasOwn(STORY_POLISHED_SHARED_ART, 'pancake/escape'),
    };
  })()`, context);
  assert.deepEqual({...resolved}, {
    shared: stable, ja: stable, en: stable, orderPlayable: false, hasOverride: false
  });
});

test('migrated Japanese scenes resolve one canonical image in both modes', () => {
  const scenes = ["kachikachi/grief", "kachikachi/fire", "kachikachi/boats", "kasa/market", "kasa/mochi"];
  const resolved = vm.runInContext(`(() => {
    return ${JSON.stringify(scenes)}.map(key => {
      const [id, scene] = key.split('/');
      const story = STORY_ORDER_STORIES.find(s => s.id === id);
      return [
        storySceneImagePath(story, scene),
        ...["ja", "en"].map(locale => storyReadingPages(story, locale).find(p => p.id === scene).image),
        Object.hasOwn(STORY_POLISHED_SHARED_ART, key),
        Boolean(story.art?.[scene] || STORY_POLISHED_READER_ART[key]),
      ];
    });
  })()`, context);
  for (const [i, key] of scenes.entries()) {
    const stable = "images/story-order/" + key.replace("/", "-") + ".webp";
    assert.deepEqual(Array.from(resolved[i]), [stable, stable, stable, false, false], key);
    const bytes = readFileSync(resolve(root, stable));
    assert.equal(bytes.subarray(8, 12).toString(), "WEBP", key);
  }
});
