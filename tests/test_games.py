"""Run from the repo root with python tests/test_games.py."""
import os
import re
import threading
import unittest
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright


class StaticFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class Games(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        cls.addClassCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.shutdown)
        cls.url = f"http://127.0.0.1:{server.server_port}/index.html"
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        cls.browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        cls.addClassCleanup(cls.browser.close)

    def setUp(self):
        self.page = self.browser.new_page(viewport={"width": 320, "height": 568})
        self.addCleanup(self.page.close)
        self.page.route("**/images/**", lambda route: route.abort())
        self.page.goto(self.url)
        self.page.add_style_tag(content="* { animation: none !important }")

    def test_story_reshuffle(self):
        self.page.select_option("#gameSelect", "story")
        # Force the next shuffle to start with the last card of the first deck.
        hands = self.page.evaluate("""() => {
          let calls = 0;
          Math.random = () => ++calls < STORY_CARDS.length ? 0.99999 : 0;
          return Array.from({length: 134}, () => {
            document.querySelector('#sDraw').click();
            return [...document.querySelectorAll('#sGrid .en')].map(e => e.textContent);
          });
        }""")
        for i, hand in enumerate(hands, 1):
            self.assertEqual(len(set(hand)), 3, (i, hand))
        cards = [word for hand in hands for word in hand]
        self.assertEqual(len(set(cards[:200])), 200)
        self.assertCountEqual(cards[:200], cards[200:400])

    def test_flag_view_and_position(self):
        self.page.select_option("#gameSelect", "leftright")
        # Force the hand and viewing direction independently for each question.
        for hand, view, clue in [(0, 0, "後ろ姿。画面の右"), (0, 1, "正面。画面の左"),
                                 (1, 0, "後ろ姿。画面の左"), (1, 1, "正面。画面の右")]:
            self.page.evaluate("values => { Math.random = () => values.shift() * 0.75; }",
                               [hand, view])
            self.page.click("#lNext")
            label = clue + "側に旗があります。"
            prompt = self.page.locator("#lFig").get_by_role("img", name=label, exact=True)
            self.assertEqual(prompt.count(), 1)
            self.page.click('[data-side="left"]' if hand else '[data-side="right"]')
        self.assertEqual(self.page.inner_text("#lCount"), "⭐ 4/4")

    def test_loaded_picture_keeps_its_description(self):
        # Simulate the future art files with a PNG already in the repo.
        self.page.route("**/images/people/**", lambda route: route.fulfill(path="images/dog.png"))
        self.page.select_option("#gameSelect", "leftright")
        self.page.click("#lNext")
        self.page.locator("#lFig img").wait_for()
        self.assertEqual(self.page.locator("#lFig").get_by_role("img", name=re.compile("旗")).count(), 1)

    def test_mirror_names_and_scoring(self):
        self.page.select_option("#gameSelect", "mirror")
        for _ in range(11):
            prompt = self.page.locator("#mFig").get_by_role("img", name=re.compile("^後ろ姿。"))
            self.assertEqual(prompt.count(), 1)
            choices = self.page.locator("#mOptions")
            self.assertEqual(choices.get_by_role("button", name=re.compile("正面。")).count(), 3)
            # A reflection keeps the raised limbs on the same side of the screen.
            clue = prompt.get_attribute("aria-label").split("。", 1)[1]
            answer = choices.get_by_role("button", name="正面。" + clue)
            self.assertEqual(answer.count(), 1)
            answer.click()
            self.page.click("#mNext")
        self.assertEqual(self.page.inner_text("#mCount"), "⭐ 11/11")

    def test_gesture_counter_at_320px(self):
        self.page.click("#gDraw")
        self.page.evaluate("""() => {
          document.querySelector('#gCount').textContent = '200/200';
          document.querySelector('#gBadge').textContent = 'スポーツ・あそび';
        }""")
        badge = self.page.locator("#gBadge").bounding_box()
        count = self.page.locator("#gCount").bounding_box()
        self.assertTrue(badge["x"] + badge["width"] <= count["x"] or
                        count["y"] + count["height"] <= badge["y"], (badge, count))


if __name__ == "__main__":
    unittest.main()
