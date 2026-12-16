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
        page.clock.install()
        page.goto(self.url)
        page.evaluate("document.fonts.ready")
        expect(page.locator("#mProfileMode")).to_be_visible()
        page.locator("#mProfileMode input").check()
        page.locator("#mStart").tap()
        options = page.locator("#mOptions button")
        next_button = page.locator("#mProfileNext")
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
        views = {"front": 0, "back": 0, "side": 0}
        scene = page.locator("#mScene")
        points = 0
        for i in range(12):
            if i:
                expect(page.locator("#mScene")).not_to_have_class("mirrorScene isProfile isRevealed")
            expect(next_button).to_be_hidden()
            expect(reflection).to_have_count(0)
            view = scene.get_attribute("data-question-view")
            views[view] += 1
            expect(options).to_have_count(4)
            if view != "side":
                expect(scene).not_to_have_class("mirrorScene isProfile")
                expect(page.locator("#mOptions .mirrorProfileArt")).to_have_count(0)
                options.first.tap()
                marked = page.locator("#mOptions button.right")
                expected_facing = "back:" if view == "front" else "front:"
                self.assertTrue(marked.get_attribute("data-choice").startswith(expected_facing))
                expect(page.locator("#mMirror .mirrorArt")).to_be_visible()
                points += int("right" in options.first.get_attribute("class").split())
                expect(next_button).to_be_visible()
                count = page.locator("#mCount").inner_text()
                right_key = marked.get_attribute("data-choice")
                page.clock.run_for(1500)
                expect(scene).to_have_attribute("data-question-view", view)
                expect(marked).to_have_attribute("data-choice", right_key)
                expect(page.locator("#mCount")).to_have_text(count)
                expect(page.locator("#mMirror .mirrorArt")).to_be_visible()
                bounds = next_button.bounding_box()
                self.assertGreaterEqual(bounds["height"], 44)
                self.assertLessEqual(bounds["x"] + bounds["width"], width)
                if height >= 480:
                    self.assertLessEqual(bounds["y"] + bounds["height"], height)
                next_button.tap()
                continue
            shown = variant(fig)
            person = fig.get_attribute("data-profile-set")
            self.assertNotIn((person, shown), questions)
            questions.add((person, shown))
            expect(options).to_have_count(4)
            for opt in options.all():
                box = opt.bounding_box()
                self.assertGreaterEqual(box["height"], 44)
                self.assertGreaterEqual(box["width"], 44)
                self.assertGreaterEqual(box["x"], 0)
                self.assertLessEqual(box["x"] + box["width"], width)
                expect(opt.locator("img")).to_have_attribute("data-profile-set", person)
                self.assertTrue(opt.locator("img").evaluate("async i=>{await i.decode();return i.naturalWidth===400}"))
            right = page.locator(f'#mOptions button[data-choice="{swaps[shown]}"]')
            right.tap()
            points += 1
            expect(right).to_have_class("option right")
            self.assertEqual(variant(reflection), swaps[shown])
            expect(reflection).to_have_attribute("data-profile-set", person)
            a, b = fig.bounding_box(), reflection.bounding_box()
            self.assertAlmostEqual(a["height"], b["height"], delta=1)
            self.assertAlmostEqual(a["y"] + a["height"], b["y"] + b["height"], delta=1)
            expect(next_button).to_be_visible()
            bounds = next_button.bounding_box()
            self.assertGreaterEqual(bounds["height"], 44)
            self.assertLessEqual(bounds["x"] + bounds["width"], width)
            if (width, height) == (320, 480):
                self.assertLessEqual(bounds["y"] + bounds["height"], height)
            page.clock.run_for(1500)
            self.assertEqual(variant(reflection), swaps[shown])
            expect(next_button).to_be_visible()
            next_button.tap()
        expect(page.locator("#mResultScore")).to_have_text(f"12もん ちゅう {points}もん せいかい！")
        self.assertEqual(views, {"front": 4, "back": 4, "side": 4})
        self.assertEqual(len(questions), 4)

    def test_phone_and_fold(self):
        for width, height in ((320, 480), (320, 568), (390, 844), (820, 820), (844, 390)):
            with self.subTest(width=width, height=height):
                self.run_round(width, height)

    def test_manual_reveal_persists_with_keyboard_and_on_return(self):
        page = self.browser.new_page(viewport={"width": 320, "height": 480},
                                     reduced_motion="reduce")
        self.addCleanup(page.close)
        page.clock.install()
        page.goto(self.url)
        page.locator("#mProfileMode input").press("Space")
        expect(page.locator("#mStart")).to_be_enabled()
        page.locator("#mStart").press("Enter")
        option = page.locator("#mOptions button").first
        next_button = page.locator("#mProfileNext")
        reflection = page.locator("#mMirror img")
        expect(option).to_be_focused()
        expect(next_button).to_be_hidden()
        expect(reflection).to_have_count(0)
        def seek_side():
            for _ in range(9):
                if page.locator("#mScene").get_attribute("data-question-view") == "side":
                    return
                option.press("Enter")
                expect(next_button).to_be_focused()
                next_button.press("Enter")
                expect(option).to_be_focused()
            self.fail("No side question appeared in the mixed round")
        seek_side()
        option.press("Enter")
        expect(next_button).to_be_focused()
        expect(reflection).to_be_visible()
        key = page.locator("#mOptions .right").get_attribute("data-choice")
        # Longer than either normal-mode timeout; neither reveal nor score moves.
        page.clock.run_for(1200)
        expect(page.locator("#mOptions .right")).to_have_attribute("data-choice", key)
        expect(reflection).to_be_visible()
        page.evaluate("location.hash = '#season'")
        expect(next_button).to_be_hidden()
        next_button.evaluate("e => e.click()")
        page.evaluate("location.hash = '#mirror'")
        expect(next_button).to_be_visible()
        expect(page.locator("#mOptions .right")).to_have_attribute("data-choice", key)
        next_button.press("Enter")
        expect(option).to_be_focused()
        expect(next_button).to_be_hidden()
        expect(reflection).to_have_count(0)
        seek_side()
        option.press("Enter")
        expect(next_button).to_be_visible()
        page.locator("#mReset").press("Enter")
        expect(page.locator("#mStart")).to_be_focused()
        expect(next_button).to_be_hidden()
        expect(reflection).to_have_count(0)
        page.locator("#mStart").press("Enter")
        expect(page.locator("#mCount")).to_have_text("0 / 0")
        expect(option).to_be_focused()

    def test_normal_mirror_and_left_right_still_advance_automatically(self):
        page = self.browser.new_page(viewport={"width": 390, "height": 844})
        self.addCleanup(page.close)
        page.clock.install()
        for route, prefix, options in (("mirror", "m", "#mOptions button"),
                                        ("leftright", "l", "#lAnswers button")):
            with self.subTest(route=route):
                page.goto(self.url.split("#")[0] + "#" + route)
                page.locator(f"#{prefix}Start").press("Enter")
                for _ in range(10):
                    page.locator(options).first.press("Enter")
                    expect(page.locator("#mProfileNext")).to_be_hidden()
                    page.clock.run_for(1100)
                expect(page.locator(f"#{prefix}ResultScore")).to_contain_text("10もん ちゅう ")

    def test_default_round_does_not_request_profile_assets(self):
        page = self.browser.new_page()
        self.addCleanup(page.close)
        requested = []
        page.on("request", lambda req: requested.append(req.url))
        page.goto(self.url)
        page.locator("#mStart").click()
        expect(page.locator("#mOptions button")).to_have_count(4)
        self.assertFalse(any("mirror-profile-" in url for url in requested))

    def test_profile_guide_is_only_shown_when_selected(self):
        page = self.browser.new_page(viewport={"width": 320, "height": 568})
        self.addCleanup(page.close)
        page.goto(self.url)
        expect(page.locator("#mNormalIntro")).to_be_visible()
        expect(page.locator("#mProfileIntro")).to_be_hidden()
        page.locator("#mProfileMode input").check()
        expect(page.locator("#mProfileIntro")).to_be_visible()
        expect(page.locator("#mNormalIntro")).to_be_hidden()
        page.locator("#mProfileMode input").uncheck()
        expect(page.locator("#mNormalIntro")).to_be_visible()
        expect(page.locator("#mProfileIntro")).to_be_hidden()

    def test_one_asset_missing_keeps_normal_round(self):
        page = self.browser.new_page(viewport={"width": 320, "height": 568})
        self.addCleanup(page.close)
        page.route("**/mirror-profile-b-far.webp", lambda r: r.abort())
        page.goto(self.url)
        page.locator("#mProfileMode input").check()
        expect(page.locator("#mProfileMode")).to_be_hidden()
        page.locator("#mStart").click()
        expect(page.locator("#mOptions button")).to_have_count(4)
        expect(page.locator("#mScene")).not_to_have_class("mirrorScene isProfile")
        self.assertEqual(page.locator("#mFig .mirrorArt").count(), 1)

if __name__ == "__main__":
    unittest.main()
