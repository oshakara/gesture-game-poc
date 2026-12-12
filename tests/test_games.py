"""Run from the repo root with python tests/test_games.py."""
import os
import re
import threading
import unittest
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright


PROJECT_PATH = "/gesture-game-poc/"


class StaticFiles(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        # Also simulate a GitHub Pages project hosted below the origin root.
        if path.startswith(PROJECT_PATH):
            path = "/" + path.removeprefix(PROJECT_PATH)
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
        cls.project_url = urljoin(cls.url, PROJECT_PATH)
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

    def test_button_labels_are_not_selectable(self):
        # Headless Chromium does not model native long-press selection.
        user_select = "(e) => getComputedStyle(e).userSelect"
        self.assertEqual(self.page.locator("#gDraw").evaluate(user_select), "none")
        self.assertNotEqual(self.page.locator("#gJp").evaluate(user_select), "none")
        self.page.select_option("#gameSelect", "leftright")
        self.assertEqual(self.page.locator("#gameSelect").input_value(), "leftright")
        self.assertEqual(self.page.locator("#lAnswers button span").first.evaluate(user_select), "none")

    def test_home_screen_manifest_and_icons_on_project_path(self):
        root = self.project_url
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

    def test_missing_quiz_portrait_keeps_its_description(self):
        # setUp blocks images to exercise the fallback without altering the deployed files.
        self.page.select_option("#gameSelect", "leftright")
        self.page.click("#lReset")
        self.page.wait_for_function(
            "document.querySelector('#lFig .fig svg:not([data-portrait-rig])') !== null"
        )
        self.assertEqual(self.page.locator("#lFig").get_by_role("img", name=re.compile("旗")).count(), 1)

    def test_quiz_portraits_follow_view_and_flip(self):
        self.page.route("**/images/people/portraits/**", lambda route: route.continue_())
        cues = self.page.evaluate("""() => {
          const sample = document.createElement('div');
          sample.id = 'portraitSamples';
          for (const back of [false, true]) {
            for (const pose of POSES.filter(p => p.base === 'flag')) {
              sample.append(figureEl(CHARACTERS[0], pose, back));
            }
          }
          document.body.append(sample);
          return [...sample.children].map(el => el.getAttribute('aria-label'));
        }""")
        self.assertEqual(cues, [
            "正面。画面の左側に旗があります。", "正面。画面の右側に旗があります。",
            "後ろ姿。画面の右側に旗があります。", "後ろ姿。画面の左側に旗があります。",
        ])
        self.page.wait_for_function(
            "document.querySelectorAll('#portraitSamples [data-portrait-rig]').length === 4"
        )
        sprites = self.page.locator("#portraitSamples .fig").evaluate_all("""els =>
          els.map(el => [
            new URL(el.querySelector('image').getAttribute('href'), document.baseURI).pathname.split('/').pop(),
            el.classList.contains('flip')
          ])
        """)
        self.assertEqual(sprites, [
            ["kid_m_ea.webp", False], ["kid_m_ea.webp", True],
            ["kid_m_ea_back.webp", False], ["kid_m_ea_back.webp", True],
        ])

    def test_every_quiz_portrait_decodes(self):
        self.page.route("**/images/people/portraits/**", lambda route: route.continue_())
        decoded = self.page.evaluate("""async () => {
          const subjects = CHARACTERS.flatMap(character => [
            character.id, character.id + '_back',
          ]);
          const results = await Promise.all(subjects.map(async name => {
            const img = new Image();
            img.src = `images/people/portraits/${name}.webp`;
            try {
              await img.decode();
              return [name, img.naturalWidth > 0 && img.naturalHeight > 0];
            } catch {
              return [name, false];
            }
          }));
          return results;
        }""")
        self.assertEqual(len({name for name, _ in decoded}), 48)
        self.assertEqual([name for name, loaded in decoded if not loaded], [])

    def mirror_answer(self, correct=True):
        clue = self.page.locator("#mFig .fig").get_attribute("aria-label").split("。", 1)[1]
        options = self.page.locator("#mOptions")
        label = "正面。" + clue
        if correct:
            return options.get_by_role("button", name=label)
        return next(btn for btn in options.locator("button").all()
                    if btn.locator(".fig").get_attribute("aria-label") != label)

    def test_quiz_rounds_load_portraits_without_failed_requests(self):
        self.page.unroute("**/images/**")
        images = []
        self.page.on("response", lambda res: images.append((res.url, res.status))
                     if "/images/" in res.url else None)
        self.page.reload()
        self.page.clock.install()
        for game, prefix, selector in [
            ("leftright", "l", "#lAnswers button"),
            ("mirror", "m", "#mOptions button"),
        ]:
            with self.subTest(game=game):
                self.page.select_option("#gameSelect", game)
                self.page.click(f"#{prefix}Reset")
                for _ in range(10):
                    self.page.locator(selector).first.click()
                    self.page.clock.run_for(1100)
                self.assertTrue(self.page.is_visible(f"#{prefix}Result"))
        portraits = [(url, status) for url, status in images if "/images/people/" in url]
        self.assertTrue(any("/portraits/" in url and status == 200 for url, status in portraits))
        self.assertTrue(all("/portraits/" in url for url, _ in portraits), portraits)
        self.assertEqual([(url, status) for url, status in images if status >= 400], [])

    def test_mirror_names_and_scoring(self):
        self.page.select_option("#gameSelect", "mirror")
        self.quick_advance()
        for i in range(10):
            prompt = self.page.locator("#mFig").get_by_role("img", name=re.compile("^後ろ姿。"))
            self.assertEqual(prompt.count(), 1)
            choices = self.page.locator("#mOptions")
            self.assertEqual(choices.get_by_role("button", name=re.compile("正面。")).count(), 3)
            # A reflection keeps the raised limbs on the same side of the screen.
            answer = self.mirror_answer()
            self.assertEqual(answer.count(), 1)
            answer.click()
            if i < 9:
                self.wait_for_next_question("#mMark")
        self.page.locator("#mResult").wait_for()
        self.assertEqual(self.page.inner_text("#mResultScore"), "10もん ちゅう 10もん せいかい！")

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

    def deal_story_hand(self, ids):
        """Make the next draw return these story cards in the specified order."""
        self.page.evaluate("""ids => {
          const hand = ids.map(id => STORY_CARDS.find(c => c.id === id));
          if (hand.some(card => !card)) throw new Error('Unknown story card');
          STORY_CARDS.splice(0, STORY_CARDS.length,
            ...STORY_CARDS.filter(c => !ids.includes(c.id)), ...hand.reverse());
          Math.random = () => 0.99999;
        }""", ids)

    def assert_story_pictures(self, cards, indexed_paths):
        for index, src in indexed_paths:
            picture = cards.nth(index).locator("img")
            picture.wait_for()
            self.assertEqual(picture.get_attribute("src"), src)
            self.assertTrue(picture.evaluate("(img) => img.naturalWidth > 0"))

    def test_story_loads_configured_art_and_keeps_emoji_if_missing(self):
        self.page.unroute("**/images/**")
        requested = []
        self.page.on("request", lambda req: requested.append(req.url))

        def serve_image(route):
            path = route.request.url.split("/images/", 1)[1]
            if path in {"story/apple.png", "turtle.png"}:
                route.fulfill(status=404, body="")
            else:
                route.continue_()

        self.page.route("**/images/**", serve_image)
        self.page.select_option("#gameSelect", "story")
        self.page.click('#sCounts [data-n="4"]')
        self.deal_story_hand(["icecream", "cat", "turtle", "apple"])
        with self.page.expect_response("**/images/turtle.png") as missing:
            self.page.click("#sDraw")
        self.assertEqual(missing.value.status, 404)
        cards = self.page.locator("#sGrid .storyCard")
        self.assertEqual(cards.locator(".en").all_text_contents(),
                         ["Ice cream", "Cat", "Turtle", "Apple"])
        self.assert_story_pictures(cards, [(0, "images/story/icecream.png"), (1, "images/cat.png")])

        # Turtle's reviewed image is unavailable, while Apple is not approved for reuse.
        self.assertEqual(cards.nth(2).locator(".art").inner_text(), "🐢")
        self.assertEqual(cards.nth(3).locator(".art").inner_text(), "🍎")
        self.assertTrue(any(url.endswith("/images/turtle.png") for url in requested))
        self.assertFalse(any(url.endswith(("/images/story/cat.png", "/images/story/turtle.png",
                                           "/images/icecream.png", "/images/apple.png"))
                             for url in requested))

    def test_story_uses_new_art_and_cross_id_cook_match(self):
        self.page.unroute("**/images/**")
        self.page.select_option("#gameSelect", "story")
        self.deal_story_hand(["icecream", "cook", "rocket"])
        self.page.click("#sDraw")
        cards = self.page.locator("#sGrid .storyCard")
        self.assertEqual(cards.locator(".en").all_text_contents(),
                         ["Ice cream", "Cook", "Rocket"])
        self.assert_story_pictures(cards, enumerate([
            "images/story/icecream.png", "images/chef.png", "images/story/rocket.png",
        ]))

    def test_all_story_cards_load_published_art(self):
        self.page.unroute("**/images/**")
        self.page.select_option("#gameSelect", "story")
        self.page.click('#sCounts [data-n="5"]')
        ids = self.page.evaluate("STORY_CARDS.map(card => card.id)")
        self.assertEqual(len(set(ids)), 200)
        self.page.evaluate("Math.random = () => 0.99999")
        cards = self.page.locator("#sGrid .storyCard")
        responses = []
        self.page.on("response", lambda response: responses.append((response.url, response.status))
                     if "/images/" in response.url and "/images/people/" not in response.url
                     else None)
        seen = {}
        for group_start in range(0, len(ids), 5):
            hand = list(reversed(ids))[group_start:group_start + 5]
            self.page.locator("#sDraw").evaluate("button => button.click()")
            pictures = cards.locator("img")
            pictures.nth(4).wait_for()
            actual = cards.evaluate_all("""cards => cards.map(card => {
              const img = card.querySelector('img');
              return img && img.naturalWidth > 0 ? img.getAttribute('src') : null;
            })""")
            self.assertTrue(all(actual), hand)
            seen.update(zip(hand, actual))
        self.assertEqual(len(seen), 200)
        self.assertEqual(len(set(seen.values())), 200)
        self.assertEqual([(url, code) for url, code in responses if code >= 400], [])
        self.assertCountEqual([url.split("/images/", 1)[1] for url, _ in responses],
                              [src.removeprefix("images/") for src in seen.values()])

    def test_dedicated_story_art_has_transparent_corners(self):
        self.page.unroute("**/images/**")
        off_limits = self.page.evaluate("""async () => {
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = 512;
          const ctx = canvas.getContext('2d', {willReadFrequently: true});
          const points = [[0, 0], [511, 0], [0, 511], [511, 511]];
          const bad = [];
          for (const {id} of STORY_CARDS.filter(card => !card.art)) {
            const image = new Image();
            image.src = 'images/story/' + id + '.png';
            await image.decode();
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
            if (points.some(([x, y]) => ctx.getImageData(x, y, 1, 1).data[3] > 0)) bad.push(id);
          }
          return bad;
        }""")
        self.assertEqual(off_limits, [])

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
        """Shortens the pause before the next question, which depends on whether the answer was correct."""
        self.page.evaluate("ms => { ADVANCE_MS.right = ADVANCE_MS.wrong = ms; }", ms)

    def wait_for_next_question(self, mark):
        self.page.wait_for_function("mark => document.querySelector(mark).textContent === ''", arg=mark)

    def test_next_question_comes_by_itself(self):
        self.assertEqual(self.page.evaluate("[ADVANCE_MS.right, ADVANCE_MS.wrong]"), [650, 1000])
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

    def test_ten_answer_round_and_restart(self):
        self.page.clock.install()
        self.page.evaluate("Math.random = () => 0")  # Flag in the right hand
        def flag_answer(correct):
            side = "right" if correct else "left"
            return self.page.locator(f'[data-side="{side}"]')

        for game, prefix, choose_answer in [
            ("leftright", "l", flag_answer), ("mirror", "m", self.mirror_answer)
        ]:
            with self.subTest(game=game):
                self.page.select_option("#gameSelect", game)
                self.page.click(f"#{prefix}Reset")
                for i in range(10):
                    answer = choose_answer(correct=i < 6)
                    answer.focus()
                    self.page.keyboard.press("Enter")
                    self.page.keyboard.press("Enter")  # Can't count a second press during feedback
                    self.assertEqual(self.page.inner_text(f"#{prefix}Count"), f"⭐ {min(i + 1, 6)}/{i + 1}")
                    self.assertTrue(self.page.is_hidden(f"#{prefix}Result"))
                    self.page.clock.fast_forward(1010)
                self.assertTrue(self.page.is_visible(f"#{prefix}Result"))
                self.assertEqual(self.page.inner_text(f"#{prefix}ResultScore"), "10もん ちゅう 6もん せいかい！")
                self.assertEqual(self.page.evaluate("document.activeElement.id"), prefix + "Result")
                self.page.clock.fast_forward(10000)
                self.assertEqual(self.page.inner_text(f"#{prefix}Reset"), "もういちど")
                self.assertTrue(self.page.is_visible(f"#{prefix}Result"))
                self.page.click(f"#{prefix}Reset")
                self.assertTrue(self.page.is_hidden(f"#{prefix}Result"))
                self.assertEqual(self.page.inner_text(f"#{prefix}Count"), "⭐ 0/0")
                self.assertEqual(self.page.inner_text(f"#{prefix}Mark"), "")

    def test_mirror_overlaps_and_choices_are_large_touch_targets(self):
        touch = self.browser.new_page(viewport={"width": 320, "height": 568},
                                      has_touch=True, is_mobile=True)
        self.addCleanup(touch.close)
        touch.goto(self.url)
        touch.add_style_tag(content="* { animation: none !important }")
        touch.select_option("#gameSelect", "mirror")
        mirror = touch.locator("#mMirror").bounding_box()
        person = touch.locator("#mFig").bounding_box()
        self.assertAlmostEqual(mirror["x"] + mirror["width"] * .5,
                               person["x"] + person["width"] * .5, delta=1)
        overlap = mirror["y"] + mirror["height"] - person["y"]
        self.assertGreater(overlap, person["height"] * .4)
        self.assertGreater(person["y"] + person["height"], mirror["y"] + mirror["height"])
        options = touch.locator("#mOptions button").all()
        for button in options:
            box = button.bounding_box()
            self.assertGreaterEqual(box["width"], 90)
            self.assertGreaterEqual(box["height"], 104)
            self.assertLessEqual(box["y"] + box["height"], 568)
        options[1].tap()
        self.assertIn(touch.inner_text("#mMark"), ("⭕", "❌"))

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
            // Inspect the procedural fallback directly, without waiting for a failed request.
            el.innerHTML = figureSvg(CHARACTERS[0], pose.base, back);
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
