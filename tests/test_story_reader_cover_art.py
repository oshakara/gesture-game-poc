"""Reader shelf and title art is separate from body art."""
import os
import threading
import unittest
from http.server import ThreadingHTTPServer

from playwright.sync_api import expect, sync_playwright

from test_games import PROJECT_PATH, StaticFiles


class ReaderCoverArt(unittest.TestCase):
    def test_momotaro_cover_matches_shelf_both_paths_and_not_body_art(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        self.addCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.shutdown)
        url = f"http://127.0.0.1:{server.server_port}{PROJECT_PATH}#story-reader"
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
            page = browser.new_page(viewport={"width": 320, "height": 480}, is_mobile=True, has_touch=True)
            page.goto(url)
            books = page.locator("#srList [data-story]")
            tile = books.and_(page.locator('[data-story="peach"]'))
            thumbnail = tile.locator("img").get_attribute("src")
            cover = page.locator("#srCoverArt")
            title = page.locator("#srCoverTitle")
            dedicated = "images/story-reader/covers/momotaro-v1.webp"
            self.assertEqual(thumbnail, dedicated)
            tile.scroll_into_view_if_needed()
            self.assertEqual(tile.locator("img").evaluate(
                "async img => { await img.decode(); return img.naturalWidth; }"), 360)
            body_art = page.evaluate("""() => storyReadingPages(
              STORY_READING_STORIES.find(item => item.id === "peach"))[0].image""")
            self.assertNotEqual(body_art, dedicated)
            title_ja = tile.locator(".readerStoryName").inner_text()

            tile.tap()
            expect(title).to_have_text(title_ja)
            expect(page.locator("#srCover")).not_to_contain_text("あたらしい おはなし")
            expect(title).to_have_js_property("tagName", "H3")
            expect(cover).to_have_attribute("src", dedicated)
            expect(cover).to_have_attribute("alt", "")
            self.assertEqual(cover.evaluate("async img => { await img.decode(); return [img.naturalWidth, img.naturalHeight]; }"), [360, 360])
            page.locator('#srLanguages [data-language="en"]').tap()
            expect(title).to_have_text("Momotaro")
            expect(page.locator("#srCover")).not_to_contain_text("New story")
            expect(cover).to_have_attribute("src", dedicated)
            page.locator("#srCoverStart").tap()
            expect(page.locator("#srImage")).to_have_attribute("src", body_art)
            expect(cover).to_be_hidden()
            page.go_back()
            expect(tile).to_be_focused()

            # Find Momotaro's predecessor in the English shelf ordering, then
            # test the other entry through the actual Next Story button.
            ids = books.evaluate_all("buttons => buttons.map(button => button.dataset.story)")
            previous = ids[ids.index("peach") - 1]
            predecessor = books.and_(page.locator(f'[data-story="{previous}"]'))
            previous_thumbnail = predecessor.locator("img").get_attribute("src")
            predecessor.tap()
            expect(cover).to_have_attribute("src", previous_thumbnail)
            page.locator("#srCoverStart").tap()
            page.locator("#srNextStory").tap()
            expect(title).to_have_text("Momotaro")
            expect(page.locator("#srCover")).not_to_contain_text("New story")
            expect(cover).to_have_attribute("src", dedicated)
            expect(page.locator("#srBook")).to_be_hidden()
            page.locator('#srLanguages [data-language="ja"]').tap()
            expect(title).to_have_text(title_ja)
            expect(page.locator("#srCover")).not_to_contain_text("あたらしい おはなし")
            expect(cover).to_have_attribute("src", dedicated)
            browser.close()
