"""Home-only optional support display, no real payment link in tests."""
import os
import threading
import unittest
from html import escape
from http.server import ThreadingHTTPServer

from playwright.sync_api import sync_playwright

from test_games import StaticFiles


class ParentGuide(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        cls.addClassCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.shutdown)
        cls.url = f"http://127.0.0.1:{server.server_port}/gesture-game-poc/"
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        cls.browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        cls.addClassCleanup(cls.browser.close)

    def open(self, width=390, height=844, *, configured=None, installed=False, top=0, bottom=0):
        page = self.browser.new_page(viewport={"width": width, "height": height},
                                     is_mobile=True, has_touch=True)
        self.addCleanup(page.close)
        if installed or top or bottom:
            cdp = page.context.new_cdp_session(page)
            cdp.send("Emulation.setSafeAreaInsetsOverride", {
                "insets": {"top": top, "topMax": top, "bottom": bottom, "bottomMax": bottom}
            })
        if installed:
            def installed_media(route):
                response = route.fetch()
                route.fulfill(response=response,
                              body=response.text().replace("(display-mode: standalone) and ", ""))
            page.route(self.url + "style.css", installed_media)
        if configured is not None:
            def inject_test_only_url(route):
                response = route.fetch()
                replacement = 'data-support-url="' + escape(configured, quote=True) + '"'
                route.fulfill(response=response,
                              body=response.text().replace('data-support-url=""', replacement))
            page.route(self.url, inject_test_only_url)
        page.goto(self.url)
        page.evaluate("document.fonts.ready")
        return page

    def test_closed_disclosure_fits_with_all_eight_tiles(self):
        for width, height, installed, top, bottom in [
            (320, 480, False, 0, 0), (360, 480, False, 0, 0),
            (390, 480, False, 0, 24), (320, 520, True, 18, 22),
            (390, 787, True, 24, 24), (442, 720, True, 56, 40),
            (674, 842, False, 0, 0),
        ]:
            with self.subTest(width=width, height=height, installed=installed):
                page = self.open(width, height, installed=installed, top=top, bottom=bottom)
                for reload in (False, True):
                    if reload:
                        page.reload()
                        page.evaluate("document.fonts.ready")
                    snapshot = page.evaluate("""() => ({
                      scrollRange: document.scrollingElement.scrollHeight - document.documentElement.clientHeight,
                      tileCount: document.querySelectorAll(".gameTile").length,
                      tileEnd: document.querySelector(".gameTiles").getBoundingClientRect().bottom,
                      summary: document.querySelector("#parentGuide summary").getBoundingClientRect().toJSON()
                    })""")
                    self.assertEqual(snapshot["tileCount"], 8)
                    self.assertEqual(snapshot["scrollRange"], 0, snapshot)
                    self.assertGreaterEqual(snapshot["summary"]["height"], 44)
                    self.assertGreaterEqual(snapshot["summary"]["top"], snapshot["tileEnd"] - .5)
                    self.assertLessEqual(snapshot["summary"]["bottom"] + bottom, height + .5)

    def test_keyboard_and_game_navigation(self):
        page = self.open(320, 480)
        guide = page.locator("#parentGuide")
        summary = guide.locator("summary")
        self.assertEqual(summary.inner_text(), "保護者の方へ")
        self.assertFalse(guide.evaluate("e => e.open"))
        summary.focus()
        page.keyboard.press("Enter")
        self.assertTrue(guide.evaluate("e => e.open"))
        self.assertTrue(guide.get_by_text("すべて無料", exact=False).is_visible())
        self.assertTrue(guide.locator(".parentSupport").is_hidden())
        self.assertIsNone(guide.locator(".parentSupport a").get_attribute("href"))
        page.keyboard.press("Space")
        self.assertFalse(guide.evaluate("e => e.open"))
        page.locator(".gameTile").last.tap()
        self.assertTrue(page.locator("#game-story-reader").is_visible())
        self.assertTrue(guide.is_hidden())
        page.locator("#gameHome").tap()
        self.assertTrue(summary.is_visible())
        page.goto(self.url + "#season")
        self.assertTrue(guide.is_hidden())

    def test_allow_only_explicit_external_https_and_never_visit_it(self):
        for configured in ("", "payment", "http://test.invalid/a", "https://name:secret@test.invalid/", "//test.invalid/support", "javascript:alert(1)", self.url):
            with self.subTest(configured=configured):
                page = self.open(configured=configured)
                guide = page.locator("#parentGuide")
                guide.locator("summary").tap()
                self.assertTrue(guide.locator(".parentSupport").is_hidden())
                self.assertIsNone(guide.locator(".parentSupport a").get_attribute("href"))
        page = self.open(configured="https://support.example.invalid/creator")
        guide = page.locator("#parentGuide")
        self.assertTrue(guide.locator(".parentSupport").is_hidden())
        guide.locator("summary").tap()
        link = guide.get_by_role("link", name="制作を応援する（外部サイト）")
        self.assertTrue(link.is_visible())
        self.assertEqual(link.get_attribute("href"), "https://support.example.invalid/creator")
        self.assertEqual(link.get_attribute("target"), "_blank")
        self.assertIn("noreferrer", link.get_attribute("rel").split())
        self.assertTrue(guide.get_by_text("任意で1回だけ", exact=False).is_visible())


if __name__ == "__main__":
    unittest.main()
