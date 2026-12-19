"""Whole-book, bilingual Reader acceptance for the isolated Red candidate."""
import os
import threading
import unittest
from http.server import ThreadingHTTPServer

from playwright.sync_api import expect, sync_playwright

from test_games import PROJECT_PATH, StaticFiles

PAGES = [["basket","images/story-order/red-basket.webp"],["path","images/story-reader/red-path.webp"],["meet-wolf","images/story-reader/red-meet-wolf.webp"],["flowers","images/story-order/red-flowers.webp"],["grandma","images/story-reader/red-grandma-v1.webp"],["bed","images/story-order/red-bed.webp"],["ears","images/story-reader/red-ears.webp"],["mouth","images/story-reader/red-mouth.webp"],["snore","images/story-order/red-snore.webp"],["hug","images/story-order/red-hug.webp"],["promise","images/story-reader/red-promise.webp"]]

class ReaderCompleteRed(unittest.TestCase):
    def test_complete_book_on_phone_and_fold_in_both_languages(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        self.addCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.shutdown)
        url = f"http://127.0.0.1:{server.server_port}{PROJECT_PATH}"
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
            for width, height in [(320, 480), (820, 820)]:
                for language in ("ja", "en"):
                    with self.subTest(width=width, language=language), browser.new_context(
                        viewport={"width": width, "height": height}, is_mobile=True, has_touch=True
                    ) as context:
                        page = context.new_page()
                        errors = []
                        page.on("pageerror", lambda error: errors.append(str(error)))
                        page.goto(url)
                        page.locator('a[data-game="story-reader"]').tap()
                        page.locator(f'#srLanguages [data-language="{language}"]').tap()
                        page.locator('#srList [data-story="red"]').tap()
                        cover = page.locator("#srCoverArt")
                        expect(cover).to_be_visible()
                        self.assertEqual(cover.evaluate("async e => { await e.decode(); return e.naturalWidth; }"), 360)
                        page.locator("#srCoverStart").tap()
                        body = page.locator("#srImage")
                        for i, (scene, path) in enumerate(PAGES, 1):
                            self.assertEqual(page.evaluate("history.state.asobiReaderScene"), scene)
                            expect(page.locator("#srProgress")).to_contain_text(f"{i} / 11")
                            expect(page.locator("#srArtPlaceholder")).to_be_hidden()
                            expect(body).to_have_attribute("src", path)
                            self.assertEqual(body.evaluate("async e => { await e.decode(); return e.naturalWidth; }"), 360)
                            expect(page.locator("#srCaption")).not_to_be_empty()
                            self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                            if scene == "bed":
                                page.reload()
                                self.assertEqual(page.evaluate("history.state.asobiReaderScene"), "bed")
                                expect(page.locator("#srProgress")).to_have_text("6 / 11")
                                expect(body).to_have_attribute("src", path)
                            if i < len(PAGES):
                                page.locator("#srNext").tap()
                        self.assertEqual(errors, [])
            browser.close()


if __name__ == "__main__":
    unittest.main()
