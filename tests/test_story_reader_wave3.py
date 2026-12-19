"""Dedicated bilingual body regression for the unpublished third Reader wave."""
import os
import threading
import unittest
from http.server import ThreadingHTTPServer

from playwright.sync_api import expect, sync_playwright

from test_games import PROJECT_PATH, StaticFiles

WAVE = {"cinderella":[["housework",None],["invitation","images/story-order/cinderella-invitation.webp"],["fairy",None],["carriage","images/story-order/cinderella-carriage.webp"],["deadline",None],["dance","images/story-order/cinderella-dance.webp"],["stairs","images/story-order/cinderella-stairs-clear.webp"],["search",None],["fit","images/story-order/cinderella-fit-clear.webp"],["wedding","images/story-reader/cinderella-wedding-v1.webp"]],"bremen":[["donkey",None],["dog",None],["cat",None],["rooster",None],["walk","images/story-order/bremen-walk.webp"],["peek","images/story-order/bremen-peek.webp"],["stack","images/story-order/bremen-stack-clear.webp"],["flee","images/story-order/bremen-flee-polish-v2.webp"],["meal","images/story-order/bremen-meal.webp"],["stay",None]],"hansel-gretel":[["abandon-plan",None],["stones",None],["pebbles","images/story-reader/hansel-gretel-pebbles-v1.webp"],["trail",None],["crumbs","images/story-order/hansel-gretel-crumbs.webp"],["house","images/story-order/hansel-gretel-house.webp"],["taste",None],["cage","images/story-order/hansel-gretel-cage.webp"],["bone",None],["oven-trick",None],["oven","images/story-order/hansel-gretel-oven-clear.webp"],["rescue",None],["treasure",None],["home","images/story-order/hansel-gretel-home.webp"]]}


class ReaderLongformWave3(unittest.TestCase):
    def test_all_planned_scenes_and_legacy_art_in_both_languages(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        self.addCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.shutdown)
        url = f"http://127.0.0.1:{server.server_port}{PROJECT_PATH}"
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
            for width, height in [(320, 480), (820, 820)]:
                for lang in ["ja", "en"]:
                    with self.subTest(width=width, lang=lang), browser.new_context(
                        viewport={"width": width, "height": height}, is_mobile=True, has_touch=True
                    ) as ctx:
                        page = ctx.new_page()
                        errors = []
                        page.on("pageerror", lambda error: errors.append(str(error)))
                        page.goto(url)
                        page.locator('a[data-game="story-reader"]').tap()
                        page.locator(f'#srLanguages [data-language="{lang}"]').tap()
                        for story, scenes in WAVE.items():
                            tile = page.locator(f'#srList [data-story="{story}"]')
                            tile.tap()
                            start = page.locator("#srCoverStart")
                            if start.is_visible():
                                start.tap()
                            expect(page.locator("#game-story-reader")).to_have_attribute("lang", lang)
                            for i, (scene, art) in enumerate(scenes, 1):
                                self.assertEqual(page.evaluate("history.state.asobiReaderScene"), scene)
                                expect(page.locator("#srProgress")).to_contain_text(f"{i} / {len(scenes)}")
                                caption = page.locator("#srCaption")
                                expect(caption).not_to_be_empty()
                                if lang == "en":
                                    self.assertRegex(caption.inner_text(), r"[A-Za-z]")
                                else:
                                    self.assertRegex(caption.inner_text(), r"[ぁ-ゟ]")
                                image = page.locator("#srImage")
                                placeholder = page.locator("#srArtPlaceholder")
                                if art:
                                    expect(placeholder).to_be_hidden()
                                    expect(image).to_have_attribute("src", art)
                                    self.assertEqual(image.evaluate(
                                        "async img => { await img.decode(); return img.naturalWidth; }"), 360)
                                else:
                                    expect(placeholder).to_be_visible()
                                    expect(image).to_be_hidden()
                                    self.assertIsNone(image.get_attribute("src"))
                                self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                                if i < len(scenes):
                                    page.locator("#srNext").tap()
                            page.locator("#gameHome").tap()
                            expect(tile).to_be_visible()
                        self.assertEqual(errors, [])
            browser.close()


if __name__ == "__main__":
    unittest.main()
