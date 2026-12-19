"""Local synthetic installed-mode coverage, not an Android native gesture."""
import json
import os
import threading
import unittest
from http.server import ThreadingHTTPServer

from playwright.sync_api import sync_playwright
from test_games import StaticFiles


class RefreshDiagnostic(unittest.TestCase):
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

    def open(self, route="", *, width=320, height=480, installed=True, android=True):
        ctx = self.browser.new_context(
            viewport={"width": width, "height": height}, is_mobile=True, has_touch=True,
            user_agent="Android diagnostic test" if android else "test browser",
        )
        self.addCleanup(ctx.close)
        p = ctx.new_page()
        if installed:
            p.add_init_script("""const actualMatch = window.matchMedia.bind(window);
            window.matchMedia = query => query === '(display-mode: standalone)'
              ? {matches:true, addEventListener(){}} : actualMatch(query);""")
        p.goto(self.url + route)
        p.evaluate("document.fonts.ready")
        return p

    @staticmethod
    def read(page):
        return json.loads(page.evaluate("sessionStorage.getItem('asobi-refresh-diagnostic-v1')") or "null")

    @staticmethod
    def tap(page, location, count):
        locator = page.locator(location)
        for _ in range(count):
            locator.tap()

    def turn_on(self, page, header=".top .appName"):
        page.once("dialog", lambda dialog: dialog.accept())
        self.tap(page, header, 5)
        page.locator("#refreshDiagnostic").wait_for()

    def test_stays_off_before_confirmation_and_on_other_surfaces(self):
        page = self.open()
        home = "#gamePicker .appName"
        self.assertIsNone(self.read(page))
        self.tap(page, home, 4)
        self.assertEqual(page.locator("#refreshDiagnostic").count(), 0)
        page.once("dialog", lambda dialog: dialog.dismiss())
        self.tap(page, home, 1)
        self.assertIsNone(self.read(page))
        for kwargs in ({"installed": False}, {"android": False}):
            page = self.open(**kwargs)
            self.tap(page, home, 5)
            self.assertIsNone(self.read(page))
            self.assertEqual(page.locator("#refreshDiagnostic").count(), 0)

    def test_season_marks_real_reload_then_stops_and_clears(self):
        page = self.open("#season", width=443, height=850)
        geometry = lambda: page.evaluate("""() => [document.scrollingElement.scrollHeight,
          document.querySelector('#season-start').getBoundingClientRect().bottom]""")
        original = geometry()
        self.turn_on(page)
        self.assertEqual(geometry(), original)
        self.assertEqual(self.read(page)["events"][0]["route"], "season")
        self.assertEqual(self.read(page)["events"][0]["phase"], "intro")
        page.get_by_role("button", name="ひく まえ").tap()
        self.assertTrue(page.locator("#refreshDiagnostic").is_hidden())
        page.evaluate("for (let i = 0; i < 80; i++) document.dispatchEvent(new Event('visibilitychange'))")
        self.assertEqual(len(self.read(page)["events"]), 70)
        self.assertTrue(any(r["event"] == "before-pull" for r in self.read(page)["events"]))
        page.reload()
        page.locator("#refreshDiagnostic").wait_for(state="attached")
        self.assertTrue(page.locator("#refreshDiagnostic").is_hidden())
        self.assertEqual(geometry(), original)
        self.tap(page, ".top .appName", 5)
        self.assertTrue(page.locator("#refreshDiagnostic").is_visible())
        page.get_by_role("button", name="ひいた あと").tap()
        data = self.read(page)
        self.assertEqual(data["run"], 2)
        self.assertTrue(any(r["run"] == 2 and r["nav"] == "reload" and
                            r["event"] == "after-pull" and r["phase"] == "intro"
                            for r in data["events"]))
        self.assertLessEqual(len(data["events"]), 70)
        self.assertNotIn("http", json.dumps(data))
        self.assertTrue(page.locator("#refreshDiagnostic").is_visible())
        page.once("dialog", lambda dialog: dialog.accept())
        page.get_by_role("button", name="とめて けす").tap()
        self.assertIsNone(self.read(page))
        page.reload()
        self.assertEqual(page.locator("#refreshDiagnostic").count(), 0)
        self.assertIsNone(self.read(page))

    def test_open_reader_page_two_survives_without_external_requests_or_auto_export(self):
        page = self.open("#story-reader", width=320, height=480)
        page.locator(".readerShelf button").first.tap()
        page.locator("#srNext").tap()
        self.assertTrue(page.locator("#srBook").is_visible())
        page.add_init_script("""window.exportsForTest = [];
           Object.defineProperty(navigator, 'clipboard', {value:{writeText: async x => exportsForTest.push(x)}});""")
        page.evaluate("""window.exportsForTest = [];
           Object.defineProperty(navigator, 'clipboard', {value:{writeText: async x => exportsForTest.push(x)}});""")
        extra = []
        page.on("request", lambda request: extra.append(request.url) if not request.url.startswith(self.url)
                and not request.url.startswith("data:") else None)
        self.turn_on(page)
        before = self.read(page)["events"][0]
        self.assertEqual(before["page"], 2)
        self.assertEqual(before["language"], "ja")
        self.assertTrue(before["book"])
        self.assertTrue(before["scene"])
        page.reload()
        page.locator("#refreshDiagnostic").wait_for(state="attached")
        self.assertTrue(page.locator("#refreshDiagnostic").is_hidden())
        fresh = [r for r in self.read(page)["events"] if r["run"] == 2]
        self.assertTrue(any(r["phase"] == "book" and r["page"] == 2 and r["nav"] == "reload" and
                            r["book"] == before["book"] and r["scene"] == before["scene"] and r["language"] == "ja" for r in fresh))
        self.assertEqual(page.evaluate("exportsForTest.length"), 0)
        self.tap(page, ".top .appName", 5)
        page.get_by_role("button", name="ログをコピー").tap()
        page.wait_for_function("exportsForTest.length === 1")
        data = json.loads(page.evaluate("exportsForTest[0]"))
        self.assertEqual(data["run"], 2)
        self.assertTrue(any(r["event"] == "fonts-ready" for r in data["events"]))
        self.assertFalse(extra)
        self.assertLessEqual(page.locator("#refreshDiagnostic").bounding_box()["width"], 320)


if __name__ == "__main__":
    unittest.main()
