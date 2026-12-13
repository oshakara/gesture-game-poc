"""Run from this checkout: python tests/test_season.py -v."""
import os
from collections import Counter
from http.server import ThreadingHTTPServer
from threading import Thread
from unittest import TestCase, main
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright
from test_games import StaticFiles


class SeasonCards(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.addClassCleanup(cls.server.server_close)
        cls.addClassCleanup(cls.server.shutdown)
        cls.url = f"http://127.0.0.1:{cls.server.server_port}/gesture-game-poc/"
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        cls.browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        cls.addClassCleanup(cls.browser.close)

    def page(self, width=320, height=568):
        page = self.browser.new_page(viewport={"width": width, "height": height}, is_mobile=True, has_touch=True)
        self.addCleanup(page.close)
        return page

    def test_picker_and_intro_never_draw_until_start(self):
        page = self.page()
        page.add_init_script("window.randomCalls=0; Math.random=()=>{window.randomCalls++; return .21;}")
        page.goto(self.url)
        page.get_by_role("link", name="きせつカード").tap()
        game = page.locator("#game-season")
        game.wait_for()
        self.assertTrue(page.url.endswith("#season"))
        self.assertEqual(page.locator(".game:visible").count(),1)
        self.assertTrue(page.locator("#season-choices").is_hidden())
        page.get_by_role("button", name="はな", exact=True).tap()
        self.assertEqual(page.evaluate("randomCalls"), 0)
        self.assertEqual(page.locator("#season-art").get_attribute("src"), "images/season/seasons.png")
        self.assertTrue(page.get_by_role("button", name="はじめる").is_visible())
        page.get_by_role("button", name="はじめる").press("Enter")
        self.assertTrue(page.locator("#season-prompt").evaluate("el=>el === document.activeElement"))
        self.assertTrue(page.locator("#season-filters").is_hidden())

    def test_card_data_and_images(self):
        page=self.page()
        page.goto(self.url+"#season")
        cards=page.evaluate("SEASON_CARDS")
        self.assertEqual(len(cards), 24)
        self.assertEqual(len({card["id"] for card in cards}), 24)
        self.assertEqual(set(Counter((card["category"], card["season"]) for card in cards).values()), {2})
        expected = {
            "spring": ["hina", "children-day", "sakura", "tulip", "horsetail", "bamboo-shoot"],
            "summer": ["tanabata", "festival", "sunflower", "morning-glory", "watermelon", "shaved-ice"],
            "autumn": ["tsukimi", "halloween", "cosmos", "spider-lily", "chestnut", "maple"],
            "winter": ["new-year", "christmas", "poinsettia", "camellia", "snow", "sled"],
        }
        self.assertEqual({c["id"]: c["season"] for c in cards},
                         {card_id: season for season, ids in expected.items() for card_id in ids})
        for card in cards:
            img=page.request.get(urljoin(self.url,"images/"+card["image"]+".png"))
            self.assertTrue(img.ok, card)
            self.assertTrue(img.body().startswith(b"\x89PNG"), card)
            self.assertTrue(card["note"], card)

    def assert_whole_words(self, element):
        broken = element.evaluate(r"""node => {
          const text = node.firstChild;
          const range = document.createRange();
          return [...text.data.matchAll(/[^\s、。！？]+[、。！？]?/g)].flatMap(word => {
            range.setStart(text, word.index);
            range.setEnd(text, word.index + word[0].length);
            return range.getClientRects().length > 1 ? [word[0]] : [];
          });
        }""")
        self.assertEqual(broken, [], element.inner_text())

    def test_rounds_category_selection_feedback_score_and_reset(self):
        for cat,length,height in [("all",10,480),("event",8,568),("flower",8,480),("word",8,568)]:
            with self.subTest(cat=cat):
                page=self.page(height=height)
                page.goto(self.url+"#season")
                page.clock.install()
                page.add_style_tag(content="* { animation: none !important; }")
                data={card["label"]: card for card in page.evaluate("SEASON_CARDS")}
                page.locator(f'#season-filters [data-category="{cat}"]').click()
                self.assert_whole_words(page.locator("#season-tip"))
                page.locator("#season-start").click()
                seen=[]
                for i in range(length):
                    question=page.locator("#season-prompt").inner_text()
                    card=data[question]
                    if cat != "all": self.assertEqual(card["category"],cat)
                    seen.append(question)
                    self.assertEqual(page.locator("#season-count").inner_text(),f"{i+1} / {length}")
                    key=(card["season"] if i else next(s for s in ("spring","summer","autumn","winter") if s!=card["season"]))
                    choice=page.locator(f'#season-choices [data-season="{key}"]')
                    choice.click()
                    self.assertIn("せいかい" if i else "おしい",page.get_by_role("status").inner_text())
                    self.assertIn(card["note"], page.get_by_role("status").inner_text())
                    self.assert_whole_words(page.locator("#season-answer-text"))
                    choice.evaluate("el=>el.click()") # Another tap during feedback must not count.
                    self.assertEqual(page.locator("#season-prompt").inner_text(),question)
                    page.clock.fast_forward(1_600)
                self.assertEqual(len(set(seen)),length)
                if cat=="all":
                    self.assertEqual(sorted(Counter(data[q]["season"] for q in seen).values()),[2,2,3,3])
                self.assertEqual(page.locator("#season-result").inner_text(),f"{length}もん ちゅう {length-1}もん せいかい！")
                self.assert_whole_words(page.locator("#season-result"))
                self.assert_whole_words(page.locator("#season-tip"))
                page.get_by_role("button", name="もういちど").click()
                self.assertEqual(page.locator("#season-count").inner_text(),f"1 / {length}")
                page.locator("#season-choices button").first.click()
                page.get_by_role("button", name="リセット").click()
                page.clock.fast_forward(2_000)
                self.assertTrue(page.locator("#season-choices").is_hidden())
                self.assertTrue(page.locator("#season-intro").is_visible())
                self.assertTrue(page.locator(f'#season-filters [data-category="{cat}"][aria-pressed="true"]').is_visible())

    def test_every_picture_fits_and_centers_its_painted_area(self):
        measure = """async () => {
            const img = document.querySelector("#season-art");
            await img.decode();
            const canvas = document.createElement("canvas");
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0);
            const bytes = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            let l = canvas.width, t = canvas.height, r = 0, b = 0, n = 0, sx = 0, sy = 0;
            for (let q = 3; q < bytes.length; q += 4) {
              const alpha = bytes[q];
              if (alpha < 96) continue;
              const p = (q - 3) / 4, x = p % canvas.width, y = Math.floor(p / canvas.width);
              l = Math.min(l, x); r = Math.max(r, x + 1);
              t = Math.min(t, y); b = Math.max(b, y + 1);
              sx += alpha * (x + .5); sy += alpha * (y + .5); n += alpha;
            }
            const stage = document.querySelector("#season-art-slot").getBoundingClientRect();
            const picture = img.getBoundingClientRect(), unit = picture.width / canvas.width;
            const cx = picture.left + unit * (.8 * (l + r) / 2 + .2 * sx / n);
            const cy = picture.top + unit * (.8 * (t + b) / 2 + .2 * sy / n);
            return Math.max(Math.abs(cx - stage.left - stage.width / 2),
                            Math.abs(cy - stage.top - stage.height / 2)) < 1
                && picture.left + l * unit >= stage.left + 3
                && picture.left + r * unit <= stage.right - 3
                && picture.top + t * unit >= stage.top + 3
                && picture.top + b * unit <= stage.bottom - 3;
        }"""
        for width, height in [(320, 480), (390, 844)]:
            for category in ("event", "flower", "word"):
                with self.subTest(size=(width, height), category=category):
                    page = self.page(width, height)
                    page.goto(self.url + "#season")
                    page.clock.install()
                    page.locator(f'#season-filters button[data-category="{category}"]').tap()
                    page.locator("#season-start").tap()
                    stage = page.locator("#season-art-slot").bounding_box()
                    choices = page.locator("#season-choices")
                    for _ in range(8):
                        self.assertTrue(page.evaluate(measure), page.locator("#season-prompt").inner_text())
                        self.assertEqual(page.locator("#season-art-slot").bounding_box(), stage)
                        before = choices.bounding_box()
                        choices.locator("button").first.tap()
                        self.assertEqual(choices.bounding_box(), before)
                        self.assertEqual(page.evaluate("document.documentElement.scrollHeight"), height)
                        page.clock.fast_forward(1600)

    def test_two_by_two_touch_answers_fit_and_stay_put(self):
        for width,height in [(320,480),(320,568),(390,844)]:
            with self.subTest(size=(width,height)):
                page=self.page(width,height)
                failed=[]
                page.on("response", lambda response: failed.append(response.url) if response.status>=400 else None)
                page.goto(self.url+"#season")
                self.assertEqual(page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"),[width,height])
                self.assertGreaterEqual(page.locator("[data-category=flower]").bounding_box()["height"],44)
                page.locator("#season-start").tap()
                page.locator("#season-art").evaluate("img=>img.decode()")
                choices = page.locator("#season-choices button")
                self.assertEqual(choices.all_inner_texts(), ["はる", "なつ", "あき", "ふゆ"])
                boxes = [choice.bounding_box() for choice in choices.all()]
                self.assertEqual(len(boxes), 4)
                self.assertAlmostEqual(boxes[0]["y"], boxes[1]["y"], delta=1)
                self.assertAlmostEqual(boxes[2]["y"], boxes[3]["y"], delta=1)
                self.assertAlmostEqual(boxes[0]["x"], boxes[2]["x"], delta=1)
                self.assertAlmostEqual(boxes[1]["x"], boxes[3]["x"], delta=1)
                self.assertGreaterEqual(boxes[2]["y"] - boxes[0]["y"] - boxes[0]["height"], 8)
                for box in boxes:
                    self.assertGreaterEqual(box["height"], 52)
                    self.assertGreaterEqual(box["width"], 130)
                    self.assertLessEqual(box["y"] + box["height"], height)
                self.assertEqual(page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"),[width,height])
                before = [page.locator(sel).bounding_box() for sel in ("#season-art", "#season-prompt", "#season-choices")]
                page.locator("#season-choices button").first.tap()
                self.assertEqual(before, [page.locator(sel).bounding_box() for sel in ("#season-art", "#season-prompt", "#season-choices")])
                self.assertEqual(page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"),[width,height])
                self.assertFalse(failed)


if __name__ == "__main__": main()
