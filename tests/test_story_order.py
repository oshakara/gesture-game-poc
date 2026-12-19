"""Browser and card asset regression tests for story ordering."""
import json
import os
from hashlib import sha256
from pathlib import Path
import threading
import unittest

from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer
from test_games import StaticFiles

# Independent editorial ground truth: do not derive this order from game data.
STORY_ORDER = {
    "omusubi": ("roll", "welcome", "gift", "home"),
    "kaguya": ("find", "grow", "moon", "return"),
    "kintaro": ("sumo", "bridge", "invite", "depart"),
    "hanasaka": ("treasure", "burn", "reward", "fail"),
    "turnip": ("solo", "team", "mouse", "out-tumble"),
    "kobutori": ("dance", "remove", "double"),
    "cinderella": ("carriage", "dance", "stairs", "fit"),
    "three-pigs": ("straw", "wood", "blow", "safe-pot"),
    "snow-white": ("cottage", "apple", "wake-prince", "wedding"),
    "issun": ("bowl", "princess", "mallet", "grown"),
    "peach": ("home", "oni", "return"),
    "bremen": ("walk", "flee", "meal"),
    "urashima": ("shore", "ride", "gift", "smoke"),
    "kasa": ("market", "hats-cloth", "deliver", "mochi"),
    "tortoise": ("start-racers", "lead", "nap", "finish"),
    "red": ("basket", "flowers", "bed", "hug"),
    "northwind": ('challenge', 'gust', 'warmth', 'off'),
    "ant-grasshopper": ('summer', 'dry', 'ask', 'decline'),
    "tsuru": ('rescue', 'loom', 'peek', 'fly'),
    "suzume": ('paste', 'choice', 'treasure', 'monsters'),
    "jack-beanstalk": ('trade', 'climb', 'harp', 'cut'),
    "elves-shoemaker": ('leather', 'watch', 'gifts', 'dance'),
    "gruff": ('goal', 'small', 'troll', 'pasture'),
    "seven-kids": ('leave', 'white-paw', 'clock', 'reunion'),
    "lion-mouse": ('spare', 'net', 'gnaw', 'free'),
    "gold-silver-axe": ('drop', 'gold', 'silver', 'reward'),
    "sarukani": ("trade", "toss", "allies", "settle"),
    "bunbuku": ("buy", "spring", "show", "retire"),
    'mouse-sumo': ('lose', 'mochi', 'win', 'friends'),
    'zodiac': ('invite', 'lie', 'leap', 'late'),
    'hansel-gretel': ('crumbs', 'house', 'oven', 'home'),
    'rapunzel': ('tower', 'climb', 'cut', 'tears'),
    'fox-stork': ('invite', 'dish', 'jar', 'lesson'),
    'shepherd-wolf': ('watch', 'trick', 'wolf', 'ignored'),
    'kachikachi': ('grief', 'fire', 'boats', 'sink'),
    'warashibe': ('straw', 'fruit', 'horse', 'fields'),
    'country-town-mouse': ('country', 'feast', 'alarm', 'leave'),
    'ugly-duckling': ('hatch', 'leave', 'winter', 'reflect'),
    'three-bears': ('enter', 'porridge', 'sleep', 'escape'),
    'mitten': ('drop', 'mouse', 'bear', 'return'),
    'ofuda': ('papers', 'escape', 'river', 'temple'),
    'chikara': ('birth', 'allies', 'monster', 'feast'),
    'midas': ('contest', 'ears', 'hole', 'reveal'),
    'three-wishes': ('grant', 'sausage', 'nose', 'free'),
    'puss-in-boots': ('boots', 'river', 'ogre', 'castle'),
    'pinocchio': ('carve', 'nose', 'rescue', 'boy'),
    'aladdin': ('cave', 'trade', 'recover', 'return'),
    'thumbelina': ('birth', 'nurse', 'fly', 'flower'),
    'little-mermaid': ('rescue', 'shore', 'choice', 'air'),
    'snow-queen': ('shard', 'sled', 'tears', 'home'),
    'tengu': ('peek', 'swap', 'cup', 'wash'),
    'kamo': ('bait', 'lift', 'quilt', 'land'),
    'hamelin': ('rats', 'river', 'refuse', 'hill'),
    'swan-lake': ('promise', 'trick', 'forgive', 'beyond'),
    'pancake': ('escape', 'hen', 'brook', 'gulp'),
    'north-wind-cloth': ('flour', 'cloth', 'swap', 'home'),
    'yuki-onna': ('secret', 'family', 'tell', 'mist'),
    'tiger-persimmon': ('prowl', 'quiet', 'rider', 'flee'),
    'ikkyu-bridge': ('sign', 'middle', 'host', 'answer'),
    'pear-immortal': ('ask', 'plant', 'give', 'empty'),
    'sun-wukong': ('stone', 'staff', 'mountain', 'journey'),
    'blue-bird': ('fairy', 'memory', 'home', 'flight'),
    'seven-stars': ('water', 'dog', 'mother', 'stars'),
    'maya': ('leave', 'dragonfly', 'prison', 'queen'),
}
ADDITIONAL_VARIANTS = {
    "omusubi": {3: ("roll", "welcome", "home"), 5: ("roll", "down", "welcome", "gift", "home")},
    "kaguya": {3: ("find", "grow", "return"), 5: ("find", "grow", "task", "moon", "return")},
    "kintaro": {3: ("sumo", "bridge", "depart"), 5: ("sumo", "bank", "bridge", "invite", "depart")},
    "hanasaka": {3: ("treasure", "burn", "reward"), 5: ("treasure", "mortar-rice", "burn", "reward", "fail")},
    "three-pigs": {3: ("straw", "blow", "safe-pot"), 5: ("straw", "wood", "blow", "brick", "safe-pot")},
    "turnip": {3: ("solo", "team", "out-tumble"), 5: ("solo", "team", "pets", "mouse", "out-tumble")},
    "kobutori": {4: ("dance", "remove", "try", "double"), 5: ("wood", "dance", "remove", "try", "double")},
    "red": {3: ('basket', 'bed', 'hug'), 5: ('basket', 'flowers', 'bed', 'snore', 'hug')},
    "tortoise": {3: ('start-racers', 'nap', 'finish'), 5: ('start-racers', 'lead', 'nap', 'near', 'finish')},
    "urashima": {3: ('shore', 'gift', 'smoke'), 5: ('shore', 'ride', 'gift', 'strangers', 'smoke')},
    "kasa": {3: ('hats-cloth', 'deliver', 'mochi'), 5: ('market', 'snow', 'hats-cloth', 'deliver', 'mochi')},
    "issun": {3: ('bowl', 'mallet', 'grown'), 5: ('bowl', 'princess', 'encounter', 'mallet', 'grown')},
    "bremen": {4: ("walk", "stack", "flee", "meal"), 5: ("walk", "peek", "stack", "flee", "meal")},
    "snow-white": {3: ("cottage", "apple", "wake-prince"), 5: ("mirror", "cottage", "apple", "wake-prince", "wedding")},
    "peach": {4: ("home", "friends", "oni", "return"), 5: ("home", "trip", "friends", "oni", "return")},
    "cinderella": {3: ("carriage", "stairs", "fit"), 5: ("invitation", "carriage", "dance", "stairs", "fit")},
    "northwind": {3: ('challenge', 'gust', 'off'), 5: ('challenge', 'gust', 'warmth', 'off', 'concede')},
    "ant-grasshopper": {3: ('summer', 'ask', 'decline'), 5: ('summer', 'dry', 'hungry', 'ask', 'decline')},
    "tsuru": {3: ('rescue', 'peek', 'fly'), 5: ('rescue', 'visit', 'loom', 'peek', 'fly')},
    "suzume": {3: ('paste', 'treasure', 'monsters'), 5: ('paste', 'meet', 'choice', 'treasure', 'monsters')},
    "jack-beanstalk": {3: ('trade', 'harp', 'cut'), 5: ('trade', 'climb', 'hen', 'harp', 'cut')},
    "elves-shoemaker": {3: ('leather', 'watch', 'dance'), 5: ('leather', 'shoes', 'watch', 'gifts', 'dance')},
    "gruff": {3: ('goal', 'troll', 'pasture'), 5: ('goal', 'small', 'middle', 'troll', 'pasture')},
    "seven-kids": {3: ('leave', 'white-paw', 'reunion'), 5: ('leave', 'dark-paw', 'white-paw', 'clock', 'reunion')},
    "lion-mouse": {3: ('spare', 'net', 'free'), 5: ('sleep', 'spare', 'net', 'gnaw', 'free')},
    "gold-silver-axe": {3: ('drop', 'gold', 'reward'), 5: ('drop', 'gold', 'silver', 'reward', 'lie')},
    "sarukani": {3: ("trade", "toss", "settle"), 5: ("trade", "grow", "toss", "allies", "settle")},
    "bunbuku": {3: ("buy", "show", "retire"), 5: ("buy", "spring", "help", "show", "retire")},
    'mouse-sumo': {3: ('lose', 'mochi', 'friends'), 5: ('lose', 'mochi', 'win', 'belts', 'friends')},
    'zodiac': {3: ('invite', 'leap', 'late'), 5: ('invite', 'lie', 'ride', 'leap', 'late')},
    'hansel-gretel': {3: ('house', 'oven', 'home'), 5: ('crumbs', 'house', 'cage', 'oven', 'home')},
    'rapunzel': {3: ('tower', 'cut', 'tears'), 5: ('tower', 'climb', 'cut', 'wander', 'tears')},
    'fox-stork': {3: ('invite', 'dish', 'jar'), 5: ('invite', 'dish', 'return', 'jar', 'lesson')},
    'shepherd-wolf': {3: ('trick', 'wolf', 'ignored'), 5: ('watch', 'trick', 'again', 'wolf', 'ignored')},
    'kachikachi': {3: ('grief', 'fire', 'sink'), 5: ('grief', 'fire', 'paste', 'boats', 'sink')},
    'warashibe': {3: ('straw', 'cloth', 'fields'), 5: ('straw', 'fruit', 'cloth', 'horse', 'fields')},
    'country-town-mouse': {3: ('country', 'alarm', 'leave'), 5: ('country', 'invite', 'feast', 'alarm', 'leave')},
    'ugly-duckling': {3: ('hatch', 'winter', 'reflect'), 5: ('hatch', 'leave', 'migrate', 'winter', 'reflect')},
    'three-bears': {3: ('enter', 'porridge', 'escape'), 5: ('enter', 'porridge', 'chair', 'sleep', 'escape')},
    'mitten': {3: ('drop', 'bear', 'return'), 5: ('drop', 'mouse', 'fox', 'bear', 'return')},
    'ofuda': {3: ('papers', 'river', 'temple'), 5: ('papers', 'escape', 'river', 'sand', 'temple')},
    'chikara': {3: ('birth', 'allies', 'feast'), 5: ('birth', 'depart', 'allies', 'monster', 'feast')},
    'midas': {3: ('ears', 'hole', 'reveal'), 5: ('contest', 'ears', 'hole', 'reeds', 'reveal')},
    'three-wishes': {3: ('grant', 'nose', 'free'), 5: ('grant', 'sausage', 'nose', 'choice', 'free')},
    'puss-in-boots': {3: ('boots', 'ogre', 'castle'), 5: ('boots', 'gift', 'river', 'ogre', 'castle')},
    'pinocchio': {3: ('carve', 'rescue', 'boy'), 5: ('carve', 'nose', 'sea', 'rescue', 'boy')},
    'aladdin': {3: ('cave', 'recover', 'return'), 5: ('cave', 'spirit', 'trade', 'recover', 'return')},
    'thumbelina': {3: ('birth', 'nurse', 'flower'), 5: ('birth', 'pad', 'nurse', 'fly', 'flower')},
    'little-mermaid': {3: ('rescue', 'shore', 'air'), 5: ('rescue', 'bargain', 'shore', 'choice', 'air')},
    'snow-queen': {3: ('sled', 'tears', 'home'), 5: ('shard', 'sled', 'search', 'tears', 'home')},
    'tengu': {3: ('peek', 'cup', 'wash'), 5: ('peek', 'swap', 'cup', 'ash', 'wash')},
    'kamo': {3: ('bait', 'lift', 'land'), 5: ('bait', 'line', 'lift', 'quilt', 'land')},
    'hamelin': {3: ('rats', 'river', 'hill'), 5: ('rats', 'promise', 'river', 'refuse', 'hill')},
    'swan-lake': {3: ('promise', 'trick', 'beyond'), 5: ('swan', 'promise', 'trick', 'forgive', 'beyond')},
    'pancake': {3: ('escape', 'brook', 'gulp'), 5: ('pan', 'escape', 'hen', 'brook', 'gulp')},
    'north-wind-cloth': {3: ('flour', 'cloth', 'home'), 5: ('flour', 'cloth', 'swap', 'stick', 'home')},
    'yuki-onna': {3: ('secret', 'family', 'mist'), 5: ('shelter', 'secret', 'family', 'tell', 'mist')},
    'tiger-persimmon': {3: ('prowl', 'quiet', 'flee'), 5: ('prowl', 'cry', 'quiet', 'rider', 'flee')},
    'ikkyu-bridge': {3: ('sign', 'middle', 'answer'), 5: ('approach', 'sign', 'middle', 'host', 'answer')},
    'pear-immortal': {3: ('ask', 'give', 'empty'), 5: ('ask', 'buy', 'plant', 'give', 'empty')},
    'sun-wukong': {3: ('stone', 'mountain', 'journey'), 5: ('stone', 'staff', 'heaven', 'mountain', 'journey')},
    'blue-bird': {3: ('fairy', 'home', 'flight'), 5: ('fairy', 'memory', 'night', 'home', 'flight')},
    'seven-stars': {3: ('water', 'dog', 'stars'), 5: ('water', 'dog', 'mother', 'traveler', 'stars')},
    'maya': {3: ('leave', 'prison', 'queen'), 5: ('leave', 'dragonfly', 'prison', 'escape', 'queen')},
}
READING_ONLY = frozenset('rapunzel ofuda chikara three-wishes pinocchio snow-queen kamo hamelin swan-lake pancake north-wind-cloth yuki-onna tiger-persimmon ikkyu-bridge pear-immortal sun-wukong blue-bird seven-stars maya'.split())
ORDERING = {title: cut for title, cut in STORY_ORDER.items() if title not in READING_ONLY}

# Public assets retained for browser tabs with older story data already loaded.
LEGACY_STORY_ORDER_ART_SHA256 = {
    "peach-home.webp": "d703fdc8308d127744ee1cac1c95f0b35968b4072af07f1b880969bd3ec5700f",
    "peach-trip.webp": "39f36f637d5eb3ac89de389f3a97112628d02e3ae1c6a09184c348fc608d196b",
    "peach-friends.webp": "6668d3efe0abf9b00b6727d611edd763865fc011a70186059020e76101ae083e",
    "peach-friends-clear.webp": "89bf5c6f4ac416f7d1a605e027ed24fe1edb1641d9d5e284e4e206cd33f844cf",
    "peach-oni.webp": "57c73f0a8ac12ea8bfdee77863aadccdd63b6dc349e922d7901cd600d60809ba",
    "peach-return.webp": "c44b4f15286cbe1b2a5cf2899b863216c8964ef0d3a8ae6266ba431920f4b827",
    "kintaro-bank-cedar.webp": "b569a0eed089cbe0d761d8ad61ee8f63ef1bcc360cbec3bdb9d3480b10054332",
    "kintaro-bridge-cedar.webp": "b07870af0f3f07eafe4e48f11765465f1bbe4335c2d4049cc49fb8ec0b9f6c05",
    "kintaro-bridge.webp": "ad40128ac04613bb7749ea5e4931fa10f32173ca790ef58759570924e3b5f433",
    "kintaro-bank.webp": "36daf125a197fa987199cf54cf8d9709838aec943e6b86df63a1439dde156f8b",
    "kachikachi-paste-clear.webp": "0e51526349c3c0814f8057f08cc5883cb1674b67657ebb02e1871d9d36a01d63",
    "kamo-quilt-clear.webp": "dd71d37c45eee642589062640e54e1b3a33426b9acb15f9a5c7c97b889846b15",
    "mitten-bear-clear.webp": "8e7709f602a5e4099bef7c95de246d78e0fa7f0037c8a2468d8dc2f1641c7f58",
    "tengu-ash-clear.webp": "e592858c5081126028d98192af9191923a749225bf7c31f183739aa0f183a362",
    "bremen-meet.webp": "0896490a17b86054539035f5dc55d294590f505187a9f7c830b2e88ea0aa79af",
    "hanasaka-ash.webp": "6916474f235b8b1d3f6bce85909f91b2d1b686c569da547cf29fbd57bda87fed",
    "hanasaka-bloom.webp": "4117564be3c5dfc768f66de7f3089a1b615b442956c7a6066d132e997d26f725",
    "hanasaka-dog.webp": "7789a0d8d8e6562d5d8feef9b9154690fa16a2e579a94902a96a47490802b591",
    "hanasaka-mortar.webp": "c744cd19c6f333915c7a48d8dca4e301f3d0bde8706fefb5d9e084deebf0b4b2",
    "kaguya-arrive.webp": "2b187ab23ca125ef9a7f56d1d2f3a18138d8625e4648ea4d9bde0f0c919d12a8",
    "kasa-hats.webp": "80a9303eb5805aeabbcac62d4b8de50e41c4f43aad03ca790d9ce594bd8e237b",
    "kasa-sled.webp": "374cfb290708b8ee4c8ab12003929a3c333a79e6c7c04dbe9188ba01b20dfd5f",
    "peach-river.webp": "8926cd7efefa8ddc62106f6f160b7c75211d5aa954ff78d7bde64615ed1d849f",
    "red-door.webp": "fc4304cd84d903ea819e1e16cc98eefe0e0fe58929424c917a8694be71cd7597",
    "snow-white-kiss.webp": "933ac7817c5fe89e0c64cb2074e9b43fa6623d1a1f6a20aca782a5e10bad4732",
    "snow-white-rest.webp": "3aa424efda73e19de4decbd1ba0e11e431d2b6fe0ab31b7f721eec59d3d289b9",
    "snow-white-wake.webp": "a239ddc6ac1093170272427c1a0e59384a1dc23e7084f472eab1862875848b7a",
    "three-pigs-safe.webp": "bea0ae567db1d520b5c1d2905c04196e267302c9ce1de3e61f9087310f06acd3",
    "tortoise-start.webp": "801eeb18ec74bb390a8fec4febd2309309b233ef5b6333511225b2f2c79f6345",
    "turnip-out.webp": "eff7bf6a738886e7844830f721542c2beb9a72b22f7434d6bb2a5160d154cfec",
    "turnip-plant.webp": "4dafd9ac264d768fb55f358a0446b1dff8776d4fbd728ea7ffd245f6f05dbbcb",
}
LEGACY_STORY_ORDER_ART_SHA256.update(json.loads(
    Path(__file__).with_name("story-art-polish-paths.json").read_text(encoding="utf-8")
)["legacy"])
LEGACY_STORY_ORDER_ART_SHA256.update({
    Path(item["adopted"]).name: item["sha256"]
    for item in json.loads(
        Path(__file__).with_name("story-art-stable-wave5.json").read_text(encoding="utf-8")
    ).values()
})
LEGACY_STORY_ORDER_ART = set(LEGACY_STORY_ORDER_ART_SHA256)

# Original stable filenames kept while the published catalog uses older aliases.
# This is a file-compatibility inventory, not another runtime art map.
RETAINED_STORY_ORDER_ORIGINALS = {
    "aladdin-cave.webp",
    "bremen-flee.webp",
    "bremen-stack.webp",
    "bunbuku-retire.webp",
    "cinderella-fit.webp",
    "cinderella-stairs.webp",
    "fox-stork-lesson.webp",
    "gold-silver-axe-reward.webp",
    "gold-silver-axe-silver.webp",
    "hamelin-hill.webp",
    "hanasaka-burn.webp",
    "hansel-gretel-oven.webp",
    "jack-beanstalk-cut.webp",
    "jack-beanstalk-hen.webp",
    "kachikachi-paste.webp",
    "kachikachi-sink.webp",
    "kaguya-moon.webp",
    "kaguya-return.webp",
    "kintaro-bank.webp",
    "kintaro-bridge.webp",
    "midas-ears.webp",
    "midas-reeds.webp",
    "midas-reveal.webp",
    "mitten-bear.webp",
    "north-wind-cloth-stick.webp",
    "northwind-warmth.webp",
    "ofuda-escape.webp",
    "omusubi-down.webp",
    "peach-friends.webp",
    "peach-home.webp",
    "peach-oni.webp",
    "peach-return.webp",
    "peach-trip.webp",
    "puss-in-boots-river.webp",
    "rapunzel-tower.webp",
    "sarukani-toss.webp",
    "seven-kids-clock.webp",
    "shepherd-wolf-watch.webp",
    "snow-queen-tears.webp",
    "suzume-choice.webp",
    "suzume-monsters.webp",
    "suzume-treasure.webp",
    "tengu-ash.webp",
    "three-bears-escape.webp",
    "three-bears-sleep.webp",
    "three-pigs-blow.webp",
    "tortoise-near.webp",
    "tsuru-peek.webp",
    "urashima-gift.webp",
    "warashibe-straw.webp",
}

PHONE_SIZES = [(320, 480), (320, 568), (360, 560), (360, 640), (375, 667), (390, 664), (390, 844)]

class StoryOrderTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        os.chdir(Path(__file__).resolve().parents[1])
        server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        cls.addClassCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.shutdown)
        cls.url = f"http://127.0.0.1:{server.server_port}/gesture-game-poc/"
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        cls.browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        cls.addClassCleanup(cls.browser.close)

    def open(self, width=320, height=568, touch=True, configure=True, cached_order_data=False):
        page = self.browser.new_page(viewport={"width": width, "height": height},
                                     has_touch=touch, is_mobile=touch,
                                     reduced_motion="reduce")
        self.addCleanup(page.close)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("response", lambda response: errors.append(response.url) if response.status >= 400 else None)
        if cached_order_data:
            def serve_cached_data(route):
                cached_file = os.getenv("ASOBI_CACHED_ORDER_DATA")
                if cached_file:
                    body = Path(cached_file).read_text(encoding="utf-8")
                else:
                    # Simulate a cached data script that still serves the original
                    # fox art and does not expose the new shared alt-text global.
                    body = Path("js/story-order-data.js").read_text(encoding="utf-8")
                    body = body.replace("STORY_POLISHED_SHARED_ALT", "STORY_LOCAL_SHARED_ALT")
                    body += """
if (!Object.hasOwn(STORY_SCENE_ART, "fox-stork/lesson")) {
  throw new Error("Cached-order fixture could not remove the shared art override");
}
delete STORY_SCENE_ART["fox-stork/lesson"];
"""
                route.fulfill(content_type="text/javascript", body=body)

            page.route("**/js/story-order-data.js*", serve_cached_data)
        page.goto(self.url, wait_until="networkidle")
        tile = page.locator('.gameTile[data-game="story-order"]')
        art = tile.locator("img")
        self.assertEqual(art.evaluate_all("images => images.map(img => img.getAttribute('src'))"),
                         ["images/story/egg.png", "images/story/chick.png"])
        self.assertTrue(art.evaluate_all("""async images => {
            await Promise.all(images.map(img => img.decode()));
            return images.every(img => img.naturalWidth > 0);
        }"""))
        tile.click()
        self.assertEqual(page.locator("#soIntro").is_visible(), True)
        self.assertEqual(page.locator("#soPlay").is_hidden(), True)
        page.evaluate("Math.random=()=>0")
        if configure:
            self.expand_settings(page)
            if page.locator('#soCounts [data-count="3"]').is_visible():
                page.locator('#soCounts [data-count="3"]').click()
        return page, errors

    def expand_settings(self, page):
        if not page.locator("#soSettings").evaluate("el=>el.open"):
            page.locator("#soSettingsToggle").click()

    def solve(self, page, order):
        for scene in order:
            page.locator(f'#soPool [data-scene="{scene}"]').tap()
        page.locator("#soCheck").tap()

    def test_kintaro_english_keeps_bridge_and_samurai_ending(self):
        page, errors = self.open(320, 480)
        page.get_by_role("button", name="English", exact=True).tap()
        page.get_by_role("button", name="Japan", exact=True).tap()
        for count, order in sorted({4: STORY_ORDER["kintaro"], **ADDITIONAL_VARIANTS["kintaro"]}.items()):
            with self.subTest(count=count):
                self.expand_settings(page)
                page.locator(f'#soCounts [data-count="{count}"]').tap()
                page.locator("#soStoryPick").select_option("kintaro")
                self.assertEqual(page.locator('#soStoryPick option:checked').inner_text(), "Kintaro")
                page.locator("#soStart").tap()
                self.assertTrue(page.locator("#soLanguage").is_hidden())
                bridge_card = page.locator('#soPool [data-scene="bridge"]')
                self.assertIn("both ends resting on grass", bridge_card.get_attribute("aria-label"))
                bridge = bridge_card.locator("img")
                self.assertEqual(bridge.get_attribute("src"), "images/story-order/kintaro-bridge-cedar-v2.webp")
                self.assertEqual(bridge.evaluate("async img => { await img.decode(); return img.naturalWidth; }"), 360)
                self.solve(page, order)
                lines = page.locator("#soAnswerSteps p").all_inner_texts()
                self.assertEqual("There was no bridge. Kintaro brought down a large tree to make one.", lines[order.index("bridge")])
                self.assertIn("became a samurai", lines[order.index("depart")])
                self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), 320)
                page.locator("#soChoose").tap()
        self.assertEqual(errors, [])

    def test_english_compact_wrong_feedback_clears_fixed_actions(self):
        for width, height in ((320, 480), (320, 568), (390, 844)):
            page, errors = self.open(width, height)
            page.locator('#soLanguage [data-language="en"]').tap()
            for count, scenes in ((4, STORY_ORDER["kaguya"]), (5, ADDITIONAL_VARIANTS["kaguya"][5])):
                with self.subTest(width=width, height=height, count=count):
                    self.expand_settings(page)
                    page.locator(f'#soCounts [data-count="{count}"]').tap()
                    page.locator("#soStoryPick").select_option("kaguya")
                    page.locator("#soStart").tap()
                    for scene in reversed(scenes):
                        page.locator(f'#soPool [data-scene="{scene}"]').tap()
                    page.locator("#soCheck").tap()
                    feedback = page.locator("#soFeedback")
                    self.assertEqual(feedback.inner_text(), "Not quite!")
                    self.assertEqual(page.locator("#soAnswerSteps li").evaluate_all(
                        "rows => rows.map(row => row.dataset.scene)"), list(scenes))
                    self.assertTrue(page.locator("#soCheck").is_hidden())
                    self.assertTrue(page.locator("#soNext").is_visible())
                    box = feedback.bounding_box()
                    footer = page.locator(".storyOrderActions").bounding_box()
                    self.assertLessEqual(box["y"] + box["height"], footer["y"])
                    self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                    first = page.locator("#soAnswerSteps li").first.bounding_box()
                    self.assertLessEqual(first["y"] + first["height"], footer["y"])
                    title = page.locator("#soAnswerTitle")
                    self.assertEqual(page.evaluate("document.activeElement.id"), "soAnswerTitle")
                    self.assertGreaterEqual(title.bounding_box()["y"], 8)
                    page.locator("#soReset").tap()
                    page.locator("#soChoose").tap()
            self.assertEqual(errors, [])

    def test_english_coverage_matches_every_published_story_and_scene(self):
        page, errors = self.open()
        coverage = page.evaluate("""() => ({
          authored: STORY_READING_STORIES.map(({id,sourceLabel,scenes,cutCaptions}) =>
            ({id,source: Boolean(sourceLabel),scenes:Object.keys(scenes),overrides:cutCaptions || {}})),
          english: STORY_ORDER_EN
        })""")
        published = coverage["authored"]
        english = coverage["english"]
        self.assertEqual(set(english), {story["id"] for story in published})
        for story in published:
            data = english[story["id"]]
            self.assertTrue(data["title"].strip().isascii())
            self.assertEqual(bool(data.get("sourceLabel")), story["source"])
            self.assertEqual(set(data["scenes"]), set(story["scenes"]))
            for scene, copy in data["scenes"].items():
                self.assertEqual(len(copy), 2, scene)
                self.assertTrue(all(line.strip() and line.isascii() for line in copy), scene)
            overrides = data.get("cutCaptions", {})
            self.assertEqual(set(overrides), set(story["overrides"]))
            for cut, scenes in overrides.items():
                self.assertEqual(set(scenes), set(story["overrides"][cut]))
                self.assertTrue(all(line.strip() and line.isascii() for line in scenes.values()))
        self.assertEqual(errors, [])

    def test_setup_only_language_keyboard_and_play_visibility(self):
        for width, height in ((320, 480), (320, 568), (390, 844)):
            with self.subTest(width=width, height=height):
                page, errors = self.open(width, height)
                game = page.locator("#game-story-order")
                group = page.locator("#soLanguage")
                ja = group.locator('[data-language="ja"]')
                en = group.locator('[data-language="en"]')
                brand = page.locator("header .appName")
                self.assertEqual(brand.inner_text(), "あそびカード")
                self.assertTrue(brand.is_visible())
                self.assertEqual(group.get_by_role("button").all_inner_texts(), ["日本語", "English"])
                for button, locale in ((ja, "ja"), (en, "en")):
                    box = button.bounding_box()
                    self.assertGreaterEqual(box["width"], 44)
                    self.assertGreaterEqual(box["height"], 44)
                    self.assertLessEqual(box["x"] + box["width"], width)
                    self.assertEqual(button.get_attribute("lang"), locale)
                ja.focus()
                page.keyboard.press("Tab")
                self.assertTrue(en.evaluate("e=>e===document.activeElement"))
                page.keyboard.press("Enter")
                self.assertEqual(en.get_attribute("aria-pressed"), "true")
                self.assertEqual(ja.get_attribute("aria-pressed"), "false")
                self.assertEqual(game.get_attribute("lang"), "en")
                self.assertEqual(group.get_attribute("aria-label"), "Story language")
                self.assertEqual(page.locator('#soIntro h2').inner_text(), "Story Order")
                self.assertEqual(page.locator("#gameHome").inner_text(), "Games")
                self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                self.assertEqual(page.evaluate("document.documentElement.scrollHeight"), height)
                start = page.locator("#soStart").bounding_box()
                self.assertLessEqual(start["y"] + start["height"], height)
                if width == 320 and height == 480:
                    page.screenshot(path="/tmp/asobi-58-setup-en-320x480.png")
                self.expand_settings(page)
                page.locator("#soStoryPick").select_option("bremen")
                self.assertEqual(page.locator("#soPickOrigin").inner_text(), "Grimm")
                self.expand_settings(page)
                page.locator('#soCounts [data-count="5"]').tap()
                page.locator("#soStoryPick").select_option("snow-white")
                self.assertTrue(page.locator("#soPickOrigin").is_hidden())
                page.locator("#soStart").tap()
                self.assertTrue(group.is_hidden())
                self.assertEqual(group.get_by_role("button").count(), 0)
                ja.evaluate("e=>{e.focus();e.click()}")
                self.assertFalse(ja.evaluate("e=>e===document.activeElement"))
                self.assertEqual(game.get_attribute("lang"), "en")
                self.assertTrue(brand.is_visible())
                order = ADDITIONAL_VARIANTS["snow-white"][5]
                page.locator(f'#soPool [data-scene="{order[0]}"]').tap()
                self.assertIn("Take back picture 1", page.locator("#soSlots button").first.get_attribute("aria-label"))
                self.assertEqual(page.evaluate("document.documentElement.scrollHeight"), height)
                if width == 320 and height == 480:
                    page.screenshot(path="/tmp/asobi-58-setup-only-play-320x480.png")
                self.solve(page, order[1:])
                self.assertTrue(group.is_hidden())
                self.assertEqual(page.locator("#soAnswerTitle").inner_text(), "Snow White")
                self.assertIn("A prince came, and Snow White woke up.", page.locator("#soAnswerSteps li").nth(3).inner_text())
                page.locator("#soChoose").tap()
                self.assertEqual(page.evaluate("document.activeElement.id"), "soSettingsToggle")
                self.assertTrue(page.locator("#soStoryPick").is_hidden())
                self.assertTrue(group.is_visible())
                self.assertEqual(ja.inner_text(), "日本語")
                ja.press("Space")
                self.assertEqual(game.get_attribute("lang"), "ja")
                self.assertEqual(ja.get_attribute("aria-pressed"), "true")
                self.assertEqual(page.locator("#soStart").inner_text(), "はじめる")
                self.assertTrue(page.locator("#soStoryPick").is_hidden())
                self.expand_settings(page)
                self.assertIn("しらゆきひめ", page.locator('#soStoryPick option[value="snow-white"]').inner_text())
                en.press("Enter")
                page.reload(wait_until="networkidle")
                self.assertEqual(game.get_attribute("lang"), "en")
                self.assertEqual(en.get_attribute("aria-pressed"), "true")
                self.assertEqual(errors, [])

    def test_english_cycle_restart_preserves_other_scope_and_setup_only_language(self):
        page, errors = self.open(320, 480)
        game = page.locator("#game-story-order")
        group = page.locator("#soLanguage")
        ja = group.locator('[data-language="ja"]')
        en = group.locator('[data-language="en"]')
        history = ["peach", "bremen", "tortoise", "red", "cinderella"] + ['northwind', 'ant-grasshopper', 'jack-beanstalk', 'elves-shoemaker', 'gruff', 'seven-kids', 'lion-mouse', 'gold-silver-axe', 'hansel-gretel', 'fox-stork', 'shepherd-wolf', 'country-town-mouse', 'ugly-duckling', 'three-bears', 'mitten', 'midas', 'puss-in-boots', 'aladdin', 'thumbelina', 'little-mermaid']
        page.evaluate('(history)=>sessionStorage.setItem("asobi.storyOrder.seen.v1", JSON.stringify(history))', history)
        page.reload(wait_until="networkidle")
        page.evaluate("Math.random=()=>0")
        page.locator('#soCategories [data-category="world"]').tap()
        self.expand_settings(page)
        page.locator('#soCounts [data-count="5"]').tap()
        en.press("Enter")
        page.locator("#soStart").tap()
        self.assertEqual(page.locator('#soPool img[src*="snow-white-"]').count(), 5)
        self.assertTrue(group.is_hidden())
        self.solve(page, ADDITIONAL_VARIANTS["snow-white"][5])
        self.assertTrue(group.is_hidden())
        self.assertEqual(page.locator("#soAnswerTitle").inner_text(), "Snow White")
        self.assertEqual(page.locator("#soNext").inner_text(), "Next story")
        page.locator("#soNext").tap()
        self.assertTrue(group.is_hidden())
        self.assertEqual(page.locator('#soPool img[src*="three-pigs-"]').count(), 5)
        self.solve(page, ADDITIONAL_VARIANTS["three-pigs"][5])
        self.assertEqual(page.locator("#soAnswerTitle").inner_text(), "The Three Little Pigs")
        self.assertEqual(page.locator("#soNext").inner_text(), "Next story")
        page.locator("#soNext").tap()
        self.assertEqual(page.locator('#soPool img[src*="turnip-"]').count(), 5)
        self.solve(page, ADDITIONAL_VARIANTS["turnip"][5])
        self.assertEqual(page.locator("#soAnswerTitle").inner_text(), "The Giant Turnip")
        self.assertEqual(page.locator("#soNext").inner_text(), "Start over")
        self.assertIn("You played every story here.", page.locator("#soFeedback").inner_text())
        box = page.locator("#soNext").bounding_box()
        self.assertLessEqual(box["y"] + box["height"], 480)
        page.locator("#soChoose").tap()
        self.assertTrue(group.is_visible())
        self.assertEqual(page.locator("#soDeckStatus").inner_text(), "You played every story here.")
        self.assertEqual(page.locator("#soStart").inner_text(), "Start over")
        complete_world = history + ["snow-white", "three-pigs", "turnip"]
        seen = lambda: page.evaluate('JSON.parse(sessionStorage.getItem("asobi.storyOrder.seen.v1"))')
        self.assertEqual(seen(), complete_world)
        ja.press("Space")
        self.assertEqual(game.get_attribute("lang"), "ja")
        self.assertEqual(page.locator("#soStart").inner_text(), "もういちど さいしょから")
        self.assertEqual(seen(), complete_world)
        en.press("Enter")
        self.assertEqual(game.get_attribute("lang"), "en")
        for control in ("#soLanguage", "#soDeckStatus", "#soStart"):
            box = page.locator(control).bounding_box()
            self.assertGreaterEqual(box["x"], 0, control)
            self.assertLessEqual(box["x"] + box["width"], 320, control)
            self.assertLessEqual(box["y"] + box["height"], 480, control)
        self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), 320)
        page.screenshot(path="/tmp/asobi-58-post53-exhausted-en-320x480.png")
        self.expand_settings(page)
        page.locator("#soStoryPick").select_option("bremen")
        self.assertEqual(page.locator("#soStart").inner_text(), "Start")
        page.locator("#soStart").tap()
        self.assertEqual(page.locator('#soPool img[src*="bremen-"]').count(), 5)
        self.assertEqual(seen(), complete_world)
        page.locator("#soChoose").tap()
        self.assertEqual(page.locator("#soStart").inner_text(), "Start over")
        page.locator("#soStart").tap()
        self.assertEqual(page.locator('#soPool img[src*="bremen-"]').count(), 5)
        self.assertTrue(group.is_hidden())
        self.assertEqual(seen(), ["peach", "bremen"])
        self.assertEqual(errors, [])

    def test_hanasaka_english_names_the_neighbor_and_matches_the_ash_art(self):
        page, errors = self.open(320, 480)
        page.get_by_role("button", name="English", exact=True).tap()
        page.get_by_role("button", name="Japan", exact=True).tap()
        for count, order in sorted({4: STORY_ORDER["hanasaka"], **ADDITIONAL_VARIANTS["hanasaka"]}.items()):
            with self.subTest(count=count):
                self.expand_settings(page)
                page.locator(f'#soCounts [data-count="{count}"]').tap()
                page.locator("#soStoryPick").select_option("hanasaka")
                self.assertEqual(page.locator('#soStoryPick option:checked').inner_text(), "The Blossom Maker")
                box = page.locator("#soStart").bounding_box()
                self.assertLessEqual(box["y"] + box["height"], 480)
                page.locator("#soStart").tap()
                self.assertTrue(page.locator("#soLanguage").is_hidden())
                self.assertEqual(page.locator('#soPool [data-scene="burn"]').get_attribute("aria-label"),
                                 "Choose. An old man finds a pile of ash by a burnt wooden mortar.")
                if count == 5:
                    page.screenshot(path="/tmp/asobi-58-hanasaka-en-play-320x480.png")
                self.solve(page, order)
                self.assertEqual(page.locator("#soAnswerTitle").inner_text(), "The Blossom Maker")
                lines = page.locator("#soAnswerSteps p").all_inner_texts()
                self.assertIn("burned", lines[order.index("burn")])
                if "mortar-rice" in order:
                    self.assertIn("kept multiplying", lines[order.index("mortar-rice")])
                    self.assertNotIn("gold coins", lines[order.index("mortar-rice")])
                self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), 320)
                page.locator("#soChoose").tap()
        self.assertEqual(errors, [])

    def test_all_current_cuts_show_english_answers_on_small_phone(self):
        page, errors = self.open(320, 480)
        page.get_by_role("button", name="English", exact=True).tap()
        solved = 0
        for title, base in ORDERING.items():
            variants = {len(base): base, **ADDITIONAL_VARIANTS[title]}
            for count, scenes in sorted(variants.items()):
                with self.subTest(title=title, count=count):
                    self.expand_settings(page)
                    page.locator(f'#soCounts [data-count="{count}"]').tap()
                    page.locator("#soStoryPick").select_option(title)
                    page.locator("#soStart").tap()
                    self.assertTrue(page.locator("#soLanguage").is_hidden())
                    self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), 320)
                    for button in page.locator("#soPool button").all():
                        self.assertTrue(button.get_attribute("aria-label").startswith("Choose. "))
                    self.solve(page, scenes)
                    self.assertTrue(page.locator("#soLanguage").is_hidden())
                    self.assertTrue(page.locator("#soAnswerTitle").inner_text().isascii())
                    lines = page.locator("#soAnswerSteps p").all_inner_texts()
                    self.assertEqual(len(lines), count)
                    if title == "three-pigs":
                        self.assertEqual(page.locator("#soAnswerTitle").inner_text(), "The Three Little Pigs")
                        if count == 3:
                            self.assertIn("straw house", lines[scenes.index("blow")])
                            self.assertIn("wooden house", lines[scenes.index("blow")])
                        self.assertIn("chimney", lines[scenes.index("safe-pot")])
                        self.assertIn("pot of hot water", lines[scenes.index("safe-pot")])
                        self.assertIn("were safe", lines[scenes.index("safe-pot")])
                    if title == "kaguya":
                        self.assertIn("hagoromo robe", lines[scenes.index("return")])
                        if count == 5:
                            self.assertIn("fake", lines[scenes.index("task")])
                    self.assertTrue(all(line.strip() and line.isascii() for line in lines))
                    self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), 320)
                    page.locator("#soChoose").tap()
                    solved += 1
        self.assertEqual(solved, len(ORDERING) * 3)
        self.assertEqual(errors, [])

    def test_choose_story_return_any_card_and_retry_in_place_by_touch(self):
        keys = {
            ("japan", "peach", ""): ["home", "oni", "return"],
            ("world", "bremen", "グリム"): ["walk", "flee", "meal"],
        }
        for width, height in ((320, 568), (390, 844)):
            page, errors = self.open(width, height)
            for (category, title, source), order in keys.items():
                with self.subTest(width=width, category=category, title=title):
                    page.locator(f'#soCategories [data-category="{category}"]').tap()
                    self.expand_settings(page)
                    page.locator("#soStoryPick").select_option(title)
                    self.assertIn(source, page.locator("#soStoryPick option:checked").text_content())
                    self.assertEqual(page.locator('#soSlots img').count(), 0)
                    page.locator('#soStart').tap()
                    initial = page.locator('#soPool button').evaluate_all("e=>e.map(x=>x.dataset.scene)")
                    self.assertTrue(page.locator("#soAnswerTitle").is_hidden())
                    self.assertEqual(page.locator('#soPool img').count(), 3)
                    self.assertTrue(all(img.evaluate("async im=>{ await im.decode(); return im.naturalWidth>0; }")
                                        for img in page.locator('#soPool img').all()))
                    for control in page.locator('#soPool button').all():
                        self.assertGreaterEqual(control.bounding_box()["height"], 44)
                    self.assertEqual(page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"), [width, height])
                    self.assertTrue(page.locator('#soCheck').is_disabled())
                    for scene in reversed(order):
                        page.locator(f'#soPool [data-scene="{scene}"]').tap()
                    self.assertTrue(page.locator("#soAnswer").is_hidden())
                    page.locator('#soSlots button').nth(1).tap()
                    self.assertEqual(page.locator("#soSlots > :first-child").get_attribute("data-scene"), order[2])
                    self.assertEqual(page.locator("#soSlots > :nth-child(2)").inner_text(), "2")
                    self.assertEqual(page.locator("#soSlots > :nth-child(3)").get_attribute("data-scene"), order[0])
                    returned = page.locator(f'#soPool > :nth-child({initial.index(order[1])+1})')
                    self.assertEqual(returned.get_attribute("data-scene"), order[1])
                    self.assertTrue(page.locator('#soCheck').is_disabled())
                    returned.tap()
                    self.assertIn("おいた えは おすと もどるよ", page.locator("#soInstruction").inner_text())
                    self.assertEqual(page.locator("#soSlots > :nth-child(2)").get_attribute("data-scene"), order[1])
                    for scene in reversed(order):
                        page.locator(f'#soSlots [data-scene="{scene}"]').tap()
                    for scene in order:
                        page.locator(f'#soPool [data-scene="{scene}"]').tap()
                    reset_before = page.locator("#soReset").bounding_box()
                    page.locator('#soCheck').tap()
                    self.assertEqual(page.locator("#soReset").bounding_box()["x"], reset_before["x"])
                    self.assertIn("せいかい", page.locator('#soFeedback').inner_text())
                    self.assertTrue(page.locator('#soChoose').is_visible())
                    self.assertTrue(page.locator("#soAnswer").is_visible())
                    self.assertEqual(page.locator("#soAnswerSource").text_content(), source)
                    self.assertEqual(page.locator("#soAnswerSteps li").evaluate_all("e=>e.map(x=>x.dataset.scene)"), order)
                    self.assertEqual(page.evaluate("document.activeElement.id"), "soAnswerTitle")
                    page.locator('#soReset').tap()
                    self.assertTrue(page.locator('#soPlay').is_visible())
                    self.assertTrue(page.locator('#soIntro').is_hidden())
                    self.assertEqual(page.locator('#soSlots button').count(), 0)
                    self.assertEqual(page.locator('#soPool button').evaluate_all("e=>e.map(x=>x.dataset.scene)"), initial)
                    self.assertTrue(page.locator('#soCheck').is_disabled())
                    self.assertTrue(page.locator("#soAnswer").is_hidden())
                    self.assertEqual(page.locator("#soChoose").inner_text(), "せってい")
                    self.solve(page, order)
                    page.locator('#soChoose').tap()
                    self.assertTrue(page.locator('#soIntro').is_visible())
                    self.assertEqual(page.locator('#soCategories [aria-pressed="true"]').get_attribute("data-category"), category)
                    self.assertEqual(page.locator("#soStoryPick").input_value(), "")
            self.assertEqual(errors, [])

    def test_move_announcements_are_not_visible_game_feedback(self):
        for touch in (True, False):
            with self.subTest(touch=touch):
                page, errors = self.open(touch=touch)
                page.locator('#soCategories [data-category="japan"]').click()
                page.locator('#soStart').click()
                moves = page.locator("#soMoveStatus")
                result = page.locator("#soFeedback")
                self.assertEqual(moves.get_attribute("role"), "status")
                self.assertEqual(moves.get_attribute("aria-live"), "polite")
                self.assertEqual(moves.get_attribute("aria-atomic"), "true")
                self.assertIsNone(moves.get_attribute("aria-hidden"))
                self.assertNotIn("hidden", moves.evaluate("el=>el.getAttributeNames()"))
                self.assertIn("srOnly", moves.get_attribute("class"))
                self.assertEqual(moves.evaluate("el=>getComputedStyle(el).clipPath"), "inset(50%)")

                def activate(button):
                    button.tap() if touch else button.press("Enter")

                initial_box = page.locator("#soCheck").bounding_box()
                activate(page.locator('#soPool [data-scene="return"]'))
                self.assertEqual(result.inner_text(), "")
                self.assertIn("1ばんに", moves.text_content())
                self.assertEqual(page.locator("#soCheck").bounding_box(), initial_box)
                activate(page.locator('#soSlots [data-scene="return"]'))
                self.assertEqual(result.inner_text(), "")
                self.assertIn("1ばんの えを もどしたよ", moves.text_content())
                self.assertEqual(page.locator("#soCheck").bounding_box(), initial_box)

                for scene in ("return", "oni", "home"):
                    activate(page.locator(f'#soPool [data-scene="{scene}"]'))
                activate(page.locator('#soSlots [data-scene="oni"]'))
                self.assertIn("2ばんの", moves.text_content())
                self.assertEqual(page.locator("#soSlots > :nth-child(2)").inner_text(), "2")
                self.assertTrue(page.locator("#soCheck").is_disabled())
                activate(page.locator('#soPool [data-scene="oni"]'))
                self.assertIn("2ばんに", moves.text_content())
                self.assertEqual(page.locator("#soSlots > :nth-child(2)").get_attribute("data-scene"), "oni")
                self.assertEqual(result.inner_text(), "")
                activate(page.locator("#soCheck"))
                self.assertEqual(result.inner_text(), "おしい！")
                self.assertEqual(moves.text_content(), "")
                self.assertTrue(page.locator("#soAnswer").is_visible())
                activate(page.locator("#soReset"))
                self.assertEqual(result.inner_text(), "")
                self.assertTrue(page.locator("#soAnswer").is_hidden())
                for scene in ("home", "oni", "return"):
                    activate(page.locator(f'#soPool [data-scene="{scene}"]'))
                activate(page.locator("#soCheck"))
                self.assertIn("せいかい", result.inner_text())
                self.assertEqual(moves.text_content(), "")
                self.assertEqual(errors, [])

    def test_all_nine_pictures_keep_the_same_fit_from_pool_to_feedback(self):
        orders = {("japan", "peach"): ("home", "oni", "return"),
                  ("world", "bremen"): ("walk", "flee", "meal")}
        bounds_js = """card => {
          const pic = card.querySelector('img');
          const frame = card.getBoundingClientRect(), image = pic.getBoundingClientRect();
          return [frame.width, frame.height, image.width, image.height,
                  image.left - frame.left, frame.right - image.right,
                  image.top - frame.top, frame.bottom - image.bottom];
        }"""
        for width, height in ((320, 480), (320, 568), (390, 844)):
            page, errors = self.open(width, height)
            for (category, title), order in orders.items():
                with self.subTest(width=width, height=height, category=category, title=title):
                    page.locator(f'#soCategories [data-category="{category}"]').tap()
                    self.expand_settings(page)
                    page.locator("#soStoryPick").select_option(title)
                    page.locator('#soStart').tap()
                    start = {}
                    for name in order:
                        button = page.locator(f'#soPool [data-scene="{name}"]')
                        button.locator('img').evaluate("im=>im.decode()")
                        start[name] = button.evaluate(bounds_js)
                        w, h, iw, ih, left, right, top, bottom = start[name]
                        self.assertAlmostEqual(w, h, delta=.1)
                        self.assertAlmostEqual(iw, ih, delta=.1)
                        self.assertGreaterEqual(min(left, right, top, bottom), 7)
                        self.assertAlmostEqual(left, right, delta=.1)
                        self.assertAlmostEqual(top, bottom, delta=.1)
                        self.assertGreaterEqual(iw, 72)
                    for name in order:
                        page.locator(f'#soPool [data-scene="{name}"]').tap()
                        placed = page.locator(f'#soSlots [data-scene="{name}"]')
                        for actual, original in zip(placed.evaluate(bounds_js), start[name]):
                            self.assertAlmostEqual(actual, original, delta=.1)
                    boxes = page.locator('#soSlots button').evaluate_all(
                        "nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return [r.x+scrollX,r.y+scrollY,r.width,r.height];})")
                    page.locator('#soCheck').tap()
                    self.assertIn('せいかい', page.locator('#soFeedback').inner_text())
                    self.assertEqual(page.locator('#soSlots button').evaluate_all(
                        "nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return [r.x+scrollX,r.y+scrollY,r.width,r.height];})"), boxes)
                    # The answer is deliberately scrollable on small screens.
                    self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                    self.assertGreaterEqual(page.evaluate("document.documentElement.scrollHeight"), height)
                    page.locator('#soChoose').tap()
            self.assertEqual(errors, [])

    def test_next_story_uses_unseen_titles_until_exhausted_without_wrapping(self):
        page, errors = self.open(320, 480)
        page.locator("#soStart").tap()
        self.assertEqual(page.locator('#soPool img[src*="peach-"]').count(), 3)
        page.locator("#soChoose").tap()  # Displayed, even without an attempt.
        page.locator('#soCategories [data-category="world"]').tap()
        self.expand_settings(page)
        page.locator('#soCounts [data-count="5"]').tap()
        page.locator("#soStoryPick").select_option("bremen")
        page.locator("#soStart").tap()
        sequence = ("bremen", "tortoise", "red", "cinderella", "snow-white", "three-pigs", "turnip") + ('northwind', 'ant-grasshopper', 'jack-beanstalk', 'elves-shoemaker', 'gruff', 'seven-kids', 'lion-mouse', 'gold-silver-axe', 'hansel-gretel', 'fox-stork', 'shepherd-wolf', 'country-town-mouse', 'ugly-duckling', 'three-bears', 'mitten', 'midas', 'puss-in-boots', 'aladdin', 'thumbelina', 'little-mermaid')
        for current, following in zip(sequence, sequence[1:]):
            self.assertTrue(page.locator("#soNext").is_hidden())
            self.assertEqual(page.locator("#soChoose").inner_text(), "せってい")
            self.assertEqual(page.locator('#soPool button').count(), 5)
            self.assertEqual(page.locator(f'#soPool img[src*="{current}-"]').count(), 5)
            self.solve(page, ADDITIONAL_VARIANTS[current][5])
            self.assertEqual(page.locator("#soNext").inner_text(), "つぎの おはなし")
            self.assertTrue(page.locator("#soChoose").is_visible())
            page.locator("#soNext").tap()
            self.assertTrue(page.locator("#soIntro").is_hidden())
            self.assertTrue(page.locator("#soAnswer").is_hidden())
            self.assertEqual(page.locator("#soFeedback").inner_text(), "")
            self.assertEqual(page.locator("#soSlots button").count(), 0)
            self.assertEqual(page.locator(f'#soPool img[src*="{following}-"]').count(), 5)
            self.assertTrue(page.evaluate('document.activeElement.matches("#soPool button")'))
            self.assertEqual(page.evaluate("scrollY"), 0)
        self.solve(page, ADDITIONAL_VARIANTS[sequence[-1]][5])
        self.assertEqual(page.locator("#soNext").inner_text(), "もういちど さいしょから")
        self.assertIn("この しゅるいは おしまい", page.locator("#soFeedback").inner_text())
        end_button = page.locator("#soNext").bounding_box()
        self.assertGreaterEqual(end_button["height"], 44)
        self.assertLessEqual(end_button["y"] + end_button["height"], 480)
        self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), 320)
        page.locator("#soChoose").tap()
        self.assertTrue(page.locator("#soIntro").is_visible())
        self.assertTrue(page.locator("#soPlay").is_hidden())
        self.assertEqual(page.locator('#soCategories [aria-pressed="true"]').get_attribute("data-category"), "world")
        self.assertEqual(page.locator('#soCounts [aria-pressed="true"]').get_attribute("data-count"), "5")
        self.assertEqual(page.locator("#soStoryPick").input_value(), "")
        self.assertEqual(page.evaluate("document.activeElement.id"), "soSettingsToggle")
        self.assertEqual(page.locator("#soStart").inner_text(), "もういちど さいしょから")
        self.assertIn("おしまい", page.locator("#soDeckStatus").inner_text())
        self.assertEqual(page.evaluate("document.documentElement.scrollHeight"), 480)
        self.expand_settings(page)
        page.locator('#soCounts [data-count="3"]').tap()
        self.assertEqual(page.locator("#soStart").inner_text(), "もういちど さいしょから")
        self.expand_settings(page)
        page.locator("#soStoryPick").select_option("bremen")
        self.assertEqual(page.locator("#soStart").inner_text(), "はじめる")
        page.locator("#soStart").tap()
        self.assertEqual(page.locator('#soPool img[src*="bremen-"]').count(), 3)
        page.locator("#soChoose").tap()
        self.assertEqual(page.locator("#soStart").inner_text(), "もういちど さいしょから")
        page.locator("#soStart").tap()  # Explicitly restart World, not All.
        self.assertEqual(page.locator('#soPool img[src*="bremen-"]').count(), 3)
        self.assertEqual(page.evaluate("""JSON.parse(
            sessionStorage.getItem("asobi.storyOrder.seen.v1"))"""), ["peach", "bremen"])
        page.locator("#soChoose").tap()
        page.locator('#soCategories [data-category="japan"]').tap()
        self.assertTrue(page.locator("#soDeckStatus").is_hidden())
        self.assertTrue(page.locator("#soStart").is_enabled())
        page.locator("#soStart").tap()
        self.assertEqual(page.locator('#soPool img[src*="urashima-"]').count(), 3)
        self.assertEqual(errors, [])

    def test_displayed_story_is_excluded_across_filter_skip_back_and_reload(self):
        page, errors = self.open(320, 480)
        page.locator("#soStart").tap()
        self.assertEqual(page.locator('#soPool img[src*="peach-"]').count(), 3)
        page.locator("#soPool button").first.tap()
        page.locator("#gameHome").tap()
        page.locator('.gameTile[data-game="story-order"]').tap()
        self.assertEqual(page.locator('#soSlots img[src*="peach-"]').count(), 1)
        page.locator("#soChoose").tap()
        page.locator('#soLeave [value="leave"]').tap()
        page.locator('#soCategories [data-category="japan"]').tap()
        self.expand_settings(page)
        page.locator('#soCounts [data-count="4"]').tap()
        page.locator("#soStart").tap()
        self.assertEqual(page.locator('#soPool img[src*="urashima-"]').count(), 4)
        page.locator("#soReset").tap()
        self.assertEqual(page.locator('#soPool img[src*="urashima-"]').count(), 4)
        # Reload while that round is unsolved. The displayed title already counts.
        page.reload(wait_until="networkidle")
        self.assertTrue(page.locator("#soIntro").is_visible())
        page.evaluate("Math.random=()=>0")
        page.locator('#soCategories [data-category="japan"]').tap()
        self.expand_settings(page)
        page.locator('#soCounts [data-count="5"]').tap()
        page.locator("#soStart").tap()
        self.assertEqual(page.locator('#soPool img[src*="kasa-"]').count(), 5)
        page.locator("#soChoose").tap()  # skip without placing an image
        page.locator('#soCategories [data-category="all"]').tap()
        page.locator("#soStart").tap()
        self.assertEqual(page.locator('#soPool img[src*="bremen-"]').count(), 5)
        # A later independent tab has its own deck.
        other, other_errors = self.open(320, 480)
        other.locator("#soStart").tap()
        self.assertEqual(other.locator('#soPool img[src*="peach-"]').count(), 3)
        self.assertEqual(other_errors, [])
        self.assertEqual(errors, [])

    def test_keyboard_answer_focus_reads_heading_then_continues_on_primary(self):
        for correct in (True, False):
            with self.subTest(correct=correct):
                page, errors = self.open(touch=False)
                self.expand_settings(page)
                page.locator("#soStoryPick").select_option("peach")
                page.locator("#soStart").press("Enter")
                for scene in (STORY_ORDER["peach"] if correct else reversed(STORY_ORDER["peach"])):
                    page.locator(f'#soPool [data-scene="{scene}"]').press("Enter")
                page.locator("#soCheck").press("Enter")
                self.assertEqual(page.evaluate("document.activeElement.id"), "soAnswerTitle")
                self.assertEqual(page.locator("#soAnswerTitle").get_attribute("aria-describedby"), "soFeedback")
                verdict = "せいかい！" if correct else "おしい！"
                self.assertEqual(page.locator("#soFeedback").inner_text(), verdict)
                self.assertEqual(page.locator("#soSlots [data-changed]").count(), 0 if correct else 2)
                self.assertEqual(page.locator("#soAnswerSteps .storyOrderChangedSpot").count(), 0 if correct else 2)
                self.assertEqual(page.locator("#soSlots").get_attribute("aria-hidden"), "true")
                self.assertTrue(page.locator("#soPool").is_hidden())
                self.assertEqual(page.locator("#soAnswerSteps li").evaluate_all(
                    "rows => rows.map(row => row.dataset.scene)"), list(STORY_ORDER["peach"]))
                comparison = page.locator(".storyOrderComparison")
                self.assertEqual(comparison.is_visible(), not correct)
                page.keyboard.press("Tab")
                if not correct:
                    self.assertTrue(comparison.locator("summary").evaluate("el => el === document.activeElement"))
                    page.keyboard.press("Enter")
                    self.assertTrue(comparison.evaluate("el => el.open"))
                    self.assertEqual(comparison.locator("li").evaluate_all(
                        "rows => rows.map(row => row.dataset.scene)"), list(reversed(STORY_ORDER["peach"])))
                    page.keyboard.press("Tab")
                self.assertEqual(page.evaluate("document.activeElement.id"), "soNext")
                page.keyboard.press("Enter")
                self.assertTrue(page.locator("#soAnswer").is_hidden())
                self.assertTrue(page.evaluate('document.activeElement.matches("#soPool button")'))
                self.assertTrue(page.locator('#soPool img[src*="bremen-"]').count())
                self.assertEqual(errors, [])

    def test_result_setup_button_names_where_it_goes(self):
        for language in ("ja", "en"):
            with self.subTest(language=language):
                page, errors = self.open(320, 480)
                if language == "en":
                    page.locator('#soLanguage [data-language="en"]').tap()
                self.expand_settings(page)
                page.locator("#soStoryPick").select_option("peach")
                page.locator("#soStart").tap()
                choose = page.locator("#soChoose")
                self.assertEqual(choose.inner_text(), "せってい" if language == "ja" else "Setup")
                self.solve(page, reversed(STORY_ORDER["peach"]))
                self.assertEqual(choose.inner_text(), "さいしょの がめんへ" if language == "ja" else "Back to setup")
                self.assertTrue(page.locator("#soNext").is_visible())
                self.assertGreaterEqual(choose.bounding_box()["height"], 44)
                self.assertTrue(choose.evaluate("el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight"))
                choose.tap()
                self.assertTrue(page.locator("#soIntro").is_visible())
                self.assertTrue(page.locator("#soLeave").is_hidden())
                self.assertEqual(errors, [])
                page.close()

    def test_changed_spots_are_marked_on_the_correct_order_and_readable(self):
        for width, height, language in ((320, 480, "ja"), (390, 844, "en")):
            with self.subTest(width=width, height=height, language=language):
                page, errors = self.open(width, height)
                if language == "en":
                    page.locator('#soLanguage [data-language="en"]').tap()
                expected = ADDITIONAL_VARIANTS["kaguya"][5]
                self.expand_settings(page)
                page.locator('#soCounts [data-count="5"]').tap()
                page.locator("#soStoryPick").select_option("kaguya")
                page.locator("#soStart").tap()
                order = list(expected)
                order[1], order[3] = order[3], order[1]
                self.assertEqual(page.locator("#soSlots [data-changed]").count(), 0)
                self.solve(page, order)
                self.assertEqual(page.locator("#soSlots button").evaluate_all(
                    "cards => cards.map(card => card.dataset.scene)"), list(expected))
                marked = page.locator("#soSlots button[data-changed]")
                self.assertEqual(marked.evaluate_all("cards => cards.map(card => card.dataset.scene)"),
                                 [expected[1], expected[3]])
                self.assertEqual(marked.first.evaluate("el => getComputedStyle(el, '::after').content"), '"!"')
                self.assertIn("！の ところが ちがったよ" if language == "ja" else "shows what changed",
                              page.locator("#soInstruction").inner_text())
                notes = page.locator("#soAnswerSteps .storyOrderChangedSpot")
                self.assertEqual(notes.all_text_contents(),
                                 ["2ばんめは ちがっていたよ。", "4ばんめは ちがっていたよ。"] if language == "ja"
                                 else ["Spot 2 was different.", "Spot 4 was different."])
                self.assertTrue(page.locator("#soAnswer").is_visible())
                self.assertEqual(marked.first.evaluate("el => getComputedStyle(el).outlineStyle"), "dashed")
                self.assertGreaterEqual(marked.first.evaluate(
                    "el => parseInt(getComputedStyle(el, '::after').width, 10)"), 24)
                comparison = page.locator(".storyOrderComparison")
                summary = comparison.locator("summary")
                self.assertEqual(summary.inner_text(), "じぶんの ならべかた" if language == "ja" else "Your order")
                self.assertGreaterEqual(summary.bounding_box()["height"], 44)
                self.assertTrue(comparison.locator("ol").is_hidden())
                summary.tap()
                self.assertTrue(comparison.locator("ol").is_visible())
                self.assertEqual(comparison.locator("li").evaluate_all(
                    "rows => rows.map(row => row.dataset.scene)"), order)
                self.assertTrue(all(comparison.locator("img").evaluate_all("imgs => imgs.map(img => Boolean(img.alt))")))
                self.assertEqual(page.locator("#soAnswerSteps li").evaluate_all(
                    "rows => rows.map(row => row.dataset.scene)"), list(expected))
                self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                page.locator("#soNext").tap()
                self.assertTrue(page.locator("#soAnswer").is_hidden())
                self.assertEqual(page.locator("#soSlots [data-changed]").count(), 0)
                self.assertTrue(comparison.is_hidden())
                self.assertEqual(comparison.locator("li").count(), 0)
                self.assertEqual(errors, [])
                page.close()

    def test_active_settings_escape_protects_a_partly_placed_board(self):
        page, errors = self.open(320, 480)
        page.locator('#soCategories [data-category="japan"]').tap()
        self.expand_settings(page)
        page.locator("#soStoryPick").select_option("peach")
        page.locator("#soStart").tap()
        settings = page.locator("#soChoose")
        check_box = page.locator("#soCheck").bounding_box()
        settings_box = settings.bounding_box()
        self.assertGreaterEqual(settings_box["x"] - (check_box["x"] + check_box["width"]), 14)
        self.assertGreaterEqual(settings_box["width"], 44)
        self.assertGreaterEqual(settings_box["height"], 44)
        # Before placement there is nothing to lose.
        settings.tap()
        self.assertTrue(page.locator("#soIntro").is_visible())
        self.assertTrue(page.locator("#soLeave").is_hidden())
        self.expand_settings(page)
        page.locator("#soStoryPick").select_option("peach")
        page.locator("#soStart").tap()
        page.locator("#soPool [data-scene=home]").tap()
        initial_pool = page.locator("#soPool button").evaluate_all("e=>e.map(x=>x.dataset.scene)")
        settings.tap()
        dialog = page.locator("#soLeave")
        self.assertTrue(dialog.is_visible())
        self.assertEqual(page.evaluate("document.activeElement.value"), "stay")
        dialog.locator('[value="stay"]').tap()
        self.assertTrue(dialog.is_hidden())
        self.assertTrue(page.locator("#soSlots [data-scene=home]").is_visible())
        self.assertEqual(page.locator("#soPool button").evaluate_all("e=>e.map(x=>x.dataset.scene)"), initial_pool)
        self.assertEqual(page.evaluate("document.activeElement.id"), "soChoose")
        settings.tap()
        page.keyboard.press("Escape")
        self.assertTrue(page.locator("#soSlots [data-scene=home]").is_visible())
        self.assertTrue(dialog.is_hidden())
        settings.tap()
        # Browser Back can change the route even while the modal is open.
        page.go_back()
        page.locator("#gamePicker").wait_for()
        self.assertTrue(dialog.is_hidden())
        self.assertFalse(dialog.evaluate("el=>el.open"))
        tile = page.locator('.gameTile[data-game="story-order"]')
        self.assertFalse(page.evaluate('Boolean(document.activeElement.closest("#game-story-order"))'))
        tile.tap()
        self.assertTrue(page.locator("#soSlots [data-scene=home]").is_visible())
        settings.tap()
        dialog.locator('[value="leave"]').tap()
        page.locator("#soIntro").wait_for()
        self.assertEqual(page.locator("#soSlots button").count(), 0)
        self.assertEqual(page.locator('#soCategories [aria-pressed="true"]').get_attribute("data-category"), "japan")
        self.assertEqual(page.locator('#soCounts [aria-pressed="true"]').get_attribute("data-count"), "3")
        self.assertEqual(page.locator("#soStoryPick").input_value(), "")
        self.assertEqual(errors, [])

    def test_single_story_offers_explicit_restart_beside_same_story_retry(self):
        page, errors = self.open(320, 480)
        page.evaluate("STORY_ORDER_STORIES.splice(1)")
        page.locator('#soCategories [data-category="japan"]').tap()
        page.locator("#soStart").tap()
        self.solve(page, STORY_ORDER["peach"])
        self.assertEqual(page.locator("#soNext").inner_text(), "もういちど さいしょから")
        self.assertTrue(page.locator("#soChoose.secondary").is_visible())
        self.assertTrue(page.locator("#soReset.secondary").is_visible())
        page.locator("#soReset").tap()
        self.assertEqual(page.locator('#soPool img[src*="peach-"]').count(), 3)
        self.assertTrue(page.locator("#soNext").is_hidden())
        self.solve(page, STORY_ORDER["peach"])
        page.locator("#soNext").tap()
        self.assertEqual(page.locator('#soPool img[src*="peach-"]').count(), 3)
        self.assertTrue(page.locator("#soAnswer").is_hidden())
        self.assertEqual(errors, [])

    def test_polished_fox_card_is_visible_with_updated_alternative_text(self):
        for locale, alt in (
            ("ja", "きつねは ふきげんな かおで うでを くみ"),
            ("en", "The fox folds its arms and frowns."),
        ):
            with self.subTest(locale=locale):
                page, errors = self.open()
                page.locator(f'#soLanguage [data-language="{locale}"]').tap()
                page.locator('#soCounts [data-count="5"]').tap()
                page.locator("#soStoryPick").select_option("fox-stork")
                page.locator("#soStart").tap()
                img = page.locator('#soPool img[src*="fox-stork-lesson-polish-v2.webp"]')
                self.assertEqual(img.count(), 1)
                self.assertEqual(img.evaluate(
                    "async el => { await el.decode(); return el.naturalWidth; }"), 360)
                self.assertIn(alt, img.locator("..").get_attribute("aria-label"))
                self.assertEqual(errors, [])

    def test_new_game_script_works_with_cached_order_data(self):
        page, errors = self.open(cached_order_data=True)
        self.assertEqual(page.evaluate("typeof STORY_POLISHED_SHARED_ALT"), "undefined")
        page.locator('#soCounts [data-count="5"]').tap()
        page.locator("#soStoryPick").select_option("fox-stork")
        page.locator("#soStart").tap()
        img = page.locator('#soPool [data-scene="lesson"] img')
        self.assertEqual(img.count(), 1, errors)
        if os.getenv("ASOBI_CACHED_ORDER_DATA"):
            # A real historical script may select its then-current stable alias.
            self.assertIn(img.get_attribute("src"), {
                "images/story-order/fox-stork-lesson.webp",
                "images/story-order/fox-stork-lesson-clear.webp",
            })
        else:
            self.assertEqual(
                page.evaluate('Object.hasOwn(STORY_SCENE_ART, "fox-stork/lesson")'), False
            )
            self.assertEqual(img.get_attribute("src"), "images/story-order/fox-stork-lesson.webp")
        self.assertEqual(img.evaluate(
            "async el => { await el.decode(); return el.naturalWidth; }"), 360)
        self.assertIn("てを ひろげ", img.locator("..").get_attribute("aria-label"))
        self.solve(page, ("invite", "dish", "return", "jar", "lesson"))
        self.assertTrue(page.locator("#soAnswer").is_visible())
        self.assertIn("きつねは おこりました", page.locator("#soAnswer").inner_text())
        self.assertEqual(errors, [])

    def test_manifest_only_enables_complete_file_backed_cuts(self):
        page, errors = self.open()
        stories = page.evaluate("STORY_READING_STORIES")
        self.assertEqual(set(page.evaluate("STORY_ORDER_STORIES.map(story => story.id)")), set(ORDERING))
        self.assertEqual(len(stories), len(STORY_ORDER))
        self.assertEqual({story["id"] for story in stories}, set(STORY_ORDER))
        for category, size in (("japan", 23), ("world", 41)):
            self.assertEqual(sum(story["category"] == category for story in stories), size)
        visible = set()
        for story in stories:
            expected = list(STORY_ORDER[story["id"]])
            cuts = {str(len(expected)): expected}
            cuts.update({str(n): list(order) for n, order in ADDITIONAL_VARIANTS.get(story["id"], {}).items()})
            self.assertEqual(story["cuts"], cuts, story["id"])
            scenes = {scene for order in cuts.values() for scene in order}
            self.assertEqual(set(story["scenes"]), scenes, story["id"])
            visible.update(page.evaluate(
                "([story, scenes]) => scenes.map(scene => storySceneImagePath(story, scene).split('/').pop())",
                [story, sorted(scenes)],
            ))
        self.assertEqual(len(visible), 320)
        legacy = LEGACY_STORY_ORDER_ART | RETAINED_STORY_ORDER_ORIGINALS
        self.assertTrue(visible.isdisjoint(legacy), "Legacy art must not return to either current game")
        self.assertEqual(visible | legacy, {p.name for p in Path("images/story-order").glob("*.webp")})
        for filename in sorted(visible | legacy):
            response = page.request.get(f"{self.url}images/story-order/{filename}")
            self.assertEqual(response.status, 200)
            self.assertEqual(response.headers.get("content-type"), "image/webp")
        self.assertEqual(errors, [])

    def test_legacy_story_order_images_still_decode(self):
        page, errors = self.open()
        for filename in sorted(LEGACY_STORY_ORDER_ART):
            retained_path = Path("images/story-order") / filename
            self.assertEqual(sha256(retained_path.read_bytes()).hexdigest(),
                             LEGACY_STORY_ORDER_ART_SHA256[filename], filename)
            with self.subTest(filename=filename):
                self.assertEqual(page.evaluate("""async filename => {
                    const image = new Image();
                    image.src = "images/story-order/" + filename;
                    await image.decode();
                    return [image.naturalWidth, image.naturalHeight];
                }""", filename), [360, 360])
        self.assertEqual(errors, [])

    def test_curated_variants_phone_geometry_and_result_captions(self):
        for width, height in ((320, 480), (320, 568), (390, 844)):
            page, errors = self.open(width, height)
            stories = page.evaluate("STORY_ORDER_STORIES")
            for count in (3, 4):
                group = [story for story in stories if len(STORY_ORDER[story["id"]]) == count]
                if not group:
                    self.assertTrue(page.locator(f'#soCounts [data-count="{count}"]').is_hidden())
                    continue
                first = group[0]
                # Use the category for this candidate, so no prior all-deck history affects it.
                page.evaluate("Math.random=()=>0")
                category = "japan" if first["category"] == "japan" else "world"
                page.locator(f'#soCategories [data-category="{category}"]').click()
                self.expand_settings(page)
                button = page.locator(f'#soCounts [data-count="{count}"]')
                if button.is_visible():
                    button.click()
                self.expand_settings(page)
                page.locator("#soStoryPick").select_option(first["id"])
                page.locator("#soStart").tap()
                card = page.locator("#soPool button").first
                positions = page.locator("#soPool button").evaluate_all(
                    "e=>e.map(x=>[x.offsetLeft,x.offsetTop,x.offsetWidth,x.offsetHeight])")
                self.assertEqual(len(positions), count)
                self.assertEqual(len({round(p[2], 1) for p in positions}), 1)
                self.assertGreaterEqual(card.bounding_box()["width"], 70)
                self.assertGreaterEqual(card.bounding_box()["height"], 70)
                self.assertEqual(len({p[1] for p in positions}), 2 if count > 3 else 1)
                self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                self.assertEqual(page.evaluate("document.documentElement.scrollHeight"), height)
                self.assertTrue(page.locator("#soAnswer").is_hidden())
                card_ids = page.locator("#soPool button").evaluate_all("e=>e.map(x=>x.dataset.scene)")
                story = next(x for x in group if set(STORY_ORDER[x["id"]]) == set(card_ids))
                expected = list(STORY_ORDER[story["id"]])
                for scene in expected:
                    scene_btn = page.locator(f'#soPool [data-scene="{scene}"]')
                    self.assertTrue(scene_btn.locator("img").evaluate("async im=>{ await im.decode(); return im.naturalWidth>=360; }"))
                    scene_btn.tap()
                self.assertTrue(page.locator("#soCheck").is_enabled())
                page.locator("#soCheck").tap()
                self.assertEqual(page.locator("#soAnswerTitle").inner_text(), story["title"])
                self.assertEqual(page.locator("#soAnswerSteps li").evaluate_all("e=>e.map(x=>x.dataset.scene)"), expected)
                overrides = story.get("cutCaptions", {}).get(str(count), {})
                captions = [overrides.get(scene, story["scenes"][scene][1]) for scene in expected]
                if story["id"] == "peach":
                    self.assertIn("きびだんご", captions[1])
                    self.assertIn("こうさん", captions[1])
                self.assertEqual(page.locator("#soAnswerSteps p").all_text_contents(), captions)
                page.locator("#soChoose").tap()
            self.assertEqual(errors, [])

    def test_primary_and_retry_stay_reachable_in_play_and_scrollable_answer(self):
        for width, height in PHONE_SIZES:
            page, errors = self.open(width, height)
            for count, story in ((3, "peach"), (4, "urashima")):
                with self.subTest(width=width, height=height, count=count):
                    page.locator('#soCategories [data-category="japan"]').tap()
                    self.expand_settings(page)
                    page.locator(f'#soCounts [data-count="{count}"]').tap()
                    page.locator("#soStart").tap()
                    check = page.locator("#soCheck")
                    next_story = page.locator("#soNext")
                    settings = page.locator("#soChoose")
                    reset = page.locator("#soReset")
                    check_bbox, reset_bbox = check.bounding_box(), reset.bounding_box()
                    self.assertTrue(next_story.is_hidden())
                    self.assertEqual(settings.inner_text(), "せってい")

                    def check_visible(control, expected):
                        box = control.bounding_box()
                        for dim in ("x", "y", "width", "height"):
                            self.assertAlmostEqual(box[dim], expected[dim], delta=.25)
                        self.assertGreaterEqual(box["y"], 0)
                        self.assertGreaterEqual(box["height"], 44)
                        self.assertLessEqual(box["y"] + box["height"], height)

                    check_visible(check, check_bbox)
                    check_visible(reset, reset_bbox)
                    self.assertEqual(page.evaluate("document.documentElement.scrollHeight"), height)
                    footer_top = page.locator(".storyOrderActions").bounding_box()["y"]
                    for card in page.locator("#soPool button").all():
                        bbox = card.bounding_box()
                        image = card.locator("img").bounding_box()
                        self.assertGreaterEqual(bbox["width"], 66)
                        self.assertGreaterEqual(image["width"], 57)
                        self.assertLessEqual(bbox["y"] + bbox["height"], footer_top)
                    expected_order = STORY_ORDER[story]
                    for scene in reversed(expected_order):
                        page.locator(f'#soPool [data-scene="{scene}"]').tap()
                    check.tap()
                    self.assertTrue(page.locator("#soAnswer").is_visible())
                    self.assertTrue(check.is_hidden())
                    self.assertEqual(page.locator("#soFeedback .storyOrderVerdict").inner_text(), "おしい！")
                    self.assertLessEqual(page.locator("#soFeedback").bounding_box()["y"] + page.locator("#soFeedback").bounding_box()["height"], footer_top)
                    self.assertEqual(page.locator("#soAnswerSteps li").evaluate_all(
                        "rows => rows.map(row => row.dataset.scene)"), list(expected_order))
                    next_bbox, settings_bbox = next_story.bounding_box(), settings.bounding_box()
                    self.assertGreater(next_bbox["width"], settings_bbox["width"])
                    self.assertGreaterEqual(next_bbox["width"], 106)
                    self.assertGreaterEqual(next_story.evaluate("el => parseFloat(getComputedStyle(el).fontSize)"), 14)
                    check_visible(next_story, next_bbox)
                    check_visible(reset, reset_bbox)
                    page.evaluate("scrollTo(0, document.documentElement.scrollHeight)")
                    check_visible(next_story, next_bbox)
                    check_visible(reset, reset_bbox)
                    last_line = page.locator("#soAnswerSteps li").last.bounding_box()
                    self.assertLessEqual(last_line["y"] + last_line["height"], footer_top)
                    reset.tap()
                    self.assertTrue(page.locator("#soAnswer").is_hidden())
                    self.assertEqual(page.evaluate("scrollY"), 0)
                    self.assertTrue(page.locator("#soPlay").is_visible())
                    check_visible(check, check_bbox)
                    self.assertTrue(next_story.is_hidden())
                    self.assertEqual(settings.inner_text(), "せってい")
                    self.solve(page, expected_order)
                    settings.tap()
                    self.assertTrue(page.locator("#soIntro").is_visible())
            self.assertEqual(errors, [])

    def test_compact_reveal_keeps_first_answer_above_fixed_actions(self):
        scenes = ADDITIONAL_VARIANTS["bremen"][5]
        for language in ("ja", "en"):
            with self.subTest(language=language):
                page, errors = self.open(320, 480)
                page.locator(f'#soLanguage [data-language="{language}"]').tap()
                page.locator('#soCounts [data-count="5"]').tap()
                page.locator("#soStoryPick").select_option("bremen")
                page.locator("#soStart").tap()
                self.assertEqual(page.evaluate("scrollY"), 0)
                self.solve(page, scenes)
                heading = page.locator("#soAnswerTitle")
                self.assertEqual(page.evaluate("document.activeElement.id"), "soAnswerTitle")
                first = page.locator("#soAnswerSteps li").first
                footer_y = page.locator(".storyOrderActions").bounding_box()["y"]
                self.assertGreaterEqual(heading.bounding_box()["y"], 0)
                self.assertGreaterEqual(first.bounding_box()["y"], 0)
                self.assertLessEqual(first.bounding_box()["y"] + first.bounding_box()["height"], footer_y)
                self.assertGreaterEqual(first.locator("img").bounding_box()["width"], 76)
                self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), 320)
                self.assertEqual(errors, [])

    def test_answer_keeps_new_tale_captions_with_their_scenes(self):
        examples = {
            "cinderella": ("world", (("carriage", "かぼちゃが ばしゃに"), ("dance", "おどりました"), ("stairs", "ガラスの くつを おとしました"), ("fit", "ぴったり"))),
            "snow-white": ("world", (("cottage", "こびとたち"), ("apple", "ガラスの はこ"), ("wake-prince", "おうじが やってきて、しらゆきひめは めを さましました"), ("wedding", "けっこんしました"))),
            "issun": ("japan", (("bowl", "おわんの ふね"), ("princess", "おひめさま"), ("mallet", "うちでの こづち"), ("grown", "のびました"))),
        }
        for story, (category, scenes) in examples.items():
            with self.subTest(story=story):
                page, errors = self.open()
                page.locator(f'#soCategories [data-category="{category}"]').tap()
                self.expand_settings(page)
                page.locator('#soCounts [data-count="4"]').tap()
                page.locator("#soStoryPick").select_option(story)
                page.locator("#soStart").tap()
                for scene, _ in scenes:
                    card = page.locator(f'#soPool [data-scene="{scene}"]')
                    self.assertTrue(card.is_visible(), scene)
                    image = card.locator("img")
                    self.assertEqual(image.get_attribute("src"), page.evaluate(
                        "([id, scene]) => storySceneImagePath(STORY_READING_STORIES.find(story => story.id === id), scene)",
                        [story, scene],
                    ))
                    await_load = image.evaluate("async im => {await im.decode();return im.naturalWidth}")
                    self.assertEqual(await_load, 360)
                    card.tap()
                page.locator("#soCheck").tap()
                for scene, phrase in scenes:
                    if phrase:
                        self.assertIn(phrase, page.locator(f'#soAnswerSteps [data-scene="{scene}"] p').inner_text())
                self.assertEqual(errors, [])

    def test_default_intro_offers_one_start_and_auto_selects_four_card_tale(self):
        for width, height in PHONE_SIZES:
            with self.subTest(width=width, height=height):
                page, errors = self.open(width, height, configure=False)
                self.assertTrue(page.locator("#soCounts").is_hidden())
                self.assertTrue(page.locator("#soStoryPick").is_hidden())
                self.assertEqual(page.locator('#soCounts [aria-pressed=true]').get_attribute("data-count"), "4")
                self.assertEqual(page.locator("#soStoryPick").input_value(), "")
                self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                self.assertEqual(page.evaluate("document.documentElement.scrollHeight"), height)
                for selector in ("#soSettingsToggle", "#soStart", "#soCategories [data-category=world]"):
                    control = page.locator(selector).bounding_box()
                    self.assertGreaterEqual(control["height"], 44)
                    self.assertLessEqual(control["y"] + control["height"], height)
                page.locator("#soCategories [data-category=world]").tap()
                self.assertTrue(page.locator("#soCounts").is_hidden())
                self.assertTrue(page.locator("#soPlay").is_hidden())
                self.assertEqual(page.locator("#soPool img").count(), 0)
                page.locator("#soSettingsToggle").tap()
                self.assertEqual(page.evaluate("document.documentElement.scrollHeight"), height)
                for selector in ("#soStoryPick", "#soStart"):
                    control = page.locator(selector).bounding_box()
                    self.assertGreaterEqual(control["height"], 44)
                    self.assertLessEqual(control["y"] + control["height"], height)
                page.locator("#soSettingsToggle").tap()
                page.locator("#soStart").tap()
                self.assertEqual(page.locator("#soPool img").count(), 4)
                self.assertTrue(all("bremen-" in src for src in page.locator("#soPool img").evaluate_all("a=>a.map(x=>x.src)")))
                self.assertEqual(errors, [])

    def test_parent_disclosure_keyboard_and_settings_retention(self):
        page, errors = self.open(320, 480, touch=False, configure=False)
        toggle = page.locator("#soSettingsToggle")
        page.locator("#soCategories [data-category=world]").focus()
        page.keyboard.press("Tab")
        self.assertEqual(page.evaluate("document.activeElement.id"), "soSettingsToggle")
        page.keyboard.press("Tab")
        self.assertEqual(page.evaluate("document.activeElement.id"), "soStart")
        page.keyboard.press("Shift+Tab")
        page.keyboard.press("Enter")
        self.assertTrue(page.locator("#soSettings").evaluate("el=>el.open"))
        page.keyboard.press("Tab")
        self.assertEqual(page.evaluate("document.activeElement.dataset.count"), "3")
        self.assertGreaterEqual(toggle.bounding_box()["height"], 44)
        page.keyboard.press("Enter")
        page.locator("#soCategories [data-category=world]").press("Enter")
        page.locator("#soStoryPick").select_option("red")
        toggle.press("Space")
        self.assertTrue(page.locator("#soStoryPick").is_hidden())
        self.assertEqual(page.locator("#soStoryPick").input_value(), "red")
        self.assertTrue(page.locator("#soPlay").is_hidden())
        toggle.press("Enter")
        self.assertEqual(page.locator("#soStoryPick").input_value(), "red")
        page.locator("#soCategories [data-category=japan]").press("Enter")
        self.assertEqual(page.locator("#soStoryPick").input_value(), "")
        self.assertEqual(page.locator('#soCounts [aria-pressed=true]').get_attribute("data-count"), "3")
        page.locator("#soCategories [data-category=world]").press("Enter")
        page.locator("#soStoryPick").select_option("red")
        toggle.press("Enter")
        page.keyboard.press("Tab")
        self.assertEqual(page.evaluate("document.activeElement.id"), "soStart")
        page.keyboard.press("Enter")
        self.assertEqual(page.locator("#soPool img").count(), 3)
        self.assertTrue(all("red-" in src for src in page.locator("#soPool img").evaluate_all("a=>a.map(x=>x.src)")))
        page.locator("#soChoose").press("Enter")
        self.assertEqual(page.evaluate("document.activeElement.id"), "soSettingsToggle")
        self.assertTrue(page.locator("#soCounts").is_hidden())
        self.assertEqual(page.locator("#soStoryPick").input_value(), "")
        self.assertEqual(page.locator('#soCounts [aria-pressed=true]').get_attribute("data-count"), "3")
        self.assertEqual(errors, [])

    def test_parent_disclosure_preserves_setup_only_language_switch(self):
        for width, height in ((320, 480), (320, 568), (390, 844)):
            with self.subTest(width=width, height=height):
                page, errors = self.open(width, height, configure=False)
                language = page.locator("#soLanguage")
                toggle = page.locator("#soSettingsToggle")
                self.assertTrue(language.is_visible())
                self.assertTrue(page.locator("#soCounts").is_hidden())
                language.locator('[data-language="en"]').tap()
                self.assertEqual(page.locator("#soSettingsLabel").inner_text(), "Grown-up settings")
                self.assertTrue(page.locator("#soCounts").is_hidden())
                toggle.tap()
                self.assertTrue(language.is_visible())
                self.assertEqual(page.locator('#soCounts [aria-pressed="true"]').get_attribute("data-count"), "4")
                for control in (page.locator("#soStart"), page.locator("#soStoryPick")):
                    box = control.bounding_box()
                    self.assertGreaterEqual(box["height"], 44)
                    self.assertLessEqual(box["y"] + box["height"], height)
                self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                page.locator('#soCounts [data-count="5"]').tap()
                page.locator("#soStoryPick").select_option("turnip")
                toggle.tap()
                self.assertTrue(page.locator("#soStoryPick").is_hidden())
                page.locator("#soStart").tap()
                self.assertTrue(language.is_hidden())
                self.assertEqual(page.locator('#soPool img[src*="turnip-"]').count(), 5)
                self.solve(page, ADDITIONAL_VARIANTS["turnip"][5])
                self.assertTrue(language.is_hidden())
                self.assertEqual(page.locator("#soAnswerTitle").inner_text(), "The Giant Turnip")
                page.locator("#soChoose").tap()
                self.assertTrue(language.is_visible())
                self.assertTrue(page.locator("#soCounts").is_hidden())
                language.locator('[data-language="ja"]').tap()
                self.assertEqual(page.locator("#soSettingsLabel").inner_text(), "おうちの ひとの せってい")
                self.assertEqual(errors, [])

    def test_closed_parent_settings_shows_current_count_and_title(self):
        for width, height in ((320, 480), (320, 568), (390, 844)):
            with self.subTest(width=width, height=height):
                page, errors = self.open(width, height, configure=False)
                summary = page.locator("#soSettingsSelection")
                toggle = page.locator("#soSettingsToggle")
                start = page.locator("#soStart")

                def assert_summary(expected):
                    self.assertTrue(summary.is_visible())
                    self.assertEqual(summary.inner_text(), expected)
                    for control in (toggle, start):
                        box = control.bounding_box()
                        self.assertGreaterEqual(box["height"], 44)
                        self.assertLessEqual(box["y"] + box["height"], height)
                    self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)

                assert_summary("4まい ・ おまかせ")
                toggle.tap()
                self.assertTrue(summary.is_hidden())
                page.locator('#soCounts [data-count="5"]').tap()
                picker = page.locator("#soStoryPick")
                picker.select_option("bremen")
                toggle.tap()
                assert_summary("5まい ・ ブレーメンの おんがくたい")
                page.locator('#soLanguage [data-language="en"]').tap()
                assert_summary("5 cards ・ The Bremen Town Musicians")
                self.assertTrue(picker.is_hidden())
                page.locator('#soCategories [data-category="japan"]').tap()
                assert_summary("5 cards ・ Surprise me")
                toggle.tap()
                picker.select_option("kaguya")
                toggle.tap()
                start.tap()
                self.assertEqual(page.locator('#soPool img[src*="kaguya-"]').count(), 5)
                page.locator("#soChoose").tap()
                self.assertEqual(page.evaluate("document.activeElement.id"), "soSettingsToggle")
                assert_summary("5 cards ・ Surprise me")
                self.assertEqual(errors, [])

    def test_settings_group_origin_count_and_title_without_starting(self):
        page, errors = self.open(320, 480)
        page.evaluate("window.draws=0; Math.random=()=>{if(new Error().stack.includes('story-order-game.js')) draws++;return 0}")
        self.assertEqual(page.locator("#soCategories button").all_inner_texts(),
                         ["ぜんぶ", "にほんの むかしばなし", "せかいの むかしばなし"])
        self.assertEqual(page.locator("#soStoryPick option:checked").text_content(), "おまかせ")
        page.locator('#soCategories [data-category="world"]').tap()
        self.assertIn("イソップ", page.locator('#soStoryPick option[value="tortoise"]').text_content())
        self.assertIn("グリム", page.locator('#soStoryPick option[value="bremen"]').text_content())
        self.assertEqual(page.locator('#soStoryPick option[value="snow-white"]').text_content(), "しらゆきひめ")
        self.assertIn("ペロー", page.locator('#soStoryPick option[value="cinderella"]').text_content())
        self.assertEqual(page.locator("#soStoryPick option").evaluate_all("a=>a.map(x=>x.value)"), ["", "bremen", "tortoise", "red", "cinderella", "snow-white", "three-pigs", "turnip"] + ['northwind', 'ant-grasshopper', 'jack-beanstalk', 'elves-shoemaker', 'gruff', 'seven-kids', 'lion-mouse', 'gold-silver-axe', 'hansel-gretel', 'fox-stork', 'shepherd-wolf', 'country-town-mouse', 'ugly-duckling', 'three-bears', 'mitten', 'midas', 'puss-in-boots', 'aladdin', 'thumbelina', 'little-mermaid'])
        self.expand_settings(page)
        page.locator("#soStoryPick").select_option("bremen")
        page.locator('#soCounts [data-count="4"]').tap()
        self.assertEqual(page.locator("#soStoryPick").input_value(), "bremen")
        self.assertEqual(page.locator("#soStoryPick option").evaluate_all("a=>a.map(x=>x.value)"),
                         ["", "bremen", "tortoise", "red", "cinderella", "snow-white", "three-pigs", "turnip"] + ['northwind', 'ant-grasshopper', 'jack-beanstalk', 'elves-shoemaker', 'gruff', 'seven-kids', 'lion-mouse', 'gold-silver-axe', 'hansel-gretel', 'fox-stork', 'shepherd-wolf', 'country-town-mouse', 'ugly-duckling', 'three-bears', 'mitten', 'midas', 'puss-in-boots', 'aladdin', 'thumbelina', 'little-mermaid'])
        self.expand_settings(page)
        page.locator("#soStoryPick").select_option("red")
        self.assertEqual(page.evaluate("draws"), 0)
        self.assertTrue(page.locator("#soPlay").is_hidden())
        self.assertEqual(page.locator("#soPool img").count(), 0)
        page.locator("#soSettingsToggle").tap()
        self.assertEqual(page.evaluate("document.documentElement.scrollHeight"), 480)
        start = page.locator("#soStart").bounding_box()
        self.assertLessEqual(start["y"] + start["height"], 480)
        page.locator("#soStart").press("Enter")
        self.assertEqual(page.locator("#soPool button").count(), 4)
        self.assertTrue(all("red-" in src for src in page.locator("#soPool img").evaluate_all("a=>a.map(x=>x.src)")))
        self.assertTrue(page.locator("#soAnswer").is_hidden())
        self.assertEqual(errors, [])

    def test_keyboard_selection_undo_and_app_back(self):
        page, errors = self.open(touch=False)
        page.locator('#soStart').press('Enter')
        self.assertEqual(page.evaluate('document.activeElement.parentElement.id'), 'soPool')
        page.keyboard.press('Enter')
        self.assertEqual(page.locator('#soSlots button').count(), 1)
        page.locator('#soSlots button').first.press('Enter')
        self.assertEqual(page.evaluate('document.activeElement.parentElement.id'), 'soPool')
        self.assertEqual(page.locator('#soSlots button').count(), 0)
        page.keyboard.press('Enter')
        page.locator('#gameHome').click()
        page.locator('#gamePicker').wait_for()
        page.locator('.gameTile[data-game="story-order"]').click()
        self.assertTrue(page.locator('#soPlay').is_visible())
        self.assertEqual(page.locator('#soSlots button').count(), 1)
        self.assertEqual(errors, [])

    def test_snow_white_and_kasa_full_arcs_both_languages(self):
        cases = {
            "snow-white": ("world",
                {3: ("cottage", "apple", "wake-prince"), 4: ("cottage", "apple", "wake-prince", "wedding"),
                 5: ("mirror", "cottage", "apple", "wake-prince", "wedding")},
                {"ja": ("おきさき", "どくの りんご", "めを さましました", "けっこんしました"),
                 "en": ("queen", "poisoned apple", "woke up", "married")},
                {"ja": ("キス", "グリム", "りんごの かけら"), "en": ("kiss", "Grimm", "apple piece")}),
            "kasa": ("japan",
                {3: ("hats-cloth", "deliver", "mochi"), 4: ("market", "hats-cloth", "deliver", "mochi"),
                 5: ("market", "snow", "hats-cloth", "deliver", "mochi")},
                {"ja": ("うれませんでした", "ごにん", "てぬぐい", "おれい", "おしょうがつ"),
                 "en": ("straw hats", "five", "cloth", "thank him", "New Year")},
                {"ja": ("そり",), "en": ("sled",)}),
        }
        for story, (category, cuts, cues, excluded) in cases.items():
            for locale in ("ja", "en"):
                for count, beats in cuts.items():
                    with self.subTest(story=story, locale=locale, count=count):
                        page, errors = self.open(320, 480, configure=False)
                        if locale == "en":
                            page.locator('#soLanguage [data-language="en"]').tap()
                        page.locator(f'#soCategories [data-category="{category}"]').tap()
                        self.expand_settings(page)
                        page.locator(f'#soCounts [data-count="{count}"]').tap()
                        page.locator("#soStoryPick").select_option(story)
                        self.assertTrue(page.locator("#soPickOrigin").is_hidden())
                        page.locator("#soStart").tap()
                        for scene in beats:
                            card = page.locator(f'#soPool [data-scene="{scene}"]')
                            self.assertTrue(card.is_visible(), scene)
                            self.assertEqual(card.locator("img").evaluate("async e => {await e.decode(); return e.naturalWidth}"), 360)
                            card.tap()
                        page.locator("#soCheck").tap()
                        self.assertEqual(page.locator("#soAnswerSteps li").evaluate_all("a=>a.map(x=>x.dataset.scene)"), list(beats))
                        self.assertTrue(page.locator("#soAnswerSource").is_hidden())
                        answer = page.locator("#soAnswerSteps").inner_text()
                        for cue in cues[locale]:
                            if not (story == "kasa" and count == 3 and cue == "うれませんでした"):
                                self.assertIn(cue, answer)
                        for tip in excluded[locale]:
                            self.assertNotIn(tip, answer)
                        self.assertEqual(errors, [])
                        page.close()

    def test_short_cinderella_and_four_card_momotaro_are_complete(self):
        for title, category, count, cue, scene in (
            ("cinderella", "world", 3, "おうじさまと おどった あと", "stairs"),
            ("peach", "japan", 4, "たからものを もって", "return"),
            ("bremen", "world", 4, "おどろいて", "flee"),
            ("snow-white", "world", 3, "けっこんしました", "wake-prince"),
            ("red", "world", 3, "いびき", "hug"),
            ("tortoise", "world", 3, "おいぬきました", "nap"),
            ("urashima", "japan", 3, "あけては いけません", "gift"),
            ("kasa", "japan", 3, "おじぞうさまを みつけました", "hats-cloth"),
            ("issun", "japan", 3, "みやこで おひめさまに であいました", "mallet"),
        ):
            with self.subTest(title=title, count=count):
                page, errors = self.open(320, 480)
                page.locator(f'#soCategories [data-category="{category}"]').tap()
                self.expand_settings(page)
                page.locator(f'#soCounts [data-count="{count}"]').tap()
                page.locator("#soStoryPick").select_option(title)
                page.locator("#soStart").tap()
                self.assertTrue(page.locator("#soAnswer").is_hidden())
                for key in ADDITIONAL_VARIANTS[title][count]:
                    page.locator(f'#soPool [data-scene="{key}"]').tap()
                page.locator("#soCheck").tap()
                self.assertIn(cue, page.locator(f'#soAnswerSteps [data-scene="{scene}"] p').inner_text())
                self.assertEqual(errors, [])
                page.close()

    def test_five_card_stories_fit_and_do_not_pin_auto_pick(self):
        for width, height in ((320, 480), (320, 568), (390, 844)):
            page, errors = self.open(width, height)
            page.evaluate("Math.random = () => 0")
            page.locator('#soCategories [data-category="all"]').tap()
            self.expand_settings(page)
            page.locator('#soCounts [data-count="5"]').tap()
            self.assertEqual(page.locator("#soStoryPick option").evaluate_all("a=>a.map(x=>x.value)"),
                             ["", "peach", "bremen", "urashima", "kasa", "tortoise", "red", "cinderella", "snow-white", "issun", "kobutori", "hanasaka", "kintaro", "kaguya", "three-pigs", "turnip", "omusubi"] + ['northwind', 'ant-grasshopper', 'tsuru', 'suzume', 'jack-beanstalk', 'elves-shoemaker', 'gruff', 'seven-kids', 'lion-mouse', 'gold-silver-axe', 'sarukani', 'bunbuku', 'mouse-sumo', 'zodiac', 'hansel-gretel', 'fox-stork', 'shepherd-wolf', 'kachikachi', 'warashibe', 'country-town-mouse', 'ugly-duckling', 'three-bears', 'mitten', 'midas', 'puss-in-boots', 'aladdin', 'thumbelina', 'little-mermaid', 'tengu'])
            self.assertEqual(page.locator("#soStoryPick").input_value(), "")
            for story in ('peach', 'bremen', 'urashima', 'kasa', 'tortoise', 'red', 'cinderella', 'snow-white', 'issun', 'kobutori', 'hanasaka', 'kintaro', 'kaguya', 'three-pigs', 'turnip', 'omusubi') + ('northwind', 'ant-grasshopper', 'tsuru', 'suzume', 'jack-beanstalk', 'elves-shoemaker', 'gruff', 'seven-kids', 'lion-mouse', 'gold-silver-axe', 'sarukani', 'bunbuku', 'mouse-sumo', 'zodiac', 'hansel-gretel', 'fox-stork', 'shepherd-wolf', 'kachikachi', 'warashibe', 'country-town-mouse', 'ugly-duckling', 'three-bears', 'mitten', 'midas', 'puss-in-boots', 'aladdin', 'thumbelina', 'little-mermaid', 'tengu'):
                with self.subTest(width=width, height=height, story=story):
                    page.locator("#soStart").tap()
                    expected = ADDITIONAL_VARIANTS[story][5]
                    self.assertEqual(page.locator("#soPool button").count(), 5)
                    self.assertTrue(page.locator("#soAnswer").is_hidden())
                    cards = page.locator("#soPool button").all()
                    check = page.locator("#soCheck")
                    box = check.bounding_box()
                    footer = page.locator(".storyOrderActions").bounding_box()["y"]
                    self.assertGreaterEqual(box["height"], 44)
                    self.assertLessEqual(box["y"] + box["height"], height)
                    for card in cards:
                        image = card.locator("img")
                        self.assertEqual(image.evaluate("i=>i.decode().then(()=>i.naturalWidth)"), 360)
                        target = card.bounding_box()
                        photo = image.bounding_box()
                        self.assertGreaterEqual(target["height"], 66)
                        self.assertGreaterEqual(photo["width"], 57)
                        self.assertLessEqual(target["y"] + target["height"], footer)
                    # At narrow width, 3+2 avoids shrinking to five tiny columns.
                    first_row = cards[:3]
                    second_row = cards[3:]
                    self.assertLess(first_row[0].bounding_box()["y"], second_row[0].bounding_box()["y"])
                    for scene in reversed(expected):
                        page.locator(f'#soPool [data-scene="{scene}"]').tap()
                    check.tap()
                    self.assertTrue(page.locator("#soAnswer").is_visible())
                    self.assertTrue(check.is_hidden())
                    self.assertEqual(page.locator("#soFeedback .storyOrderVerdict").inner_text(), "おしい！")
                    self.assertEqual(page.locator("#soAnswerSteps li").evaluate_all("a=>a.map(x=>x.dataset.scene)"), list(expected))
                    if story == "peach":
                        self.assertIn("こうさん", page.locator("#soAnswerSteps [data-scene=oni]").inner_text())
                        self.assertIn("たからものを もって", page.locator("#soAnswerSteps li").last.inner_text())
                    elif story == "cinderella":
                        self.assertIn("おねえさんたちは", page.locator("#soAnswerSteps li").first.inner_text())
                    elif story == "bremen":
                        self.assertIn("どろぼうたちが ごはんを たべて", page.locator("#soAnswerSteps li").nth(1).inner_text())
                        self.assertIn("なかよく くらしました", page.locator("#soAnswerSteps li").last.inner_text())
                    elif story == "snow-white":
                        self.assertIn("おうじが やってきて、しらゆきひめは めを さましました", page.locator("#soAnswerSteps li").nth(3).inner_text())
                        self.assertIn("けっこんしました", page.locator("#soAnswerSteps li").last.inner_text())
                    elif story == "three-pigs":
                        self.assertIn("びくともしません", page.locator("#soAnswerSteps li").nth(3).inner_text())
                        self.assertIn("おゆの なべ", page.locator("#soAnswerSteps li").last.inner_text())
                    elif story == "turnip":
                        self.assertIn("ねずみも いちばん うしろに つながりました", page.locator("#soAnswerSteps li").nth(3).inner_text())
                        self.assertIn("とうとう、かぶが すぽんと ぬけました", page.locator("#soAnswerSteps li").last.inner_text())
                    page.locator("#soReset").tap()
                    self.assertTrue(page.locator("#soAnswer").is_hidden())
                    self.assertEqual(check.bounding_box(), box)
                    self.solve(page, expected)
                    page.locator("#soChoose").tap()
                    self.assertEqual(page.locator("#soStoryPick").input_value(), "")
            self.assertEqual(page.locator("#soStart").inner_text(), "もういちど さいしょから")
            self.assertIn("おしまい", page.locator("#soDeckStatus").inner_text())
            page.reload(wait_until="networkidle")
            self.assertTrue(page.locator("#soIntro").is_visible())
            self.assertEqual(page.locator("#soStart").inner_text(), "もういちど さいしょから")
            self.assertEqual(page.locator("#soPool button").count(), 0)
            page.evaluate("Math.random=()=>0")
            page.locator("#soStart").tap()
            self.assertEqual(page.evaluate("""JSON.parse(
                sessionStorage.getItem("asobi.storyOrder.seen.v1"))"""), ["peach"])
            self.assertTrue(page.locator('#soPool img[src*="peach-"]').first.is_visible())
            self.assertEqual(errors, [])
            page.close()

    def test_larger_four_and_five_card_art_reaches_controls_without_scrolling(self):
        for width, height, minimums in (
            (320, 480, (71, 71)),
            (320, 568, (92, 90)),
            (390, 844, (120, 110)),
            (768, 1024, (129.7, 129.7)),
        ):
            for count, minimum in zip((4, 5), minimums):
                with self.subTest(width=width, height=height, count=count):
                    page, errors = self.open(width, height)
                    self.expand_settings(page)
                    page.locator(f'#soCounts [data-count="{count}"]').tap()
                    page.locator("#soStoryPick").select_option("bremen")
                    page.locator("#soStart").tap()
                    expected = ADDITIONAL_VARIANTS["bremen"][count]
                    pool_boxes = page.locator("#soPool img").evaluate_all(
                        "images => images.map(img => img.getBoundingClientRect().width)"
                    )
                    self.assertEqual(len(pool_boxes), count)
                    self.assertTrue(all(width >= minimum for width in pool_boxes))
                    footer = page.locator(".storyOrderActions").bounding_box()
                    self.assertEqual(page.evaluate("[document.documentElement.scrollHeight, scrollY]"), [height, 0])
                    self.assertTrue(all(box["y"] + box["height"] <= footer["y"]
                                        for box in (card.bounding_box() for card in page.locator("#soPool button").all())))
                    self.assertTrue(all(box["height"] >= 44
                                        for box in (card.bounding_box() for card in page.locator("#soPool button").all())))
                    for scene in reversed(expected):
                        page.locator(f'#soPool [data-scene="{scene}"]').tap()
                    placed = page.locator("#soSlots img").evaluate_all(
                        "images => images.map(img => img.getBoundingClientRect().width)"
                    )
                    self.assertEqual(placed, pool_boxes)
                    page.locator("#soCheck").tap()
                    self.assertEqual(page.locator("#soFeedback").inner_text(), "おしい！")
                    feedback = page.locator("#soFeedback").bounding_box()
                    footer = page.locator(".storyOrderActions").bounding_box()
                    self.assertLessEqual(feedback["y"] + feedback["height"], footer["y"])
                    for selector in ("#soNext", "#soChoose"):
                        action = page.locator(selector).bounding_box()
                        self.assertGreaterEqual(action["height"], 44)
                        self.assertLessEqual(action["y"] + action["height"], height)
                    self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                    self.assertEqual(page.locator("#soAnswerSteps li").evaluate_all(
                        "rows => rows.map(row => row.dataset.scene)"), list(expected))
                    self.assertTrue(page.locator("#soCheck").is_hidden())
                    self.assertEqual(page.locator("#soSlots img").evaluate_all(
                        "images => images.map(img => img.getBoundingClientRect().width)"), pool_boxes)
                    self.assertEqual(errors, [])
                    page.close()
    def test_turnip_cuts_preserve_teamwork_and_focus_the_last_card_on_the_result(self):
        for width, height in ((320, 480), (320, 568), (390, 844)):
            page, errors = self.open(width, height)
            page.locator('#soCategories [data-category="world"]').tap()
            for count, order in ((3, ADDITIONAL_VARIANTS["turnip"][3]),
                                 (4, STORY_ORDER["turnip"]),
                                 (5, ADDITIONAL_VARIANTS["turnip"][5])):
                with self.subTest(width=width, height=height, count=count):
                    self.expand_settings(page)
                    page.locator(f'#soCounts [data-count="{count}"]').tap()
                    page.locator("#soStoryPick").select_option("turnip")
                    page.locator("#soStart").tap()
                    self.assertEqual(page.locator("#soPool button").count(), count)
                    self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                    self.assertEqual(page.evaluate("document.documentElement.scrollHeight"), height)
                    self.assertTrue(page.locator("#soAnswer").is_hidden())
                    for scene in order:
                        card = page.locator(f'#soPool [data-scene="{scene}"]')
                        img = card.locator("img")
                        self.assertEqual(img.get_attribute("src"), f"images/story-order/turnip-{scene}.webp")
                        self.assertEqual(img.evaluate("async i=>{await i.decode();return i.naturalWidth}"), 360)
                        self.assertGreaterEqual(card.bounding_box()["height"], 44)
                    self.solve(page, order)
                    self.assertEqual(page.locator("#soAnswerTitle").inner_text(), "おおきな かぶ")
                    answer = page.locator("#soAnswerSteps")
                    self.assertEqual(answer.locator("li").evaluate_all("a=>a.map(x=>x.dataset.scene)"), list(order))
                    end = answer.locator('[data-scene="out-tumble"] p').inner_text()
                    self.assertIn("かぶが すぽんと ぬけました", end)
                    all_lines = " ".join(answer.locator("li p").all_inner_texts())
                    self.assertIn("おばあさん", all_lines)
                    self.assertIn("まご", all_lines)
                    self.assertIn("ひとりで", all_lines)
                    self.assertTrue(all_lines.index("いぬ") < all_lines.index("ねこ") < all_lines.index("ねずみ"))
                    if count == 5:
                        self.assertIn("ねずみも いちばん うしろに", answer.locator('[data-scene="mouse"] p').inner_text())
                    page.locator("#soChoose").tap()
            self.assertEqual(errors, [])

    def test_hanasaka_scenes_are_readable_in_mobile_touch_flow(self):
        for width, height in ((320, 480), (320, 568), (390, 844)):
            with self.subTest(width=width, height=height):
                page, errors = self.open(width, height)
                page.locator('#soCategories [data-category="japan"]').tap()
                for count, scenes in sorted({4: STORY_ORDER["hanasaka"], **ADDITIONAL_VARIANTS["hanasaka"]}.items()):
                    self.expand_settings(page)
                    page.locator(f'#soCounts [data-count="{count}"]').tap()
                    page.locator("#soStoryPick").select_option("hanasaka")
                    page.locator("#soStart").tap()
                    self.assertEqual(page.locator("#soPool button").count(), count)
                    images = page.locator("#soPool img")
                    self.assertTrue(images.evaluate_all("images=>Promise.all(images.map(i=>i.decode())).then(()=>images.every(i=>i.naturalWidth===360&&i.getBoundingClientRect().width>=44))"))
                    self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                    if count == 5:
                        page.screenshot(path=f"../hanasaka-pool-{width}x{height}.png")
                    self.solve(page, scenes)
                    self.assertEqual(page.locator("#soAnswerSteps li").evaluate_all("items=>items.map(x=>x.dataset.scene)"), list(scenes))
                    lines = page.locator("#soAnswerSteps p").all_inner_texts()
                    self.assertTrue(all(line.strip() for line in lines))
                    self.assertIn("はいを あつめました", lines[scenes.index("burn")])
                    if "mortar-rice" in scenes:
                        mortar_caption = lines[scenes.index("mortar-rice")]
                        self.assertIn("いぬの かいぬしは おはかの まつで うすを つくり", mortar_caption)
                        self.assertIn("おこめを つくと どんどん ふえました", mortar_caption)
                    page.locator("#soChoose").tap()
                self.assertEqual(errors, [])

    def test_kintaro_scenes_are_readable_in_mobile_touch_flow(self):
        for width, height in ((320, 568), (390, 844)):
            with self.subTest(width=width, height=height):
                page, errors = self.open(width, height)
                page.locator('#soCategories [data-category="japan"]').tap()
                for count, scenes in sorted({4: STORY_ORDER["kintaro"], **ADDITIONAL_VARIANTS["kintaro"]}.items()):
                    self.expand_settings(page)
                    page.locator(f'#soCounts [data-count="{count}"]').tap()
                    page.locator("#soStoryPick").select_option("kintaro")
                    page.locator("#soStart").tap()
                    self.assertEqual(page.locator("#soPool button").count(), count)
                    images = page.locator("#soPool img")
                    self.assertTrue(images.evaluate_all("images=>Promise.all(images.map(i=>i.decode())).then(()=>images.every(i=>i.naturalWidth===360&&i.getBoundingClientRect().width>=44))"))
                    self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                    if count == 5:
                        page.screenshot(path=f"../kintaro-pool-{width}x{height}.png")
                    self.solve(page, scenes)
                    self.assertEqual(page.locator("#soAnswerSteps li").evaluate_all("items=>items.map(x=>x.dataset.scene)"), list(scenes))
                    self.assertTrue(page.locator("#soAnswerSteps p").all_inner_texts())
                    page.locator("#soChoose").tap()
                self.assertEqual(errors, [])

    def test_kaguya_scenes_are_readable_in_mobile_touch_flow(self):
        for width, height in ((320, 480), (320, 568), (390, 844)):
            with self.subTest(width=width, height=height):
                page, errors = self.open(width, height)
                page.locator('#soCategories [data-category="japan"]').tap()
                for count, scenes in sorted({4: STORY_ORDER["kaguya"], **ADDITIONAL_VARIANTS["kaguya"]}.items()):
                    self.expand_settings(page)
                    page.locator(f'#soCounts [data-count="{count}"]').tap()
                    page.locator("#soStoryPick").select_option("kaguya")
                    page.locator("#soStart").tap()
                    self.assertEqual(page.locator("#soPool button").count(), count)
                    images = page.locator("#soPool img")
                    self.assertTrue(images.evaluate_all("images=>Promise.all(images.map(i=>i.decode())).then(()=>images.every(i=>i.naturalWidth===360&&i.getBoundingClientRect().width>=44))"))
                    self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                    if count == 5:
                        page.screenshot(path=f"../kaguya-pool-{width}x{height}.png")
                    self.solve(page, scenes)
                    self.assertEqual(page.locator("#soAnswerSteps li").evaluate_all("items=>items.map(x=>x.dataset.scene)"), list(scenes))
                    lines = page.locator("#soAnswerSteps p").all_inner_texts()
                    self.assertTrue(all(line.strip() for line in lines))
                    self.assertIn("はごろも", lines[scenes.index("return")])
                    if count == 5:
                        self.assertIn("にせもの", lines[scenes.index("task")])
                    page.locator("#soChoose").tap()
                self.assertEqual(errors, [])

    def test_omusubi_scenes_are_readable_in_mobile_touch_flow(self):
        for width, height in ((320, 480), (320, 568), (390, 844)):
            with self.subTest(width=width, height=height):
                page, errors = self.open(width, height)
                page.locator('#soCategories [data-category="japan"]').tap()
                for count, scenes in sorted({4: STORY_ORDER["omusubi"], **ADDITIONAL_VARIANTS["omusubi"]}.items()):
                    self.expand_settings(page)
                    page.locator(f'#soCounts [data-count="{count}"]').tap()
                    page.locator("#soStoryPick").select_option("omusubi")
                    page.locator("#soStart").tap()
                    self.assertEqual(page.locator("#soPool button").count(), count)
                    images = page.locator("#soPool img")
                    self.assertTrue(images.evaluate_all("images=>Promise.all(images.map(i=>i.decode())).then(()=>images.every(i=>i.naturalWidth===360&&i.getBoundingClientRect().width>=44))"))
                    self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                    if count == 5:
                        page.screenshot(path=f"../omusubi-pool-{width}x{height}.png")
                    self.solve(page, scenes)
                    self.assertEqual(page.locator("#soAnswerSteps li").evaluate_all("items=>items.map(x=>x.dataset.scene)"), list(scenes))
                    self.assertTrue(page.locator("#soAnswerSteps p").all_inner_texts())
                    page.locator("#soChoose").tap()
                self.assertEqual(errors, [])

    def test_all_authored_cuts_have_complete_answers_on_small_phone(self):
        page, errors = self.open(320, 480)
        for title, base in ORDERING.items():
            cuts = {len(base): base, **ADDITIONAL_VARIANTS[title]}
            self.assertEqual(set(cuts), {3, 4, 5})
            for count, scenes in sorted(cuts.items()):
                with self.subTest(title=title, count=count):
                    self.expand_settings(page)
                    page.locator(f'#soCounts [data-count="{count}"]').click()
                    page.locator("#soStoryPick").select_option(title)
                    page.locator("#soStart").click()
                    self.assertTrue(page.locator("#soAnswer").is_hidden())
                    self.assertEqual(page.locator("#soPool button").count(), count)
                    self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), 320)
                    for key in scenes:
                        card = page.locator(f'#soPool [data-scene="{key}"]')
                        self.assertEqual(card.locator("img").evaluate("i=>i.decode().then(()=>i.naturalWidth)"), 360)
                        card.click()
                    page.locator("#soCheck").click()
                    result = page.locator("#soAnswerSteps li")
                    self.assertEqual(result.evaluate_all("a=>a.map(x=>x.dataset.scene)"), list(scenes))
                    captions = result.locator("p").all_inner_texts()
                    self.assertTrue(all(line.strip() for line in captions))
                    if title == "three-pigs" and count == 3:
                        self.assertIn("わらの いえを ふきとばす", captions[1])
                        self.assertIn("きの いえへ にげました", captions[1])
                        self.assertIn("きの いえも ふきとばされ", captions[1])
                        self.assertIn("えんとつ", captions[2])
                        self.assertIn("なべに おち", captions[2])
                    page.locator("#soChoose").click()
                    self.assertFalse(page.locator("#soPlay").is_visible())
        self.assertEqual(errors, [])

if __name__ == "__main__":
    unittest.main()
