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
        self.page.goto(self.url + "#gesture")
        self.page.add_style_tag(content="* { animation: none !important }")

    def test_button_labels_are_not_selectable(self):
        # Headless Chromium does not model native long-press selection.
        user_select = "(e) => getComputedStyle(e).userSelect"
        self.assertEqual(self.page.locator("#gDraw").evaluate(user_select), "none")
        self.assertNotEqual(self.page.locator("#gJp").evaluate(user_select), "none")
        self.open_game("leftright")
        self.assertTrue(self.page.is_visible("#game-leftright"))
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
        self.assertTrue(self.page.is_visible("#gamePicker"))
        self.open_game("gesture")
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
        self.open_game("story")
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
        self.open_game("leftright")
        self.quick_advance()
        # Force the hand and viewing direction independently for each question.
        questions = [(0, 0, "後ろ姿。画面の右"), (0, 1, "正面。画面の左"),
                     (1, 0, "後ろ姿。画面の左"), (1, 1, "正面。画面の右")]
        self.page.evaluate("""values => {
          const shuffle = shuffled;
          shuffled = items => items === CHARACTERS ? items.slice() : shuffle(items);
          Math.random = () => values.length ? values.shift() * 0.75 : 0;
        }""", [value for hand, view, _ in questions for value in (hand, view)])
        self.page.click("#lStart")
        for hand, view, clue in questions:
            label = clue + "側に旗があります。"
            prompt = self.page.locator("#lFig").get_by_role("img", name=label, exact=True)
            self.assertEqual(prompt.count(), 1)
            self.page.click('[data-side="left"]' if hand else '[data-side="right"]')
            self.wait_for_next_question("#lMark")
        self.assertEqual(self.page.inner_text("#lCount"), "4 / 4")

    def test_font_subsets_cover_every_character_in_the_app(self):
        # A character the subset lacks is drawn by a system font, exactly as
        # it is when the family does not exist at all. Needs no font tooling,
        # unlike tools/subset_fonts.py --check.
        count, missing = self.page.evaluate("""async () => {
          const sources = ['index.html', ...Array.from(document.querySelectorAll('script[src]'), s => s.getAttribute('src'))];
          let text = (await Promise.all(sources.map(async url => (await fetch(url)).text()))).join('\\n');
          text = text.replace(/^\\s*\\/\\/.*$/gm, '').replace(/<!--[^]*?-->/g, '');
          text = text.replace(/\\\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
          const characters = [...new Set(text)].filter(c => c.codePointAt(0) > 0x20);
          const context = Object.assign(document.createElement('canvas'), { width: 96, height: 96 })
            .getContext('2d', { willReadFrequently: true });
          const draw = (character, font) => {
            context.clearRect(0, 0, 96, 96);
            context.font = font;
            context.fillText(character, 8, 72);
            return context.getImageData(0, 0, 96, 96).data.join();
          };
          const missing = [];
          for (const weight of [400, 700]) {
            const font = `${weight} 64px "BIZ UDPGothic"`;
            await document.fonts.load(font);
            const blank = draw('', font);
            for (const character of characters) {
              const drawn = draw(character, font);
              if (drawn !== blank && drawn === draw(character, `${weight} 64px "No such font"`)) {
                missing.push(`${weight} ${character}`);
              }
            }
          }
          return [characters.length, missing];
        }""")
        self.assertGreater(count, 200)
        self.assertEqual(missing, [], "regenerate the subsets; see fonts/README.md")

    def test_all_modes_keep_distinct_flat_colors_and_load_japanese_fonts(self):
        self.page.goto(self.project_url)
        self.open_game("gesture")
        self.page.evaluate("document.fonts.ready")
        fonts = self.page.evaluate("""() => Array.from(document.fonts)
            .filter(f => f.status === 'loaded')
            .map(f => [f.family, f.weight])""")
        for face in [["BIZ UDPGothic", "400"], ["BIZ UDPGothic", "700"]]:
            self.assertIn(face, fonts)
        for name in ["biz-udp-400", "biz-udp-700"]:
            file = self.page.request.get(urljoin(self.project_url, f"fonts/{name}.woff2"))
            self.assertTrue(file.ok)
            self.assertEqual(file.body()[:4], b"wOF2")

        backgrounds = {}
        for game in ["gesture", "story", "leftright", "mirror"]:
            self.open_game(game)
            backgrounds[game] = self.page.evaluate("getComputedStyle(document.body).backgroundColor")
            self.assertEqual(self.page.evaluate("getComputedStyle(document.body).backgroundImage"), "none")
            self.assertEqual(self.page.evaluate("document.body.dataset.game"), game)
            self.assertEqual(self.page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"), [320, 568])
            for control in self.page.locator(f"#game-{game} button:visible").all():
                self.assertGreaterEqual(control.bounding_box()["height"], 44)
        self.assertEqual(len(set(backgrounds.values())), 4)
        self.open_game("story")
        backs = self.page.locator("#sGrid .storyCard.back")
        self.assertEqual(backs.count(), 3)
        for card in backs.all():
            self.assertEqual(card.evaluate("c=>getComputedStyle(c).backgroundColor"), "rgb(255, 254, 250)")
        self.page.get_by_role("button", name="4まい").click()
        self.assertEqual(self.page.get_by_role("button", name="4まい").get_attribute("aria-pressed"), "true")
        self.assertEqual(self.page.get_by_role("button", name="3まい").get_attribute("aria-pressed"), "false")

    def test_every_mode_waits_for_start_and_illustrations_are_examples(self):
        self.page.unroute("**/images/**")
        self.page.add_init_script("""
          window.randomCalls = 0;
          const nativeRandom = Math.random;
          Math.random = () => { window.randomCalls++; return nativeRandom(); };
        """)
        self.page.reload()
        cases = [
            ("gesture", "#gDraw", "#gIntro", "#gCount", "#gReset"),
            ("story", "#sDraw", "#sIntro", "#sGrid .storyCard:not(.back)", "#sReset"),
            ("leftright", "#lStart", "#lIntro", "#lCount", "#lAnswers"),
            ("mirror", "#mStart", "#mIntro", "#mCount", "#mOptions"),
        ]
        for game, start, intro, *hidden in cases:
            self.open_game(game)
            self.assertTrue(self.page.is_visible(intro), game)
            self.assertEqual(self.page.inner_text(start), "はじめる")
            self.assertTrue(self.page.is_visible(start), game)
            self.assertTrue(all(self.page.is_hidden(selector) for selector in hidden), game)
        self.assertEqual(self.page.evaluate("randomCalls"), 0)
        self.open_game("gesture")
        self.assertEqual(self.page.locator("#gImg").get_attribute("src"), "images/jump.png")
        self.page.click("#gDraw")
        self.assertEqual(self.page.inner_text("#gCount"), "1/200")
        self.open_game("story")
        covers = self.page.locator("#sGrid img").evaluate_all("els=>els.map(i=>i.getAttribute('src'))")
        self.assertEqual(covers, [f"images/story/{id}.png" for id in ["tiger", "apple", "rocket"]])
        self.page.click("#sDraw")
        self.assertFalse(self.page.is_visible("#sIntro"))
        self.assertEqual(self.page.locator("#sGrid .storyCard:not(.back)").count(), 3)
        for mode, prefix, buttons in [("leftright", "l", "#lAnswers button"), ("mirror", "m", "#mOptions button")]:
            self.open_game(mode)
            self.page.locator(f"#{prefix}Start").press("Enter")
            self.assertTrue(self.page.is_hidden(f"#{prefix}Intro"))
            self.assertEqual(self.page.inner_text(f"#{prefix}Count"), "0 / 0")
            answer = self.page.locator(buttons).first
            self.assertTrue(answer.is_visible())
            self.assertTrue(answer.evaluate("el=>document.activeElement===el"))

    def test_midgame_reset_waits_for_start_in_every_game(self):
        self.page.clock.install()
        self.page.evaluate("""() => {
            window.randomCalls = 0;
            const nativeRandom = Math.random;
            Math.random = () => { window.randomCalls++; return nativeRandom(); };
        }""")
        cases = [
            ("gesture", "g", "Draw", None, ("#gCount", "#gBadge")),
            ("story", "s", "Draw", None, ("#sGrid .storyCard:not(.back)",)),
            ("leftright", "l", "Start", "#lAnswers button", ("#lCount", "#lAnswers", "#lFig", "#lResult")),
            ("mirror", "m", "Start", "#mOptions button", ("#mCount", "#mOptions", "#mScene", "#mResult")),
        ]
        for game, prefix, action, answer, hidden in cases:
            with self.subTest(game=game):
                self.open_game(game)
                start = self.page.locator(f"#{prefix}{action}")
                start.click()
                if answer:
                    self.page.locator(answer).first.click()
                calls = self.page.evaluate("randomCalls")
                self.page.locator(f"#{prefix}Reset").press("Enter")
                self.page.clock.fast_forward(2000)  # Past any scheduled next question
                self.assertEqual(self.page.evaluate("randomCalls"), calls)
                self.assertTrue(self.page.is_visible(f"#{prefix}Intro"))
                self.assertTrue(self.page.is_hidden(f"#{prefix}Reset"))
                self.assertEqual(start.inner_text(), "はじめる")
                self.assertTrue(start.evaluate("el => el === document.activeElement"))
                self.assertTrue(all(self.page.is_hidden(selector) for selector in hidden))
                if answer:
                    self.assertEqual(self.page.inner_text(f"#{prefix}Status"), "")
                start.press("Enter")
                self.assertTrue(self.page.is_hidden(f"#{prefix}Intro"))
                if answer:
                    self.assertEqual(self.page.inner_text(f"#{prefix}Count"), "0 / 0")
                    self.assertTrue(self.page.locator(answer).first.is_visible())

    def test_start_button_contrast_with_label_page_and_card(self):
        self.page.goto(self.project_url)
        for game in ("gesture", "story", "leftright", "mirror"):
            self.open_game(game)
            button = self.page.get_by_role("button", name="はじめる", exact=True)
            ratios = button.evaluate("""button => {
              const lum = color => {
                const channels = color.match(/[\\d.]+/g).slice(0,3).map(v => +v/255);
                return channels.reduce((a, x, i) => a + [.2126,.7152,.0722][i] *
                       (x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4), 0);
              };
              const ratio = (a,b) => (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
              const style = getComputedStyle(button), fill = lum(style.backgroundColor);
              const page = lum(getComputedStyle(document.body).backgroundColor);
              return [ratio(fill,lum(style.color)), ratio(fill,page)];
            }""")
            self.assertGreaterEqual(ratios[0], 4.5, game)
            self.assertGreaterEqual(ratios[1], 3, game)

    def test_quizzes_share_flat_theme_with_drawn_star_and_numeric_score(self):
        for mode, prefix in (("leftright", "l"), ("mirror", "m")):
            self.open_game(mode)
            self.page.click(f"#{prefix}Start")
            self.assertEqual(self.page.inner_text(f"#{prefix}Count"), "0 / 0")
            style = self.page.evaluate("""prefix => {
              const count = document.getElementById(prefix + 'Count');
              const card = document.getElementById(prefix + 'Card');
              return [
                document.body.hasAttribute('data-quiz-ui'),
                getComputedStyle(document.body).backgroundImage,
                getComputedStyle(card).boxShadow,
                getComputedStyle(count, '::before').backgroundImage.includes('data:image/svg+xml'),
              ];
            }""", prefix)
            self.assertEqual(style, [True, "none", "none", True])
            self.assertEqual(self.page.evaluate("document.documentElement.scrollWidth"), 320)
        self.open_game("story")
        self.assertFalse(self.page.evaluate("document.body.hasAttribute('data-quiz-ui')"))

    def test_final_score_stars_for_hand_and_mirror(self):
        self.page.clock.install(time=0)
        self.page.clock.pause_at(100)
        for mode, prefix in (("leftright", "l"), ("mirror", "m")):
            for points in (0, 6, 10):
                with self.subTest(mode=mode, points=points):
                    self.page.set_viewport_size({"width": 320, "height": 480})
                    self.open_game(mode)
                    if prefix == "l":
                        self.page.evaluate("Math.random = () => 0")
                    self.page.locator(f"#{prefix}Start").click()
                    row = self.page.locator(f"#{prefix}ResultStars")
                    for i in range(10):
                        self.assertTrue(row.is_hidden())
                        answer = (self.mirror_answer(correct=i < points) if prefix == "m" else
                                  self.page.locator('[data-side="right"]' if i < points else '[data-side="left"]'))
                        answer.click()
                        self.assertTrue(row.is_hidden())
                        self.page.clock.fast_forward(1100)
                    self.assertTrue(row.is_visible())
                    self.assertEqual(row.get_attribute("aria-hidden"), "true")
                    self.assertEqual(row.locator("svg").count(), 10)
                    self.assertEqual(row.locator("svg.earned").count(), points)
                    result = self.page.locator(f"#{prefix}Result")
                    self.assertEqual(result.get_attribute("aria-describedby"), f"{prefix}ResultScore")
                    self.assertEqual(self.page.locator(f"#{prefix}ResultScore").inner_text(),
                                     f"10もん ちゅう {points}もん せいかい！")
                    boxes = [star.bounding_box() for star in row.locator("svg").all()]
                    self.assertEqual(len({b["y"] for b in boxes}), 1)
                    self.assertGreaterEqual(boxes[0]["x"], 0)
                    self.assertLessEqual(boxes[-1]["x"] + boxes[-1]["width"], 320)
                    self.assertLessEqual(boxes[-1]["y"] + boxes[-1]["height"], 480)
                    self.assertEqual(self.page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"),
                                     [320, 480])
                    proof = os.getenv("STARS_SCREENSHOT_DIR")
                    if proof:
                        self.page.screenshot(path=os.path.join(proof, f"{mode}-{points}-320x480.png"))
                    self.page.locator(f"#{prefix}Reset").click()
                    self.assertTrue(row.is_hidden())
                    self.page.locator(f"#{prefix}Reset").click()

    def test_left_right_body_centers_and_feedback_stays_below(self):
        self.page.route("**/images/people/full/**", lambda route: route.continue_())
        self.open_game("leftright")
        self.page.click("#lStart")
        for width, height in [(320, 480), (320, 568), (320, 844), (390, 844), (768, 1024)]:
            with self.subTest(width=width, height=height):
                self.page.set_viewport_size({"width": width, "height": height})
                checks = self.page.evaluate("""async () => {
                  const target = document.querySelector('#lFig');
                  const card = document.querySelector('#lCard').getBoundingClientRect();
                  const cardX = (card.left + card.right) / 2;
                  const results = [];
                  for (const character of CHARACTERS) {
                    for (const back of [false, true]) {
                      for (const pose of POSES.filter(p => p.base === 'flag')) {
                        const node = flagFigureEl(character, pose, back);
                        target.replaceChildren(node);
                        const image = node.querySelector('img');
                        await image.decode();
                        const box = image.getBoundingClientRect();
                        const c = document.createElement('canvas');
                        c.width = image.naturalWidth;
                        c.height = image.naturalHeight;
                        const ctx = c.getContext('2d', {willReadFrequently:true});
                        ctx.drawImage(image,0,0);
                        const bytes = ctx.getImageData(0,0,c.width,c.height).data;
                        let l=c.width, r=0, t=c.height, b=0;
                        for(let q=3;q<bytes.length;q+=4) {
                          if(bytes[q]<112) continue;
                          const p=(q-3)/4, x=p%c.width, y=Math.floor(p/c.width);
                          l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1);
                        }
                        if(pose.flip) [l,r]=[c.width-r,c.width-l];
                        const [axis] = FIGURE_ANCHORS[figureKey(character,pose,back)];
                        const scale = box.height / c.height;
                        const bodyX = box.left + (pose.flip ? c.width-axis : axis)*scale;
                        results.push({child:character.id.startsWith('kid_'), axis:bodyX-cardX,
                          edges:Math.min(box.left+l*scale-card.left, card.right-box.left-r*scale,
                                         box.top+t*scale-card.top,card.bottom-box.top-b*scale),
                          ground:box.top+b*scale, height:(b-t)*scale});
                      }
                    }
                  }
                  return results;
                }""")
                self.assertEqual(len(checks), 10 * 4)
                self.assertLess(max(abs(row["axis"]) for row in checks), 1)
                self.assertGreaterEqual(min(row["edges"] for row in checks), 14)
                self.assertLess(max(row["ground"] for row in checks) - min(row["ground"] for row in checks), 1)
                self.assertLess(max(row["height"] for row in checks if row["child"]),
                                min(row["height"] for row in checks if not row["child"]))
                self.assertEqual(self.page.evaluate("document.documentElement.scrollWidth"), width)
        self.page.set_viewport_size({"width": 320, "height": 568})
        self.page.click("#lReset")
        self.page.click("#lStart")
        self.page.locator("#lFig img").evaluate("img => img.decode()")
        before = self.page.locator("#lFig").bounding_box()
        self.page.evaluate("document.querySelector('#lAnswers button').click()")
        self.assertNotEqual(self.page.inner_text("#lEn"), "")
        after = self.page.locator("#lFig").bounding_box()
        self.assertEqual(before, after)
        art_bottom = self.page.locator("#lFig img").evaluate("""async img => {
          await img.decode();
          const c = document.createElement('canvas');
          c.width = img.naturalWidth;
          c.height = img.naturalHeight;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const data = ctx.getImageData(0, 0, c.width, c.height).data;
          for (let y = c.height - 1; y >= 0; y--) {
            for (let x = 0; x < c.width; x++) {
              if (data[(y * c.width + x) * 4 + 3] < 32) continue;
              const r = img.getBoundingClientRect();
              return r.top + (y + 1) * r.height / c.height;
            }
          }
          throw new Error('Missing visible sprite');
        }""")
        answer = self.page.locator("#lFeedback").bounding_box()
        self.assertGreaterEqual(answer["y"] - art_bottom, 13)
        self.assertEqual(self.page.evaluate("document.documentElement.scrollWidth"), 320)

    def test_missing_quiz_portrait_keeps_its_description(self):
        # setUp blocks images to exercise the fallback without altering the deployed files.
        self.open_game("leftright")
        self.page.click("#lStart")
        self.page.wait_for_function(
            "document.querySelector('#lFig .fig .figFallback') !== null"
        )
        self.assertEqual(self.page.locator("#lFig").get_by_role("img", name=re.compile("旗")).count(), 1)

    def test_quiz_portraits_follow_view_and_flip(self):
        self.page.route("**/images/people/full/**", lambda route: route.continue_())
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
            "[...document.querySelectorAll('#portraitSamples img')].filter(i => i.naturalWidth > 0).length === 4"
        )
        sprites = self.page.locator("#portraitSamples .fig").evaluate_all("""els =>
          els.map(el => [
            new URL(el.querySelector('img').src).pathname.split('/').pop(),
            el.classList.contains('flip')
          ])
        """)
        self.assertEqual(sprites, [
            ["kid_m_ea_flag.png", False], ["kid_m_ea_flag.png", True],
            ["kid_m_ea_flag_back.png", False], ["kid_m_ea_flag_back.png", True],
        ])

    def test_all_roster_poses_decode(self):
        self.page.route("**/images/people/full/**", lambda route: route.continue_())
        decoded = self.page.evaluate("""async () => {
          const files = CHARACTERS.flatMap(ch => Object.keys(POSE_BASES).flatMap(base =>
            [false, true].flatMap(back => {
              const pose = POSES.find(pose => pose.base === base);
              const legacy = 'images/people/full/' + figureKey(ch, pose, back) + '.png';
              return [legacy, figureArtPath(ch, pose, back)];
            })));
          return Promise.all([...new Set(files)].map(async path => {
            const img = new Image();
            img.src = path;
            await img.decode();
            return [path.split('/').pop(), img.naturalWidth, img.naturalHeight];
          }));
        }""")
        extra = {f"adult_f_af_{pose}-eye-v2.png" for pose in
                 ("cross", "flag", "hand", "hands", "leg", "same")}
        names = {name for name, _, _ in decoded}
        self.assertEqual(names, set(os.listdir("images/people/full")))
        self.assertEqual({name for name in names if "-eye-v2" in name}, extra)
        self.assertEqual(len(decoded), len(self.page.evaluate("CHARACTERS")) * 12 + len(extra))
        self.assertTrue(all((w, h) == (400, 520) for _, w, h in decoded))

    def test_adult_f_af_uses_versioned_fronts_only_in_both_quizzes(self):
        self.page.unroute("**/images/**")
        self.page.goto(self.project_url + "#leftright")
        self.page.evaluate("""() => {
          CHARACTERS.splice(0, CHARACTERS.length, CHARACTERS.find(c => c.id === 'adult_f_af'));
          Math.random = () => .75; // Deterministically present the versioned front in flag.
        }""")
        self.page.locator("#lStart").click()
        flag = self.page.locator("#lFig img")
        self.assertRegex(flag.get_attribute("src"),
                         r"adult_f_af_flag-eye-v2\.png$")
        self.assertTrue(flag.evaluate("async img => { await img.decode(); return img.naturalWidth === 400; }"))
        self.open_game("mirror")
        self.page.locator("#mStart").click()
        portraits = self.page.locator("#mFig img, #mOptions img")
        self.assertEqual(portraits.count(), 5)
        names = portraits.evaluate_all("""async imgs => Promise.all(imgs.map(async img => {
          await img.decode();
          return [img.getAttribute('src').split('/').pop(), img.naturalWidth];
        }))""")
        self.assertTrue(any(name.endswith("-eye-v2.png") for name, _ in names))
        self.assertTrue(any(name.endswith("_back.png") for name, _ in names))
        for name, width in names:
            self.assertRegex(name, r"adult_f_af_(?:cross|flag|hand|hands|leg|same)(?:-eye-v2|_back)\.png$")
            self.assertEqual(width, 400)

    def mirror_label(self):
        facing, clue = self.page.locator("#mFig .fig").get_attribute("aria-label").split("。", 1)
        return ("正面。" if facing == "後ろ姿" else "後ろ姿。") + clue

    def mirror_answer(self, correct=True):
        label = self.mirror_label()
        options = self.page.locator("#mOptions")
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
                self.open_game(game)
                self.page.click(f"#{prefix}Start")
                for _ in range(10):
                    self.page.locator(selector).first.click()
                    self.page.clock.run_for(1100)
                self.assertTrue(self.page.is_visible(f"#{prefix}Result"))
        portraits = [(url, status) for url, status in images if "/images/people/" in url]
        self.assertTrue(any("/full/" in url and status == 200 for url, status in portraits))
        self.assertTrue(all("/full/" in url for url, _ in portraits), portraits)
        self.assertEqual([(url, status) for url, status in images if status >= 400], [])

    def test_new_normal_roster_figures_load_in_both_quizzes(self):
        self.page.unroute("**/images/**")
        for figure in ("kid_f_sa", "elder_f_sa", "adult_m_eu", "kid_m_af"):
            for game, prefix, selector, expected in (
                ("leftright", "l", "#lFig img", 1),
                ("mirror", "m", "#mFig img, #mOptions img", 5),
            ):
                with self.subTest(figure=figure, game=game):
                    self.page.goto(f"{self.url}?figure={figure}&game={game}#{game}")
                    self.page.evaluate("""id => {
                        const figure = CHARACTERS.find(ch => ch.id === id);
                        if (!figure) throw new Error("Missing roster figure: " + id);
                        CHARACTERS.splice(0, CHARACTERS.length, figure);
                    }""", figure)
                    self.page.locator(f"#{prefix}Start").click()
                    images = self.page.locator(selector)
                    self.assertEqual(images.count(), expected)
                    for image in images.all():
                        self.assertIn("/" + figure + "_", image.get_attribute("src"))
                        self.assertEqual(image.evaluate("async img => { await img.decode(); return img.naturalWidth; }"), 400)

    def test_fresh_normal_round_shows_ten_distinct_figures(self):
        self.page.unroute("**/images/**")
        expected = {
            "kid_m_ea", "kid_f_ea", "elder_m_ea", "kid_f_sa", "elder_f_sa",
            "adult_f_af", "adult_m_af", "kid_m_af", "elder_f_eu", "adult_m_eu",
        }
        for game, prefix, selector in (
            ("leftright", "l", "#lAnswers button"), ("mirror", "m", "#mOptions button"),
        ):
            with self.subTest(game=game):
                self.page.goto(f"{self.url}?round={game}#{game}")
                self.page.clock.install()
                self.page.locator(f"#{prefix}Start").click()
                shown = set()
                for _ in range(10):
                    portrait = self.page.locator(f"#{prefix}Fig img")
                    name = portrait.get_attribute("src").rsplit("/", 1)[-1]
                    shown.add("_".join(name.split("_")[:3]))
                    self.page.locator(selector).first.click()
                    self.page.clock.run_for(1100)
                self.assertTrue(self.page.is_visible(f"#{prefix}Result"))
                self.assertEqual(shown, expected)

    def test_mirror_choices_compare_two_facings_and_two_gestures_with_one_answer(self):
        cases = self.page.evaluate("""CHARACTERS.flatMap(ch => POSES.flatMap(pose => [false,true].map(back => {
            const handSides=pose.symmetric?[false,true]:[false];
            return handSides.map(onRight => {
              const {choices,answer}=mirrorChoices(pose,back,onRight);
              const view=describeFigure(pose,back), gesture=view.split('。')[1], face=key=>key.split('。')[0];
              const labels=choices.map(p=>describeFigure(p.pose,p.back));
              return {id:ch.id,pose:pose.id,back,answer:mirrorChoiceKey(answer),
                      keys:choices.map(mirrorChoiceKey), labels, gesture, face:face(view),
                      answerGesture:describeFigure(answer.pose,answer.back).split('。')[1],
                      art:choices.map(p=>mirrorOptionFigure(ch,p).querySelector('img').getAttribute('src')),
                      answerFlip:answer.pose.flip, promptFlip:pose.flip, onRight};
            });
        })))""")
        self.assertEqual(len(cases), 10 * 11 * 2)
        for variants in cases:
            for case in variants:
                self.assertEqual(len(set(case["keys"])), 4, case)
                self.assertEqual(len(set(case["labels"])), 4, case)
                self.assertEqual(case["keys"].count(case["answer"]), 1, case)
                self.assertNotEqual(case["answerFlip"], case["promptFlip"], case)
                self.assertEqual(case["answerGesture"], case["gesture"], case)
                by_facing = {facing: sorted(label.split("。", 1)[1] for label in case["labels"]
                                            if label.startswith(facing + "。"))
                             for facing in ("正面", "後ろ姿")}
                self.assertEqual(by_facing["正面"], by_facing["後ろ姿"], case)
                self.assertEqual(len(by_facing["正面"]), 2, case)
                self.assertEqual(sum(case["gesture"] in label for label in case["labels"]), 2, case)
                self.assertEqual(case["art"][0].endswith("_back.png"), not case["back"], case)
                self.assertEqual(case["art"][1].endswith("_back.png"), case["back"], case)
                if case["pose"] == "hands":
                    self.assertTrue(any(("画面の右" if case["onRight"] else "画面の左") in label
                                        for label in case["labels"]), case)

    def test_mirror_option_optical_corrections_preserve_feet_and_facing(self):
        # The independently measured front drawings include oversize faces (up
        # to ~11%). Keep small optical corrections local to the choice tiles.
        stats = self.page.evaluate("""() => {
            const ch=CHARACTERS.find(c=>c.id==='elder_m_ea');
            const pose=POSES.find(p=>p.id==='flagL');
            const option=mirrorOptionFigure(ch,{pose,back:false});
            const rear=mirrorOptionFigure(ch,{pose,back:true});
            const upper=anchoredMirrorFigure(ch,pose,false);
            const baseline=FIGURE_ANCHORS[figureKey(ch,pose,false)][2]-520;
            return {option:+option.style.getPropertyValue('--sprite-height'),
              upper:+upper.style.getPropertyValue('--sprite-height'),
              rear:+rear.style.getPropertyValue('--sprite-height'),
              sole:(+option.style.getPropertyValue('--sprite-bottom'))/.94,
              baseline, mirrored:option.classList.contains('flip')};
        }""")
        self.assertAlmostEqual(stats["option"] / stats["upper"], .94)
        self.assertAlmostEqual(stats["rear"], stats["option"])
        self.assertAlmostEqual(stats["sole"], stats["baseline"])
        self.assertTrue(stats["mirrored"])

    def test_mirror_names_and_scoring(self):
        self.open_game("mirror")
        self.page.click("#mStart")
        self.page.clock.install()
        prompt_views, slots = [], []
        for i in range(10):
            prompt = self.page.locator("#mFig").get_by_role("img", name=re.compile("^(後ろ姿|正面)。"))
            prompt_views.append(prompt.get_attribute("aria-label").split("。")[0])
            choices = self.page.locator("#mOptions")
            for view in ("正面", "後ろ姿"):
                self.assertEqual(choices.get_by_role("button", name=re.compile(view + "。")).count(), 2)
            answer = self.mirror_answer()
            self.assertEqual(answer.count(), 1)
            keys = choices.locator("button").evaluate_all("buttons=>buttons.map(b=>b.dataset.choice)")
            self.assertEqual(len(set(keys)), 4)
            slots.append(keys.index(answer.get_attribute("data-choice")))
            if i < 3:
                # Neither the correct view alone nor the correct gesture alone scores.
                view, gesture = self.mirror_label().split("。", 1)
                def shares_one_clue(btn):
                    facing, action = btn.locator(".fig").get_attribute("aria-label").split("。", 1)
                    return (facing == view and action != gesture) if i == 0 else (
                        facing != view and action == gesture if i == 1 else
                        facing != view and action != gesture)
                pick = next(btn for btn in choices.locator("button").all() if shares_one_clue(btn))
            else:
                pick = answer
            pick.click()
            self.assertEqual(self.page.inner_text("#mMark"), "おしい" if i < 3 else "せいかい")
            self.assertEqual(choices.locator(".right").get_attribute("data-choice"), answer.get_attribute("data-choice"))
            self.assertEqual(self.page.locator("#mMirror .fig").get_attribute("aria-label"), self.mirror_label())
            self.page.clock.fast_forward(1100)
        self.assertEqual(sorted(prompt_views.count(view) for view in set(prompt_views)), [5,5])
        self.assertEqual(sorted(slots.count(slot) for slot in range(4)), [2,2,3,3])
        self.page.locator("#mResult").wait_for()
        self.assertEqual(self.page.inner_text("#mResultScore"), "10もん ちゅう 7もん せいかい！")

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
                                       " cat: c.cat}))")
            self.assertEqual(len(cards), total, name)
            for field in ("id", "en", "jp"):
                values = [c[field] for c in cards]
                self.assertTrue(all(values), (name, field))
                self.assertEqual(len(set(values)), total, (name, field))
            if name == "CARDS":  # Gesture cards ship with art.
                missing = [c["id"] for c in cards if not os.path.exists(f"images/{c['id']}.png")]
                self.assertEqual(missing, [])
            else:
                self.assertFalse(self.page.evaluate("STORY_CARDS.some(c => 'emoji' in c)"))
        roster = self.page.evaluate("CHARACTERS.map(c => c.id)")
        self.assertTrue(roster)
        self.assertEqual(len(set(roster)), len(roster))

    # ---------- Game picker ----------

    def visible_games(self):
        return self.page.evaluate("[...document.querySelectorAll('.game')].filter(g => !g.hidden).map(g => g.id)")

    def open_game(self, game):
        if self.page.is_visible(f"#game-{game}"):
            return
        if self.page.is_visible("#gameHome"):
            self.page.locator("#gameHome").click()
        self.page.locator(f'.gameTile[href="#{game}"]').click()
        self.page.locator(f"#game-{game}").wait_for(state="visible")

    def test_picker_shows_named_games_and_supports_direct_links(self):
        self.page.goto(self.url)
        self.assertEqual(self.visible_games(), [])
        tiles = self.page.locator(".gameTile")
        self.assertEqual([x.inner_text() for x in tiles.all()],
                         ["ジェスチャー", "おはなしづくり", "みぎ？ ひだり？", "かがみゲーム",
                          "きせつカード", "はっぴょうゲーム", "おはなしならべ", "おはなしを よむ", "はんたいことば"])
        self.assertTrue(self.page.is_hidden("#gameHome"))
        for game in ["story", "leftright", "mirror", "gesture", "season", "presentation", "story-order", "opposites"]:
            self.open_game(game)
            self.assertEqual(self.visible_games(), ["game-" + game])
            self.assertEqual(self.page.url, self.url + "#" + game)
            self.assertTrue(self.page.is_hidden("#gamePicker"))
            self.assertTrue(self.page.is_visible("#gameHome"))
            self.assertTrue(self.page.get_by_role("button", name="はじめる").is_visible())

        for game in ("gesture", "story", "leftright", "mirror", "season", "presentation", "story-order", "story-reader", "opposites"):
            self.page.goto(self.url + "#" + game)
            self.page.locator(f"#game-{game}").wait_for(state="visible")
            self.assertEqual(self.visible_games(), ["game-" + game])
        self.page.goto(self.url + "#unknown")
        self.page.locator("#gamePicker").wait_for(state="visible")
        self.assertEqual(self.page.url, self.url + "#unknown")
        self.assertEqual(self.visible_games(), [])

    def test_picker_keyboard_and_history(self):
        self.page.goto(self.project_url)
        self.page.keyboard.press("Tab")
        self.assertEqual(self.page.locator(":focus").get_attribute("href"), "#gesture")
        self.page.keyboard.press("Tab")
        self.assertEqual(self.page.locator(":focus").get_attribute("href"), "#story")
        self.page.keyboard.press("Enter")
        self.page.locator("#game-story:focus").wait_for(state="visible")
        self.assertTrue(self.page.is_visible("#sIntro"))

        self.page.go_back()
        self.page.locator('.gameTile[href="#story"]:focus').wait_for(state="visible")
        self.assertEqual(self.visible_games(), [])
        self.page.go_forward()
        self.page.locator("#game-story:focus").wait_for(state="visible")
        self.assertTrue(self.page.is_visible("#sIntro"))

        self.page.keyboard.press("Shift+Tab")
        self.assertEqual(self.page.locator(":focus").get_attribute("id"), "gameHome")
        self.page.keyboard.press("Enter")
        self.page.locator('.gameTile[href="#story"]:focus').wait_for(state="visible")
        self.assertEqual(self.page.url, self.project_url)
        self.page.go_forward()
        self.page.locator("#game-story:focus").wait_for(state="visible")
        self.page.go_back()
        self.page.locator('.gameTile[href="#story"]:focus').wait_for(state="visible")

    def test_picker_repeated_round_trips_do_not_fill_browser_history(self):
        self.page.goto(self.project_url + "?previous")
        self.page.goto(self.project_url)
        baseline = self.page.evaluate("history.length")
        for game in ("gesture", "story", "leftright", "mirror", "season", "presentation", "story-order") * 2:
            with self.subTest(game=game):
                self.open_game(game)
                self.assertEqual(self.page.evaluate("history.length"), baseline + 1)
                self.page.locator("#gameHome").click()
                self.page.locator(f'.gameTile[href="#{game}"]:focus').wait_for(state="visible")
                self.assertEqual(self.page.url, self.project_url)
                self.assertEqual(self.page.evaluate("history.length"), baseline + 1)
        self.page.go_back()
        self.assertEqual(self.page.url, self.project_url + "?previous")

    def test_picker_direct_link_return_replaces_only_the_current_entry(self):
        self.page.goto(self.project_url + "?previous")
        direct = self.project_url + "?direct"
        self.page.goto(direct + "#mirror")
        self.page.locator("#game-mirror").wait_for(state="visible")
        before = self.page.evaluate("history.length")
        self.page.locator("#gameHome").click()
        self.page.locator('.gameTile[href="#mirror"]:focus').wait_for(state="visible")
        self.assertEqual(self.page.url, direct)
        self.assertEqual(self.page.evaluate("history.length"), before)
        self.page.go_back()
        self.assertEqual(self.page.url, self.project_url + "?previous")
        self.page.go_forward()
        self.page.locator("#gamePicker").wait_for(state="visible")
        self.assertEqual(self.page.url, direct)

    def test_picker_return_preserves_round_and_tagged_entry_survives_reload(self):
        self.page.goto(self.project_url)
        self.open_game("gesture")
        self.page.click("#gDraw")
        count = self.page.locator("#gCount").inner_text()
        self.assertEqual(count, "1/200")
        self.page.locator("#gameHome").click()
        self.page.locator('.gameTile[href="#gesture"]:focus').wait_for(state="visible")
        self.open_game("gesture")
        self.assertTrue(self.page.is_hidden("#gIntro"))
        self.assertEqual(self.page.locator("#gCount").inner_text(), count)
        self.page.reload()
        self.page.locator("#gIntro").wait_for(state="visible")
        self.page.locator("#gameHome").click()
        self.page.locator('.gameTile[href="#gesture"]:focus').wait_for(state="visible")
        self.assertEqual(self.page.url, self.project_url)
        self.page.go_forward()
        self.page.locator("#game-gesture:focus").wait_for(state="visible")

    def test_picker_touch_layout_and_artwork_at_phone_sizes(self):
        for width, height in [(320, 480), (320, 568), (360, 480), (390, 480), (390, 844)]:
            with self.subTest(size=(width, height)):
                touch = self.browser.new_page(viewport={"width": width, "height": height},
                                             is_mobile=True, has_touch=True)
                self.addCleanup(touch.close)
                touch.goto(self.project_url)
                touch.evaluate("document.fonts.ready")
                touch.wait_for_function("""() =>
                    [...document.querySelectorAll('.tileArt img')].every(i => i.naturalWidth > 0)""")
                boxes = [tile.bounding_box() for tile in touch.locator(".gameTile").all()]
                self.assertEqual(len(boxes), 9)
                self.assertEqual(boxes[0]["y"], boxes[1]["y"])
                self.assertEqual(boxes[2]["y"], boxes[3]["y"])
                self.assertEqual(boxes[0]["x"], boxes[2]["x"])
                self.assertEqual(boxes[1]["x"], boxes[3]["x"])
                self.assertGreater(boxes[2]["y"], boxes[0]["y"])
                self.assertEqual(boxes[6]["y"], boxes[7]["y"])
                self.assertEqual(boxes[6]["x"], boxes[0]["x"])
                self.assertEqual(boxes[7]["x"], boxes[1]["x"])
                self.assertGreater(boxes[6]["y"], boxes[4]["y"])
                for box in boxes:
                    self.assertGreaterEqual(min(box["width"], box["height"]), 44)
                    self.assertLessEqual(box["y"] + box["height"], height)
                    self.assertLessEqual(box["x"] + box["width"], width)
                self.assertEqual(touch.evaluate("[document.documentElement.scrollWidth, "
                                                "document.documentElement.scrollHeight]"), [width, height])
                touch.locator('.gameTile[href="#mirror"]').tap()
                touch.locator("#mIntro").wait_for(state="visible")
                self.assertTrue(touch.is_hidden("#mOptions"))
                touch.locator("#gameHome").tap()
                touch.locator("#gamePicker").wait_for(state="visible")

    def test_picker_remains_scroll_free_after_reload_and_return_when_it_fits(self):
        page = self.browser.new_page(viewport={"width": 390, "height": 640},
                                     is_mobile=True, has_touch=True)
        self.addCleanup(page.close)
        page.goto(self.project_url)
        page.set_viewport_size({"width": 390, "height": 480})
        page.reload()
        def assert_no_extra_scroll():
            self.assertEqual(page.evaluate("""async () => {
                await document.fonts.ready;
                await Promise.all([...document.querySelectorAll('.tileArt img')]
                                  .map(image => image.decode()));
                window.scrollTo(0, 1000);
                const doc = document.documentElement;
                return [doc.scrollWidth, doc.scrollHeight, window.scrollY];
            }"""), [390, 480, 0])
        assert_no_extra_scroll()
        page.locator('.gameTile[href="#mirror"]').tap()
        page.locator("#game-mirror").wait_for(state="visible")
        page.locator("#gameHome").tap()
        page.locator("#gamePicker").wait_for(state="visible")
        assert_no_extra_scroll()

    def test_picker_fits_after_reload_with_a_mobile_bottom_inset(self):
        page = self.browser.new_page(viewport={"width": 390, "height": 480},
                                     is_mobile=True, has_touch=True)
        self.addCleanup(page.close)
        session = page.context.new_cdp_session(page)
        session.send("Emulation.setSafeAreaInsetsOverride", {
            "insets": {"bottom": 24, "bottomMax": 24}
        })
        page.goto(self.project_url)
        page.reload()
        page.evaluate("document.fonts.ready")
        self.assertEqual(page.evaluate("getComputedStyle(document.body).paddingBottom"), "24px")
        self.assertEqual(page.evaluate("""() => {
            window.scrollTo(0, 1000);
            return window.scrollY;
        }"""), 0)
        last = page.locator(".gameTile").last.bounding_box()
        self.assertLessEqual(last["y"] + last["height"], 457)
        self.assertGreaterEqual(last["height"], 44)
        page.locator('.gameTile[href="#story-reader"]').tap()
        page.locator("#game-story-reader").wait_for(state="visible")

    def test_picker_still_scrolls_to_last_tile_when_it_does_not_fit(self):
        page = self.browser.new_page(viewport={"width": 390, "height": 360},
                                     is_mobile=True, has_touch=True)
        self.addCleanup(page.close)
        page.goto(self.project_url)
        page.reload()
        page.evaluate("document.fonts.ready")
        last = page.locator(".gameTile").last
        box = last.bounding_box()
        self.assertGreater(box["y"] + box["height"], 360)
        last.scroll_into_view_if_needed()
        self.assertGreater(page.evaluate("window.scrollY"), 0)
        box = last.bounding_box()
        self.assertLessEqual(box["y"] + box["height"], 361)
        last.tap()
        page.locator("#game-opposites").wait_for(state="visible")

    def open_installed_picker_layout(self, width, height, top, bottom):
        page = self.browser.new_page(viewport={"width": width, "height": height},
                                     is_mobile=True, has_touch=True)
        self.addCleanup(page.close)
        session = page.context.new_cdp_session(page)
        session.send("Emulation.setSafeAreaInsetsOverride", {
            "insets": {"top": top, "topMax": top, "bottom": bottom, "bottomMax": bottom}
        })

        # Headless Chromium is not an installed Android app. Activate only the
        # standalone media branch in style.css; leave all other rules and script
        # behavior intact. This exercises geometry, not a native pull gesture.
        def installed_media(route):
            response = route.fetch()
            stylesheet = response.text()
            self.assertEqual(stylesheet.count("(display-mode: standalone) and "), 2)
            route.fulfill(response=response,
                          body=stylesheet.replace("(display-mode: standalone) and ", ""))
        page.route(self.project_url + "style.css", installed_media)
        page.goto(self.project_url)
        return page

    def test_installed_tall_picker_stays_stable_through_viewport_change_and_reload(self):
        for width, initial, reduced, top in ((442, 888, 831, 36), (390, 844, 787, 24)):
            with self.subTest(width=width):
                bottom = 24
                page = self.open_installed_picker_layout(width, initial, top, bottom)

                def metrics():
                    return page.evaluate("""async () => {
                        await document.fonts.ready;
                        await Promise.all([...document.querySelectorAll(".tileArt img")]
                                          .map(image => image.decode()));
                        window.scrollTo(0, 1000);
                        const doc = document.scrollingElement;
                        const bounds = selector => document.querySelector(selector)
                                                             .getBoundingClientRect();
                        return {
                            scroll: window.scrollY,
                            range: doc.scrollHeight - doc.clientHeight,
                            titleTop: bounds("#pickerTitle").top,
                            end: bounds(".gameTiles").bottom,
                            artHeight: bounds(".tileArt").height,
                            tiles: document.querySelectorAll(".gameTile").length,
                        };
                    }""")
                before = metrics()
                page.set_viewport_size({"width": width, "height": reduced})
                resized = metrics()
                page.reload()
                after = metrics()
                for state, height in ((before, initial), (resized, reduced), (after, reduced)):
                    self.assertEqual((state["scroll"], state["range"], state["tiles"]), (0, 0, 9))
                    self.assertLessEqual(state["end"] + bottom, height)
                    self.assertGreaterEqual(state["titleTop"], top)
                    self.assertLessEqual(state["titleTop"], top + 55)
                for key in ("titleTop", "end", "artHeight"):
                    self.assertAlmostEqual(before[key], resized[key], delta=0.5)
                    self.assertAlmostEqual(before[key], after[key], delta=0.5)
                page.locator('.gameTile[href="#story-reader"]').tap()
                page.locator("#game-story-reader").wait_for(state="visible")

    def test_installed_picker_has_no_layout_jump_at_previous_height_cutoff(self):
        width = 442
        for top, bottom in ((0, 0), (36, 24), (56, 40)):
            with self.subTest(top=top, bottom=bottom):
                page = self.open_installed_picker_layout(width, 760, top, bottom)
                measured = {}
                for height in (760, 740, 739, 720, 760):
                    page.set_viewport_size({"width": width, "height": height})
                    for reload in (False, True):
                        if reload:
                            page.reload()
                        state = page.evaluate("""async () => {
                            await document.fonts.ready;
                            const bounds = selector => document.querySelector(selector)
                                                                .getBoundingClientRect();
                            const doc = document.scrollingElement;
                            window.scrollTo(0, 1000);
                            return {
                                top: bounds("#pickerTitle").top,
                                end: bounds(".gameTiles").bottom,
                                art: bounds(".tileArt").height,
                                scroll: window.scrollY,
                                range: doc.scrollHeight - doc.clientHeight,
                            };
                        }""")
                        self.assertEqual((state["scroll"], state["range"]), (0, 0))
                        self.assertLessEqual(state["end"] + bottom, height)
                        if height in measured:
                            self.assertEqual(state, measured[height])
                        measured[height] = state
                for key, tolerance in (("top", 0.5), ("end", 1.5), ("art", 0.5)):
                    self.assertAlmostEqual(measured[740][key], measured[739][key],
                                           delta=tolerance)
                page.locator('.gameTile[href="#story-reader"]').tap()
                page.locator("#game-story-reader").wait_for(state="visible")

    def test_browser_picker_keeps_existing_viewport_fit(self):
        width = 390
        page = self.browser.new_page(viewport={"width": width, "height": 844},
                                     is_mobile=True, has_touch=True)
        self.addCleanup(page.close)
        page.goto(self.project_url)
        self.assertFalse(page.evaluate("matchMedia('(display-mode: standalone)').matches"))
        for height in (844, 787):
            page.set_viewport_size({"width": width, "height": height})
            page.reload()
            page.evaluate("document.fonts.ready")
            art_height = page.locator(".tileArt").first.bounding_box()["height"]
            self.assertAlmostEqual(art_height, height * 0.107, delta=0.5)
            self.assertEqual(page.evaluate("document.scrollingElement.scrollHeight"), height)

    def test_installed_short_picker_still_scrolls_to_the_last_game(self):
        height = 360
        page = self.open_installed_picker_layout(360, height, top=24, bottom=24)
        page.reload()
        page.evaluate("document.fonts.ready")
        self.assertGreater(page.evaluate("""() => {
            const doc = document.scrollingElement;
            return doc.scrollHeight - doc.clientHeight;
        }"""), 0)
        last = page.locator(".gameTile").last
        self.assertGreater(last.bounding_box()["y"] + last.bounding_box()["height"], height)
        last.scroll_into_view_if_needed()
        self.assertGreater(page.evaluate("window.scrollY"), 0)
        self.assertLessEqual(last.bounding_box()["y"] + last.bounding_box()["height"], height + 1)
        last.tap()
        page.locator("#game-opposites").wait_for(state="visible")

    # ---------- Gesture game ----------

    def test_gesture_category_round(self):
        self.page.click('#gFilters [data-cat="どうぶつ"]')
        total = self.page.evaluate("CARDS.filter(c => c.cat === 'どうぶつ').length")
        self.assertTrue(self.page.is_hidden("#gCount"))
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
        self.assertTrue(self.page.is_hidden("#gCount"))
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

    def test_story_delayed_images_stay_neutral_and_cannot_replace_a_new_hand(self):
        self.page.unroute("**/images/**")
        held = []
        first_paths = {"story/icecream.png", "story/rocket.png", "story/apple.png"}

        def hold_first_hand(route):
            path = route.request.url.split("/images/", 1)[1]
            if path in first_paths:
                held.append(route)
            else:
                route.continue_()

        self.page.route("**/images/**", hold_first_hand)
        self.open_game("story")
        self.deal_story_hand(["icecream", "rocket", "apple", "dog", "cat", "cook"])
        with self.page.expect_request("**/images/story/apple.png"):
            self.page.click("#sDraw")
        cards = self.page.locator("#sGrid .storyCard")
        self.assertEqual(cards.locator(".en").all_text_contents(), ["Ice cream", "Rocket", "Apple"])
        pending_text = cards.locator(".art").all_text_contents()
        pending_count = cards.locator('.art[aria-busy="true"]').count()
        pending_images = cards.locator(".art img").count()
        pending_status = self.page.locator("#sImageStatus").text_content()

        self.page.click("#sDraw")
        expected = list(enumerate(["images/story/dog.png", "images/cat.png", "images/story/cook.png"]))
        self.assert_story_pictures(cards, expected)
        self.open_game("gesture")
        self.assertEqual(len(held), 3)
        for route in held:
            path = route.request.url.split("/images/", 1)[1]
            with self.page.expect_response(route.request.url):
                if path == "story/rocket.png":
                    route.fulfill(status=404, body="")
                else:
                    route.fulfill(path="images/" + path)
        self.open_game("story")
        self.assertEqual(cards.locator(".en").all_text_contents(), ["Dog", "Cat", "Cook"])
        self.assert_story_pictures(cards, expected)
        self.assertEqual(cards.locator(".art[aria-busy]").count(), 0)
        self.assertEqual(pending_text, ["", "", ""])
        self.assertEqual(pending_count, 3)
        self.assertEqual(pending_images, 0)
        self.assertEqual(pending_status, "")
        self.assertEqual(self.page.locator("#sImageStatus").text_content(), "")

    def test_story_loads_configured_art_and_reports_missing_images_once(self):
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
        self.open_game("story")
        self.page.click('#sCounts [data-n="4"]')
        self.deal_story_hand(["icecream", "cat", "turtle", "apple"])
        with self.page.expect_response("**/images/turtle.png") as missing:
            self.page.click("#sDraw")
        self.assertEqual(missing.value.status, 404)
        cards = self.page.locator("#sGrid .storyCard")
        self.assertEqual(cards.locator(".en").all_text_contents(),
                         ["Ice cream", "Cat", "Turtle", "Apple"])
        self.assert_story_pictures(cards, [(0, "images/story/icecream.png"), (1, "images/cat.png")])

        # Both failed files stay blank; one shared message covers the hand.
        self.page.wait_for_function("!document.querySelector('#sGrid .art[aria-busy]')")
        self.assertEqual(cards.locator(".art").all_text_contents(), ["", "", "", ""])
        self.assertEqual(cards.locator(".art img").count(), 2)
        status = self.page.locator("#sImageStatus")
        message = "えが ひらけませんでした。ページを よみこみなおしてね。"
        self.assertEqual(status.inner_text(), message)
        self.assertEqual(self.page.get_by_text(message, exact=True).count(), 1)
        self.page.click("#sReset")
        self.assertEqual(status.text_content(), "")
        self.assertTrue(any(url.endswith("/images/turtle.png") for url in requested))
        self.assertFalse(any(url.endswith(("/images/story/cat.png", "/images/story/turtle.png",
                                           "/images/icecream.png", "/images/apple.png"))
                             for url in requested))

    def test_story_displays_dedicated_card_art(self):
        self.page.unroute("**/images/**")
        self.open_game("story")
        self.deal_story_hand(["icecream", "cook", "rocket"])
        self.page.click("#sDraw")
        cards = self.page.locator("#sGrid .storyCard")
        self.assertEqual(cards.locator(".en").all_text_contents(),
                         ["Ice cream", "Cook", "Rocket"])
        self.assert_story_pictures(cards, enumerate([
            "images/story/icecream.png", "images/story/cook.png", "images/story/rocket.png",
        ]))

    def test_all_story_cards_load_published_art(self):
        self.page.unroute("**/images/**")
        self.open_game("story")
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
        # The deck uses some of the same files as the covers; the browser may cache them.
        observed = {url.split("/images/", 1)[1] for url, _ in responses}
        self.assertTrue(observed)
        self.assertLessEqual(observed, {src.removeprefix("images/") for src in seen.values()})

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

    def test_illustrated_covers_do_not_draw_cards(self):
        self.page.unroute("**/images/**")
        self.page.reload()
        cover = self.page.locator("#gImg")
        self.page.wait_for_function("document.querySelector('#gImg').naturalWidth > 0")
        self.assertTrue(cover.is_visible())
        self.assertEqual(cover.get_attribute("src"), "images/jump.png")
        self.assertTrue(self.page.is_hidden("#gCount"))
        self.page.click("#gDraw")
        self.assertEqual(self.page.inner_text("#gCount"), "1/200")
        self.page.click("#gReset")
        self.assertTrue(self.page.is_hidden("#gCount"))
        self.open_game("story")
        self.page.wait_for_function("""() => {
          const covers = [...document.querySelectorAll('#sGrid .storyCover')];
          return covers.length === 3 && covers.every(cover => cover.naturalWidth > 0);
        }""")
        self.assertEqual(self.page.locator("#sGrid .storyCard:not(.back)").count(), 0)
        self.page.click("#sDraw")
        self.assertEqual(self.page.locator("#sGrid .storyCover").count(), 0)
        self.assertEqual(self.page.locator("#sGrid .storyCard:not(.back)").count(), 3)

    def test_story_card_counts_and_reset(self):
        self.open_game("story")
        grid = self.page.get_by_role("list", name="おはなしの じゅんばん")
        for n in (3, 4, 5):
            numbers = list(map(str, range(1, n + 1)))
            self.page.click(f'#sCounts [data-n="{n}"]')
            self.assertEqual(self.page.locator("#sGrid .storyCard.back").count(), n)
            self.assertEqual(grid.get_by_role("listitem").count(), n)
            self.assertEqual(grid.locator(".storyStep").all_inner_texts(), numbers)
            self.page.click("#sDraw")
            self.assertEqual(self.page.locator("#sGrid .storyCard.back").count(), 0)
            cards = self.page.evaluate("[...document.querySelectorAll('#sGrid .storyCard')].map(c =>"
                                       " [c.querySelector('.jp').textContent, c.querySelector('.en').textContent])")
            self.assertEqual(len(cards), n)
            self.assertTrue(all(jp and en for jp, en in cards), cards)
            self.assertEqual(grid.locator(".storyStep[aria-hidden='true']").all_inner_texts(), numbers)
            self.assertEqual(grid.get_by_role("listitem").count(), n)
        self.page.click("#sReset")
        self.assertEqual(self.page.locator("#sGrid .storyCard.back").count(), 5)
        self.assertEqual(grid.locator(".storyStep").all_inner_texts(), ["1", "2", "3", "4", "5"])

    def test_every_story_label_uses_one_reading_size_per_layout(self):
        for width, height in ((320, 480), (320, 568), (360, 640),
                              (320, 601), (390, 844), (568, 320), (768, 800)):
            with self.subTest(width=width, height=height):
                self.page.set_viewport_size({"width": width, "height": height})
                self.open_game("story")
                result = self.page.evaluate(r"""async () => {
                  await document.fonts.ready;
                  const result = {};
                  const draw = document.querySelector('#sDraw');
                  const grid = document.querySelector('#sGrid');
                  const actionFits = () => [...draw.parentElement.children]
                    .every(button => button.getBoundingClientRect().bottom <= innerHeight + 1);
                  for (const n of [3, 4, 5]) {
                    document.querySelector('#sCounts [data-n="' + n + '"]').click();
                    const problems = new Set(), seen = new Set();
                    const sizes = {jp: new Set(), rt: new Set(), en: new Set()};
                    const total = STORY_CARDS.length;
                    let wraps = 0, rubyCount = 0;
                    for (let hand = 0; seen.size < total && hand < Math.ceil(total / n) * 2; hand++) {
                      draw.click();
                      if (innerHeight >= 480 && matchMedia('(orientation: portrait)').matches
                          && !actionFits()) problems.add('Draw/reset below the fold (' + n + ' cards): '
                            + [...grid.querySelectorAll('.en')].map(x => x.textContent).join(', '));
                      for (const card of grid.querySelectorAll('.storyCard')) {
                        const jp = card.querySelector('.jp'), en = card.querySelector('.en');
                        const art = card.querySelector('.art');
                        const fits = (outer, inner) => inner.left >= outer.left - 1
                           && inner.right <= outer.right + 1;
                        const range = document.createRange();
                        const frag = node => {
                          range.selectNodeContents(node);
                          return [...range.getClientRects()].filter(r => r.width > .5);
                        };
                        const japan = jp.getBoundingClientRect(), english = en.getBoundingClientRect();
                        const artBox = art.getBoundingClientRect(), cardBox = card.getBoundingClientRect();
                        seen.add(en.textContent);
                        if (document.documentElement.scrollWidth > innerWidth
                            || artBox.bottom > japan.top + 1 || japan.bottom > english.top + 1
                            || !frag(en).every(rect => fits(cardBox, rect)))
                          problems.add(en.textContent + ': layout');
                        for (const [key, node] of Object.entries({jp, en}))
                          sizes[key].add(parseFloat(getComputedStyle(node).fontSize));
                        const baseLines = new Set();
                        for (const node of jp.childNodes) {
                          if (node.nodeType === Node.TEXT_NODE) {
                            let start = 0;
                            for (const segment of node.textContent.split('\u200b')) {
                              range.setStart(node, start);
                              range.setEnd(node, start + segment.length);
                              const rects = [...range.getClientRects()].filter(r => r.width > .5);
                              const lines = new Set(rects.map(r => Math.round(r.y)));
                              if (lines.size > 1 || !rects.every(r => fits(cardBox, r)))
                                problems.add(en.textContent + ': broken segment ' + segment);
                              for (const line of lines) baseLines.add(line);
                              if (rects.some(r => r.top < artBox.bottom - 1 || r.bottom > english.top + 1))
                                problems.add(en.textContent + ': Japanese overlaps adjacent content');
                              start += segment.length + 1;
                            }
                          } else if (node.matches('ruby')) {
                            const rt = node.querySelector('rt');
                            rubyCount++;
                            sizes.rt.add(parseFloat(getComputedStyle(rt).fontSize));
                            const base = frag(node.firstChild), reading = frag(rt);
                            if (![...base, ...reading].every(r => fits(cardBox, r))
                                || reading.some(r => r.top < artBox.bottom - 1)
                                || base.some(b => reading.some(r => r.bottom > b.top + 1))
                                || base.some(r => r.bottom > english.top + 1))
                              problems.add(en.textContent + ': ruby layout');
                          }
                        }
                        if (baseLines.size > 1) wraps++;
                        if (baseLines.size > 2) problems.add(en.textContent + ': too many lines');
                      }
                    }
                    result[n] = {sizes: Object.fromEntries(Object.entries(sizes).map(([k,v]) => [k,[...v]])),
                      seen: seen.size, problems: [...problems], wraps, rubyCount};
                  }
                  return result;
                }""")
                for n in ("3", "4", "5"):
                    found = result[n]
                    self.assertEqual(found["seen"], 200, found)
                    self.assertGreater(found["rubyCount"], 0, found)
                    self.assertEqual(found["problems"], [], found)
                    for sizes in found["sizes"].values():
                        self.assertEqual(len(sizes), 1, found)
                    self.assertGreaterEqual(found["sizes"]["jp"][0], 16, found)
                    self.assertGreaterEqual(found["sizes"]["rt"][0], 9, found)
                    self.assertGreater(found["sizes"]["jp"][0], found["sizes"]["en"][0], found)
                if width == 320:
                    for n in ("3", "4"):
                        self.assertGreaterEqual(result[n]["sizes"]["jp"][0], 22, result)
                    self.assertGreater(result["5"]["wraps"], 0, result)
                    self.assertLess(result["5"]["sizes"]["jp"][0], result["3"]["sizes"]["jp"][0], result)

    def test_near_compact_breakpoint_keeps_draw_actions_on_screen_for_long_words(self):
        self.page.set_viewport_size({"width": 320, "height": 601})
        self.open_game("story")
        found = self.page.evaluate("""async () => {
          await document.fonts.ready;
          const ids = ['flashlight', 'fire', 'icecream'];
          const hand = ids.map(id => STORY_CARDS.find(x => x.id === id));
          const rest = STORY_CARDS.filter(x => !ids.includes(x.id));
          STORY_CARDS.splice(0, STORY_CARDS.length, ...rest, ...hand.reverse());
          Math.random = () => .99999;
          document.querySelector('#sDraw').click();
          return [...document.querySelectorAll('#sDraw, #sReset')].map(
            button => button.getBoundingClientRect().bottom);
        }""")
        self.assertLessEqual(max(found), 601, found)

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
            self.open_game(game)
            self.page.click("#lStart" if game == "leftright" else "#mStart")
            question = self.page.locator(fig).element_handle()
            self.page.click(answer)
            self.assertNotEqual(self.page.inner_text(mark), "")  # The result stays up during the pause
            self.assertTrue(self.page.is_disabled(answer))
            self.assertTrue(question.evaluate("el => el.isConnected"))
            self.wait_for_next_question(mark)
            self.assertFalse(question.evaluate("el => el.isConnected"))
            self.assertTrue(self.page.is_enabled(answer))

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
                self.open_game(game)
                self.page.click(f"#{prefix}Start")
                for i in range(10):
                    answer = choose_answer(correct=i < 6)
                    answer.focus()
                    self.page.keyboard.press("Enter")
                    self.page.keyboard.press("Enter")  # Can't count a second press during feedback
                    self.assertEqual(self.page.inner_text(f"#{prefix}Count"), f"{min(i + 1, 6)} / {i + 1}")
                    self.assertTrue(self.page.is_hidden(f"#{prefix}Result"))
                    self.page.clock.fast_forward(1010)
                self.assertTrue(self.page.is_visible(f"#{prefix}Result"))
                self.assertEqual(self.page.inner_text(f"#{prefix}ResultScore"), "10もん ちゅう 6もん せいかい！")
                self.assertEqual(self.page.evaluate("document.activeElement.id"), prefix + "Result")
                self.page.clock.fast_forward(10000)
                self.assertEqual(self.page.inner_text(f"#{prefix}Reset"), "もういちど")
                self.assertTrue(self.page.is_visible(f"#{prefix}Result"))
                self.page.locator(f"#{prefix}Reset").press("Enter")
                self.assertTrue(self.page.is_hidden(f"#{prefix}Result"))
                self.assertTrue(self.page.is_hidden(f"#{prefix}Intro"))
                self.assertTrue(self.page.is_hidden(f"#{prefix}Start"))
                self.assertTrue(self.page.locator(f"#{prefix}Fig .fig").is_visible())
                first_answer = self.page.locator("#lAnswers button" if prefix == "l" else "#mOptions button").first
                self.assertTrue(first_answer.is_visible())
                self.assertTrue(first_answer.evaluate("el => el === document.activeElement"))
                self.assertEqual(self.page.inner_text(f"#{prefix}Count"), "0 / 0")
                self.assertEqual(self.page.inner_text(f"#{prefix}Mark"), "")

    def test_mirror_layers_the_question_then_shows_both_figures_side_by_side(self):
        touch = self.browser.new_page(viewport={"width": 320, "height": 568},
                                      has_touch=True, is_mobile=True, reduced_motion="reduce")
        self.addCleanup(touch.close)
        touch.goto(self.url)
        touch.add_style_tag(content="* { animation: none !important }")
        touch.locator('.gameTile[href="#mirror"]').tap()
        # Exercise the shortest revealed view through the actual start and
        # answer buttons; don't wait for a random round to hit this pose.
        touch.evaluate("""() => {
          Math.random = () => .999;
          CHARACTERS.splice(0, CHARACTERS.length, CHARACTERS.find(c => c.id === 'kid_m_ea'));
          POSES.push(...POSES.splice(POSES.findIndex(p => p.id === 'legR'), 1));
        }""")
        touch.locator("#mStart").tap()
        self.assertTrue(touch.locator("#mFig img").get_attribute("src").endswith("/kid_m_ea_leg.png"))
        visible_figures = """async () => {
          function visible(img) {
            const c = document.createElement('canvas');
            c.width = img.naturalWidth; c.height = img.naturalHeight;
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const bytes = ctx.getImageData(0, 0, c.width, c.height).data;
            let left = c.width, right = 0, top = c.height, bottom = 0;
            for (let p = 3; p < bytes.length; p += 4) {
              if (bytes[p] < 112) continue;
              const x = (p >> 2) % c.width, y = Math.floor((p >> 2) / c.width);
              left = Math.min(left, x); right = Math.max(right, x + 1);
              top = Math.min(top, y); bottom = Math.max(bottom, y + 1);
            }
            if (img.parentElement.classList.contains("flip")) {
              [left, right] = [c.width - right, c.width - left];
            }
            const r = img.getBoundingClientRect();
            const scale = Math.min(r.width/c.width, r.height/c.height);
            const ix = r.left + (r.width - c.width*scale)/2;
            const iy = r.top + (r.height - c.height*scale)/2;
            return {left: ix + left*scale, right: ix + right*scale,
                    top: iy + top*scale, bottom: iy + bottom*scale};
          }
          const imgs = [...document.querySelectorAll('#mFig img, #mMirror img')];
          await Promise.all(imgs.map(i => i.decode()));
          return Object.fromEntries(imgs.map(i => [i.closest('#mFig, #mMirror').id, visible(i)]));
        }"""
        glass = touch.locator("#mMirror").bounding_box()
        person = touch.locator("#mFig").bounding_box()
        scene = touch.locator("#mScene").bounding_box()
        self.assertAlmostEqual(glass["x"] + glass["width"] * .5,
                               person["x"] + person["width"] * .5, delta=1)
        question = touch.evaluate(visible_figures)
        front = question["mFig"]
        visible_height = front["bottom"] - front["top"]
        painted_overlap = min(front["bottom"], glass["y"] + glass["height"]) - max(front["top"], glass["y"])
        self.assertGreaterEqual(visible_height, scene["height"] * .47)
        self.assertLessEqual(visible_height, scene["height"] * .90)
        self.assertGreater(front["left"], scene["x"] + 18)
        self.assertLess(front["right"], scene["x"] + scene["width"] - 18)
        self.assertEqual(touch.inner_text("#mMirror"), "")
        mirror_background = touch.locator("#mMirror").evaluate("el => getComputedStyle(el).backgroundImage")
        self.assertIn("/images/ui/mirror.svg", mirror_background)
        drawing = touch.request.get(urljoin(self.url, "images/ui/mirror.svg"))
        self.assertTrue(drawing.ok)
        self.assertIn("image/svg+xml", drawing.headers["content-type"])
        self.assertGreaterEqual(painted_overlap, visible_height * .65)
        self.assertGreaterEqual(front["bottom"] - glass["y"] - glass["height"], 17)
        self.assertTrue(touch.locator(".mirrorFloor").is_visible())
        self.assertNotIn("mMirror", question)
        self.assertFalse(touch.locator(".mirrorLabel").first.is_visible())
        options = touch.locator("#mOptions button").all()
        self.assertEqual(len(options), 4)
        self.assertEqual(touch.evaluate("[document.documentElement.scrollWidth,document.documentElement.scrollHeight]"), [320,568])
        options_before = touch.locator("#mOptions").bounding_box()
        card_before = touch.locator("#mCard").bounding_box()
        for button in options:
            box = button.bounding_box()
            self.assertGreaterEqual(box["width"], 90)
            self.assertGreaterEqual(box["height"], 92)
            self.assertLessEqual(box["y"] + box["height"], 568)
        touch.evaluate("ADVANCE_MS.right = ADVANCE_MS.wrong = 10000")
        options[1].tap()
        self.assertIn(touch.inner_text("#mMark"), ("せいかい", "おしい"))
        self.assertTrue(touch.locator(".mirrorLabel").first.is_visible())
        self.assertEqual(card_before, touch.locator("#mCard").bounding_box())
        self.assertEqual(options_before, touch.locator("#mOptions").bounding_box())
        reveal = touch.evaluate(visible_figures)
        back, glass = reveal["mFig"], reveal["mMirror"]
        self.assertGreaterEqual(glass["left"] - back["right"], 10)
        self.assertAlmostEqual(back["bottom"], glass["bottom"], delta=1)
        self.assertAlmostEqual(back["bottom"] - back["top"],
                               glass["bottom"] - glass["top"], delta=1.5)
        self.assertFalse(touch.locator(".mirrorFloor").is_visible())
        for figure in (back, glass):
            self.assertGreaterEqual(figure["bottom"] - figure["top"], 62)
        touch.locator("#mReset").tap()
        self.assertFalse(touch.locator(".mirrorLabel").first.is_visible())
        self.assertEqual(touch.locator("#mMirror .fig").count(), 0)

    def test_mirror_larger_inline_verdict_keeps_layout_and_original_timing(self):
        for width, height in [(320, 480), (320, 568), (390, 844)]:
            page = self.browser.new_page(viewport={"width": width, "height": height},
                                         has_touch=True, is_mobile=True, reduced_motion="reduce")
            self.addCleanup(page.close)
            page.goto(self.project_url + "#mirror")
            page.clock.install(time=0)
            page.clock.pause_at(100)
            self.assertEqual(page.evaluate("[ADVANCE_MS.right, ADVANCE_MS.wrong]"), [650, 1000])
            page.locator("#mStart").tap()
            mark, options = page.locator("#mMark"), page.locator("#mOptions")
            for correct, delay in ((True, 650), (False, 1000)):
                with self.subTest(size=(width, height), correct=correct):
                    facing, clue = page.locator("#mFig .fig").get_attribute("aria-label").split("。", 1)
                    answer = ("正面。" if facing == "後ろ姿" else "後ろ姿。") + clue
                    choice = options.get_by_role("button", name=answer) if correct else next(
                        b for b in options.locator("button").all()
                        if b.locator(".fig").get_attribute("aria-label") != answer
                    )
                    bounds = [page.locator(selector).bounding_box()
                              for selector in ("#mCard", "#mScene", "#mOptions")]
                    option_boxes = [b.bounding_box() for b in options.locator("button").all()]
                    self.assertEqual(mark.inner_text(), "")
                    choice.tap()
                    label = "せいかい" if correct else "おしい"
                    self.assertEqual(mark.inner_text(), label)
                    self.assertEqual(mark.get_attribute("aria-hidden"), "true")
                    self.assertTrue(page.locator("#mStatus").inner_text().startswith(label + "。"))
                    self.assertGreaterEqual(mark.evaluate("el => parseFloat(getComputedStyle(el).fontSize)"), 20)
                    self.assertEqual(page.locator("#game-mirror dialog").count(), 0)
                    self.assertTrue(page.locator("#mMirror img").is_visible())
                    self.assertEqual([page.locator(selector).bounding_box()
                                     for selector in ("#mCard", "#mScene", "#mOptions")], bounds)
                    self.assertEqual([b.bounding_box() for b in options.locator("button").all()], option_boxes)
                    self.assertEqual(page.evaluate(
                        "[document.documentElement.scrollWidth,document.documentElement.scrollHeight]"),
                        [width, height])
                    page.clock.run_for(delay - 1)
                    self.assertEqual(mark.inner_text(), label)
                    page.clock.run_for(1)
                    self.assertEqual(mark.inner_text(), "")
                    self.assertTrue(options.locator("button").first.is_enabled())

    def test_mirror_roster_uses_shared_scale_and_anatomical_axis(self):
        # Read actual PNG alpha, not transparent canvas edges or an arm's centroid.
        measure = """
          async () => {
            const params=Object.fromEntries(await Promise.all(Object.keys(FIGURE_ANCHORS).map(async key=>{
              const img=new Image();img.src=`images/people/full/${key}.png`;await img.decode();
              const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
              const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
              const a=ctx.getImageData(0,0,400,520).data;
              let l=400,t=520,r=0,b=0,visibleTop=520,visibleBottom=0;
              for(let y=0;y<520;y++)for(let x=0;x<400;x++){
                const alpha=a[(y*400+x)*4+3];
                if(alpha>=32){
                  l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1);
                }
                if(alpha>=112){
                  visibleTop=Math.min(visibleTop,y);visibleBottom=Math.max(visibleBottom,y+1);
                }
              }
              return [key,[l,t,r,b,visibleBottom-visibleTop]];
            })));
            const scene=document.querySelector('#mScene'), fig=document.querySelector('#mFig'), frame=document.querySelector('#mMirror'), options=[...document.querySelectorAll('#mOptions button')];
            function ink(node,ch,pose,back) {
              const key=figureKey(ch,pose,back), r=node.querySelector('img').getBoundingClientRect(),
                  [l,t,right,b,visibleHeight]=params[key], axis=FIGURE_ANCHORS[key][0], unit=r.height/520;
              return {l:r.x+(pose.flip?400-right:l)*unit,r:r.x+(pose.flip?400-l:right)*unit,
                      t:r.y+t*unit,b:r.y+b*unit,h:(b-t)*unit,axis:r.x+(pose.flip?400-axis:axis)*unit,
                      visibleHeight:visibleHeight*unit,sourceUnit:unit/figureStature(ch)};
            }
            const metrics=[], card=scene.closest('.card').getBoundingClientRect();
            const verdict=document.querySelector('#mMark');
            showMark(verdict, document.querySelector('#mStatus'), true);
            const markBox=verdict.getBoundingClientRect();
            const overlaps=art => markBox.right > art.l && markBox.left < art.r
                                  && markBox.bottom > art.t && markBox.top < art.b;
            for(const ch of CHARACTERS)for(const pose of POSES)for(const back of [false,true]) {
              const option=options[metrics.length%options.length];
              scene.classList.remove('isRevealed');
              const left=anchoredMirrorFigure(ch,pose,back);fig.replaceChildren(left);frame.replaceChildren();
              option.classList.remove('right');
              option.disabled=false;
              const {answer:correct, choices:picks}=mirrorChoices(pose,back,false);
              const row=option.parentElement;
              row.style.setProperty('--option-fit-width', mirrorOptionFitWidth(ch,picks));
              const ordered=[option,...options.filter(b=>b!==option)];
              ordered.forEach((button,i)=>{
                button.replaceChildren(mirrorOptionFigure(ch,picks[i]));
              });
              const tile=option.firstElementChild;
              const tiles=ordered.map((button,i)=>{
                const figure=button.firstElementChild, p=picks[i];
                const art=ink(figure,ch,p.pose,p.back), bounds=button.getBoundingClientRect();
                return {h:art.h, unit:art.sourceUnit/mirrorOptionScale(ch,p.pose), verticalImbalance:Math.abs((art.t-bounds.top)-(bounds.bottom-art.b)),
                  axis:Math.abs(art.axis-(bounds.left+bounds.width*.5)),
                  inset:Math.min(art.l-bounds.left,bounds.right-art.r,art.t-bounds.top,bounds.bottom-art.b)};
              });
              const q=ink(left,ch,pose,back), qb=scene.getBoundingClientRect(), qf=frame.getBoundingClientRect(),
                o=ink(tile,ch,correct.pose,correct.back), ob=option.getBoundingClientRect();
              option.classList.add('right');option.disabled=true;
              const so=ink(tile,ch,correct.pose,correct.back);
              option.classList.replace('right','wrong');
              const wo=ink(tile,ch,correct.pose,correct.back);
              option.classList.remove('wrong'); option.disabled=false;
              scene.classList.add('isRevealed');
              const front=anchoredMirrorFigure(ch,correct.pose,correct.back);frame.replaceChildren(front);
              const l=ink(left,ch,pose,back), r=ink(front,ch,correct.pose,correct.back), fb=frame.getBoundingClientRect();
              const gl=fb.left+fb.width*10.2/128, gr=fb.right-fb.width*10.2/128,
                 gt=fb.top+fb.height*10.2/168, gb=fb.bottom-fb.height*10.2/168;
              metrics.push({id:ch.id,pose:pose.id,back,q:q.h,l:l.h,r:r.h,o:o.h,visibleRevealHeight:Math.min(l.visibleHeight,r.visibleHeight),
                 qAxis:Math.abs(q.axis-(qb.left+qb.width*.5)),
                 lAxis:Math.abs(l.axis-(qb.left+qb.width*.25)),
                 rAxis:Math.abs(r.axis-(fb.left+fb.width*.5)),
                 oAxis:Math.abs(o.axis-(ob.left+ob.width*.5)),
                 qInset:Math.min(q.l-card.left,card.right-q.r,q.t-card.top,card.bottom-q.b),
                 qGround:q.b-qf.bottom,
                 realInset:Math.min(l.l-qb.left,qb.right-l.r,l.t-qb.top,qb.bottom-l.b),
                 glassInset:Math.min(r.l-gl,gr-r.r,r.t-gt,gb-r.b),
                 optionInset:Math.min(o.l-ob.left,ob.right-o.r,o.t-ob.top,ob.bottom-o.b),
                 optionSelectedShift:Math.max(...['l','r','t','b'].map(k=>Math.max(Math.abs(o[k]-so[k]),Math.abs(o[k]-wo[k])))),
                 pairBaseline:Math.abs(l.b-r.b),pairHeight:Math.abs(l.h-r.h),
                 gap:r.l-l.r, qUnit:q.sourceUnit, rUnit:r.sourceUnit, verdictOverlap:overlaps(l)||overlaps(r),tiles});
            }
            return metrics;
          }
        """
        for width, height in [(320, 480), (320, 568), (320, 844), (390, 844)]:
            with self.subTest(viewport=(width, height)):
                page = self.browser.new_page(
                    viewport={"width": width, "height": height}, is_mobile=True,
                    has_touch=True, reduced_motion="reduce")
                self.addCleanup(page.close)
                page.goto(self.url + "#mirror")
                page.locator("#mStart").tap()
                results = page.evaluate(measure)
                self.assertEqual(len(results), 10 * 11 * 2)
                self.assertEqual(page.evaluate(
                    "[document.documentElement.scrollWidth,document.documentElement.scrollHeight]"),
                    [width, height])
                tiles = [b.bounding_box() for b in page.locator("#mOptions button").all()]
                self.assertEqual(len({round(b["x"]) for b in tiles}), 2)
                self.assertEqual(len({round(b["y"]) for b in tiles}), 2)
                self.assertTrue(all(min(b["width"], b["height"]) >= 88 for b in tiles))
                for data in results:
                    context = (data["id"], data["pose"], data["back"], data)
                    self.assertLess(max(data[k] for k in ("qAxis", "lAxis", "rAxis", "oAxis")), .5, context)
                    self.assertGreaterEqual(data["qInset"], 17, context)
                    self.assertGreaterEqual(data["qGround"], 10 if height == 480 else 16, context)
                    self.assertGreaterEqual(data["realInset"], 15, context)
                    # Keep the 62px target on a standard phone; the genuinely
                    # short viewport must still leave space for both choice rows.
                    self.assertGreaterEqual(data["visibleRevealHeight"], 48 if height == 480 else 62, context)
                    self.assertGreaterEqual(data["glassInset"], 6 if height == 480 else 9 if height == 568 else 14, context)
                    self.assertGreaterEqual(data["optionInset"], 6.5, context)
                    self.assertLess(max(t["axis"] for t in data["tiles"]), .5, context)
                    self.assertGreaterEqual(min(t["inset"] for t in data["tiles"]), 6.5, context)
                    units = [t["unit"] for t in data["tiles"]]
                    self.assertLess(max(units) - min(units), .001, context)
                    self.assertLess(max(t["verticalImbalance"] for t in data["tiles"]), .5, context)
                    heights = [t["h"] for t in data["tiles"]]
                    # The prompt must be easier to read than even the tallest choice.
                    self.assertGreaterEqual(data["q"], max(heights) * 1.15, context)
                    if height == 568:
                        self.assertGreaterEqual(data["q"], 110, context)
                    self.assertGreater(min(heights), .92 * max(heights), context)
                    if height >= 568 and not data["pose"].startswith("flag"):
                        short = data["id"].startswith("kid_")
                        target = (67 if short else 89) if width == 320 else (88 if short else 110)
                        self.assertGreaterEqual(min(heights), target, context)
                    self.assertLess(data["optionSelectedShift"], .25, context)
                    self.assertLess(data["pairBaseline"], .5, context)
                    self.assertLess(data["pairHeight"], 1.5, context)
                    self.assertGreaterEqual(data["gap"], 12, context)
                    self.assertFalse(data["verdictOverlap"], context)
                for k in ("qUnit", "rUnit"):
                    values = [r[k] for r in results]
                    self.assertLess(max(values) - min(values), .001)
                for k in ("q", "l", "r"):
                    child_max = max(r[k] for r in results if r["id"].startswith("kid_"))
                    adult_min = min(r[k] for r in results if r["id"].startswith("adult_"))
                    self.assertLess(child_max, .90 * adult_min)

    def test_results_are_announced_and_keyboard_focus_stays(self):
        self.quick_advance(600)
        self.open_game("leftright")
        self.page.evaluate("Math.random = () => 0")  # Flag in the right hand
        self.page.click("#lStart")
        status = self.page.get_by_role("status").and_(self.page.locator("#lStatus"))
        self.assertEqual(status.inner_text(), "")
        self.page.focus('[data-side="left"]')
        self.page.keyboard.press("Enter")
        self.assertEqual(status.inner_text(), "おしい。こたえはみぎて。")
        self.wait_for_next_question("#lMark")
        self.assertEqual(status.inner_text(), "")
        self.assertEqual(self.page.evaluate("document.activeElement.dataset.side"), "left")
        # A player who moves on during the pause is not pulled back to the answers.
        self.page.keyboard.press("Enter")
        self.page.focus("#lReset")
        self.wait_for_next_question("#lMark")
        self.assertEqual(self.page.evaluate("document.activeElement.id"), "lReset")

        self.open_game("mirror")
        self.page.click("#mStart")
        self.page.focus("#mOptions .option >> nth=1")
        self.page.keyboard.press("Enter")
        self.assertRegex(self.page.inner_text("#mStatus"), "^(せいかい|おしい)。")
        self.assertTrue(self.page.inner_text("#mStatus").endswith(self.mirror_label()))
        self.wait_for_next_question("#mMark")
        self.assertTrue(self.page.evaluate("document.activeElement === document.querySelector('#mOptions .option')"))
        self.page.keyboard.press("Enter")
        self.page.focus("#gameHome")
        self.wait_for_next_question("#mMark")
        self.assertEqual(self.page.evaluate("document.activeElement.id"), "gameHome")

    def test_auto_advance_respects_moved_focus(self):
        self.page.clock.install()
        for game, answer, reset in [
            ("leftright", "#lAnswers button", "lReset"),
            ("mirror", "#mOptions button", "mReset"),
        ]:
            with self.subTest(game=game):
                self.open_game(game)
                self.page.click("#lStart" if game == "leftright" else "#mStart")
                self.page.locator(answer).first.focus()
                self.page.keyboard.press("Enter")
                self.page.keyboard.press("Tab")
                self.assertEqual(self.page.evaluate("document.activeElement.id"), reset)
                self.page.clock.fast_forward(3100)
                self.assertEqual(self.page.evaluate("document.activeElement.id"), reset)

    def story_rows(self, width, height, n=3):
        self.page.set_viewport_size({"width": width, "height": height})
        self.open_game("story")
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
        self.open_game("story")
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
        self.open_game("leftright")
        self.page.evaluate("Math.random = () => 0")  # Flag in the right hand
        self.page.click("#lStart")
        self.page.click('[data-side="left"]')
        self.assertEqual(self.page.inner_text("#lCount"), "0 / 1")
        self.assertEqual(self.page.inner_text("#lMark"), "おしい")
        self.assertEqual(self.page.inner_text("#lEn"), "Right hand")
        self.assertIn("右手", self.page.inner_text("#lJp"))
        self.assertTrue(self.page.is_disabled('[data-side="left"]'))
        self.assertTrue(self.page.is_disabled('[data-side="right"]'))
        self.page.click("#lReset")
        self.assertTrue(self.page.is_hidden("#lCount"))
        self.assertEqual(self.page.inner_text("#lCount"), "")
        self.assertEqual(self.page.inner_text("#lMark"), "")
        self.assertEqual(self.page.inner_text("#lEn"), "")

        self.open_game("mirror")
        self.page.click("#mStart")
        self.assertEqual(self.page.locator("#mMirror .fig").count(), 0)  # Hidden until answered
        self.mirror_answer(correct=False).click()
        self.assertEqual(self.page.inner_text("#mCount"), "0 / 1")
        self.assertEqual(self.page.inner_text("#mMark"), "おしい")
        self.assertEqual(self.page.locator("#mOptions .wrong").count(), 1)
        self.assertEqual(self.page.locator("#mOptions .right").count(), 1)
        self.assertEqual(self.page.locator("#mMirror .fig").get_attribute("aria-label"), self.mirror_label())
        self.page.click("#mReset")
        self.assertTrue(self.page.is_hidden("#mCount"))
        self.assertEqual(self.page.inner_text("#mCount"), "")
        self.assertEqual(self.page.locator("#mMirror .fig").count(), 0)

    def test_mirror_anchors_cover_every_canonical_view(self):
        data = self.page.evaluate("""() => CHARACTERS.flatMap(ch =>
            Object.keys(POSE_BASES).flatMap(base => ['', '_back'].map(suffix =>
              FIGURE_ANCHORS[ch.id + '_' + base + suffix])))""")
        self.assertEqual(len(data), 10 * 6 * 2)
        for x, top, bottom in data:
            self.assertTrue(0 < x < 400 and 0 <= top < bottom <= 520)

    def test_quiz_visual_facing_and_flips_match_accessible_pose(self):
        cues = self.page.evaluate("""() => {
          const ch = CHARACTERS[0];
          return POSES.flatMap(pose => [false, true].map(back => {
            const fig = figureEl(ch, pose, back);
            const asset = fig.querySelector('img').getAttribute('src').split('/').pop();
            return {
              id: pose.id, back, asset, flipped: fig.classList.contains('flip'),
              description: fig.getAttribute('aria-label')
            };
          }));
        }""")
        self.assertEqual(len(cues), 22)  # 11 poses × 2 views
        for cue in cues:
            self.assertEqual(cue["flipped"], cue["id"].endswith("L"), cue)
            self.assertTrue(cue["description"].startswith("後ろ姿。" if cue["back"] else "正面。"), cue)
            self.assertTrue(cue["asset"].endswith("_back.png" if cue["back"] else ".png"), cue)
            if not cue["back"]:
                self.assertFalse(cue["asset"].endswith("_back.png"), cue)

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
        self.open_game("story")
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
        self.open_game("leftright")
        self.page.click("#lStart")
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
        self.open_game("story")
        for n in (3, 4, 5):
            self.page.click(f'#sCounts [data-n="{n}"]')
            self.page.click("#sDraw")
            check(f"story {n}")
        self.open_game("leftright")
        self.page.click("#lStart")
        self.page.click('[data-side="left"]')
        check("leftright")
        self.open_game("mirror")
        self.page.click("#mStart")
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
