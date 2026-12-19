"""Synthetic visual-viewport mismatch, not a native Android refresh test."""
import os
import re
import threading
import unittest
from http.server import ThreadingHTTPServer

from playwright.sync_api import expect, sync_playwright
from test_games import StaticFiles


class AndroidAppHeight(unittest.TestCase):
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

    def open(self, route, *, installed=True, agent="Android", width=390, height=800,
             visible=None, legacy=False, stale_units=False, stale_all_units=False):
        page = self.browser.new_page(viewport={"width": width, "height": height},
                                     is_mobile=True, has_touch=True, user_agent=agent)
        self.addCleanup(page.close)
        page.add_init_script(f"""(() => {{
            const synthetic = new EventTarget();
            Object.assign(synthetic, {{
                width: {width}, height: {visible if visible is not None else height}, scale: 1, offsetTop: 0, offsetLeft: 0
            }});
            const matchMedia = window.matchMedia.bind(window);
            window.matchMedia = query => query === "(display-mode: standalone)"
                ? {{matches: {str(installed).lower()}}} : matchMedia(query);
            Object.defineProperty(window, "visualViewport", {{value: synthetic}});
            window.updateViewport = (values, event) => {{
                Object.assign(synthetic, values);
                synthetic.dispatchEvent(new Event(event || "resize"));
            }};
        }})();""")
        if stale_units:
            # Model a late CSS-only unit change; neither the synthetic visual viewport nor
            # the real browser window is resized. The same unit feeds the app and its probe.
            def replace_dvh(request):
                response = request.fetch()
                request.fulfill(response=response, body=response.text().replace(
                    "100dvh", "var(--fixture-dvh, 100dvh)"))
            for stylesheet in ("style.css", "story-reader.css", "season.css", "presentation.css"):
                page.route("**/" + stylesheet, replace_dvh)
            page.route("**/android-app-height.js", replace_dvh)
        if stale_all_units:
            def replace_units(request):
                response = request.fetch()
                body = re.sub(r"(?<![\w.])(\d*\.?\d+)dvh",
                              lambda m: f"calc(var(--fixture-size, 100dvh) * {float(m[1]) / 100})",
                              response.text())
                if installed and request.request.url.endswith('.css'):
                    # The JS shim sets matchMedia; also enable standalone rules in the stylesheet.
                    body = body.replace("(display-mode: standalone)", "(min-width: 0px)")
                request.fulfill(response=response, body=body)
            for path in ("style.css", "story-reader.css", "season.css",
                         "presentation.css", "story-order.css", "android-app-height.js"):
                page.route("**/" + path, replace_units)
        if legacy:
            # Use an unsupported unit to simulate legacy CSS parsing in Chromium.
            page.add_init_script("""const supports = CSS.supports.bind(CSS);
              CSS.supports = (name, value) => value === '100dvh' ? false : supports(name, value);
            """)
            def without_dvh(request):
                response = request.fetch()
                request.fulfill(response=response, body=response.text().replace("dvh", "zz"))
            for stylesheet in ("style.css", "story-reader.css"):
                page.route("**/" + stylesheet, without_dvh)
        page.goto(self.url + route)
        page.evaluate("document.fonts.ready")
        return page

    def change(self, page, values, expected, event="resize"):
        page.evaluate("""([values, event]) => {
          window.updateViewport(values, event);
          return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        }""", [values, event])
        self.assertEqual(page.evaluate(
            "document.documentElement.style.getPropertyValue('--android-app-height')"), expected)

    def test_season_button_fits_mismatch_then_returns(self):
        page = self.open("#season")
        start = page.locator("#season-start")
        original = start.bounding_box()
        self.assertGreater(original["y"] + original["height"], 760)
        self.change(page, {"height": 760}, "760px")
        adjusted = start.bounding_box()
        self.assertAlmostEqual(adjusted["y"] + adjusted["height"],
                               original["y"] + original["height"] - 40, delta=1)
        self.change(page, {"height": 800}, "")
        self.assertAlmostEqual(start.bounding_box()["y"], original["y"], delta=1)

    def test_mismatch_is_measured_again_after_reload(self):
        page = self.open("#season", visible=760)
        page.reload()
        page.wait_for_function(
            "document.documentElement.style.getPropertyValue('--android-app-height') === '760px'")
        start = page.locator("#season-start").bounding_box()
        self.assertLessEqual(start["y"] + start["height"], 760)

    def test_late_css_only_height_change_after_reload_is_capped(self):
        for route, control in (("#story-reader", ".readerControls"), ("#season", "#season-start"),
                               ("#presentation", "#prStart")):
            with self.subTest(route=route):
                page = self.open(route, width=443, height=850, stale_units=True)
                if route == "#story-reader":
                    page.locator(".readerShelf button").first.tap()
                    page.locator("#srCoverStart").tap()
                page.reload()
                button = page.locator(control)
                expect(button).to_be_visible()
                cap = "document.documentElement.style.getPropertyValue('--android-app-height')"
                self.assertEqual(page.evaluate(cap), "")
                original = button.bounding_box()
                self.assertLessEqual(original["y"] + original["height"], 850)
                # Apply wait-free signals only after reload/settling: no resize input at all.
                page.evaluate("""() => new Promise(resolve => setTimeout(() => {
                  document.documentElement.style.setProperty('--fixture-dvh', '906.26px');
                  resolve();
                }, 250))""")
                page.wait_for_function(cap + " === '850px'", timeout=2500)
                self.assertEqual(page.evaluate("window.visualViewport.height"), 850)
                self.assertLessEqual(page.evaluate(
                    "document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight"), 1)
                adjusted = button.bounding_box()
                self.assertAlmostEqual(adjusted["y"] + adjusted["height"],
                                       original["y"] + original["height"], delta=1)
                page.evaluate("document.documentElement.style.removeProperty('--fixture-dvh')")
                page.wait_for_function(cap + " === ''", timeout=2500)
                self.assertAlmostEqual(button.bounding_box()["y"], original["y"], delta=1)

    def test_late_css_only_fold_height_after_reload(self):
        page = self.open("#story-reader", width=780, height=716, stale_units=True)
        page.locator(".readerShelf button").first.tap()
        page.locator("#srCoverStart").tap()
        page.reload()
        buttons = page.locator(".readerControls")
        expect(buttons).to_be_visible()
        cap = "document.documentElement.style.getPropertyValue('--android-app-height')"
        self.assertEqual(page.evaluate(cap), "")
        expected = buttons.bounding_box()
        self.assertLessEqual(expected["y"] + expected["height"], 716)
        page.evaluate("""() => new Promise(resolve => setTimeout(() => {
          document.documentElement.style.setProperty('--fixture-dvh', '772.26px');
          resolve();
        }, 250))""")
        page.wait_for_function(cap + " === '716px'", timeout=2500)
        bounds = buttons.bounding_box()
        self.assertAlmostEqual(bounds["y"] + bounds["height"],
                               expected["y"] + expected["height"], delta=1)
        self.assertLessEqual(page.evaluate(
            "document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight"), 1)
        self.change(page, {"scale": 1.2}, "")
        self.change(page, {"scale": 1, "offsetLeft": 3}, "", "scroll")
        self.change(page, {"offsetLeft": 0}, "716px", "scroll")
        page.evaluate("""() => {
            const input = document.createElement('input');
            input.style.position = 'fixed';
            document.body.append(input);
            input.focus();
        }""")
        self.change(page, {"height": 716}, "")
        page.evaluate("document.activeElement.remove()")
        self.change(page, {"width": 772}, "")
        self.change(page, {"width": 780}, "716px")
        page.evaluate("document.documentElement.style.removeProperty('--fixture-dvh')")
        page.wait_for_function(cap + " === ''", timeout=2500)
        page.locator("#gameHome").click()
        expect(page.locator(".readerShelf button").first).to_be_visible()
        self.assertGreater(page.evaluate(
            "document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight"), 0)

    def test_wide_nonsquare_landscape_and_plain_browser_are_not_capped(self):
        for width, height, installed in ((850, 443, True), (780, 716, False),
                                         (650, 519, True), (649, 640, True)):
            page = self.open("#season", width=width, height=height,
                             installed=installed, stale_units=True)
            page.evaluate("document.documentElement.style.setProperty('--fixture-dvh', '906px')")
            self.change(page, {"height": height}, "")

    def test_switches_between_outer_and_near_square_inner_viewports(self):
        page = self.open("#season", width=390, height=800, stale_units=True)
        page.evaluate("document.documentElement.style.setProperty('--fixture-dvh', '906px')")
        self.change(page, {"width": 390, "height": 800}, "800px")
        page.set_viewport_size({"width": 780, "height": 716})
        self.change(page, {"width": 390, "height": 800}, "")
        self.change(page, {"width": 780, "height": 716}, "716px")
        page.set_viewport_size({"width": 650, "height": 520})
        self.change(page, {"width": 650, "height": 520}, "520px")
        page.set_viewport_size({"width": 390, "height": 800})
        self.change(page, {"width": 780, "height": 716}, "")
        self.change(page, {"width": 390, "height": 800}, "800px")

    def test_late_raw_units_do_not_resize_game_cards_after_reload(self):
        screens = [
            ("", ".gameTile, .tileArt", ()),
            ("#gesture", "#gCard, #gImg, #gDraw", ()),
            ("#story", "#sIntro, #sGrid li, #sDraw", ("#sDraw",)),
            ("#leftright", "#lCard, #lFig", ("#lStart",)),
            ("#mirror", "#mCard, #mScene, #mFig, #mOptions button", ("#mStart",)),
            ("#season", "#season-card, #season-art-slot, #season-start", ()),
            ("#presentation", ".presentationCard, #prArtFrame, #prStart", ()),
            ("#story-order", "#soIntro, .storyOrderCover, #soStart", ()),
            ("#story-reader", ".readerPage, .readerPageArt, #srImage, #srNext",
             (".readerShelf button", "#srCoverStart")),
        ]
        for width, height in ((780, 716), (390, 610)):
            for route, selector, setup in screens:
                with self.subTest(width=width, height=height, route=route):
                    page = self.open(route, width=width, height=height, stale_all_units=True)
                    page.emulate_media(reduced_motion="reduce")
                    page.reload()
                    page.evaluate("document.fonts.ready")
                    for click in setup:
                        page.locator(click).first.click()
                    measure = """s => [...document.querySelectorAll(s)].flatMap(e => {
                      const r = e.getBoundingClientRect();
                      return r.width && r.height ? [[r.width, r.height, r.bottom]] : [];
                    })"""
                    before = page.evaluate(measure, selector)
                    self.assertTrue(before)
                    page.evaluate("""h => document.documentElement.style.setProperty(
                      '--fixture-size', (h + 56.26) + 'px')""", height)
                    page.wait_for_function("""h => document.documentElement.style.getPropertyValue(
                      '--android-app-height') === h + 'px'""", arg=height)
                    after = page.evaluate(measure, selector)
                    self.assertEqual(len(after), len(before))
                    for b, a in zip(before, after):
                        for old, new in zip(b, a):
                            self.assertAlmostEqual(old, new, delta=1)
                    page.context.close()

    def test_left_right_answer_label_sizes_stay_stable_on_compact_phone(self):
        page = self.open("#leftright", width=320, height=480, stale_all_units=True)
        page.reload()
        page.evaluate("document.fonts.ready")
        page.locator("#lStart").click()
        page.evaluate("""() => {
          // Keep enough time to measure the same answer before automatic advance.
          const schedule = window.setTimeout;
          window.setTimeout = (fn, ms, ...args) =>
            schedule(fn, ms === 650 || ms === 1000 ? 10000 : ms, ...args);
          try { document.querySelector('#lAnswers button').click(); }
          finally { window.setTimeout = schedule; }
        }""")
        expect(page.locator("#lEn")).not_to_have_text("")
        measure = """() => ['#lJp', '#lEn'].map(id =>
          parseFloat(getComputedStyle(document.querySelector(id)).fontSize))"""
        before = page.evaluate(measure)
        page.evaluate("""() => document.documentElement.style.setProperty(
          '--fixture-size', '536.26px')""")
        page.wait_for_function("""() => document.documentElement.style.getPropertyValue(
          '--android-app-height') === '480px'""")
        after = page.evaluate(measure)
        for old, new in zip(before, after):
            self.assertAlmostEqual(old, new, delta=0.05)
        expect(page.locator("#lEn")).not_to_have_text("")

    def test_tab_still_uses_native_viewport_relative_card_sizing(self):
        page = self.open("", width=780, height=716, installed=False, stale_all_units=True)
        art = page.locator(".tileArt").first
        before = art.bounding_box()["height"]
        page.evaluate("document.documentElement.style.setProperty('--fixture-size', '772.26px')")
        self.assertGreater(art.bounding_box()["height"], before + 7)
        self.assertEqual(page.evaluate(
            "document.documentElement.style.getPropertyValue('--android-app-height')"), "")

    def test_season_intro_fits_when_only_visible_height_crosses_breakpoint(self):
        for height in (500, 560):
            with self.subTest(layout_height=height):
                page = self.open("#season", width=320, height=height, visible=500)
                start = page.locator("#season-start")
                self.change(page, {"height": 500}, "500px" if height > 500 else "")
                bounds = start.bounding_box()
                self.assertGreaterEqual(bounds["height"], 44)
                self.assertLessEqual(bounds["y"] + bounds["height"], 500)
                start.tap()
                choices = page.locator("#season-choices button")
                self.assertEqual(choices.count(), 4)
                for choice in choices.all():
                    bounds = choice.bounding_box()
                    self.assertGreaterEqual(bounds["height"], 44)
                    self.assertLessEqual(bounds["y"] + bounds["height"], 500)
                choices.first.tap()

    def test_reader_keeps_controls_visible_and_long_list_scrolls(self):
        for width, height, visible in ((320, 520, 480), (443, 850, 794)):
            with self.subTest(width=width, height=height, visible=visible):
                page = self.open("#story-reader", width=width, height=height)
                self.change(page, {"height": visible}, f"{visible}px")
                self.assertGreater(page.evaluate("document.scrollingElement.scrollHeight"), 900)
                page.locator(".readerShelf button").first.tap()

                cover = page.locator("#srCover")
                start = page.locator("#srCoverStart")
                expect(cover).to_be_visible()
                expect(page.locator("#srBook")).to_be_hidden()
                expect(page.locator("#srCoverTitle")).to_be_in_viewport()
                bounds = start.bounding_box()
                self.assertGreaterEqual(bounds["y"], 0)
                self.assertGreaterEqual(bounds["height"], 44)
                self.assertLessEqual(bounds["y"] + bounds["height"], visible)
                self.assertLessEqual(page.evaluate(
                    "document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight"
                ), 1)
                start.tap()

                expect(cover).to_be_hidden()
                controls = page.locator(".readerControls").bounding_box()
                self.assertLessEqual(controls["y"] + controls["height"], visible)
                paper = page.locator(".readerPage")
                self.assertEqual(paper.evaluate("e => getComputedStyle(e).overflowY"), "auto")

    def test_no_dvh_support_keeps_vh_fallbacks_for_shell_and_book(self):
        page = self.open("#season", visible=760, legacy=True)
        self.assertEqual(page.locator("body").evaluate("e => getComputedStyle(e).minHeight"), "800px")
        self.change(page, {"height": 760}, "")
        page.goto(self.url + "#story-reader")
        page.locator(".readerShelf button").first.click()
        page.locator("#srCoverStart").click()
        self.assertEqual(page.locator("body").evaluate("e => getComputedStyle(e).height"), "800px")

    def test_select_focus_does_not_remove_the_cap(self):
        page = self.open("#story-order", visible=760)
        page.evaluate("""() => {
            const select = document.createElement("select");
            select.add(new Option("story", "story"));
            document.body.append(select);
            select.focus();
        }""")
        self.change(page, {"height": 760}, "760px")

    def test_mirror_checkbox_does_not_remove_the_cap(self):
        page = self.open("#mirror", visible=760)
        self.change(page, {"height": 760}, "760px")
        checkbox = page.locator("#mProfileMode input")
        checkbox.focus()
        checkbox.press("Space")
        self.change(page, {"height": 760}, "760px")
        start = page.locator("#mStart").bounding_box()
        self.assertLessEqual(start["y"] + start["height"], 760)

    def test_browser_and_other_platforms_are_unchanged(self):
        for kwargs in ({"installed": False}, {"agent": "OtherPlatform"}):
            with self.subTest(kwargs=kwargs):
                page = self.open("#season", **kwargs)
                self.change(page, {"height": 760}, "")

    def test_zoom_focus_pan_and_landscape_are_not_overridden(self):
        page = self.open("#season")
        self.change(page, {"height": 760}, "760px")
        self.change(page, {"scale": 1.2}, "")
        self.change(page, {"scale": 1, "offsetTop": 12}, "", "scroll")
        self.change(page, {"offsetTop": 0}, "760px", "scroll")
        page.evaluate("const input = document.createElement('input'); document.body.append(input); input.focus()")
        self.change(page, {"height": 470}, "")
        page.evaluate("document.activeElement.remove()")
        self.change(page, {"height": 380}, "")
        self.change(page, {"height": 798}, "")


if __name__ == "__main__":
    unittest.main()
