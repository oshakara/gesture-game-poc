"""Keep the book visible when an unfolded screen crosses the tablet breakpoint."""
import os
import threading
import unittest
from http.server import ThreadingHTTPServer

from playwright.sync_api import expect, sync_playwright
from test_games import StaticFiles


class StoryReaderFold(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.url = f"http://127.0.0.1:{cls.server.server_port}/index.html"
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(executable_path=os.getenv("CHROMIUM"))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def test_open_book_keeps_art_and_caption_across_tablet_breakpoint(self):
        page = self.browser.new_page(
            viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
        )
        self.addCleanup(page.close)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(self.url)
        page.locator('a[data-game="story-reader"]').tap()
        page.locator('#srList [data-story="ikkyu-bridge"]').tap()
        page.locator("#srCoverStart").tap()
        expect(page.locator("#srBookTitle")).to_have_text("いっきゅうさんと はしの ふだ")
        page.locator("#srNext").tap()
        page.locator('#srLanguages [data-language="en"]').tap()
        image = page.locator("#srImage")
        caption = page.locator("#srCaption")
        img_src, text = image.get_attribute("src"), caption.inner_text()
        self.assertTrue(text)
        for width, height in ((390, 844), (699, 780), (700, 699), (700, 700),
                              (768, 780), (820, 820), (1280, 800), (390, 844)):
            with self.subTest(width=width, height=height):
                page.set_viewport_size({"width": width, "height": height})
                expect(page.locator("#srProgress")).to_contain_text("2 / 5")
                expect(page.locator("#game-story-reader")).to_have_attribute("lang", "en")
                expect(image).to_have_attribute("src", img_src)
                self.assertEqual(caption.inner_text(), text)
                self.assertEqual(image.evaluate("async img => { await img.decode(); return img.naturalWidth; }"), 360)
                page_box = page.locator(".readerPage").bounding_box()
                caption_box = caption.bounding_box()
                image_box = image.bounding_box()
                self.assertGreaterEqual(image_box["height"], 180)
                self.assertGreaterEqual(image_box["y"], page_box["y"])
                self.assertLessEqual(caption_box["y"] + caption_box["height"],
                                     page_box["y"] + page_box["height"])
                next_box = page.locator("#srNext").bounding_box()
                self.assertLessEqual(next_box["y"] + next_box["height"], height)
                self.assertEqual(page.evaluate("document.documentElement.scrollWidth"), width)
        # The wide shelf and a fresh book opened on the unfolded display also work.
        page.set_viewport_size({"width": 820, "height": 820})
        page.locator("#gameHome").tap()
        expect(page.locator("#srList")).to_be_visible()
        page.locator('#srList [data-story="ikkyu-bridge"]').tap()
        page.locator("#srCoverStart").tap()
        expect(page.locator("#srProgress")).to_contain_text("1 / 5")
        self.assertGreaterEqual(image.bounding_box()["height"], 180)
        self.assertEqual(errors, [])
