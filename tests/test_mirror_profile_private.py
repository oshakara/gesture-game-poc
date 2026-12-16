"""Private Playwright checks for exact-profile mirror (desktop Chromium emulation)."""
import os
import threading
import unittest
from http.server import ThreadingHTTPServer

from playwright.sync_api import expect, sync_playwright
from test_games import StaticFiles

class MirrorProfile(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        cls.addClassCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.shutdown)
        cls.url = f"http://127.0.0.1:{server.server_port}/gesture-game-poc/#mirror"
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        cls.browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        cls.addClassCleanup(cls.browser.close)

    def run_round(self, width, height):
        page = self.browser.new_page(viewport={"width": width, "height": height},
                                     is_mobile=True, has_touch=True,
                                     reduced_motion="reduce")
        self.addCleanup(page.close)
        page.goto(self.url)
        page.evaluate("document.fonts.ready")
        expect(page.locator("#mProfileMode")).to_be_visible()
        page.locator("#mProfileMode input").check()
        page.locator("#mStart").tap()
        options = page.locator("#mOptions button")
        fig = page.locator("#mFig img")
        reflection = page.locator("#mMirror img")
        def variant(locator):
            expect(locator).to_be_visible()
            img_src = locator.get_attribute("src")
            near = "a-near" in img_src
            flipped = "isFlipped" in locator.get_attribute("class")
            return ("C" if near else "D") if flipped else ("A" if near else "B")

        swaps = {"A": "B", "B": "A", "C": "D", "D": "C"}
        questions = set()
        answer_slots = set()
        for i in range(4):
            if i:
                expect(page.locator("#mScene")).not_to_have_class("mirrorScene isProfile isRevealed")
            shown = variant(fig)
            self.assertNotIn(shown, questions)
            questions.add(shown)
            expect(options).to_have_count(4)
            for opt in options.all():
                box = opt.bounding_box()
                self.assertGreaterEqual(box["height"], 44)
                self.assertGreaterEqual(box["width"], 44)
                self.assertGreaterEqual(box["x"], 0)
                self.assertLessEqual(box["x"] + box["width"], width)
                self.assertTrue(opt.locator("img").evaluate("async i=>{await i.decode();return i.naturalWidth===400}"))
            right = page.locator(f'#mOptions button[data-choice="{swaps[shown]}"]')
            answer_slots.add(right.evaluate("e => [...e.parentElement.children].indexOf(e)"))
            if i == 1:
                page.locator(f'#mOptions button:not([data-choice="{swaps[shown]}"])').first.tap()
                expect(right).to_have_class("option right")
                expect(page.locator("#mOptions button.wrong")).to_have_count(1)
            else:
                right.tap()
                expect(right).to_have_class("option right")
            self.assertEqual(variant(reflection), swaps[shown])
            a, b = fig.bounding_box(), reflection.bounding_box()
            self.assertAlmostEqual(a["height"], b["height"], delta=1)
            self.assertAlmostEqual(a["y"] + a["height"], b["y"] + b["height"], delta=1)
        expect(page.locator("#mResultScore")).to_have_text("4もん ちゅう 3もん せいかい！")
        self.assertEqual(len(questions), 4)
        self.assertEqual(len(answer_slots), 4)

    def test_phone_and_fold(self):
        for width, height in ((320, 480), (320, 568), (390, 844), (820, 820), (844, 390)):
            with self.subTest(width=width, height=height):
                self.run_round(width, height)

    def test_default_round_does_not_request_profile_assets(self):
        page = self.browser.new_page()
        self.addCleanup(page.close)
        requested = []
        page.on("request", lambda req: requested.append(req.url))
        page.goto(self.url)
        page.locator("#mStart").click()
        expect(page.locator("#mOptions button")).to_have_count(4)
        self.assertFalse(any("mirror-profile-" in url for url in requested))

    def test_one_asset_missing_keeps_normal_round(self):
        page = self.browser.new_page(viewport={"width": 320, "height": 568})
        self.addCleanup(page.close)
        page.route("**/mirror-profile-b-far.svg", lambda r: r.abort())
        page.goto(self.url)
        page.locator("#mProfileMode input").check()
        expect(page.locator("#mProfileMode")).to_be_hidden()
        page.locator("#mStart").click()
        expect(page.locator("#mOptions button")).to_have_count(4)
        expect(page.locator("#mScene")).not_to_have_class("mirrorScene isProfile")
        self.assertEqual(page.locator("#mFig .mirrorArt").count(), 1)

if __name__ == "__main__":
    unittest.main()
