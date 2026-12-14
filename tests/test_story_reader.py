"""Exercise the paper-theatre game from the game picker."""
import os
import threading
import unittest
from http.server import ThreadingHTTPServer

from playwright.sync_api import expect, sync_playwright
from test_games import StaticFiles, PROJECT_PATH


class StoryReader(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        cls.addClassCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.shutdown)
        cls.url = f"http://127.0.0.1:{server.server_port}{PROJECT_PATH}"
        playwright = sync_playwright().start()
        cls.addClassCleanup(playwright.stop)
        cls.browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        cls.addClassCleanup(cls.browser.close)

    def test_library_groups_and_sorts_titles_in_both_languages(self):
        page = self.browser.new_page(viewport={"width": 390, "height": 844})
        self.addCleanup(page.close)
        page.goto(self.url + "#story-reader")
        for language, labels in [
            ("ja", ["にほんの おはなし", "せかいの おはなし"]),
            ("en", ["Stories from Japan", "Stories from around the world"]),
        ]:
            with self.subTest(language=language):
                page.locator(f'#srLanguages [data-language="{language}"]').click()
                groups = page.locator("#srList .readerRegion")
                expect(groups.locator("h3")).to_have_text(labels)
                self.assertEqual(groups.evaluate_all(
                    "groups => groups.map(group => group.dataset.region)"), ["japan", "world"])
                self.assertEqual([groups.nth(i).locator("li").count() for i in range(2)], [23, 41])
                self.assertTrue(groups.evaluate_all("""(groups, locale) =>
                    groups.every(group => {
                      const names = [...group.querySelectorAll('.readerStoryName')].map(node => node.textContent);
                      return names.every((name, i) => i === 0 || names[i - 1].localeCompare(name, locale) <= 0);
                    })""", language))
                expect(groups.nth(0).locator('[data-story="peach"]')).to_be_visible()
                expect(groups.nth(1).locator('[data-story="rapunzel"]')).to_be_visible()

    def test_every_reader_page_loads_and_renders_its_illustration(self):
        page = self.browser.new_page(viewport={"width": 390, "height": 844})
        self.addCleanup(page.close)
        page.goto(self.url + "#story-reader")
        failures = page.evaluate("""async () => {
          const fail = [], img = document.querySelector('#srImage');
          const next = document.querySelector('#srNext');
          const shelf = document.querySelector('#srShelf');
          const list = document.querySelector('#srList');
          for (const button of list.querySelectorAll('[data-story]')) {
            button.click();
            let displayed = 0;
            do {
              displayed++;
              const path = img.getAttribute('src');
              try {
                await img.decode();
                const bounds = img.getBoundingClientRect();
                if (!img.complete || !img.naturalWidth || !img.naturalHeight ||
                    bounds.width < 100 || bounds.height < 100 ||
                    getComputedStyle(img).visibility !== 'visible') fail.push(path);
              } catch { fail.push(path); }
              if (next.disabled) break;
              next.click();
            } while (displayed < 100);
            if (displayed !== 5) fail.push(button.dataset.story + ': ' + displayed + ' pages');
            shelf.click();
          }
          return fail;
        }""")
        self.assertEqual(failures, [])

    def test_captions_controls_and_title_words_fit_small_phone_screens(self):
        for width, height in [(320, 480), (320, 568), (360, 640), (390, 844)]:
            with self.subTest(width=width, height=height):
                with self.browser.new_context(viewport={"width": width, "height": height},
                                              has_touch=True, is_mobile=True) as ctx:
                    page = ctx.new_page()
                    page.goto(self.url + "#story-reader")
                    failures = page.evaluate(r"""async () => {
                      await document.fonts.ready;
                      const failures = [], list = document.querySelector('#srList');
                      const shelf = document.querySelector('#srShelf');
                      const next = document.querySelector('#srNext');
                      const prev = document.querySelector('#srPrevious');
                      const figure = document.querySelector('.readerPage');
                      const caption = document.querySelector('#srCaption');
                      const progress = document.querySelector('#srProgress');
                      const image = document.querySelector('#srImage');
                      const bounds = el => el.getBoundingClientRect();
                      for (const locale of ['ja', 'en']) {
                        let origin = null;
                        document.querySelector(`#srLanguages [data-language="${locale}"]`).click();
                        for (const button of list.querySelectorAll('[data-story]')) {
                          const name = button.querySelector('.readerStoryName');
                          for (const word of name.textContent.matchAll(/\S+/g)) {
                            const selection = new Range();
                            selection.setStart(name.firstChild, word.index);
                            selection.setEnd(name.firstChild, word.index + word[0].length);
                            const wordRects = [...selection.getClientRects()];
                            if (locale === 'ja' && (wordRects.length !== 1 ||
                                wordRects[0].left < bounds(button).left ||
                                wordRects[0].right > bounds(button).right)) {
                              failures.push([locale, button.dataset.story, 'word', word[0]]);
                            }
                          }
                        }
                        for (const button of list.querySelectorAll('[data-story]')) {
                          button.click();
                          let count = 0;
                          while (++count <= 5) {
                            const controls = [bounds(prev), bounds(next)];
                            const coordinates = controls.flatMap(box => [box.x, box.y]);
                            origin ??= coordinates;
                            if (coordinates.some((value, i) => Math.abs(value - origin[i]) > 1) ||
                                controls.some(box => box.height < 44 || box.bottom > innerHeight + 1) ||
                                bounds(caption).bottom > bounds(figure).bottom + 1 ||
                                bounds(progress).bottom > controls[0].top + 1 ||
                                figure.scrollHeight > figure.clientHeight + 1 ||
                                Math.min(bounds(image).width, bounds(image).height) < 80) {
                              failures.push([locale, button.dataset.story, count, 'page geometry',
                                ...coordinates, bounds(caption).bottom, bounds(figure).bottom,
                                figure.scrollHeight, figure.clientHeight,
                                bounds(image).width, bounds(image).height, bounds(progress).bottom]);
                            }
                            if (next.disabled) break;
                            next.click();
                          }
                          shelf.click();
                        }
                      }
                      return failures;
                    }""")
                    self.assertEqual(len(failures), 0, failures[:10])

    def test_phone_reader_flow_in_both_languages(self):
        for width, height in [(320, 480), (390, 844)]:
            with self.subTest(width=width):
                with self.browser.new_context(viewport={"width": width, "height": height},
                                              has_touch=True, is_mobile=True) as ctx:
                    page = ctx.new_page()
                    errors = []
                    page.on("pageerror", lambda error: errors.append(str(error)))
                    page.goto(self.url)
                    page.locator('a[data-game="story-reader"]').tap()
                    expect(page.locator("#game-story-reader")).to_be_visible()
                    expect(page.locator("#game-story-order")).to_be_hidden()
                    expect(page.locator("#srGrownup")).to_contain_text("よんでもらおう")
                    expect(page.locator("#srList button")).to_have_count(64)
                    for reader_only in ["rapunzel", "swan-lake"]:
                        expect(page.locator(f'#srList [data-story="{reader_only}"]')).to_be_visible()
                    opener = page.locator('#srList [data-story="peach"]')
                    opener.tap()
                    expect(page.locator("#srBookTitle")).to_have_text("ももたろう")
                    expect(page.locator("#srBookTitle")).to_be_focused()
                    expect(page.locator("#srPrevious")).to_be_disabled()
                    for i, scene in enumerate(["home", "trip", "friends", "oni", "return"], 1):
                        img = page.locator("#srImage")
                        expect(img).to_have_attribute("src", f"images/story-order/peach-{scene}.webp")
                        self.assertGreater(img.evaluate("async el => { await el.decode(); return el.naturalWidth; }"), 0)
                        expect(page.locator("#srProgress")).to_contain_text(f"{i} / 5")
                        expect(page.locator("#srCaption")).not_to_be_empty()
                        self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                        for id_ in ["srPrevious", "srNext", "srShelf"]:
                            self.assertGreaterEqual(page.locator("#" + id_).bounding_box()["height"], 44)
                        controls = page.locator(".readerControls").bounding_box()
                        self.assertLessEqual(controls["y"] + controls["height"], height)
                        if i < 5:
                            page.locator("#srNext").tap()
                    expect(page.locator("#srNext")).to_be_disabled()
                    expect(page.locator("#srProgress")).to_contain_text("おしまい")
                    page.locator('#srLanguages [data-language="en"]').tap()
                    expect(page.locator("#srBookTitle")).to_contain_text("Momotaro")
                    expect(page.locator("#srProgress")).to_contain_text("5 / 5")
                    expect(page.locator("#game-story-reader")).to_have_attribute("lang", "en")
                    expect(page.locator("#srCaption")).to_contain_text("treasure")
                    page.locator("#srPrevious").tap()
                    expect(page.locator("#srProgress")).to_contain_text("4 / 5")
                    page.locator("#srShelf").tap()
                    expect(opener).to_be_focused()
                    page.locator("#gameHome").tap()
                    expect(page.locator("#gamePicker")).to_be_visible()
                    page.locator('a[data-game="story-reader"]').tap()
                    expect(page.locator("#srBook")).to_be_hidden()
                    expect(page.locator("#srList button")).to_have_count(64)
                    self.assertEqual(errors, [])


if __name__ == "__main__":
    unittest.main()
