"""Browser and card asset regression tests for story ordering."""
import os
from pathlib import Path
import threading
import unittest

from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer
from test_games import StaticFiles

class StoryOrderTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        os.chdir(Path(__file__).resolve().parents[1])
        server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        cls.addClassCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.shutdown)
        cls.url = f"http://127.0.0.1:{server.server_port}/gesture-game-poc/"
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        cls.browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        cls.addClassCleanup(cls.browser.close)

    def open(self, width=320, height=568, touch=True):
        page = self.browser.new_page(viewport={"width": width, "height": height},
                                     has_touch=touch, is_mobile=touch,
                                     reduced_motion="reduce")
        self.addCleanup(page.close)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("response", lambda response: errors.append(response.url) if response.status >= 400 else None)
        page.goto(self.url, wait_until="networkidle")
        tile = page.locator('.gameTile[data-game="story-order"]')
        self.assertEqual(tile.locator('img').evaluate("img=>img.naturalWidth>0"), True)
        tile.click()
        self.assertEqual(page.locator("#soIntro").is_visible(), True)
        self.assertEqual(page.locator("#soPlay").is_hidden(), True)
        page.evaluate("Math.random=()=>0")
        if page.locator('#soCounts [data-count="3"]').is_visible():
            page.locator('#soCounts [data-count="3"]').click()
        return page, errors

    def test_three_categories_touch_reorder_and_feedback(self):
        keys = {
            "japan": ["river", "home", "trip"],
            "aesop": ["low", "stones", "drink"],
            "grimm": ["walk", "stack", "meal"],
        }
        for width, height in ((320, 568), (390, 844)):
            page, errors = self.open(width, height)
            for category, order in keys.items():
                with self.subTest(width=width, category=category):
                    page.locator(f'#soCategories [data-category="{category}"]').tap()
                    page.locator('#soStart').tap()
                    self.assertEqual(page.locator('#soPool img').count(), 3)
                    self.assertTrue(all(img.evaluate("async im=>{ await im.decode(); return im.naturalWidth>0; }")
                                        for img in page.locator('#soPool img').all()))
                    for control in page.locator('#soPool button').all():
                        self.assertGreaterEqual(control.bounding_box()["height"], 44)
                    self.assertEqual(page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"), [width, height])
                    self.assertTrue(page.locator('#soCheck').is_disabled())
                    for scene in reversed(order):
                        page.locator(f'#soPool [data-scene="{scene}"]').tap()
                    page.locator('#soCheck').tap()
                    self.assertIn("もういちど", page.locator('#soFeedback').inner_text())
                    self.assertTrue(page.locator("#soAnswer").is_hidden())
                    self.assertEqual(page.locator("#soAnswerTitle").text_content(), "")
                    page.locator('#soSlots button').first.tap()
                    self.assertEqual(page.locator("#soSlots > :first-child").inner_text(), "1")
                    self.assertEqual(page.locator("#soSlots > :nth-child(2)").get_attribute("data-scene"), order[1])
                    self.assertEqual(page.locator("#soSlots > :nth-child(3)").get_attribute("data-scene"), order[0])
                    self.assertTrue(page.locator('#soCheck').is_disabled())
                    for scene in reversed(order[:2]):
                        page.locator(f'#soSlots [data-scene="{scene}"]').tap()
                    for scene in order:
                        page.locator(f'#soPool [data-scene="{scene}"]').tap()
                    reset_before = page.locator("#soReset").bounding_box()
                    page.locator('#soCheck').tap()
                    self.assertEqual(page.locator("#soReset").bounding_box()["x"], reset_before["x"])
                    self.assertIn("せいかい", page.locator('#soFeedback').inner_text())
                    self.assertEqual(page.locator('#soNext').is_visible(), True)
                    self.assertTrue(page.locator("#soAnswer").is_visible())
                    self.assertEqual(page.locator("#soAnswerSteps li").evaluate_all("e=>e.map(x=>x.dataset.scene)"), order)
                    self.assertEqual(page.evaluate("document.activeElement.id"), "soAnswerTitle")
                    page.locator('#soNext').tap()
                    self.assertEqual(page.locator('#soPool img').count(), 3)
                    self.assertTrue(page.locator('#soCheck').is_disabled())
                    self.assertTrue(page.locator("#soAnswer").is_hidden())
                    page.locator('#soReset').tap()
                    self.assertTrue(page.locator('#soIntro').is_visible())
                    self.assertEqual(page.locator('#soCategories [aria-pressed="true"]').get_attribute("data-category"), category)
            self.assertEqual(errors, [])

    def test_move_announcements_are_not_visible_game_feedback(self):
        for touch in (True, False):
            with self.subTest(touch=touch):
                page, errors = self.open(touch=touch)
                page.locator('#soCategories [data-category="japan"]').click()
                page.locator('#soStart').click()
                moves = page.locator("#soMoveStatus")
                result = page.locator("#soFeedback")
                self.assertEqual(moves.get_attribute("role"), "status")
                self.assertEqual(moves.get_attribute("aria-live"), "polite")
                self.assertEqual(moves.get_attribute("aria-atomic"), "true")
                self.assertIsNone(moves.get_attribute("aria-hidden"))
                self.assertNotIn("hidden", moves.evaluate("el=>el.getAttributeNames()"))
                self.assertIn("srOnly", moves.get_attribute("class"))
                self.assertEqual(moves.evaluate("el=>getComputedStyle(el).clipPath"), "inset(50%)")

                def activate(button):
                    button.tap() if touch else button.press("Enter")

                initial_box = page.locator("#soCheck").bounding_box()
                activate(page.locator('#soPool [data-scene="trip"]'))
                self.assertEqual(result.inner_text(), "")
                self.assertIn("1ばんに", moves.text_content())
                self.assertEqual(page.locator("#soCheck").bounding_box(), initial_box)
                activate(page.locator('#soSlots [data-scene="trip"]'))
                self.assertEqual(result.inner_text(), "")
                self.assertIn("1ばんの えを もどしたよ", moves.text_content())
                self.assertEqual(page.locator("#soCheck").bounding_box(), initial_box)

                for scene in ("trip", "home", "river"):
                    activate(page.locator(f'#soPool [data-scene="{scene}"]'))
                activate(page.locator('#soSlots [data-scene="home"]'))
                self.assertIn("2ばんの", moves.text_content())
                self.assertEqual(page.locator("#soSlots > :nth-child(2)").inner_text(), "2")
                self.assertTrue(page.locator("#soCheck").is_disabled())
                activate(page.locator('#soPool [data-scene="home"]'))
                self.assertIn("2ばんに", moves.text_content())
                self.assertEqual(page.locator("#soSlots > :nth-child(2)").get_attribute("data-scene"), "home")
                self.assertEqual(result.inner_text(), "")
                activate(page.locator("#soCheck"))
                self.assertIn("もういちど", result.inner_text())
                self.assertEqual(moves.text_content(), "")
                for scene in ("trip", "home", "river"):
                    activate(page.locator(f'#soSlots [data-scene="{scene}"]'))
                self.assertEqual(result.inner_text(), "")
                for scene in ("river", "home", "trip"):
                    activate(page.locator(f'#soPool [data-scene="{scene}"]'))
                activate(page.locator("#soCheck"))
                self.assertIn("せいかい", result.inner_text())
                self.assertEqual(moves.text_content(), "")
                self.assertEqual(errors, [])

    def test_all_nine_pictures_keep_the_same_fit_from_pool_to_feedback(self):
        orders = {"japan": ("river", "home", "trip"),
                  "aesop": ("low", "stones", "drink"),
                  "grimm": ("walk", "stack", "meal")}
        bounds_js = """card => {
          const pic = card.querySelector('img');
          const frame = card.getBoundingClientRect(), image = pic.getBoundingClientRect();
          return [frame.width, frame.height, image.width, image.height,
                  image.left - frame.left, frame.right - image.right,
                  image.top - frame.top, frame.bottom - image.bottom];
        }"""
        for width, height in ((320, 480), (320, 568), (390, 844)):
            page, errors = self.open(width, height)
            for category, order in orders.items():
                with self.subTest(width=width, height=height, category=category):
                    page.locator(f'#soCategories [data-category="{category}"]').tap()
                    page.locator('#soStart').tap()
                    start = {}
                    for name in order:
                        button = page.locator(f'#soPool [data-scene="{name}"]')
                        button.locator('img').evaluate("im=>im.decode()")
                        start[name] = button.evaluate(bounds_js)
                        w, h, iw, ih, left, right, top, bottom = start[name]
                        self.assertAlmostEqual(w, h, delta=.1)
                        self.assertAlmostEqual(iw, ih, delta=.1)
                        self.assertGreaterEqual(min(left, right, top, bottom), 7)
                        self.assertAlmostEqual(left, right, delta=.1)
                        self.assertAlmostEqual(top, bottom, delta=.1)
                        self.assertGreaterEqual(iw, 72)
                    for name in order:
                        page.locator(f'#soPool [data-scene="{name}"]').tap()
                        placed = page.locator(f'#soSlots [data-scene="{name}"]')
                        for actual, original in zip(placed.evaluate(bounds_js), start[name]):
                            self.assertAlmostEqual(actual, original, delta=.1)
                    boxes = page.locator('#soSlots button').evaluate_all(
                        "nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return [r.x+scrollX,r.y+scrollY,r.width,r.height];})")
                    page.locator('#soCheck').tap()
                    self.assertIn('せいかい', page.locator('#soFeedback').inner_text())
                    self.assertEqual(page.locator('#soSlots button').evaluate_all(
                        "nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return [r.x+scrollX,r.y+scrollY,r.width,r.height];})"), boxes)
                    # The answer is deliberately scrollable on small screens.
                    self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                    self.assertGreaterEqual(page.evaluate("document.documentElement.scrollHeight"), height)
                    page.locator('#soReset').tap()
            self.assertEqual(errors, [])

    def test_all_mode_draws_a_different_story_on_next(self):
        page, errors = self.open()
        self.assertEqual(page.locator('#soCategories [aria-pressed="true"]').get_attribute("data-category"), "all")
        page.evaluate("Math.random=()=>0")
        page.locator('#soStart').tap()
        self.assertEqual(page.locator('#soPool button').evaluate_all("e=>e.map(x=>x.dataset.scene)"),
                         ["home", "trip", "river"])
        for scene in ("river", "home", "trip"):
            page.locator(f'#soPool [data-scene="{scene}"]').tap()
        page.locator('#soCheck').tap()
        self.assertEqual(page.locator('#soNext').inner_text(), "つぎの おはなし")
        page.locator('#soNext').tap()
        self.assertEqual(set(page.locator('#soPool button').evaluate_all("e=>e.map(x=>x.dataset.scene)")),
                         {"low", "stones", "drink"})
        self.assertEqual(errors, [])

    def test_manifest_only_enables_complete_file_backed_cuts(self):
        page, errors = self.open()
        manifest = page.evaluate("""
          () => [STORY_ORDER_STORIES, STORY_ORDER_AVAILABLE]
        """)
        stories, enabled = manifest
        self.assertEqual(len(stories), 9)
        self.assertEqual(len({story["id"] for story in stories}), 9)
        for category in ("japan", "aesop", "grimm"):
            self.assertEqual(sum(story["category"] == category for story in stories), 3)
        visible = set()
        for story in stories:
            for count, cut in story["cuts"].items():
                self.assertEqual(len(set(cut)), int(count))
                self.assertTrue(all(scene in story["scenes"] for scene in cut))
            for count in enabled.get(story["id"], []):
                for scene in story["cuts"][str(count)]:
                    visible.add(f'{story["id"]}-{scene}.webp')
        self.assertEqual(len(visible), 33)
        self.assertEqual(visible, {p.name for p in Path("images/story-order").glob("*.webp")})
        for filename in sorted(visible):
            response = page.request.get(f"{self.url}images/story-order/{filename}")
            self.assertEqual(response.status, 200)
            self.assertEqual(response.headers.get("content-type"), "image/webp")
        self.assertEqual(errors, [])

    def test_curated_variants_phone_geometry_and_result_captions(self):
        for width, height in ((320, 480), (320, 568), (390, 844)):
            page, errors = self.open(width, height)
            data = page.evaluate("""
              () => [STORY_ORDER_STORIES, STORY_ORDER_AVAILABLE]
            """)
            stories, enabled = data
            for count in (3, 4):
                group = [story for story in stories if count in enabled.get(story["id"], [])]
                if not group:
                    self.assertTrue(page.locator(f'#soCounts [data-count="{count}"]').is_hidden())
                    continue
                first = group[0]
                # Use the category for this candidate, so no prior all-deck history affects it.
                page.evaluate("Math.random=()=>0")
                page.locator(f'#soCategories [data-category="{first["category"]}"]').click()
                button = page.locator(f'#soCounts [data-count="{count}"]')
                if button.is_visible():
                    button.click()
                page.locator("#soStart").tap()
                card = page.locator("#soPool button").first
                positions = page.locator("#soPool button").evaluate_all(
                    "e=>e.map(x=>[x.offsetLeft,x.offsetTop,x.offsetWidth,x.offsetHeight])")
                self.assertEqual(len(positions), count)
                self.assertEqual(len({round(p[2], 1) for p in positions}), 1)
                self.assertGreaterEqual(card.bounding_box()["width"], 70)
                self.assertGreaterEqual(card.bounding_box()["height"], 70)
                self.assertEqual(len({p[1] for p in positions}), 2 if count > 3 else 1)
                self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                if count == 4 and height >= 568:
                    self.assertEqual(page.evaluate("document.documentElement.scrollHeight"), height)
                self.assertTrue(page.locator("#soAnswer").is_hidden())
                card_ids = page.locator("#soPool button").evaluate_all("e=>e.map(x=>x.dataset.scene)")
                story = next(x for x in group if set(x["cuts"][str(count)]) == set(card_ids))
                expected = story["cuts"][str(count)]
                for scene in expected:
                    scene_btn = page.locator(f'#soPool [data-scene="{scene}"]')
                    self.assertTrue(scene_btn.locator("img").evaluate("async im=>{ await im.decode(); return im.naturalWidth>=360; }"))
                    scene_btn.tap()
                self.assertTrue(page.locator("#soCheck").is_enabled())
                page.locator("#soCheck").tap()
                self.assertEqual(page.locator("#soAnswerTitle").inner_text(), story["title"])
                self.assertEqual(page.locator("#soAnswerSteps li").evaluate_all("e=>e.map(x=>x.dataset.scene)"), expected)
                captions = [story.get("copy", {}).get(str(count), {}).get(scene, story["scenes"][scene][1])
                            for scene in expected]
                self.assertEqual(page.locator("#soAnswerSteps p").all_text_contents(), captions)
                page.locator("#soReset").tap()
            self.assertEqual(errors, [])

    def test_keyboard_selection_undo_and_app_back(self):
        page, errors = self.open(touch=False)
        page.locator('#soStart').press('Enter')
        self.assertEqual(page.evaluate('document.activeElement.parentElement.id'), 'soPool')
        page.keyboard.press('Enter')
        self.assertEqual(page.locator('#soSlots button').count(), 1)
        page.locator('#soSlots button').first.press('Enter')
        self.assertEqual(page.evaluate('document.activeElement.parentElement.id'), 'soPool')
        self.assertEqual(page.locator('#soSlots button').count(), 0)
        page.keyboard.press('Enter')
        page.locator('#gameHome').click()
        page.locator('#gamePicker').wait_for()
        page.locator('.gameTile[data-game="story-order"]').click()
        self.assertTrue(page.locator('#soPlay').is_visible())
        self.assertEqual(page.locator('#soSlots button').count(), 1)
        self.assertEqual(errors, [])

if __name__ == "__main__":
    unittest.main()
