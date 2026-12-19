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

    def test_cached_reader_markup_with_new_scripts_still_shows_pictures(self):
        page = self.browser.new_page(viewport={"width": 390, "height": 844})
        self.addCleanup(page.close)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))

        def serve_previous_markup(route):
            response = route.fetch()
            markup = response.text()
            added = '<div id="srArtPlaceholder" hidden></div>'
            self.assertEqual(markup.count(added), 1)
            route.fulfill(response=response, body=markup.replace(added, "", 1))

        page.route(self.url, serve_previous_markup)
        page.goto(self.url + "#story-reader")
        page.locator('#srList [data-story="mitten"]').click()
        page.locator("#srCoverStart").click()
        image = page.locator("#srImage")
        expect(page.locator("#srArtPlaceholder")).to_be_hidden()
        expect(image).to_have_attribute("src", "images/story-order/mitten-drop.webp")
        self.assertEqual(image.evaluate("async img => { await img.decode(); return img.naturalWidth; }"), 360)
        expect(page.locator("#srCaption")).not_to_be_empty()
        page.locator("#srNext").click()
        page.locator("#srNext").click()
        expect(page.locator("#srProgress")).to_have_text("3 / 9")
        expect(image).to_have_attribute("src", "images/story-reader/mitten-frog-v1.webp")
        self.assertEqual(image.evaluate("async img => { await img.decode(); return img.naturalWidth; }"), 360)
        expect(page.locator("#srCaption")).to_contain_text("かえる")
        self.assertEqual(errors, [])

    def test_every_reader_page_loads_and_renders_its_illustration(self):
        page = self.browser.new_page(viewport={"width": 390, "height": 844})
        self.addCleanup(page.close)
        page.goto(self.url + "#story-reader")
        failures = page.evaluate("""async () => {
  // The bulk render sweep would exceed Chromium's history-call rate limit.
  // Real Back/Forward/reload are exercised separately in the phone test below.
  let state = history.state;
  let shelfEntry = state;
  Object.defineProperty(history, "state", { get: () => state });
  history.pushState = value => { shelfEntry = state; state = value; };
  history.replaceState = value => { state = value; };
  history.back = () => { state = shelfEntry; dispatchEvent(new PopStateEvent("popstate", {state})); };
          const fail = [], img = document.querySelector('#srImage');
          const next = document.querySelector('#srNext');
          const shelf = document.querySelector('#gameHome');
          const list = document.querySelector('#srList');
          const placeholder = document.querySelector('#srArtPlaceholder');
          for (const button of list.querySelectorAll('[data-story]')) {
            button.click();
            document.querySelector("#srCoverStart").click();
            const story = STORY_READING_STORIES.find(item => item.id === button.dataset.story);
            const expected = storyReadingPages(story);
            for (const [index, scene] of expected.entries()) {
              const path = img.getAttribute('src');
              if (scene.image) {
                try {
                  await img.decode();
                  const bounds = img.getBoundingClientRect();
                  if (path !== scene.image || img.hidden || !placeholder.hidden || !img.naturalWidth ||
                      bounds.width < 100 || bounds.height < 100) fail.push(scene.image);
                } catch { fail.push(scene.image); }
              } else {
                const bounds = placeholder.getBoundingClientRect();
                if (path !== null || !img.hidden || placeholder.hidden || bounds.height < 80 ||
                    !placeholder.textContent.includes(scene.alt)) fail.push(story.id + '/' + scene.id);
              }
              if ((next.dataset.action === "page") !== (index < expected.length - 1)) {
                fail.push(story.id + ': unexpected page count');
                break;
              }
              if (next.dataset.action === "page") next.click();
            }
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
  // The bulk render sweep would exceed Chromium's history-call rate limit.
  // Real Back/Forward/reload are exercised separately in the phone test below.
  let state = history.state;
  let shelfEntry = state;
  Object.defineProperty(history, "state", { get: () => state });
  history.pushState = value => { shelfEntry = state; state = value; };
  history.replaceState = value => { state = value; };
  history.back = () => { state = shelfEntry; dispatchEvent(new PopStateEvent("popstate", {state})); };
                      await document.fonts.ready;
                      const failures = [], list = document.querySelector('#srList');
                      const shelf = document.querySelector('#gameHome');
                      const next = document.querySelector('#srNext');
                      const prev = document.querySelector('#srPrevious');
                      const figure = document.querySelector('.readerPage');
                      const caption = document.querySelector('#srCaption');
                      const progress = document.querySelector('#srProgress');
                      const image = document.querySelector('#srImage');
                      const placeholder = document.querySelector('#srArtPlaceholder');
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
                          document.querySelector("#srCoverStart").click();
                          let count = 0;
                          while (++count <= 50) {
                            const visual = image.hidden ? placeholder : image;
                            const controls = [bounds(prev), bounds(next)];
                            const optional = document.querySelector("#srNextStory");
                            const optionalShown = getComputedStyle(optional).visibility === "visible";
                            if (optionalShown && (bounds(optional).height < 44 ||
                                bounds(optional).bottom > bounds(figure).top + 1 ||
                                optional.scrollWidth > optional.clientWidth + 1)) {
                              failures.push([locale, button.dataset.story, count, 'optional story action']);
                            }
                            const coordinates = controls.flatMap(box => [box.x, box.y]);
                            origin ??= coordinates;
                            if (coordinates.some((value, i) => Math.abs(value - origin[i]) > 1) ||
                                controls.some(box => box.height < 44 || box.width < 44 || box.bottom > innerHeight + 1) ||
                                controls.some((box, i) => i > 0 && box.left < controls[i - 1].right) ||
                                [prev, next].some(
                                  button => button.scrollWidth > button.clientWidth + 1
                                ) ||
                                bounds(caption).bottom > bounds(figure).bottom + 1 ||
                                bounds(progress).bottom > controls[0].top + 1 ||
                                figure.scrollHeight > figure.clientHeight + 1 ||
                                Math.min(bounds(visual).width, bounds(visual).height) < 80) {
                              failures.push([locale, button.dataset.story, count, 'page geometry',
                                ...coordinates, bounds(caption).bottom, bounds(figure).bottom,
                                figure.scrollHeight, figure.clientHeight,
                                bounds(visual).width, bounds(visual).height, bounds(progress).bottom]);
                            }
                            if (next.dataset.action !== "page") break;
                            next.click();
                          }
                          shelf.click();
                        }
                      }
                      return failures;
                    }""")
                    self.assertEqual(len(failures), 0, failures[:10])

    def test_book_navigation_uses_real_history_and_distinguishes_next_story(self):
        with self.browser.new_context(viewport={"width": 320, "height": 480},
                                      has_touch=True, is_mobile=True) as ctx:
            page = ctx.new_page()
            page.goto(self.url)
            page.locator('a[data-game="story-reader"]').tap()
            shelf = page.locator("#srList")
            books = shelf.locator("[data-story]")
            first = books.first.get_attribute("data-story")
            second = books.nth(1).get_attribute("data-story")
            page_count = lambda identifier: page.evaluate(
                "(id) => storyReadingPages(STORY_READING_STORIES.find(s => s.id === id)).length",
                identifier)
            first_count, second_count = page_count(first), page_count(second)
            first_book = shelf.locator(f'[data-story="{first}"]')
            first_title = first_book.inner_text()
            first_book.tap()
            cover_title = page.locator("#srCoverTitle")
            expect(cover_title).to_have_text(first_title)
            expect(cover_title).to_be_focused()
            expect(page.locator("#srBook")).to_be_hidden()
            self.assertEqual(cover_title.evaluate("el => el.tagName"), "H3")
            expect(page.locator("#srCoverArt")).to_have_attribute("alt", "")
            cover_start = page.locator("#srCoverStart")
            expect(cover_start).to_have_text("はじめる")
            bounds = cover_start.bounding_box()
            self.assertGreaterEqual(bounds["height"], 44)
            self.assertLessEqual(bounds["y"] + bounds["height"], 480)
            page.reload()
            expect(cover_title).to_have_text(first_title)
            expect(page.locator("#srBook")).to_be_hidden()
            page.go_back()
            expect(first_book).to_be_focused()
            page.go_forward()
            expect(cover_title).to_be_focused()
            cover_start.tap()
            expect(page.locator("#srBookTitle")).to_be_focused()
            expect(page.locator("#srProgress")).to_have_text(f"1 / {first_count}")
            page.locator("#srNext").tap()
            expect(page.locator("#srProgress")).to_have_text(f"2 / {first_count}")
            self.assertEqual(page.evaluate("history.state.asobiReaderBook"), first)
            page.reload()
            expect(page.locator("#srProgress")).to_have_text(f"2 / {first_count}")
            page.go_back()
            expect(first_book).to_be_focused()
            expect(page.locator("#srBook")).to_be_hidden()
            page.go_forward()
            expect(page.locator("#srProgress")).to_have_text(f"2 / {first_count}")
            for _ in range(first_count - 2):
                page.locator("#srNext").tap()
            expect(page.locator("#srNextStory")).to_be_hidden()
            expect(page.locator("#srNext")).to_have_text("つぎの おはなし")
            expect(page.locator("#srNext")).to_be_focused()
            expect(page.locator(".readerEnd")).to_have_text("おしまい")
            next_title = books.nth(1).inner_text()
            page.locator("#srNext").tap()
            expect(page.locator("#srCoverTitle")).to_have_text(next_title)
            expect(page.locator("#srCoverTitle")).to_be_focused()
            expect(page.locator("#srBook")).to_be_hidden()
            expect(page.locator("#srCoverStart")).to_have_text("はじめる")
            self.assertGreater(page.locator("#srCoverArt").evaluate(
                "async img => { await img.decode(); return img.naturalWidth; }"), 0)
            cover_start = page.locator("#srCoverStart").bounding_box()
            self.assertGreaterEqual(cover_start["height"], 44)
            self.assertLessEqual(cover_start["y"] + cover_start["height"], 480)
            page.reload()
            expect(page.locator("#srCoverTitle")).to_have_text(next_title)
            expect(page.locator("#srBook")).to_be_hidden()
            page.locator("#srCoverStart").tap()
            expect(page.locator("#srCover")).to_be_hidden()
            expect(page.locator("#srBookTitle")).to_have_text(next_title)
            expect(page.locator("#srProgress")).to_have_text(f"1 / {second_count}")
            self.assertEqual(page.evaluate("history.state.asobiReaderBook"), second)
            expect(page.locator("#srNext")).to_have_text("つぎの ページ")
            optional = page.locator("#srNextStory")
            expect(optional).to_be_visible()
            self.assertLess(optional.bounding_box()["y"], page.locator("#srCaption").bounding_box()["y"])
            optional.tap()
            current = page.evaluate("history.state.asobiReaderBook")
            self.assertNotIn(current, (first, second))
            expect(page.locator("#srCover")).to_be_visible()
            expect(page.locator("#srBook")).to_be_hidden()
            page.go_back()
            expect(shelf.locator(f'[data-story="{current}"]')).to_be_focused()
            page.go_back()
            expect(page.locator("#gamePicker")).to_be_visible()
            page.locator('a[data-game="story-reader"]').tap()
            books.last.tap()
            page.locator("#srCoverStart").tap()
            expect(page.locator("#srNextStory")).to_be_hidden()
            for _ in range(page_count(books.last.get_attribute("data-story")) - 1):
                page.locator("#srNext").tap()
            expect(page.locator("#srNext")).to_be_disabled()
            page.locator("#gameHome").tap()
            expect(shelf).to_be_visible()
            expect(books.last).to_be_focused()
            page.locator("#gameHome").tap()
            expect(page.locator("#gamePicker")).to_be_visible()

    def test_next_story_cover_in_english_on_fold(self):
        with self.browser.new_context(viewport={"width": 717, "height": 841},
                                      has_touch=True, is_mobile=True) as ctx:
            page = ctx.new_page()
            page.goto(self.url + "#story-reader")
            page.locator('#srLanguages [data-language="en"]').tap()
            books = page.locator("#srList [data-story]")
            label = books.nth(1).inner_text()
            second = books.nth(1).get_attribute("data-story")
            books.first.tap()
            page.locator("#srCoverStart").tap()
            page.locator("#srNextStory").tap()
            expect(page.locator("#srCoverTitle")).to_have_text(label)
            expect(page.locator("#srCoverStart")).to_have_text("Start")
            expect(page.locator("#srBook")).to_be_hidden()
            start = page.locator("#srCoverStart").bounding_box()
            self.assertLessEqual(start["y"] + start["height"], 841)
            page.locator('#srLanguages [data-language="ja"]').tap()
            expect(page.locator("#srCoverStart")).to_have_text("はじめる")
            expect(page.locator("#srCover")).to_be_visible()
            self.assertEqual(page.evaluate("history.state.asobiReaderBook"), second)
            page.locator("#gameHome").tap()
            expect(page.locator("#srCover")).to_be_hidden()
            expect(page.locator(f'#srList [data-story="{second}"]')).to_be_focused()

    def test_new_reader_image_keeps_scene_and_legacy_history_in_both_languages(self):
        page = self.browser.new_page(viewport={"width": 320, "height": 480})
        self.addCleanup(page.close)
        page.goto(self.url + "#story-reader")
        cover = page.locator('#srList [data-story="urashima"] img')
        expected_cover = "images/story-reader/covers/urashima.webp"
        expect(cover).to_have_attribute("src", expected_cover)
        cover.click()
        expect(page.locator("#srCoverArt")).to_have_attribute("src", expected_cover)
        page.locator("#srCoverStart").click()
        expect(page.locator("#srImage")).to_have_attribute(
            "src", "images/story-order/urashima-shore.webp")
        page.locator("#srNext").click()
        page.locator("#srNext").click()
        expect(page.locator("#srProgress")).to_have_text("3 / 6")
        expect(page.locator("#srArtPlaceholder")).to_be_hidden()
        expect(page.locator("#srImage")).to_have_attribute(
            "src", "images/story-reader/urashima-welcome-v1.webp")
        self.assertEqual(page.locator("#srImage").evaluate(
            "async image => { await image.decode(); return image.naturalWidth; }"), 360)
        self.assertEqual(page.evaluate("history.state.asobiReaderScene"), "welcome")
        page.locator('#srLanguages [data-language="en"]').click()
        expect(page.locator("#srArtPlaceholder")).to_be_hidden()
        expect(page.locator("#srCaption")).to_contain_text("Dragon Palace")
        page.reload()
        expect(page.locator("#srArtPlaceholder")).to_be_hidden()
        expect(page.locator("#srImage")).to_have_attribute(
            "src", "images/story-reader/urashima-welcome-v1.webp")
        # Numeric-only state from a tab opened before the expansion: index 2
        # used to point to the gift, not the new welcome.
        page.evaluate("""() => {
          const state = { ...history.state, asobiReaderPage: 2 };
          delete state.asobiReaderScene;
          history.replaceState(state, "");
        }""")
        page.reload()
        expect(page.locator("#srProgress")).to_have_text("4 / 6")
        expect(page.locator("#srImage")).to_be_visible()
        expect(page.locator("#srArtPlaceholder")).to_be_hidden()
        self.assertGreater(page.locator("#srImage").evaluate(
            "async el => { await el.decode(); return el.naturalWidth; }"), 0)
        page.go_back()
        expect(cover).to_be_visible()

    def test_direct_reader_link_back_to_shelf_without_leaving_site(self):
        page = self.browser.new_page()
        self.addCleanup(page.close)
        page.goto(self.url + "#story-reader")
        page.locator("#srList [data-story]").first.click()
        page.locator("#gameHome").click()
        expect(page.locator("#srList")).to_be_visible()
        page.locator("#gameHome").click()
        expect(page.locator("#gamePicker")).to_be_visible()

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
                    page.locator("#srCoverStart").tap()
                    expect(page.locator("#srBookTitle")).to_have_text("ももたろう")
                    expect(page.locator("#srBookTitle")).to_be_focused()
                    expect(page.locator("#srPrevious")).to_be_disabled()
                    expect(page.locator("#srPrevious")).to_have_accessible_name("まえへ（まえのページ）")
                    expect(page.locator("#srNext")).to_have_text("つぎの ページ")
                    scenes = [["river","images/story-reader/peach-river.webp"],["home","images/story-order/peach-home-dark-hair.webp"],["grow","images/story-reader/peach-grow.webp"],["trouble","images/story-reader/peach-trouble.webp"],["dumplings","images/story-reader/peach-dumplings.webp"],["trip","images/story-order/peach-trip-jinbaori.webp"],["friends","images/story-order/peach-friends-jinbaori.webp"],["island","images/story-reader/peach-island.webp"],["gate","images/story-reader/peach-gate.webp"],["oni","images/story-order/peach-oni-surrender-v3.webp"],["return","images/story-order/peach-return-jinbaori.webp"]]
                    for i, (scene, art_scene) in enumerate(scenes, 1):
                        self.assertEqual(page.evaluate("history.state.asobiReaderScene"), scene)
                        img = page.locator("#srImage")
                        expect(img).to_have_attribute("src", art_scene)
                        expect(page.locator("#srArtPlaceholder")).to_be_hidden()
                        self.assertGreater(img.evaluate("async el => { await el.decode(); return el.naturalWidth; }"), 0)
                        expect(page.locator("#srProgress")).to_contain_text(f"{i} / 11")
                        expect(page.locator("#srCaption")).not_to_be_empty()
                        self.assertLessEqual(page.evaluate("document.documentElement.scrollWidth"), width)
                        for id_ in ["srPrevious", "srNext", "gameHome"]:
                            self.assertGreaterEqual(page.locator("#" + id_).bounding_box()["height"], 44)
                        controls = page.locator(".readerControls").bounding_box()
                        self.assertLessEqual(controls["y"] + controls["height"], height)
                        if i < 11:
                            page.locator("#srNext").tap()
                    expect(page.locator("#srNext")).to_have_text("つぎの おはなし")
                    expect(page.locator("#srProgress")).to_contain_text("おしまい")
                    page.locator('#srLanguages [data-language="en"]').tap()
                    expect(page.locator("#srBookTitle")).to_contain_text("Momotaro")
                    expect(page.locator("#srProgress")).to_contain_text("11 / 11")
                    expect(page.locator("#game-story-reader")).to_have_attribute("lang", "en")
                    expect(page.locator("#srCaption")).to_contain_text("treasure")
                    expect(page.locator("#srPrevious")).to_have_accessible_name("Back to previous page")
                    expect(page.locator("#srNext")).to_have_text("Next story")
                    page.locator("#srPrevious").tap()
                    expect(page.locator("#srNext")).to_have_text("Next page")
                    expect(page.locator("#srProgress")).to_contain_text("10 / 11")
                    page.locator("#gameHome").tap()
                    expect(opener).to_be_focused()
                    page.locator("#gameHome").tap()
                    expect(page.locator("#gamePicker")).to_be_visible()
                    page.locator('a[data-game="story-reader"]').tap()
                    expect(page.locator("#srBook")).to_be_hidden()
                    expect(page.locator("#srList button")).to_have_count(64)
                    self.assertEqual(errors, [])


if __name__ == "__main__":
    unittest.main()
