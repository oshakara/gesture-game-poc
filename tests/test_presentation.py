"""Run from the repository root: python tests/test_presentation.py."""
import os
import threading
import unittest
from http.server import ThreadingHTTPServer

from playwright.sync_api import expect, sync_playwright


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

    def next_prompt(self):
        prompt = self.page.locator("#prPrompt .presentationJa")
        previous = prompt.inner_text()
        self.page.locator("#prNext").tap()
        expect(prompt).not_to_have_text(previous)

    def test_short_phone_intro_preserves_bilingual_copy_and_keeps_start_in_view(self):
        page = self.page
        page.set_viewport_size({"width": 320, "height": 420})
        page.goto(self.project_url + "#presentation")
        page.evaluate("document.fonts.ready")
        intro = page.locator("#prIntro")
        start = page.locator("#prStart")
        expect(intro.locator("h2")).to_contain_text("はなしてみよう")
        expect(intro.locator(".presentationIntroNote")).to_contain_text("しつもんも みられるよ。")
        expect(intro.locator("h2 [lang=en]")).to_have_text("Look at the prompt and tell us about it.")
        expect(intro.locator(".presentationIntroNote [lang=en]")).to_have_text(
            "Want to say more? Try the extra questions.")
        self.assertTrue(page.locator("#prArt").evaluate("async e=>{await e.decode();return e.naturalWidth>0}"))
        self.assertEqual(page.evaluate("document.scrollingElement.scrollHeight"), 420)
        bounds = start.bounding_box()
        self.assertGreaterEqual(bounds["height"], 44)
        self.assertLessEqual(bounds["y"] + bounds["height"], 420)
        self.assertEqual(page.locator(".presentationCard").evaluate("e=>getComputedStyle(e).display"), "grid")

        page.set_viewport_size({"width": 320, "height": 320})
        self.assertGreater(page.evaluate("document.scrollingElement.scrollHeight"), 320)
        page.evaluate("window.scrollTo(0,document.scrollingElement.scrollHeight)")
        self.assertGreater(page.evaluate("window.scrollY"), 0)

        page.set_viewport_size({"width": 320, "height": 568})
        self.assertEqual(page.locator(".presentationCard").evaluate("e=>getComputedStyle(e).display"), "flex")
        page.set_viewport_size({"width": 320, "height": 420})
        start.tap()
        expect(page.locator("#prPrompt")).to_be_visible()
        self.assertEqual(page.locator(".presentationCard").evaluate("e=>getComputedStyle(e).display"), "flex")

    def test_game_picker_abandons_shown_prompt_without_repeating_after_reload(self):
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
        expect(self.page.locator("#prPrompt")).to_be_visible()
        self.assertEqual(self.page.inner_text("#prTag"), "おもいで")
        prompt = self.page.inner_text("#prPrompt .presentationJa")

        self.page.locator("#gameHome").tap()
        tile.wait_for()
        tile.tap()
        expect(self.page.locator("#prIntro")).to_be_visible()
        self.page.reload()
        expect(self.page.get_by_role("button", name="おもいで")).to_have_attribute("aria-pressed", "true")
        self.page.locator("#prStart").tap()
        expect(self.page.locator("#prPrompt")).to_be_visible()
        expect(self.page.locator("#prPrompt .presentationJa")).not_to_have_text(prompt)
        second = self.page.inner_text("#prPrompt .presentationJa")
        self.page.locator("#prReset").tap()
        self.assertTrue(self.page.is_visible("#prIntro"))
        self.assertTrue(self.page.is_hidden("#prFollowups"))
        self.assertTrue(self.page.is_hidden("#prPlaying"))
        self.assertTrue(self.page.is_visible("#prStart"))
        self.assertEqual(self.page.get_by_role("button", name="おもいで").get_attribute("aria-pressed"), "true")
        self.page.locator("#prStart").tap()
        expect(self.page.locator("#prPrompt")).to_be_visible()
        self.assertNotIn(self.page.inner_text("#prPrompt .presentationJa"), [prompt, second])

    def test_each_deck_matches_followup_and_ends_without_wrap(self):
        self.page.goto(self.project_url + "#presentation")
        cards = self.page.evaluate("PRESENTATION_CARDS")
        self.assertEqual(len(cards), 30)
        self.assertEqual(len({card["prompt"] for card in cards}), len(cards))
        self.assertTrue(any("なつやすみ" in c["prompt"] for c in cards))
        by_id = {c["id"]: c for c in cards}
        self.assertEqual(len(by_id), 30)
        self.assertEqual(
            {by_id[k]["art"] for k in ("helping-at-home", "favorite-song", "treehouse")},
            {"broom", "piano", "tree"},
        )
        self.assertIn("よろこばせた？", by_id["gift"]["prompt"])
        self.assertIn("たべもの", by_id["family-food"]["prompt"])
        self.assertIn("おとうさん", by_id["family-food"]["questions"][0])
        self.assertIn("おかあさん", by_id["family-food"]["questions"][0])
        self.assertEqual({category: sum(c["category"] == category for c in cards)
                          for category in ("memory", "favorite", "imagine")},
                         {"memory": 10, "favorite": 10, "imagine": 10})
        for category in ["memory", "favorite", "imagine"]:
            indexed = {c["prompt"]: c for c in cards if category in (c["category"], "all")}
            self.page.locator(f"#prFilters [data-category={category}]").tap()
            self.page.locator("#prStart").tap()
            expect(self.page.locator("#prPrompt")).to_be_visible()
            seen = []
            for i in range(len(indexed)):
                prompt = self.page.inner_text("#prPrompt .presentationJa")
                card = indexed[prompt]
                seen.append(prompt)
                self.assertEqual(self.page.inner_text("#prPrompt [lang=en]"), card["en"]["prompt"])
                self.assertTrue(self.page.is_hidden("#prFollowups"))
                self.assertEqual(self.page.locator("#prShowQuestions").get_attribute("aria-expanded"), "false")
                self.assertEqual(self.page.locator("#prArt").get_attribute("src"), f"images/story/{card['art']}.png")
                self.page.locator("#prShowQuestions").tap()
                self.assertEqual(self.page.locator("#prQuestions li .presentationJa").all_text_contents(), card["questions"])
                self.assertEqual(self.page.locator("#prQuestions li [lang=en]").all_text_contents(), card["en"]["questions"])
                self.assertEqual(self.page.locator("#prShowQuestions").get_attribute("aria-expanded"), "true")
                if i + 1 < len(indexed):
                    self.next_prompt()
            self.assertEqual(set(seen), set(indexed))
            self.page.locator("#prNext").tap()
            expect(self.page.locator("#prFinished")).to_be_visible()
            expect(self.page.locator("#prPrompt")).to_be_hidden()
            expect(self.page.locator("#prStart")).to_be_hidden()
            # The replay scope follows the selected filter, even if all other
            # categories have separately been exhausted.
            expect(self.page.locator("#prFinishedNote")).to_contain_text("この しゅるい")
            expect(self.page.locator("#prFinishedNote [lang=en]")).to_have_text("Play this category again, or pick another one.")
            expect(self.page.locator("#prRestart")).to_be_visible()
        self.page.locator('#prFilters [data-category="all"]').tap()
        expect(self.page.locator("#prFinished")).to_be_visible()
        expect(self.page.locator("#prFinishedNote")).to_contain_text("ぜんぶ")
        expect(self.page.locator("#prFinishedNote [lang=en]")).to_have_text("You can play all the prompts again.")
        expect(self.page.locator("#prStart")).to_be_hidden()
        self.page.reload()
        expect(self.page.locator("#prFinished")).to_be_visible()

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
            page.evaluate("sessionStorage.removeItem('asobi-cards.presentation.v1')")
            page.reload()
            verify_art()  # Start-card illustration, before drawing any prompt.
            self.assertEqual(
                page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"),
                [width, height])
            page.locator("#prStart").tap()
            expect(page.locator("#prPrompt")).to_be_visible()
            for i in range(30):
                verify_art()
                self.assertTrue(page.is_hidden("#prFollowups"))
                self.assertEqual(page.locator("#prFollowups").evaluate("el=>getComputedStyle(el).display"), "none")
                self.assertEqual(page.get_by_role("region", name="もっと はなそう Tell us more").count(), 0)
                before = [page.locator(selector).bounding_box() for selector in anchors]
                page.locator("#prShowQuestions").tap()
                self.assertEqual([page.locator(selector).bounding_box() for selector in anchors], before)
                panel = page.locator("#prFollowups").bounding_box()
                list_end = page.locator("#prQuestions li").last.bounding_box()
                # A short follow-up does not inherit a fixed panel height.
                self.assertLessEqual(panel["y"] + panel["height"] - list_end["y"] - list_end["height"], 16)
                self.assertEqual(page.evaluate(
                    "[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"),
                    [width, height], self.page.inner_text("#prPrompt .presentationJa"))
                for selector in ["#prNext", "#prReset", "#prShowQuestions"]:
                    self.assertGreaterEqual(page.locator(selector).bounding_box()["height"], 44)
                if i < 29:
                    self.next_prompt()

    def test_explicit_category_restart_preserves_other_history(self):
        page = self.page
        page.set_viewport_size({"width": 320, "height": 480})
        page.goto(self.project_url + "#presentation")
        page.evaluate("""sessionStorage.setItem('asobi-cards.presentation.v1',
                         JSON.stringify({category: 'memory', seen: ['food', 'house']}))""")
        page.reload()
        start, restart = page.locator("#prStart"), page.locator("#prRestart")
        expect(restart).to_be_hidden()
        start.tap()
        shown = []
        for i in range(10):
            expect(page.locator("#prPrompt")).to_be_visible()
            shown.append(page.inner_text("#prPrompt .presentationJa"))
            if i < 9:
                self.next_prompt()
            else:
                page.locator("#prNext").tap()
        self.assertEqual(len(set(shown)), 10)
        expect(page.locator("#prFinishedTitle")).to_be_focused()
        expect(restart.locator(".presentationJa")).to_have_text("もういちど はじめる")
        expect(restart.locator("[lang=en]")).to_have_text("Play again")
        self.assertEqual(page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"),
                         [320, 480])
        self.assertGreaterEqual(restart.bounding_box()["height"], 44)
        page.reload()
        expect(restart).to_be_visible()
        expect(start).to_be_hidden()
        expect(page.locator("#prPrompt")).to_be_hidden()
        restart.tap()
        expect(page.locator("#prPrompt")).to_be_visible()
        expect(page.locator("#prFinished")).to_be_hidden()
        expect(restart).to_be_hidden()
        first = page.inner_text("#prPrompt .presentationJa")
        self.assertIn(first, shown)
        saved = page.evaluate("JSON.parse(sessionStorage.getItem('asobi-cards.presentation.v1')).seen")
        self.assertEqual(saved[:2], ["food", "house"])
        self.assertEqual(len(saved), 3)
        page.locator("#prReset").tap()
        expect(start).to_be_visible()
        expect(restart).to_be_hidden()
        page.reload()
        start.tap()
        expect(page.locator("#prPrompt .presentationJa")).not_to_have_text(first)
        expect(page.locator("#prPrompt")).to_be_visible()
        self.assertNotEqual(page.inner_text("#prPrompt .presentationJa"), first)

    def test_explicit_all_restart_ignores_failed_and_abandoned_image_requests(self):
        page = self.page
        page.set_viewport_size({"width": 320, "height": 480})
        page.add_init_script("Math.random = () => .999")
        page.goto(self.project_url + "#presentation")
        page.evaluate("""sessionStorage.setItem('asobi-cards.presentation.v1',
                         JSON.stringify({category: 'all', seen: PRESENTATION_CARDS.map(c => c.id)}))""")
        held = []
        page.route("**/images/story/house.png", lambda route: held.append(route))
        page.reload()
        restart, prompt = page.locator("#prRestart"), page.locator("#prPrompt")
        expect(restart).to_be_visible()
        expect(prompt).to_be_hidden()
        expect(page.locator("#prStart")).to_be_hidden()
        self.assertEqual(page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"),
                         [320, 480])
        restart.tap()
        expect(restart.locator(".presentationJa")).to_have_text("よみこみちゅう")
        expect(restart.locator("[lang=en]")).to_have_text("Loading…")
        expect(prompt).to_be_hidden()
        self.assertEqual(page.evaluate("JSON.parse(sessionStorage.getItem('asobi-cards.presentation.v1')).seen"), [])
        self.assertEqual(len(held), 1)
        # Leaving before the image resolves does not count a prompt.
        page.locator("#gameHome").tap()
        held.pop().abort()
        page.get_by_role("link", name="はっぴょうゲーム").tap()
        expect(restart).to_be_hidden()
        expect(page.locator("#prStart")).to_be_visible()
        page.unroute("**/images/story/house.png")
        page.route("**/images/story/house.png", lambda route: route.abort())
        page.locator("#prStart").tap()
        expect(prompt).to_contain_text("じぶんだけの")
        expect(prompt.locator("[lang=en]")).to_have_text("What would you put in a room of your own?")
        self.assertTrue(page.locator("#prArt").is_hidden())
        self.assertEqual(page.evaluate("JSON.parse(sessionStorage.getItem('asobi-cards.presentation.v1')).seen"), ["house"])
        page.reload()
        page.locator("#prStart").tap()
        expect(prompt).to_be_visible()
        expect(prompt).not_to_contain_text("じぶんだけの")
        expect(prompt.locator("[lang=en]")).to_have_text("If you could talk to a dolphin, what would you ask?")
        self.assertTrue(page.locator("#prArt").is_visible())
        self.assertEqual(page.evaluate("JSON.parse(sessionStorage.getItem('asobi-cards.presentation.v1')).seen"), ["house", "talk"])

    def test_explicit_restart_paints_both_languages_and_art_together(self):
        page = self.page
        page.set_viewport_size({"width": 320, "height": 480})
        page.add_init_script("Math.random = () => .999")
        page.goto(self.project_url + "#presentation")
        page.evaluate("""sessionStorage.setItem('asobi-cards.presentation.v1', JSON.stringify({
            category: 'memory', seen: ['food', ...PRESENTATION_CARDS.filter(c => c.category === 'memory').map(c => c.id)]
        }))""")
        held = []
        page.route("**/images/story/present.png", lambda route: held.append(route))
        page.reload()
        restart = page.locator("#prRestart")
        expect(restart.locator("[lang=en]")).to_have_text("Play again")
        restart.tap()
        expect(restart.locator("[lang=en]")).to_have_text("Loading…")
        page.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        expect(page.locator("#prFinished")).to_be_visible()
        expect(page.locator("#prPrompt")).to_be_hidden()
        self.assertEqual(page.locator("#prArt").get_attribute("src"), "images/story/boy.png")
        self.assertEqual(page.evaluate("JSON.parse(sessionStorage.getItem('asobi-cards.presentation.v1')).seen"), ["food"])
        self.assertEqual(len(held), 1)
        held.pop().continue_()
        expect(page.locator("#prPrompt")).to_be_visible()
        self.assertEqual(page.evaluate("""() => [document.querySelector('#prPrompt .presentationJa').textContent,
            document.querySelector('#prPrompt [lang=en]').textContent,
            document.querySelector('#prArt').getAttribute('src'), document.querySelector('#prArt').naturalWidth,
            document.querySelector('#prFinished').hidden]"""), [
                "さいきん、だれかを よろこばせた？", "Did you make someone happy recently?",
                "images/story/present.png", 512, True,
            ])
        page.locator("#prShowQuestions").tap()
        expect(page.locator("#prQuestions li [lang=en]").first).to_have_text("Who was it, and what did you do?")
        self.assertEqual(page.evaluate("JSON.parse(sessionStorage.getItem('asobi-cards.presentation.v1')).seen"), ["food", "gift"])

    def test_long_prompt_and_three_bilingual_questions_fit_by_touch(self):
        page = self.page
        for width, height in [(320, 480), (320, 568), (390, 844)]:
            page.set_viewport_size({"width": width, "height": height})
            page.goto(self.project_url + "#presentation")
            page.evaluate("sessionStorage.removeItem('asobi-cards.presentation.v1')")
            page.reload()
            # The public cards have two questions. Stress the layout with a
            # third without changing the book card that children receive.
            card = page.evaluate("""() => {
                const book = PRESENTATION_CARDS.find(card => card.id === 'story');
                book.questions.push('もう いちど よみたいのは、どの ところ？');
                book.en.questions.push('Which part would you like to read again?');
                return book;
            }""")
            page.locator('#prFilters [data-category="favorite"]').tap()
            page.locator("#prStart").tap()
            count = page.evaluate("PRESENTATION_CARDS.filter(c => c.category === 'favorite').length")
            for i in range(count):
                if page.inner_text("#prPrompt .presentationJa") == card["prompt"]:
                    break
                if i + 1 < count:
                    self.next_prompt()
            expect(page.locator("#prPrompt [lang=en]")).to_have_text(card["en"]["prompt"])
            page.locator("#prShowQuestions").tap()
            self.assertEqual(page.locator("#prQuestions li [lang=en]").all_text_contents(),
                             card["en"]["questions"])
            self.assertEqual(page.evaluate(
                "[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"),
                [width, height])
            for selector in [".presentationCard", "#prShowQuestions", "#prReset", "#prFollowups"]:
                box = page.locator(selector).bounding_box()
                self.assertGreaterEqual(box["y"], 0)
                self.assertLessEqual(box["y"] + box["height"], height)
            page.locator("#prReset").tap()
            expect(page.locator("#prFilters")).to_be_visible()
            expect(page.locator("#prPrompt")).to_be_hidden()

    def test_next_keeps_matched_art_and_text_until_new_png_is_ready(self):
        page = self.page
        page.set_viewport_size({"width": 320, "height": 480})
        page.add_init_script("Math.random = () => .999")
        held = []
        page.route("**/images/story/bicycle.png", lambda route: held.append(route))
        page.goto(self.project_url + "#presentation")
        page.get_by_role("button", name="おもいで").tap()
        page.locator("#prStart").tap()
        expect(page.locator("#prPrompt")).to_contain_text("よろこばせた")
        page.locator("#prArt").evaluate("img => img.decode()")
        frame = page.locator("#prArtFrame").bounding_box()
        page.locator("#prShowQuestions").tap()
        warmed_before_tap = bool(held)
        page.locator("#prNext").tap()

        # Wait for actual paint opportunities while the new request is blocked.
        page.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        self.assertEqual(page.locator("#prArt").get_attribute("src"), "images/story/present.png")
        self.assertTrue(page.locator("#prArt").evaluate("img => img.complete && img.naturalWidth > 0 && !img.hidden"))
        expect(page.locator("#prPrompt")).to_contain_text("よろこばせた")
        expect(page.locator("#prNext .presentationJa")).to_have_text("よみこみちゅう")
        expect(page.locator("#prPrompt [lang=en]")).to_have_text("Did you make someone happy recently?")
        self.assertEqual(page.locator("#prArtFrame").bounding_box(), frame)
        self.assertTrue(warmed_before_tap)
        self.assertEqual(len(held), 1)
        expect(page.locator("#prQuestions li .presentationJa").first).to_have_text("だれに、なにを した？")
        expect(page.locator("#prQuestions li [lang=en]").first).to_have_text("Who was it, and what did you do?")

        held.pop().continue_()
        expect(page.locator("#prPrompt")).to_contain_text("れんしゅうした")
        expect(page.locator("#prPrompt [lang=en]")).to_have_text("What did you practice the other day?")
        self.assertEqual(page.locator("#prArt").get_attribute("src"), "images/story/bicycle.png")
        self.assertTrue(page.locator("#prArt").evaluate("img => img.complete && img.naturalWidth > 0 && !img.hidden"))
        self.assertEqual(page.locator("#prArtFrame").bounding_box(), frame)
        expect(page.locator("#prFollowups")).to_be_hidden()
        page.locator("#prShowQuestions").tap()
        expect(page.locator("#prQuestions li .presentationJa").first).to_have_text("どこで れんしゅうした？")
        expect(page.locator("#prQuestions li [lang=en]").first).to_have_text("Where did you practice?")

    def test_rapid_next_reset_discards_obsolete_decode_and_preserves_back(self):
        page = self.page
        page.set_viewport_size({"width": 320, "height": 480})
        page.add_init_script("""(() => {
            Math.random = () => .999;
            const decode = HTMLImageElement.prototype.decode;
            window.heldDecodes = [];
            HTMLImageElement.prototype.decode = function () {
                const decoded = decode.call(this);
                return this.getAttribute("src")?.endsWith("/bicycle.png") &&
                    !window.releaseFutureBicycles
                    ? decoded.then(() => new Promise(resolve => window.heldDecodes.push(resolve)))
                    : decoded;
            };
        })()""")
        page.goto(self.project_url)
        tile = page.get_by_role("link", name="はっぴょうゲーム")
        tile.tap()
        page.get_by_role("button", name="おもいで").tap()
        page.locator("#prStart").tap()
        expect(page.locator("#prPrompt")).to_contain_text("よろこばせた")
        page.locator("#prNext").tap()
        area = page.locator("#prNext").bounding_box()
        page.touchscreen.tap(area["x"] + area["width"] / 2, area["y"] + area["height"] / 2)
        page.wait_for_function("window.heldDecodes.length === 1")
        expect(page.locator("#prPrompt")).to_contain_text("よろこばせた")
        page.locator("#prReset").tap()
        expect(page.locator("#prIntro")).to_be_visible()
        expect(page.locator("#prPrompt")).to_be_hidden()
        self.assertEqual(page.locator("#prArt").get_attribute("src"), "images/story/boy.png")

        # The new round paints first. Releasing the old decode later must not
        # bring back an old prompt, art, follow-ups or focus.
        page.evaluate("window.releaseFutureBicycles = true")
        page.get_by_role("button", name="すきなこと", exact=True).tap()
        page.locator("#prStart").tap()
        expect(page.locator("#prPrompt")).to_contain_text("こうえんで")
        page.locator("#prShowQuestions").tap()
        page.evaluate("""async () => {
            window.heldDecodes.shift()();
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        }""")
        expect(page.locator("#prPrompt")).to_contain_text("こうえんで")
        expect(page.locator("#prQuestions li .presentationJa").first).to_have_text("こうえんに なにが ある？")
        self.assertEqual(page.locator("#prArt").get_attribute("src"), "images/story/park.png")
        self.assertEqual(page.evaluate("document.activeElement.id"), "prFollowups")
        page.go_back()
        expect(tile).to_be_visible()
        page.go_forward()
        expect(page.locator("#prPrompt")).to_be_hidden()
        page.locator('#prFilters [data-category="all"]').tap()
        page.locator("#prStart").tap()
        expect(page.locator("#prPrompt")).to_contain_text("じぶんだけの")
        page.locator("#prReset").tap()
        page.locator('#prFilters [data-category="memory"]').tap()
        page.locator("#prStart").tap()
        expect(page.locator("#prPrompt")).to_contain_text("れんしゅうした")
        self.assertEqual(page.locator("#prArt").get_attribute("src"), "images/story/bicycle.png")

    def test_leaving_while_image_decodes_keeps_only_displayed_prompts_seen(self):
        page = self.page
        page.set_viewport_size({"width": 320, "height": 480})
        page.add_init_script("""(() => {
            Math.random = () => .999;
            const decode = HTMLImageElement.prototype.decode;
            HTMLImageElement.prototype.decode = function () {
                const original = decode.call(this);
                return this.src.endsWith("/bicycle.png") && !window.ready
                    ? original.then(() => new Promise(resolve => { window.releaseBicycle = resolve; }))
                    : original;
            };
        })()""")
        page.goto(self.project_url)
        tile = page.locator('a.gameTile[href="#presentation"]')
        tile.tap()
        page.locator('#prFilters [data-category="memory"]').tap()
        page.locator("#prStart").tap()
        prompt = page.locator("#prPrompt")
        expect(prompt).to_contain_text("よろこばせた")
        page.locator("#prNext").tap()
        page.wait_for_function("Boolean(window.releaseBicycle)")
        page.go_back()
        expect(tile).to_be_visible()
        page.evaluate("window.ready = true; window.releaseBicycle()")
        page.go_forward()
        expect(prompt).to_be_hidden()
        page.locator("#prStart").tap()
        expect(prompt).to_contain_text("れんしゅうした")
        self.assertEqual(page.locator("#prArt").get_attribute("src"), "images/story/bicycle.png")
        page.reload()
        page.locator('#prFilters [data-category="all"]').tap()
        page.locator("#prStart").tap()
        expect(prompt).to_contain_text("じぶんだけの")
        expect(prompt.locator("[lang=en]")).to_have_text("What would you put in a room of your own?")
        self.assertEqual(page.evaluate("""JSON.parse(
            sessionStorage.getItem("asobi-cards.presentation.v1")).seen"""), ["gift", "trying", "house"])

    def test_unavailable_art_does_not_block_next_prompt(self):
        page = self.page
        page.set_viewport_size({"width": 320, "height": 480})
        page.add_init_script("Math.random = () => .999")
        page.route("**/images/story/bicycle.png", lambda route: route.fulfill(status=404))
        page.goto(self.project_url + "#presentation")
        page.get_by_role("button", name="おもいで").tap()
        page.locator("#prStart").tap()
        expect(page.locator("#prPrompt")).to_contain_text("よろこばせた")
        frame = page.locator("#prArtFrame").bounding_box()
        self.next_prompt()
        expect(page.locator("#prPrompt")).to_contain_text("れんしゅうした")
        expect(page.locator("#prPrompt [lang=en]")).to_have_text("What did you practice the other day?")
        expect(page.locator("#prArt")).to_be_hidden()
        self.assertEqual(page.locator("#prArt").get_attribute("src"), "images/story/bicycle.png")
        self.assertEqual(page.locator("#prArtFrame").bounding_box(), frame)
        expect(page.locator("#prNext")).to_be_enabled()
        self.next_prompt()
        expect(page.locator("#prPrompt")).to_contain_text("つくった")
        self.assertEqual(page.locator("#prArt").get_attribute("src"), "images/story/scissors.png")
        self.assertTrue(page.locator("#prArt").evaluate("img => img.complete && img.naturalWidth > 0 && !img.hidden"))

    def test_timeout_releases_next_even_if_a_picture_never_finishes(self):
        page = self.page
        page.set_viewport_size({"width": 320, "height": 480})
        page.add_init_script("Math.random = () => .999")
        held = []
        page.route("**/images/story/bicycle.png", lambda route: held.append(route))
        page.goto(self.project_url + "#presentation")
        page.clock.install()
        page.clock.pause_at(page.evaluate("Date.now() + 60_000"))
        page.get_by_role("button", name="おもいで").tap()
        page.locator("#prStart").tap()
        expect(page.locator("#prPrompt")).to_contain_text("よろこばせた")
        page.locator("#prNext").tap()
        page.clock.fast_forward(200)
        expect(page.locator("#prNext .presentationJa")).to_have_text("よみこみちゅう")
        expect(page.locator("#prPrompt [lang=en]")).to_have_text("Did you make someone happy recently?")
        expect(page.locator("#prPrompt")).to_contain_text("よろこばせた")
        page.clock.fast_forward(8_000)
        expect(page.locator("#prPrompt")).to_contain_text("れんしゅうした")
        expect(page.locator("#prPrompt [lang=en]")).to_have_text("What did you practice the other day?")
        expect(page.locator("#prNext")).to_be_enabled()
        expect(page.locator("#prArt")).to_be_hidden()
        self.next_prompt()
        expect(page.locator("#prPrompt")).to_contain_text("つくった")
        held.pop().continue_()
        self.assertEqual(page.locator("#prArt").get_attribute("src"), "images/story/scissors.png")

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
                expect(button).to_be_visible()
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
        expect(self.page.locator("#prPrompt")).to_be_focused()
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
        expect(self.page.locator("#prPrompt")).to_be_focused()


if __name__ == "__main__":
    unittest.main()
