"""Long-form Reader smoke test; Chromium, not an Android device."""
import os
import threading
import unittest
from http.server import ThreadingHTTPServer

from playwright.sync_api import expect, sync_playwright

from test_story_reader import StaticFiles


class ReaderLongformWave1(unittest.TestCase):
    def test_all_three_books_and_legacy_resume(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        self.addCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.shutdown)
        url = f"http://127.0.0.1:{server.server_port}/gesture-game-poc/#story-reader"
        cases = [
            ("snow-white", 12, "wake-prince", 3, 11),
            ("red", 11, "hug", 4, 10),
            ("three-pigs", 11, "safe-pot", 4, 10),
        ]
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
            for story, total, stable, numeric, restored_position in cases:
                with self.subTest(story=story):
                    page = browser.new_page(viewport={"width": 320, "height": 480}, is_mobile=True, has_touch=True)
                    page.goto(url)
                    tile = page.locator(f'#srList [data-story="{story}"]')
                    tile.scroll_into_view_if_needed()
                    self.assertEqual(tile.locator("img").evaluate(
                        "async e => { await e.decode(); return e.naturalWidth; }"), 360)
                    tile.click()
                    cover = page.locator("#srCover")
                    if cover.is_visible():
                        expect(page.locator("#srBook")).to_be_hidden()
                        page.locator("#srCoverStart").click()
                        expect(cover).to_be_hidden()
                    expect(page.locator("#srProgress")).to_have_text(f"1 / {total}")
                    expect(page.locator("#srCaption")).not_to_be_empty()
                    page.evaluate("""([scene, index]) => {
                      const state = {...history.state, asobiReaderPage: index, asobiReaderScene: scene};
                      history.replaceState(state, "");
                    }""", [stable, numeric])
                    page.reload()
                    expect(page.locator("#srProgress")).to_have_text(f"{restored_position} / {total}")
                    page.locator('#srLanguages [data-language="en"]').click()
                    expect(page.locator("#srProgress")).to_have_text(f"{restored_position} / {total}")
                    english = page.locator("#srCaption").inner_text()
                    self.assertRegex(english, "[A-Z]")
                    page.evaluate("""index => {
                      const state = {...history.state, asobiReaderPage: index};
                      delete state.asobiReaderScene;
                      history.replaceState(state, "");
                    }""", numeric)
                    page.reload()
                    expect(page.locator("#srProgress")).to_have_text(f"{restored_position} / {total}")
                    expect(page.locator("#srCaption")).to_have_text(english)
                    page.locator("#gameHome").click()
                    expect(tile).to_be_visible()


if __name__ == "__main__":
    unittest.main()
