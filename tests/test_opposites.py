"""Player-path checks for the opposites game; desktop Chromium, not native Android."""
import json
import os
import subprocess
import threading
import unittest
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from test_games import StaticFiles


class OppositeWords(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        cls.addClassCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.shutdown)
        cls.url = f"http://127.0.0.1:{server.server_port}/gesture-game-poc/"
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        cls.browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        cls.addClassCleanup(cls.browser.close)
        cls.bank = json.loads(subprocess.check_output([
            "node", "-p", "JSON.stringify(require('./js/opposites-game.js').pairs)"
        ], text=True))

    def open_page(self, width, height):
        page = self.browser.new_page(viewport={"width": width, "height": height},
                                     is_mobile=True, has_touch=True)
        self.addCleanup(page.close)
        page.goto(self.url)
        page.locator(".gameTile[href='#opposites']").tap()
        page.locator("#opStart").wait_for()
        return page

    def correct(self, page, lang):
        word = page.locator("#opPrompt").inner_text()
        cue = page.locator("#opContext").text_content()
        for pair in self.bank:
            if word in pair[lang] and pair["context"][lang] == cue:
                return next(label for label in pair[lang] if label != word)
        raise AssertionError((word, cue))

    def test_round_only_advances_on_next_and_replay_is_explicit(self):
        page = self.open_page(320, 480)
        page.get_by_role("button", name="はじめる", exact=True).tap()
        seen = set()
        for i in range(10):
            self.assertEqual(page.locator("#opCount").inner_text(), f"{i + 1} / 10")
            word = page.locator("#opPrompt").inner_text()
            self.assertNotIn(word, seen)
            seen.add(word)
            answer = self.correct(page, "ja")
            picks = page.locator("#opChoices button")
            for option in picks.all():
                self.assertGreaterEqual(option.bounding_box()["height"], 44)
            correct = page.get_by_role("button", name=answer, exact=True)
            if i == 0:
                next(pick for pick in picks.all() if pick.inner_text() != answer).tap()
                self.assertEqual(page.locator("#opResultLabel").inner_text(), "おしい！")
                self.assertIn(answer, page.locator("#opAnswer").inner_text())
                page.wait_for_timeout(1100)
                self.assertEqual(page.locator("#opCount").inner_text(), "1 / 10")
            else:
                correct.tap()
                self.assertEqual(page.locator("#opResultLabel").inner_text(), "せいかい！")
            self.assertTrue(correct.is_disabled())
            bound = page.locator("#opAdvance").bounding_box()
            self.assertLessEqual(bound["y"] + bound["height"], 480)
            page.locator("#opAdvance").tap()
        self.assertIn("9もん", page.locator("#opScore").inner_text())
        self.assertTrue(page.locator("#opQuiz").is_hidden())
        page.locator("#opReplay").tap()
        self.assertEqual(page.locator("#opCount").inner_text(), "1 / 10")


    def test_intro_example_keeps_the_japanese_phrases_intact_at_320px(self):
        page = self.open_page(320, 480)
        page.evaluate("document.fonts.ready")
        example = page.locator("#opExample")
        self.assertEqual(example.locator("span").all_text_contents(),
                         ["「おおきい」の はんたいは", "「ちいさい」。"])
        self.assertEqual(example.evaluate("""root => [...root.querySelectorAll('span')].map(span => {
          const range = document.createRange();
          range.selectNodeContents(span);
          const rects = [...range.getClientRects()];
          const bounds = root.getBoundingClientRect();
          return rects.length === 1 && rects[0].left >= bounds.left - 1 &&
                 rects[0].right <= bounds.right + 1;
        })"""), [True, True])
        self.assertTrue(page.locator("#opStart").is_visible())

    def test_english_switch_fold_keyboard_and_back(self):
        page = self.open_page(710, 740)
        page.get_by_role("button", name="English", exact=True).press("Enter")
        self.assertEqual(page.get_by_role("button", name="English", exact=True).get_attribute("aria-pressed"), "true")
        page.get_by_role("button", name="Start", exact=True).press("Enter")
        self.assertEqual(page.locator("#game-opposites").get_attribute("lang"), "en")
        page.get_by_role("button", name=self.correct(page, "en"), exact=True).press("Enter")
        self.assertEqual(page.locator("#opResultLabel").inner_text(), "That's right!")
        self.assertEqual(page.evaluate("document.activeElement.id"), "opAdvance")
        page.keyboard.press("Enter")
        self.assertEqual(page.locator("#opCount").inner_text(), "2 / 10")
        page.go_back()
        page.locator("#gamePicker").wait_for()
        page.goto(self.url + "#opposites")
        page.locator("#gameHome").tap()
        page.locator("#gamePicker").wait_for()
        self.assertFalse(page.evaluate("location.hash"))


if __name__ == "__main__":
    unittest.main()
