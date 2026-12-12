"""Run from the repo root with python tests/test_games.py."""
import os
import re
import threading
import unittest
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright


class StaticFiles(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        # Also simulate a GitHub Pages project hosted below the origin root.
        if path.startswith("/gesture-game-poc/"):
            path = path.removeprefix("/gesture-game-poc")
        return super().translate_path(path)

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

    def test_button_selection_style_and_single_activation(self):
        with self.browser.new_context(viewport={"width": 320, "height": 568},
                                      is_mobile=True, has_touch=True) as context:
            page = context.new_page()
            page.goto(self.url)
            page.add_style_tag(content="* { animation: none !important }")
            # Headless CDP does not model native long-press selection. Check the CSS
            # directly; the emulated hold below checks activation count and timing only.
            self.assertEqual(page.locator("#gDraw").evaluate("(e) => getComputedStyle(e).userSelect"), "none")
            self.assertNotEqual(page.locator("#gJp").evaluate("(e) => getComputedStyle(e).userSelect"), "none")
            session = context.new_cdp_session(page)
            button = page.locator("#gDraw")
            page.evaluate("""() => {
                window.drawInputEvents = [];
                const drawButton = document.querySelector("#gDraw");
                for (const name of ["click", "contextmenu"]) {
                    drawButton.addEventListener(name, () => window.drawInputEvents.push(name));
                }
            }""")
            box = button.bounding_box()
            point = {"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] / 2}
            session.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [point]})
            page.wait_for_timeout(800)  # Keep touch down long enough to detect premature activation.
            self.assertEqual(page.locator("#gCount").inner_text(), "0/200")
            self.assertEqual(page.evaluate("window.drawInputEvents"), [])
            session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            # Chromium's emulated press still activates once upon release, and does not
            # open a DOM context menu or dispatch a duplicate click.
            page.wait_for_function("window.drawInputEvents.includes('click')")
            page.wait_for_timeout(350)  # Catch a delayed duplicate after the first activation.
            self.assertEqual(page.evaluate("window.drawInputEvents"), ["click"])
            self.assertEqual(page.locator("#gCount").inner_text(), "1/200")

            button.tap()
            self.assertEqual(page.locator("#gCount").inner_text(), "2/200")
            button.focus()
            page.keyboard.press("Enter")
            self.assertEqual(page.locator("#gCount").inner_text(), "3/200")
            page.keyboard.press("Space")
            self.assertEqual(page.locator("#gCount").inner_text(), "4/200")
            page.select_option("#gameSelect", "leftright")
            self.assertEqual(page.locator("#gameSelect").input_value(), "leftright")
            self.assertEqual(page.locator("#lAnswers button span").first.evaluate(
                "(e) => getComputedStyle(e).userSelect"), "none")

    def test_home_screen_manifest_and_icons_on_project_path(self):
        root = urljoin(self.url, "/gesture-game-poc/")
        self.page.goto(root)
        href = self.page.locator('link[rel="manifest"]').evaluate("(e) => e.href")
        self.assertEqual(href, root + "manifest.webmanifest")
        response = self.page.request.get(href)
        self.assertTrue(response.ok)
        self.assertTrue(response.headers["content-type"].startswith("application/manifest+json"))
        manifest = response.json()
        self.assertEqual(manifest["name"], "あそびカード")
        self.assertEqual(manifest["display"], "standalone")
        for key in ("start_url", "scope"):
            self.assertEqual(urljoin(href, manifest[key]), root)
        session = self.page.context.new_cdp_session(self.page)
        parsed = session.send("Page.getAppManifest")
        self.assertEqual(parsed["url"], href)
        self.assertEqual(parsed["errors"], [])
        self.assertEqual(parsed["parsed"]["scope"], root)
        self.assertEqual(session.send("Page.getInstallabilityErrors")["installabilityErrors"], [])
        self.page.goto(urljoin(href, manifest["start_url"]))
        self.page.click("#gDraw")
        self.assertEqual(self.page.locator("#gCount").inner_text(), "1/200")
        icons = {(icon["sizes"], icon["purpose"]): urljoin(href, icon["src"]) for icon in manifest["icons"]}
        self.assertEqual(set(icons), {("192x192", "any"), ("512x512", "any"), ("512x512", "maskable")})
        apple = self.page.locator('link[rel="apple-touch-icon"][sizes="180x180"]').evaluate("(e) => e.href")
        shortcut = self.page.locator('link[rel="icon"][sizes="192x192"][type="image/png"]')
        self.assertEqual(shortcut.evaluate("(e) => e.href"), icons[("192x192", "any")])
        icons[("180x180", "apple")] = apple
        for (size, _), url in icons.items():
            self.assertTrue(url.startswith(root + "icons/"))
            icon_response = self.page.request.get(url)
            self.assertTrue(icon_response.ok)
            self.assertTrue(icon_response.headers["content-type"].startswith("image/png"))
            dimensions = self.page.evaluate("""async (url) => {
                const icon = new Image();
                icon.src = url;
                await icon.decode();
                return `${icon.naturalWidth}x${icon.naturalHeight}`;
            }""", url)
            self.assertEqual(dimensions, size)

    def test_home_screen_maskable_icon_does_not_clip_the_hamster(self):
        self.page.goto(urljoin(self.url, "/gesture-game-poc/"))
        manifest_href = self.page.locator('link[rel="manifest"]').evaluate("(e) => e.href")
        manifest = self.page.request.get(manifest_href).json()
        mask = next(i for i in manifest["icons"] if i["purpose"] == "maskable")
        result = self.page.evaluate("""async (url) => {
            const icon = new Image();
            icon.src = url;
            await icon.decode();
            const size = icon.naturalWidth;
            const ctx = new OffscreenCanvas(size, size).getContext("2d");
            ctx.drawImage(icon, 0, 0);
            const pixels = ctx.getImageData(0, 0, size, size).data;
            const safeRadius = size * .4;
            let hamsterPixels = 0;
            let unsafePixels = 0;
            let transparentPixels = 0;
            for (let i = 0; i < pixels.length; i += 4) {
                if (pixels[i + 3] !== 255) transparentPixels++;
                // The solid outer background is sampled at the upper left corner.
                if (Math.max(...[0, 1, 2].map(c => Math.abs(pixels[i+c] - pixels[c]))) < 8) continue;
                hamsterPixels++;
                const x = (i / 4) % size + .5;
                const y = Math.floor(i / 4 / size) + .5;
                if (Math.hypot(x - size / 2, y - size / 2) > safeRadius) unsafePixels++;
            }
            return {hamsterPixels, unsafePixels, transparentPixels};
        }""", urljoin(manifest_href, mask["src"]))
        self.assertGreater(result["hamsterPixels"], 100)
        self.assertEqual(result["unsafePixels"], 0)
        self.assertEqual(result["transparentPixels"], 0)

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
        self.quick_advance()
        # Force the hand and viewing direction independently for each question.
        questions = [(0, 0, "後ろ姿。画面の右"), (0, 1, "正面。画面の左"),
                     (1, 0, "後ろ姿。画面の左"), (1, 1, "正面。画面の右")]
        self.page.evaluate("values => { Math.random = () => values.length ? values.shift() * 0.75 : 0; }",
                           [value for hand, view, _ in questions for value in (hand, view)])
        self.page.click("#lReset")
        for hand, view, clue in questions:
            label = clue + "側に旗があります。"
            prompt = self.page.locator("#lFig").get_by_role("img", name=label, exact=True)
            self.assertEqual(prompt.count(), 1)
            self.page.click('[data-side="left"]' if hand else '[data-side="right"]')
            self.wait_for_next_question("#lMark")
        self.assertEqual(self.page.inner_text("#lCount"), "⭐ 4/4")

    def test_loaded_picture_keeps_its_description(self):
        # Simulate the future art files with a PNG already in the repo.
        self.page.route("**/images/people/**", lambda route: route.fulfill(path="images/dog.png"))
        self.page.select_option("#gameSelect", "leftright")
        self.page.click("#lReset")
        self.page.locator("#lFig img").wait_for()
        self.assertEqual(self.page.locator("#lFig").get_by_role("img", name=re.compile("旗")).count(), 1)

    def test_mirror_names_and_scoring(self):
        self.page.select_option("#gameSelect", "mirror")
        self.quick_advance()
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
            self.wait_for_next_question("#mMark")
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

    # ---------- Card data ----------

    def test_card_data_is_complete(self):
        for name, total in [("CARDS", 200), ("STORY_CARDS", 200)]:
            cards = self.page.evaluate(name + ".map(c => ({id: c.id, en: c.en, jp: plainJp(c.jp),"
                                       " cat: c.cat, emoji: c.emoji || null}))")
            self.assertEqual(len(cards), total, name)
            for field in ("id", "en", "jp"):
                values = [c[field] for c in cards]
                self.assertTrue(all(values), (name, field))
                self.assertEqual(len(set(values)), total, (name, field))
            if name == "CARDS":  # Gesture cards ship with art; story cards use emoji until theirs exists
                missing = [c["id"] for c in cards if not os.path.exists(f"images/{c['id']}.png")]
                self.assertEqual(missing, [])
            else:
                self.assertTrue(all(c["emoji"] for c in cards))
        people = self.page.evaluate("CHARACTERS.map(c => [c.age, c.gender, c.id.split('_')[2]])")
        self.assertEqual(len(people), 24)
        self.assertEqual(len({tuple(p) for p in people}), 24)  # 3 ages x 2 genders x 4 groups

    # ---------- Game picker ----------

    def visible_games(self):
        return self.page.evaluate("[...document.querySelectorAll('.game')].filter(g => !g.hidden).map(g => g.id)")

    def test_picker_shows_one_game(self):
        self.assertEqual(self.visible_games(), ["game-gesture"])
        for game in ["story", "leftright", "mirror", "gesture"]:
            self.page.select_option("#gameSelect", game)
            self.assertEqual(self.visible_games(), ["game-" + game])
            self.assertTrue(self.page.url.endswith("#" + game))
        # A link straight to a game opens it; an unknown one falls back to the first game.
        for fragment, game in [("#mirror", "mirror"), ("#nope", "gesture")]:
            page = self.browser.new_page()
            self.addCleanup(page.close)
            page.goto(self.url + fragment)
            self.assertEqual(page.input_value("#gameSelect"), game)
            self.assertFalse(page.evaluate(f"document.querySelector('#game-{game}').hidden"))

    # ---------- Gesture game ----------

    def test_gesture_category_round(self):
        self.page.click('#gFilters [data-cat="どうぶつ"]')
        total = self.page.evaluate("CARDS.filter(c => c.cat === 'どうぶつ').length")
        self.assertEqual(self.page.inner_text("#gCount"), f"0/{total}")
        seen = []
        for _ in range(total):
            self.page.click("#gDraw")
            self.assertEqual(self.page.inner_text("#gBadge"), "どうぶつ")
            seen.append(self.page.inner_text("#gEn"))
        self.assertEqual(len(set(seen)), total)  # Every card once before any repeats
        self.assertEqual(self.page.inner_text("#gCount"), f"{total}/{total}")
        self.page.click("#gDraw")
        self.assertEqual(self.page.inner_text("#gCount"), f"1/{total}")
        self.assertNotEqual(self.page.inner_text("#gEn"), seen[-1])

        self.assertEqual(self.page.inner_text("#gHintText"), "")
        self.page.click("#gHintBtn")
        self.assertNotEqual(self.page.inner_text("#gHintText"), "")
        self.page.click("#gReset")
        self.assertEqual(self.page.inner_text("#gCount"), f"0/{total}")
        self.assertEqual(self.page.inner_text("#gEn"), "")

    # ---------- Story game ----------

    def test_story_prefers_dedicated_art_then_reviewed_art_then_emoji(self):
        self.page.unroute("**/images/**")
        requested = []
        self.page.on("request", lambda req: requested.append(req.url))

        def serve_image(route):
            path = route.request.url.split("/images/", 1)[1]
            if path == "story/dog.png":
                route.fulfill(path="images/dog.png")
            elif path.startswith("story/") or path == "turtle.png":
                route.fulfill(status=404, body="")
            else:
                route.continue_()

        self.page.route("**/images/**", serve_image)
        self.page.select_option("#gameSelect", "story")
        self.page.click('#sCounts [data-n="4"]')
        self.page.evaluate("""() => {
          const ids = ["dog", "cat", "turtle", "monkey"];
          const hand = ids.map(id => STORY_CARDS.find(c => c.id === id));
          STORY_CARDS.splice(0, STORY_CARDS.length,
            ...STORY_CARDS.filter(c => !ids.includes(c.id)), ...hand.reverse());
          Math.random = () => 0.99999;
        }""")
        with self.page.expect_response("**/images/turtle.png") as missing:
            self.page.click("#sDraw")
        self.assertEqual(missing.value.status, 404)
        cards = self.page.locator("#sGrid .storyCard")
        self.assertEqual(cards.locator(".en").all_text_contents(),
                         ["Dog", "Cat", "Turtle", "Monkey"])
        for i, src in [(0, "images/story/dog.png"), (1, "images/cat.png")]:
            picture = cards.nth(i).locator("img")
            picture.wait_for()
            self.assertEqual(picture.get_attribute("src"), src)
            self.assertTrue(picture.evaluate("(img) => img.naturalWidth > 0"))

        # Turtle's reviewed image is unavailable, while Monkey is not approved for reuse.
        self.assertEqual(cards.nth(2).locator(".art").inner_text(), "🐢")
        self.assertEqual(cards.nth(3).locator(".art").inner_text(), "🐵")
        self.assertTrue(any(url.endswith("/images/turtle.png") for url in requested))
        self.assertFalse(any(url.endswith(("/images/dog.png", "/images/monkey.png"))
                             for url in requested))

    def test_story_card_counts_and_reset(self):
        self.page.select_option("#gameSelect", "story")
        for n in (3, 4, 5):
            self.page.click(f'#sCounts [data-n="{n}"]')
            self.assertEqual(self.page.locator("#sGrid .storyCard.back").count(), n)
            self.page.click("#sDraw")
            self.assertEqual(self.page.locator("#sGrid .storyCard.back").count(), 0)
            cards = self.page.evaluate("[...document.querySelectorAll('#sGrid .storyCard')].map(c =>"
                                       " [c.querySelector('.jp').textContent, c.querySelector('.en').textContent])")
            self.assertEqual(len(cards), n)
            self.assertTrue(all(jp and en for jp, en in cards), cards)
        self.page.click("#sReset")
        self.assertEqual(self.page.locator("#sGrid .storyCard.back").count(), 5)

    # ---------- Quiz games ----------

    def quick_advance(self, ms=30):
        """Shortens the pause before the next question, which is 2-3 seconds for players."""
        self.page.evaluate("ms => { ADVANCE_MS.right = ADVANCE_MS.wrong = ms; }", ms)

    def wait_for_next_question(self, mark):
        self.page.wait_for_function("mark => document.querySelector(mark).textContent === ''", arg=mark)

    def test_next_question_comes_by_itself(self):
        self.assertEqual(self.page.evaluate("[ADVANCE_MS.right, ADVANCE_MS.wrong]"), [2000, 3000])
        self.assertEqual(self.page.locator("#lNext, #mNext").count(), 0)
        self.quick_advance(600)  # Long enough to look at the result before it goes
        for game, answer, mark, fig in [("leftright", '[data-side="left"]', "#lMark", "#lFig .fig"),
                                        ("mirror", "#mOptions .option >> nth=0", "#mMark", "#mFig .fig")]:
            self.page.select_option("#gameSelect", game)
            question = self.page.locator(fig).element_handle()
            self.page.click(answer)
            self.assertNotEqual(self.page.inner_text(mark), "")  # The result stays up during the pause
            self.assertTrue(self.page.is_disabled(answer))
            self.assertTrue(question.evaluate("el => el.isConnected"))
            self.wait_for_next_question(mark)
            self.assertFalse(question.evaluate("el => el.isConnected"))
            self.assertTrue(self.page.is_enabled(answer))

            # Reset during the pause starts over at once, and the pending advance is dropped.
            self.page.click(answer)
            self.page.click(game == "leftright" and "#lReset" or "#mReset")
            fresh = self.page.locator(fig).element_handle()
            self.assertEqual(self.page.inner_text(mark), "")
            self.page.wait_for_timeout(800)
            self.assertTrue(fresh.evaluate("el => el.isConnected"))

    def test_results_are_announced_and_keyboard_focus_stays(self):
        self.quick_advance(600)
        self.page.select_option("#gameSelect", "leftright")
        self.page.evaluate("Math.random = () => 0")  # Flag in the right hand
        self.page.click("#lReset")
        status = self.page.get_by_role("status").and_(self.page.locator("#lStatus"))
        self.assertEqual(status.inner_text(), "")
        self.page.focus('[data-side="left"]')
        self.page.keyboard.press("Enter")
        self.assertEqual(status.inner_text(), "ざんねん。こたえはみぎて。")
        self.wait_for_next_question("#lMark")
        self.assertEqual(status.inner_text(), "")
        self.assertEqual(self.page.evaluate("document.activeElement.dataset.side"), "left")
        # A player who moves on during the pause is not pulled back to the answers.
        self.page.keyboard.press("Enter")
        self.page.focus("#lReset")
        self.wait_for_next_question("#lMark")
        self.assertEqual(self.page.evaluate("document.activeElement.id"), "lReset")

        self.page.select_option("#gameSelect", "mirror")
        self.page.focus("#mOptions .option >> nth=1")
        self.page.keyboard.press("Enter")
        self.assertRegex(self.page.inner_text("#mStatus"), "^(せいかい|ざんねん)。$")
        self.wait_for_next_question("#mMark")
        self.assertTrue(self.page.evaluate("document.activeElement === document.querySelector('#mOptions .option')"))
        self.page.keyboard.press("Enter")
        self.page.focus("#gameSelect")
        self.wait_for_next_question("#mMark")
        self.assertEqual(self.page.evaluate("document.activeElement.id"), "gameSelect")

    def test_auto_advance_respects_moved_focus(self):
        self.page.clock.install()
        for game, answer, reset in [
            ("leftright", "#lAnswers button", "lReset"),
            ("mirror", "#mOptions button", "mReset"),
        ]:
            with self.subTest(game=game):
                self.page.select_option("#gameSelect", game)
                self.page.locator(answer).first.focus()
                self.page.keyboard.press("Enter")
                self.page.keyboard.press("Tab")
                self.assertEqual(self.page.evaluate("document.activeElement.id"), reset)
                self.page.clock.fast_forward(3100)
                self.assertEqual(self.page.evaluate("document.activeElement.id"), reset)

    def story_rows(self, width, height, n=3):
        self.page.set_viewport_size({"width": width, "height": height})
        self.page.select_option("#gameSelect", "story")
        self.page.click(f'#sCounts [data-n="{n}"]')
        self.page.click("#sDraw")
        tops = [round(c.bounding_box()["y"]) for c in self.page.locator("#sGrid .storyCard").all()]
        return [tops.count(y) for y in sorted(set(tops))]

    def test_story_rows_at_each_screen_shape(self):
        for size, rows in [((375, 667), [1, 2]), ((699, 900), [1, 2]),   # Upright phones: a triangle
                           ((667, 375), [3]), ((568, 320), [3]),         # Sideways phones: one row
                           ((700, 900), [3]), ((820, 1180), [3]), ((1440, 900), [3])]:
            self.assertEqual(self.story_rows(*size), rows, size)
        for size in [(820, 1180), (1440, 900)]:
            self.assertEqual(self.story_rows(*size, n=4), [4], size)
            self.assertEqual(self.story_rows(*size, n=5), [5], size)

    def test_three_story_cards_with_furigana_fit(self):
        self.page.evaluate("""() => {
          const cards = STORY_CARDS.filter(c => ["fire", "tree", "flower"].includes(c.id));
          STORY_CARDS.splice(0, STORY_CARDS.length, ...cards);
        }""")
        self.story_rows(320, 568)
        for width, height in [(320, 568), (667, 375), (812, 375)]:
            with self.subTest(width=width, height=height):
                self.page.set_viewport_size({"width": width, "height": height})
                self.assertEqual(self.page_size(), [width, height])

    def test_three_story_cards_make_a_triangle(self):
        self.page.select_option("#gameSelect", "story")
        self.page.click("#sDraw")
        top, left, right = [c.bounding_box() for c in self.page.locator("#sGrid .storyCard").all()]
        self.assertLess(top["y"] + top["height"], left["y"])
        self.assertEqual(left["y"], right["y"])
        self.assertAlmostEqual(top["x"] + top["width"] / 2, 160, delta=1)  # Centred on the 320px screen
        self.assertGreater(top["width"], 120)  # As large as the four-card layout
        self.page.click('#sCounts [data-n="4"]')
        self.page.click("#sDraw")
        self.assertAlmostEqual(self.page.locator("#sGrid .storyCard").first.bounding_box()["width"], top["width"], delta=1)

    def test_wrong_answers_do_not_score(self):
        self.page.select_option("#gameSelect", "leftright")
        self.page.evaluate("Math.random = () => 0")  # Flag in the right hand
        self.page.click("#lReset")
        self.page.click('[data-side="left"]')
        self.assertEqual(self.page.inner_text("#lCount"), "⭐ 0/1")
        self.assertEqual(self.page.inner_text("#lMark"), "❌")
        self.assertEqual(self.page.inner_text("#lEn"), "Right hand")
        self.assertIn("右手", self.page.inner_text("#lJp"))
        self.assertTrue(self.page.is_disabled('[data-side="left"]'))
        self.assertTrue(self.page.is_disabled('[data-side="right"]'))
        self.page.click("#lReset")
        self.assertEqual(self.page.inner_text("#lCount"), "⭐ 0/0")
        self.assertEqual(self.page.inner_text("#lMark"), "")
        self.assertEqual(self.page.inner_text("#lEn"), "")

        self.page.select_option("#gameSelect", "mirror")
        self.assertEqual(self.page.locator("#mMirror .fig").count(), 0)  # Hidden until answered
        clue = self.page.locator("#mFig .fig").get_attribute("aria-label").split("。", 1)[1]
        wrong = [b for b in self.page.locator("#mOptions .option").all()
                 if clue not in b.locator(".fig").get_attribute("aria-label")]
        self.assertEqual(len(wrong), 2)  # Exactly one of the three is the reflection
        wrong[0].click()
        self.assertEqual(self.page.inner_text("#mCount"), "⭐ 0/1")
        self.assertEqual(self.page.inner_text("#mMark"), "❌")
        self.assertEqual(self.page.locator("#mOptions .wrong").count(), 1)
        self.assertEqual(self.page.locator("#mOptions .right").count(), 1)
        self.assertEqual(self.page.locator("#mMirror .fig").get_attribute("aria-label"), "正面。" + clue)
        self.page.click("#mReset")
        self.assertEqual(self.page.inner_text("#mCount"), "⭐ 0/0")
        self.assertEqual(self.page.locator("#mMirror .fig").count(), 0)

    def test_drawn_figures_raise_the_right_side(self):
        # Which of the character's own limbs each pose raises, written out independently of the code.
        poses = {
            "flagR": ("R", ""), "flagL": ("L", ""), "handR": ("R", ""), "handL": ("L", ""),
            "hands": ("LR", ""), "legR": ("", "R"), "legL": ("", "L"),
            "sameR": ("R", "R"), "sameL": ("L", "L"), "crossR": ("R", "L"), "crossL": ("L", "R"),
        }
        # Reads back from the drawing which side of the screen each raised arm, leg and the flag is on.
        drawn = self.page.evaluate("""() => {
          const out = {};
          for (const pose of POSES) for (const back of [false, true]) {
            const el = figureEl(CHARACTERS[0], pose, back);
            el.style.cssText = 'position:fixed;left:0;top:0;width:200px;height:260px';
            document.body.append(el);
            const middle = el.getBoundingClientRect().left + 100;
            const side = part => { const r = part.getBoundingClientRect(); return r.left + r.width / 2 < middle ? 'left' : 'right'; };
            out[pose.id + (back ? ' back' : ' front')] = {
              arms: [...el.querySelectorAll('line[stroke-width="13"]')]
                .filter(a => +a.getAttribute('y2') < +a.getAttribute('y1')).map(side).sort(),
              legs: [...el.querySelectorAll('path[stroke="#546e7a"]')]
                .filter(l => l.getAttribute('d').split('L').length > 2).map(side).sort(),
              flag: [...el.querySelectorAll('path[fill="#e53935"]')].map(side),
              face: el.querySelectorAll('circle[fill="#3e2723"]').length > 0,
            };
            el.remove();
          }
          return out;
        }""")
        self.assertEqual(len(drawn), 22)
        for name, (arms, legs) in poses.items():
            for view in ("front", "back"):
                # Someone facing us has their right on our left; seen from behind it is on our right.
                screen = {"R": "left", "L": "right"} if view == "front" else {"R": "right", "L": "left"}
                figure = drawn[f"{name} {view}"]
                self.assertEqual(figure["arms"], sorted(screen[a] for a in arms), (name, view))
                self.assertEqual(figure["legs"], sorted(screen[l] for l in legs), (name, view))
                self.assertEqual(figure["flag"], [screen[arms]] if name.startswith("flag") else [], (name, view))
                self.assertEqual(figure["face"], view == "front", (name, view))

    # ---------- Layout ----------

    # Splits an element's text into the lines it is drawn on; "|" marks an allowed break point.
    LINES = """el => {
      const lines = []; let top = null, line = '';
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node; (node = walker.nextNode());) {
        if (node.parentElement.closest('rt')) continue;
        for (let i = 0; i < node.length; i++) {
          if (node.data[i] === '\u200b') { line += '|'; continue; }
          const range = document.createRange();
          range.setStart(node, i); range.setEnd(node, i + 1);
          const y = Math.round(range.getBoundingClientRect().top);
          if (top !== null && Math.abs(y - top) > 6) { lines.push(line); line = ''; }
          top = y; line += node.data[i];
        }
      }
      return [...lines, line];
    }"""

    def assert_natural_breaks(self, selector, allow_wrap=True):
        for element in self.page.locator(selector).all():
            lines = element.evaluate(self.LINES)
            if not allow_wrap:
                self.assertEqual(len(lines), 1, lines)
            for line in lines[:-1]:  # "・" between counted numbers is also a fine place to wrap
                self.assertRegex(line, r"[|・]$", lines)

    def test_japanese_never_breaks_inside_a_word(self):
        # The 320px viewport is the tightest case.
        for _ in range(200):
            self.page.click("#gDraw")
            if self.page.is_visible("#gHintBtn"):
                self.page.click("#gHintBtn")
            self.assert_natural_breaks("#gJp", allow_wrap=False)
            self.assert_natural_breaks("#gHintText")
        self.page.select_option("#gameSelect", "story")
        # Use complete decks first. Only the three-card layout crosses a shuffle.
        for n in (4, 5, 3):
            self.page.click(f'#sCounts [data-n="{n}"]')
            seen = set()
            for _ in range((200 + n - 1) // n):
                self.page.click("#sDraw")
                self.assert_natural_breaks("#sGrid .jp")
                seen.update(self.page.locator("#sGrid .en").all_text_contents())
            self.assertEqual(len(seen), 200, f"{n}-card layout")

    def test_furigana_sits_clear_of_the_kanji(self):
        self.page.select_option("#gameSelect", "leftright")
        self.page.click('[data-side="left"]')  # The answer is 右手 or 左手, with furigana
        png = self.page.locator("#lJp").screenshot(scale="css")
        rows = self.page.evaluate("""async bytes => {
          const image = await createImageBitmap(new Blob([new Uint8Array(bytes)], {type: "image/png"}));
          const {width, height} = image;
          const ctx = new OffscreenCanvas(width, height).getContext("2d");
          ctx.drawImage(image, 0, 0);
          const pixels = ctx.getImageData(0, 0, width, height).data;
          // Both text colors have a dark red channel against the white card.
          return Array.from({length: height}, (_, y) => {
            const row = pixels.subarray(y * width * 4, (y + 1) * width * 4);
            return row.some((v, i) => i % 4 === 0 && v < 220) ? "#" : ".";
          }).join("");
        }""", list(png))
        self.assertRegex(rows, r"#\.{2,}#")

    def play_every_game(self, check):
        """Calls check() after each state a player can reach in a few taps."""
        self.page.click("#gDraw")
        check("gesture")
        if self.page.is_visible("#gHintBtn"):
            self.page.click("#gHintBtn")
            check("gesture with hint")
        self.page.select_option("#gameSelect", "story")
        for n in (3, 4, 5):
            self.page.click(f'#sCounts [data-n="{n}"]')
            self.page.click("#sDraw")
            check(f"story {n}")
        self.page.select_option("#gameSelect", "leftright")
        self.page.click('[data-side="left"]')
        check("leftright")
        self.page.select_option("#gameSelect", "mirror")
        self.page.locator("#mOptions .option").first.click()
        check("mirror")

    def page_size(self):
        return self.page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]")

    def test_fits_a_phone_screen_without_scrolling(self):
        self.page.set_viewport_size({"width": 375, "height": 667})
        self.play_every_game(lambda game: self.assertEqual(self.page_size(), [375, 667], game))

    def test_never_scrolls_sideways_at_320px(self):
        self.play_every_game(lambda game: self.assertEqual(self.page_size()[0], 320, game))


if __name__ == "__main__":
    unittest.main()
