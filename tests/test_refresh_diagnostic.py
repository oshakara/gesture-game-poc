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

    def turn_on(self, page):
        page.locator("#refreshDiagHome").click()
        self.assertIsNone(self.read(page))
        page.get_by_role("button", name="きろくを はじめる").click()
        page.locator("#refreshDiagnostic").wait_for()

    def test_off_has_no_probe_or_storage_and_start_requires_home_confirmation(self):
        page = self.open("#season")
        self.assertIsNone(self.read(page))
        self.assertFalse(page.locator("#refreshDiagGame, #refreshDiagProbe").count())
        home = page.locator("#gameHome")
        home.click()
        page.locator("#refreshDiagHome").click()
        self.assertIsNone(self.read(page))
        page.get_by_role("button", name="とじる").click()
        self.assertEqual(page.locator("#refreshDiagnostic, #refreshDiagProbe").count(), 0)
        baseline = self.open(installed=False)
        picker = "document.querySelector('#gamePicker').getBoundingClientRect().height"
        self.assertEqual(page.evaluate(picker), baseline.evaluate(picker))
        compared = """() => [document.scrollingElement.scrollHeight, document.scrollingElement.clientHeight,
            ...[...document.querySelectorAll('.gameTile')].map(e => {
            const r = e.getBoundingClientRect(); return [r.top,r.bottom,r.width];
            })]"""
        self.assertEqual(page.evaluate(compared), baseline.evaluate(compared))
        for kwargs in ({"installed": False}, {"android": False}):
            page = self.open(**kwargs)
            self.assertEqual(page.locator("#refreshDiagHome").count(), 0)
            self.assertIsNone(self.read(page))

    def test_season_marks_real_reload_then_stops_and_clears(self):
        page = self.open(width=443, height=850)
        self.turn_on(page)
        page.locator("#gamePicker [data-game=season]").click()
        geometry = lambda: page.evaluate("""() => [document.scrollingElement.scrollHeight,
          document.querySelector('#season-start').getBoundingClientRect().bottom]""")
        original = geometry()
        page.locator("#refreshDiagGame").click()
        self.assertEqual(geometry(), original)
        back = page.locator("#gameHome").bounding_box()
        self.assertGreater(page.locator("#refreshDiagnostic").bounding_box()["y"], back["y"] + back["height"])
        page.get_by_role("button", name="こうしんまえを きろく").tap()
        self.assertTrue(page.locator("#refreshDiagnostic").is_hidden())
        page.evaluate("for (let i = 0; i < 80; i++) document.dispatchEvent(new Event('visibilitychange'))")
        self.assertEqual(len(self.read(page)["events"]), 70)
        self.assertTrue(any(r["event"] == "before-pull" for r in self.read(page)["events"]))
        page.reload()
        page.locator("#refreshDiagnostic").wait_for(state="attached")
        self.assertTrue(page.locator("#refreshDiagnostic").is_hidden())
        self.assertEqual(geometry(), original)
        page.locator("#refreshDiagGame").click()
        self.assertTrue(page.locator("#refreshDiagnostic").is_visible())
        page.get_by_role("button", name="こうしんごを きろく").tap()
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

    def test_reader_cover_keeps_book_id_but_not_page_or_scene_after_reload(self):
        page = self.open(width=320, height=480)
        self.turn_on(page)
        page.locator("#gamePicker [data-game=story-reader]").click()
        page.locator("#refreshDiagGame").click()
        page.get_by_role("button", name="こうしんまえを きろく").click()
        shelf = [e for e in self.read(page)["events"] if e["event"] == "before-pull"][-1]
        self.assertEqual((shelf["phase"], shelf["book"], shelf["page"], shelf["scene"]),
                         ("shelf", None, None, None))
        page.locator(".readerShelf button").first.tap()
        page.locator("#srCoverStart").wait_for()
        page.locator("#refreshDiagGame").click()
        page.get_by_role("button", name="こうしんまえを きろく").click()
        before = [e for e in self.read(page)["events"] if e["event"] == "before-pull"][-1]
        self.assertEqual((before["phase"], before["page"], before["scene"]), ("cover", None, None))
        self.assertTrue(before["book"])
        self.assertIsNotNone(before["buttons"])
        page.reload()
        page.locator("#srCoverStart").wait_for()
        self.assertTrue(page.locator("#refreshDiagnostic").is_hidden())
        page.locator("#refreshDiagGame").click()
        page.get_by_role("button", name="こうしんごを きろく").click()
        after = [e for e in self.read(page)["events"] if e["event"] == "after-pull"][-1]
        self.assertEqual((after["phase"], after["book"], after["page"], after["scene"], after["language"], after["nav"]),
                         ("cover", before["book"], None, None, before["language"], "reload"))

    def test_open_reader_page_two_survives_without_external_requests_or_auto_export(self):
        page = self.open(width=320, height=480)
        self.turn_on(page)
        page.locator("#gamePicker [data-game=story-reader]").click()
        page.locator(".readerShelf button").first.tap()
        page.locator("#srCoverStart").tap()
        page.locator("#srNext").tap()
        self.assertTrue(page.locator("#srBook").is_visible())
        page.add_init_script("""window.exportsForTest = [];
           Object.defineProperty(navigator, 'clipboard', {value:{writeText: async x => exportsForTest.push(x)}});""")
        page.evaluate("""window.exportsForTest = [];
           Object.defineProperty(navigator, 'clipboard', {value:{writeText: async x => exportsForTest.push(x)}});""")
        extra = []
        page.on("request", lambda request: extra.append(request.url) if not request.url.startswith(self.url)
                and not request.url.startswith("data:") else None)
        page.locator("#refreshDiagGame").click()
        self.assertGreater(page.locator("#refreshDiagnostic").bounding_box()["y"], page.locator("#gameHome").bounding_box()["y"] + page.locator("#gameHome").bounding_box()["height"])
        page.get_by_role("button", name="こうしんまえを きろく").click()
        before = next(r for r in self.read(page)["events"] if r["event"] == "before-pull")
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
        page.locator("#refreshDiagGame").click()
        page.get_by_role("button", name="こうしんごを きろく").click()
        page.get_by_role("button", name="ログをコピー").tap()
        page.wait_for_function("exportsForTest.length === 1")
        data = json.loads(page.evaluate("exportsForTest[0]"))
        self.assertEqual(data["run"], 2)
        self.assertTrue(any(r["event"] == "fonts-ready" for r in data["events"]))
        self.assertFalse(extra)
        self.assertLessEqual(page.locator("#refreshDiagnostic").bounding_box()["width"], 320)


if __name__ == "__main__":
    unittest.main()
