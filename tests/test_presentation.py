"""Run from the repository root: python tests/test_presentation.py."""
import os
import threading
import unittest
from http.server import ThreadingHTTPServer

from playwright.sync_api import sync_playwright


from test_games import StaticFiles


class PresentationGame(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        cls.addClassCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.shutdown)
        cls.project_url = f"http://127.0.0.1:{server.server_port}/gesture-game-poc/"
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        cls.browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        cls.addClassCleanup(cls.browser.close)

    def setUp(self):
        self.page = self.browser.new_page(viewport={"width": 320, "height": 568},
                                          is_mobile=True, has_touch=True)
        self.addCleanup(self.page.close)

    def test_game_picker_requires_start_and_presentation_resumes(self):
        self.page.goto(self.project_url)
        tile = self.page.get_by_role("link", name="はっぴょうゲーム")
        self.assertTrue(tile.is_visible())
        self.assertTrue(tile.locator("img").evaluate("i => i.decode().then(() => i.naturalWidth > 0)"))
        tile.tap()
        self.assertTrue(self.page.url.endswith("#presentation"))
        self.assertTrue(self.page.is_visible("#prIntro"))
        self.assertTrue(self.page.is_hidden("#prPrompt"))
        self.assertTrue(self.page.is_hidden("#prPlaying"))

        self.page.get_by_role("button", name="おもいで").tap()
        self.assertEqual(self.page.get_by_role("button", name="おもいで").get_attribute("aria-pressed"), "true")
        self.assertTrue(self.page.is_hidden("#prPrompt"))
        self.page.locator("#prStart").tap()
        self.assertTrue(self.page.is_visible("#prPrompt"))
        self.assertEqual(self.page.inner_text("#prTag"), "おもいで")
        prompt = self.page.inner_text("#prPrompt")

        self.page.locator("#gameHome").tap()
        tile.wait_for()
        tile.tap()
        self.assertEqual(self.page.inner_text("#prPrompt"), prompt)
        self.page.locator("#prReset").tap()
        self.assertTrue(self.page.is_visible("#prIntro"))
        self.assertTrue(self.page.is_hidden("#prFollowups"))
        self.assertTrue(self.page.is_hidden("#prPlaying"))
        self.assertTrue(self.page.is_visible("#prStart"))
        self.assertEqual(self.page.get_by_role("button", name="おもいで").get_attribute("aria-pressed"), "true")

    def test_each_deck_and_followup_matches_current_prompt_and_reshuffles(self):
        self.page.goto(self.project_url + "#presentation")
        cards = self.page.evaluate("PRESENTATION_CARDS")
        self.assertEqual(len(cards), 18)
        self.assertEqual(len({card["prompt"] for card in cards}), len(cards))
        self.assertTrue(any("なつやすみ" in c["prompt"] for c in cards))
        by_id = {c["id"]: c for c in cards}
        self.assertIn("よろこばせた？", by_id["gift"]["prompt"])
        self.assertIn("たべもの", by_id["family-food"]["prompt"])
        self.assertIn("おとうさん", by_id["family-food"]["questions"][0])
        self.assertIn("おかあさん", by_id["family-food"]["questions"][0])
        self.assertEqual({category: sum(c["category"] == category for c in cards)
                          for category in ("memory", "favorite", "imagine")},
                         {"memory": 6, "favorite": 6, "imagine": 6})
        for category in ["memory", "favorite", "imagine", "all"]:
            indexed = {c["prompt"]: c for c in cards if category in (c["category"], "all")}
            self.page.locator(f"#prFilters [data-category={category}]").tap()
            self.page.locator("#prStart").tap()
            seen = []
            for _ in range(len(indexed)):
                prompt = self.page.inner_text("#prPrompt")
                card = indexed[prompt]
                seen.append(prompt)
                self.assertTrue(self.page.is_hidden("#prFollowups"))
                self.assertEqual(self.page.locator("#prShowQuestions").get_attribute("aria-expanded"), "false")
                self.assertEqual(self.page.locator("#prArt").get_attribute("src"), f"images/story/{card['art']}.png")
                self.page.locator("#prShowQuestions").tap()
                self.assertEqual(self.page.locator("#prQuestions li").all_text_contents(), card["questions"])
                self.assertEqual(self.page.locator("#prShowQuestions").get_attribute("aria-expanded"), "true")
                self.page.locator("#prNext").tap()
            self.assertEqual(set(seen), set(indexed))
            self.assertNotEqual(self.page.inner_text("#prPrompt"), seen[-1])
            self.page.locator("#prReset").tap()

    def test_all_cards_center_visible_art_and_keep_layout_on_reveal(self):
        page = self.page
        anchors = ["#prArt", "#prArtFrame", "#prPrompt", ".presentationCard", "#prNext", "#prShowQuestions", "#prReset"]

        def verify_art():
            # Derive visible bounds and the optical focal point independently
            # from decoded pixels. Transparent PNG margins don't count as art.
            result = page.locator("#prArt").evaluate("""async img => {
                await img.decode();
                const canvas = document.createElement("canvas");
                canvas.width = img.naturalWidth;
                canvas.height = img.naturalHeight;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0);
                const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
                let l = canvas.width, t = canvas.height, r = 0, b = 0;
                let alpha = 0, sx = 0, sy = 0;
                for (let y = 0; y < canvas.height; y++) {
                    for (let x = 0; x < canvas.width; x++) {
                        const a = data[4 * (y * canvas.width + x) + 3];
                        if (a < 112) continue;
                        l = Math.min(l, x); t = Math.min(t, y);
                        r = Math.max(r, x + 1); b = Math.max(b, y + 1);
                        alpha += a;
                        sx += a * (x + .5); sy += a * (y + .5);
                    }
                }
                const frame = img.parentNode.getBoundingClientRect();
                const draw = img.getBoundingClientRect();
                const k = draw.width / canvas.width;
                const dx = draw.x + (.65 * (l + r) / 2 + .35 * sx / alpha) * k
                    - (frame.x + frame.width / 2);
                const dy = draw.y + (.65 * (t + b) / 2 + .35 * sy / alpha) * k
                    - (frame.y + frame.height / 2);
                return { dx, dy, padding: Math.min(
                    draw.x + l * k - frame.left,
                    frame.right - (draw.x + r * k),
                    draw.y + t * k - frame.top,
                    frame.bottom - (draw.y + b * k)
                ) };
            }""")
            self.assertLess(abs(result["dx"]), 1, result)
            self.assertLess(abs(result["dy"]), 1, result)
            self.assertGreaterEqual(result["padding"], 2, result)

        for width, height in [(320, 480), (320, 568), (390, 844)]:
            page.set_viewport_size({"width": width, "height": height})
            page.goto(self.project_url + "#presentation")
            page.reload()
            verify_art()  # Start-card illustration, before drawing any prompt.
            self.assertEqual(
                page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"),
                [width, height])
            page.locator("#prStart").tap()
            for _ in range(18):
                verify_art()
                self.assertTrue(page.is_hidden("#prFollowups"))
                self.assertEqual(page.locator("#prFollowups").evaluate("el=>getComputedStyle(el).display"), "none")
                self.assertEqual(page.get_by_role("region", name="もっと はなそう").count(), 0)
                before = [page.locator(selector).bounding_box() for selector in anchors]
                page.locator("#prShowQuestions").tap()
                self.assertEqual([page.locator(selector).bounding_box() for selector in anchors], before)
                panel = page.locator("#prFollowups").bounding_box()
                list_end = page.locator("#prQuestions li").last.bounding_box()
                # A short follow-up does not inherit a fixed panel height.
                self.assertLessEqual(panel["y"] + panel["height"] - list_end["y"] - list_end["height"], 16)
                self.assertEqual(page.evaluate(
                    "[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"),
                    [width, height], self.page.inner_text("#prPrompt"))
                for selector in ["#prNext", "#prReset", "#prShowQuestions"]:
                    self.assertGreaterEqual(page.locator(selector).bounding_box()["height"], 44)
                page.locator("#prNext").tap()

    def test_reset_uses_the_same_outlined_button_as_other_games(self):
        controls = [
            ("presentation", "#prStart", "#prReset"),
            ("season", "#season-start", "#season-reset"),
            ("story-order", "#soStart", "#soReset"),
        ]
        for width, height in [(320, 480), (320, 568), (390, 844)]:
            self.page.set_viewport_size({"width": width, "height": height})
            style = []
            for game, start, reset in controls:
                self.page.goto(self.project_url + "#" + game)
                self.page.reload()
                self.page.locator(start).tap()
                button = self.page.locator(reset)
                metrics = button.evaluate("""el => {
                    const s = getComputedStyle(el);
                    return [s.borderTopStyle, s.borderTopWidth, s.borderTopLeftRadius,
                            s.textDecorationLine, el.getBoundingClientRect().height];
                }""")
                self.assertEqual(metrics[0], "solid")
                self.assertNotEqual(metrics[1], "0px")
                self.assertEqual(metrics[3], "none")
                self.assertGreaterEqual(metrics[4], 44)
                style.append(metrics[:4])
                button.tap()
                if game == "story-order":
                    # Story-order retry keeps the round; choosing another story
                    # is the separate action that goes back to setup.
                    self.assertTrue(self.page.locator("#soPlay").is_visible())
                    self.assertTrue(self.page.locator(start).is_hidden())
                    self.page.locator("#soChoose").tap()
                self.assertTrue(self.page.locator(start).is_visible())
            self.assertEqual(style[0], style[1])
            self.assertEqual(style[0], style[2])

    def test_keyboard_focus_and_question_toggle(self):
        self.page.goto(self.project_url + "#presentation")
        start = self.page.locator("#prStart")
        start.focus()
        self.page.keyboard.press("Enter")
        self.assertEqual(self.page.evaluate("document.activeElement.id"), "prPrompt")
        button = self.page.locator("#prShowQuestions")
        button.focus()
        self.page.keyboard.press("Enter")
        self.assertEqual(self.page.evaluate("document.activeElement.id"), "prFollowups")
        button.focus()
        self.page.keyboard.press("Enter")
        self.assertTrue(self.page.is_hidden("#prFollowups"))
        self.assertEqual(self.page.evaluate("document.activeElement.id"), "prShowQuestions")
        self.page.locator("#prNext").focus()
        self.page.keyboard.press("Enter")
        self.assertEqual(self.page.evaluate("document.activeElement.id"), "prPrompt")


if __name__ == "__main__":
    unittest.main()
