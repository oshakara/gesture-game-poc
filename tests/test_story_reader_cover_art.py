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

    def test_dedicated_covers_decode_on_shelf_and_through_both_entry_paths(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        self.addCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.shutdown)
        url = f"http://127.0.0.1:{server.server_port}{PROJECT_PATH}#story-reader"
        filenames = {
            "red": "little-red-riding-hood-v1.webp",
            "snow-white": "snow-white-v1.webp",
            "three-pigs": "three-little-pigs-v1.webp",
            "kaguya": "kaguya.webp",
            "urashima": "urashima.webp",
            "kintaro": "kintaro.webp",
            "bremen": "bremen.webp",
            "hansel-gretel": "hansel-gretel.webp",
            "cinderella": "cinderella.webp",
            "northwind": "northwind.webp",
            "tortoise": "tortoise.webp",
            "sarukani": "sarukani.webp",
        }
        dimensions = "async img => { await img.decode(); return [img.naturalWidth, img.naturalHeight]; }"
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
            for story, filename in filenames.items():
                with self.subTest(story=story):
                    page = browser.new_page(
                        viewport={"width": 320, "height": 480}, is_mobile=True, has_touch=True
                    )
                    page.goto(url)
                    tiles = page.locator("#srList [data-story]")
                    tile = tiles.and_(page.locator(f'[data-story="{story}"]'))
                    thumb = tile.locator("img")
                    cover = page.locator("#srCoverArt")
                    title = page.locator("#srCoverTitle")
                    path = f"images/story-reader/covers/{filename}"
                    localized_ja = tile.locator(".readerStoryName").inner_text()
                    expect(thumb).to_have_attribute("src", path)
                    tile.scroll_into_view_if_needed()
                    self.assertEqual(thumb.evaluate(dimensions), [360, 360])

                    tile.tap()
                    expect(title).to_have_text(localized_ja)
                    expect(cover).to_have_attribute("src", path)
                    self.assertEqual(cover.evaluate(dimensions), [360, 360])
                    start = page.locator("#srCoverStart")
                    expect(start).to_be_in_viewport()
                    start.tap()
                    body_img = page.locator("#srImage")
                    expect(body_img).to_be_visible()
                    body_source = body_img.get_attribute("src")
                    self.assertTrue(body_source)
                    self.assertNotEqual(body_source, path)
                    body_img.evaluate(dimensions)
                    page.go_back()
                    expect(tile).to_be_focused()

                    ids = tiles.evaluate_all("tiles => tiles.map(tile => tile.dataset.story)")
                    previous = ids[ids.index(story) - 1]
                    predecessor = tiles.and_(page.locator(f'[data-story="{previous}"]'))
                    predecessor.tap()
                    start.tap()
                    page.locator("#srNextStory").tap()
                    expect(title).to_have_text(localized_ja)
                    expect(cover).to_have_attribute("src", path)
                    expect(page.locator("#srBook")).to_be_hidden()
                    page.locator('#srLanguages [data-language="en"]').tap()
                    expect(title).not_to_have_text(localized_ja)
                    expect(cover).to_have_attribute("src", path)
                    self.assertEqual(cover.evaluate(dimensions), [360, 360])
                    page.close()
            browser.close()
