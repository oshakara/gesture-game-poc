"""Run from this checkout: python tests/test_season.py -v."""
import json
import os
from pathlib import Path
import subprocess
from collections import Counter
from http.server import ThreadingHTTPServer
from threading import Thread
from unittest import TestCase, main
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright
from test_games import StaticFiles


class SeasonCards(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.addClassCleanup(cls.server.server_close)
        cls.addClassCleanup(cls.server.shutdown)
        cls.url = f"http://127.0.0.1:{cls.server.server_port}/gesture-game-poc/"
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        cls.browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        cls.addClassCleanup(cls.browser.close)

    def page(self, width=320, height=568):
        page = self.browser.new_page(viewport={"width": width, "height": height}, is_mobile=True, has_touch=True)
        self.addCleanup(page.close)
        return page

    def test_picker_and_intro_never_draw_until_start(self):
        page = self.page()
        page.add_init_script("window.randomCalls=0; Math.random=()=>{window.randomCalls++; return .21;}")
        page.goto(self.url)
        page.get_by_role("link", name="きせつカード").tap()
        game = page.locator("#game-season")
        game.wait_for()
        self.assertTrue(page.url.endswith("#season"))
        self.assertEqual(page.locator(".game:visible").count(),1)
        self.assertTrue(page.locator("#season-choices").is_hidden())
        page.get_by_role("button", name="はな・くさき", exact=True).tap()
        self.assertEqual(page.evaluate("randomCalls"), 0)
        self.assertEqual(page.locator("#season-art").get_attribute("src"), "images/season/seasons.png")
        self.assertTrue(page.get_by_role("button", name="はじめる").is_visible())
        page.get_by_role("button", name="はじめる").press("Enter")
        self.assertTrue(page.locator("#season-prompt").evaluate("el=>el === document.activeElement"))
        self.assertTrue(page.locator("#season-filters").is_hidden())

    def test_card_data_and_images(self):
        page=self.page()
        page.goto(self.url+"#season")
        cards=page.evaluate("SEASON_CARDS")
        self.assertEqual(len({card["id"] for card in cards}), len(cards))
        self.assertEqual(len({card["label"] for card in cards}), len(cards))
        self.assertEqual(len({card["image"] for card in cards}), len(cards))
        expected = json.loads((Path(__file__).parent / "season-answer-key.json").read_text())
        self.assertEqual({c["id"]: c["season"] for c in cards}, expected)
        self.assertEqual(set(Counter(c["category"] for c in cards)),
                         {"event", "flower", "life", "vegetable", "fruit"})
        self.assertEqual(set(Counter(c["season"] for c in cards)),
                         {"spring", "summer", "autumn", "winter"})
        self.assertNotIn("rice-planting", expected)
        self.assertNotIn("yellow-lemon", expected)
        self.assertEqual(expected["japanese-pear"], "autumn")
        self.assertGreaterEqual(sum(card["category"] == "fruit" for card in cards), 24)
        self.assertNotIn("rainy-frog", expected)
        for card in cards:
            img=page.request.get(urljoin(self.url,"images/"+card["image"]+".png"))
            self.assertTrue(img.ok, card)
            self.assertTrue(img.body().startswith(b"\x89PNG"), card)
            self.assertTrue(card["note"], card)

    def test_popular_additions_touch_play_on_the_smallest_phone(self):
        expected = {
            "amanatsu": ("fruit", "spring", 4), "dekopon": ("fruit", "spring", 3),
            "miyazaki-kumquat": ("fruit", "winter", 2), "japanese-kiwi": ("fruit", "winter", 1),
            "chiba-blueberry": ("fruit", "summer", 7), "ume-fruit": ("fruit", "summer", 6),
            "la-france": ("fruit", "autumn", 11), "hatsumode": ("event", "winter", 1),
            "sakura-mochi": ("event", "spring", 3), "icicle": ("life", "winter", 1),
        }
        page = self.page(320, 480)

        # Force only this test's deck to reach each new illustration and answer.
        # Normal dealer balance and reachability are tested independently.
        def deal_additions(route):
            response = route.fetch()
            route.fulfill(response=response, body=response.text() + f"""
                makeSeasonDealer = () => ({{
                    show() {{}},
                    draw() {{ return {json.dumps(list(expected))}.map(id => SEASON_CARDS.find(c => c.id === id)); }}
                }});
            """)

        page.route("**/js/season-dealer.js", deal_additions)
        page.goto(self.url)
        page.get_by_role("link", name="きせつカード").tap()
        page.clock.install()
        page.clock.pause_at(page.evaluate("Date.now() + 60_000"))
        deck = {card["id"]: card for card in page.evaluate("SEASON_CARDS")}
        self.assertEqual((deck["early-plum"]["season"], deck["early-plum"]["month"]), ("winter", 2))
        en = page.evaluate("SEASON_ENGLISH")
        page.locator("#season-start").tap()
        for id, (category, season, month) in expected.items():
            with self.subTest(id=id):
                card = deck[id]
                self.assertEqual((card["category"], card["season"], card["month"]), (category, season, month))
                self.assertEqual(page.locator("#season-prompt").inner_text(), card["label"])
                self.assertEqual(page.locator("#season-prompt-en").inner_text(), en[id])
                art = page.locator("#season-art")
                self.assertEqual(art.get_attribute("src"), "images/season/" + id + ".png")
                self.assertEqual(art.evaluate("async el => { await el.decode(); return el.naturalWidth; }"), 328)
                self.assertTrue(art.evaluate("el => el.classList.contains('season-measured-art')"))
                self.assertEqual(page.locator("#season-choices button").count(), 4)
                page.locator(f'#season-choices [data-season="{season}"]').tap()
                self.assertEqual(page.locator("#season-feedback").inner_text(), "せいかい！")
                self.assertEqual(page.locator("#season-feedback-en").inner_text(), f"The answer is {season}.")
                self.assertEqual(page.locator("#season-answer-text").inner_text(), card["note"])
                self.assert_whole_words(page.locator("#season-answer-text"))
                page.clock.fast_forward(5050)
        self.assertIn("10もん ちゅう 10もん", page.locator("#season-result").inner_text())

    def test_added_flowers_have_distinct_subjects_and_representative_months(self):
        page = self.page()
        page.goto(self.url + "#season")
        cards = {card["id"]: card for card in page.evaluate("SEASON_CARDS")}
        examples = {
            "sasanqua": ("winter", 12, "さざんか"),
            "mothers-day-carnation": ("spring", 5, "ははの ひの カーネーション"),
            "outdoor-hyacinth": ("spring", 4, "ヒヤシンス"),
            "water-lily": ("summer", 6, "スイレン"),
            "gardenia": ("summer", 6, "クチナシ"),
            "wintersweet": ("winter", 1, "ロウバイ"),
            "dogwood": ("spring", 4, "ハナミズキ"),
        }
        for id, (season, month, label) in examples.items():
            with self.subTest(id=id):
                c = cards[id]
                self.assertEqual((c["category"], c["season"], c["month"], c["label"], c["image"]),
                                 ("flower", season, month, label, f"season/{id}"))
        self.assertEqual(cards["mothers-day"]["category"], "event")
        self.assertEqual((cards["lotus"]["season"], cards["lotus"]["month"], cards["lotus"]["image"]),
                         ("summer", 7, "season/lotus"))
        self.assertIn("みずに うかぶ は", cards["water-lily"]["note"])
        self.assertIn("きれこみ", cards["water-lily"]["note"])
        self.assertIn("4まい", cards["dogwood"]["note"])
        self.assertIn("まんなかに ちいさな はな", cards["dogwood"]["note"])
        self.assertGreaterEqual(sum(c["category"] == "flower" and c["season"] == "winter"
                                    for c in cards.values()), 8)

    def test_added_produce_scores_the_cultivation_or_food_context(self):
        page = self.page()
        page.goto(self.url + "#season")
        cards = {card["id"]: card for card in page.evaluate("SEASON_CARDS")}
        examples = {
            "field-eggplant": ("vegetable", "summer", 7),
            "vine-pumpkin": ("vegetable", "summer", 8),
            "okinawa-mango": ("fruit", "summer", 7),
            "woodland-mushrooms": ("vegetable", "autumn", 10),
            "winter-long-onion": ("vegetable", "winter", 1),
            "white-turnip": ("vegetable", "winter", 1),
            "lotus-root": ("vegetable", "winter", 12),
            "yellow-yuzu": ("fruit", "winter", 12),
        }
        for id, values in examples.items():
            with self.subTest(id=id):
                c = cards[id]
                self.assertEqual((c["category"], c["season"], c["month"]), values)
                self.assertEqual(c["image"], f"season/{id}")
                self.assertNotRegex(c["label"], r"(?:はる|なつ|あき|ふゆ)")
        self.assertEqual(cards["yuzu"]["category"], "event")
        self.assertNotEqual(cards["yuzu"]["image"], cards["yellow-yuzu"]["image"])
        self.assertNotEqual(cards["mikan"]["image"], cards["yellow-yuzu"]["image"])


    def test_new_card_feedback_stays_within_the_short_note_budget(self):
        page = self.page()
        page.goto(self.url + "#season")
        ids = {
            "sasanqua", "mothers-day-carnation", "outdoor-hyacinth",
            "dogwood", "water-lily", "gardenia", "wintersweet",
            "field-eggplant", "vine-pumpkin", "okinawa-mango", "woodland-mushrooms",
            "winter-long-onion", "white-turnip", "lotus-root", "yellow-yuzu",
        }
        cards = {card["id"]: card for card in page.evaluate("SEASON_CARDS")}
        for id in ids:
            with self.subTest(id=id):
                self.assertLessEqual(len(cards[id]["note"]), 33)

    def test_event_life_expansion_keeps_context_and_four_choice(self):
        page = self.page()
        page.goto(self.url + "#season")
        cards = {c["id"]: c for c in page.evaluate("SEASON_CARDS")}
        expected = {
            "hishi-mochi": ("event", "spring", 3),
            "kashiwa-mochi": ("event", "spring", 5),
            "chimaki": ("event", "spring", 5),
            "iris-bath": ("event", "spring", 5),
            "cabbage-white": ("life", "spring", 4),
            "ladybug": ("life", "spring", 4),
            "honeybee": ("life", "spring", 3),
            "bush-warbler": ("life", "spring", 3),
            "clam-digging": ("life", "spring", 5),
            "pool-opening": ("event", "summer", 6),
            "bon-vegetable-animals": ("event", "summer", 8),
            "cold-somen": ("life", "summer", 7),
            "autumn-sports-day": ("event", "autumn", 10),
            "saury": ("life", "autumn", 9),
            "new-year-cleaning": ("event", "winter", 12),
            "mochi-pounding": ("event", "winter", 12),
            "kadomatsu": ("event", "winter", 1),
            "osechi": ("event", "winter", 1),
            "holly-sardine": ("event", "winter", 2),
            "snowman": ("life", "winter", 2),
            "spinning-top": ("life", "winter", 1),
            "hanetsuki": ("life", "winter", 1),
            "sleeping-bear-den": ("life", "winter", 2),
        }
        for key, (category, season, month) in expected.items():
            with self.subTest(card=key):
                card = cards[key]
                self.assertEqual((card["category"], card["season"], card["month"]), (category, season, month))
                self.assertFalse(card["label"].startswith(("はるの", "なつの", "あきの", "ふゆの")))
                self.assertEqual(card["image"], "season/" + key)
                self.assertLessEqual(len(card["note"]), 33)
        for key, comment in {"autumn-sports-day": "いろづいた はっぱ",
                             "bush-warbler": "わかば"}.items():
            self.assertIn(comment, cards[key]["note"])
        self.assertIn("ちとせあめ", cards["shichi-go-san"]["note"])
        selected = Counter(c["category"] for c in cards.values())
        self.assertGreaterEqual(selected["event"], 24)
        self.assertGreaterEqual(selected["life"], 24)
        self.assertEqual(len(selected), 5)
        self.assertEqual(page.locator("#season-choices button").count(), 4)

    def test_temporarily_deferred_subjects_are_not_scored(self):
        page = self.page()
        page.goto(self.url + "#season")
        cards = {c["id"]: c for c in page.evaluate("SEASON_CARDS")}
        self.assertEqual(len(cards), 165)
        for id in ("autumn-field-trip", "spring-frog"):
            self.assertNotIn(id, cards)
            self.assertFalse(page.request.get(self.url + f"images/season/{id}.png").ok)
        self.assertEqual(cards["bush-warbler"]["label"], "ホーホケキョの うぐいす")
        self.assertIn("ホーホケキョ", cards["bush-warbler"]["note"])
        self.assertEqual(cards["autumn-sports-day"]["label"], "うんどうかい")
        self.assertIn("リレー", cards["autumn-sports-day"]["note"])

    def test_early_plum_is_a_winter_question_in_the_flower_round(self):
        page = self.page(width=320, height=480)
        page.goto(self.url + "#season")
        page.clock.install()
        page.clock.pause_at(page.evaluate("Date.now() + 60_000"))
        cards = {c["label"]: c for c in page.evaluate("SEASON_CARDS")}
        plum = cards["うめの はな"]
        self.assertEqual((plum["category"], plum["season"], plum["month"], plum["image"]),
                         ("flower", "winter", 2, "season/early-plum"))
        page.evaluate("""
            let seed = 23;
            Math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2**32);
        """)
        page.locator('#season-filters [data-category="flower"]').tap()
        page.locator("#season-start").tap()
        for _ in range(10):
            for _ in range(8):
                question = page.locator("#season-prompt").inner_text()
                if question == "うめの はな":
                    art = page.locator("#season-art")
                    self.assertEqual(art.get_attribute("src"), "images/season/early-plum.png")
                    self.assertTrue(art.evaluate("async im => { await im.decode(); return im.naturalWidth > 0; }"))
                    self.assertEqual(page.locator("#season-choices button").count(), 4)
                    page.locator('#season-choices [data-season="winter"]').tap()
                    self.assertIn("せいかい", page.get_by_role("dialog").inner_text())
                    self.assertIn("2がつ", page.locator("#season-answer-text").inner_text())
                    self.assert_whole_words(page.locator("#season-answer-text"))
                    return
                page.locator(f'#season-choices [data-season="{cards[question]["season"]}"]').tap()
                page.clock.fast_forward(5050)
            page.locator("#season-reset").tap()
        self.fail("The plum question did not appear after ten flower rounds.")

    def assert_whole_words(self, element):
        broken = element.evaluate(r"""node => {
          const text = node.firstChild;
          const range = document.createRange();
          return [...text.data.matchAll(/[^\s、。！？]+[、。！？]?/g)].flatMap(word => {
            range.setStart(text, word.index);
            range.setEnd(text, word.index + word[0].length);
            return range.getClientRects().length > 1 ? [word[0]] : [];
          });
        }""")
        self.assertEqual(broken, [], element.inner_text())

    def test_result_stars_match_score_and_fit_at_phone_sizes(self):
        for width, height in [(320, 480), (320, 568), (390, 844)]:
            page = self.page(width=width, height=height)
            page.goto(self.url + "#season")
            page.clock.install()
            page.clock.pause_at(page.evaluate("Date.now() + 60_000"))
            page.add_style_tag(content="* { animation: none !important; }")
            stars = page.locator("#season-stars")
            result_card = page.locator("#season-card")
            data = {card["label"]: card for card in page.evaluate("SEASON_CARDS")}
            ten_star_geometry = None
            for category, length, points in [("all", 10, 0), ("all", 10, 6), ("all", 10, 10), ("event", 8, 4)]:
                with self.subTest(size=(width, height), category=category, points=points):
                    page.locator(f'#season-filters [data-category="{category}"]').tap()
                    self.assertTrue(stars.is_hidden())
                    page.locator("#season-start").tap()
                    for i in range(length):
                        card = data[page.locator("#season-prompt").inner_text()]
                        answer = card["season"]
                        if i >= points:
                            answer = next(key for key in ("spring", "summer", "autumn", "winter") if key != answer)
                        page.locator(f'#season-choices [data-season="{answer}"]').tap()
                        self.assertTrue(stars.is_hidden())
                        page.clock.fast_forward(5_050)
                    self.assertTrue(stars.is_visible())
                    self.assertEqual(stars.get_attribute("aria-hidden"), "true")
                    self.assertEqual(stars.locator("svg").count(), length)
                    self.assertEqual(stars.locator("svg.earned").count(), points)
                    self.assertEqual(stars.locator("svg").evaluate_all(
                        "items => items.map(item => item.classList.contains('earned'))"
                    ), [i < points for i in range(length)])
                    self.assertTrue(page.get_by_role("heading", name=f"{length}もん ちゅう {points}もん せいかい！",
                                                     exact=True).is_visible())
                    self.assertTrue(page.locator("#season-reveal").is_hidden())
                    self.assertEqual(page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"),
                                     [width, height])
                    cells = [star.bounding_box() for star in stars.locator("svg").all()]
                    self.assertEqual(len({cell["y"] for cell in cells}), 1)
                    self.assertEqual(len({cell["width"] for cell in cells}), 1)
                    self.assertGreaterEqual(cells[0]["width"], 17)
                    self.assertGreater(cells[0]["x"], 0)
                    self.assertLess(cells[-1]["x"] + cells[-1]["width"], width)
                    if length == 10:
                        if ten_star_geometry is None:
                            ten_star_geometry = [stars.bounding_box(), result_card.bounding_box()]
                        self.assertEqual([stars.bounding_box(), result_card.bounding_box()], ten_star_geometry)
                    page.get_by_role("button", name="もういちど").tap()
                    self.assertTrue(stars.is_hidden())
                    self.assertEqual(page.locator("#season-count").inner_text(), f"1 / {length}")
                    page.get_by_role("button", name="リセット").tap()
                    self.assertTrue(stars.is_hidden())
                    self.assertTrue(page.locator(f'#season-filters [data-category="{category}"][aria-pressed="true"]').is_visible())

    def test_rounds_category_selection_feedback_score_and_reset(self):
        for cat,length,height in [("all",10,480),("event",8,568),("flower",8,480),("life",8,568),("vegetable",8,480),("fruit",8,568)]:
            with self.subTest(cat=cat):
                page=self.page(height=height)
                page.goto(self.url+"#season")
                page.clock.install()
                # Keep feedback open until the test advances time, even when
                # the runner stalls between answering and tapping again.
                page.clock.pause_at(page.evaluate("Date.now() + 60_000"))
                page.add_style_tag(content="* { animation: none !important; }")
                data={card["label"]: card for card in page.evaluate("SEASON_CARDS")}
                page.locator(f'#season-filters [data-category="{cat}"]').click()
                self.assert_whole_words(page.locator("#season-tip"))
                page.locator("#season-start").click()
                seen=[]
                for i in range(length):
                    question=page.locator("#season-prompt").inner_text()
                    card=data[question]
                    if cat != "all": self.assertEqual(card["category"],cat)
                    seen.append(question)
                    self.assertEqual(page.locator("#season-count").inner_text(),f"{i+1} / {length}")
                    key=(card["season"] if i else next(s for s in ("spring","summer","autumn","winter") if s!=card["season"]))
                    choice=page.locator(f'#season-choices [data-season="{key}"]')
                    choice.click()
                    self.assertEqual(page.locator("#season-feedback").inner_text(), "せいかい！" if i else "おしい！")
                    self.assertIn(card["note"], page.get_by_role("dialog").inner_text())
                    self.assert_whole_words(page.locator("#season-answer-text"))
                    choice.evaluate("el=>el.click()") # Another tap during feedback must not count.
                    self.assertEqual(page.locator("#season-prompt").inner_text(),question)
                    page.clock.fast_forward(5_050)
                self.assertEqual(len(set(seen)),length)
                if cat=="all":
                    self.assertEqual(sorted(Counter(data[q]["season"] for q in seen).values()),[2,2,3,3])
                    self.assertEqual(Counter(data[q]["category"] for q in seen),
                                     dict.fromkeys(("event", "flower", "life", "vegetable", "fruit"), 2))
                self.assertEqual(page.locator("#season-result").inner_text(),f"{length}もん ちゅう {length-1}もん せいかい！")
                self.assert_whole_words(page.locator("#season-result"))
                self.assert_whole_words(page.locator("#season-tip"))
                page.get_by_role("button", name="もういちど").click()
                self.assertEqual(page.locator("#season-count").inner_text(),f"1 / {length}")
                page.locator("#season-choices button").first.click()
                page.get_by_role("button", name="つぎへ").click()
                page.get_by_role("button", name="リセット").click()
                page.clock.fast_forward(5_000)
                self.assertTrue(page.locator("#season-choices").is_hidden())
                self.assertTrue(page.locator("#season-intro").is_visible())
                self.assertTrue(page.locator(f'#season-filters [data-category="{cat}"][aria-pressed="true"]').is_visible())

    def test_feedback_stays_visible_for_five_seconds_for_either_answer(self):
        for correct in (True, False):
            with self.subTest(correct=correct):
                page = self.page(width=320, height=480)
                page.goto(self.url + "#season")
                page.clock.install(time=0)
                page.clock.pause_at(100)
                page.locator("#season-start").evaluate("el => el.click()")
                prompt = page.locator("#season-prompt").inner_text()
                card = next(c for c in page.evaluate("SEASON_CARDS") if c["label"] == prompt)
                choices = page.locator("#season-choices")
                selector = f'[data-season="{card["season"]}"]'
                choice = (choices.locator(selector) if correct
                          else choices.locator(f'button:not({selector})').first)
                choice.evaluate("el => el.click()")
                status = page.get_by_role("dialog")
                note = page.locator("#season-answer-text")
                outcome = "せいかい！" if correct else "おしい！"
                self.assertEqual(status.get_attribute("aria-labelledby"), "season-feedback")
                self.assertEqual(status.get_by_role("heading", name=outcome, exact=True).count(), 1)
                mark = status.locator(".season-feedback-circle" if correct else ".season-feedback-triangle")
                other_mark = status.locator(".season-feedback-triangle" if correct else ".season-feedback-circle")
                self.assertTrue(mark.is_visible())
                self.assertTrue(other_mark.is_hidden())
                self.assertGreaterEqual(mark.bounding_box()["width"], 19)
                self.assertEqual(status.locator("svg").get_attribute("aria-hidden"), "true")
                self.assertEqual(note.inner_text(), card["note"])
                page.clock.run_for(4999)
                self.assertEqual(note.inner_text(), card["note"])
                self.assertTrue(note.is_visible())
                self.assertEqual(page.locator("#season-prompt").inner_text(), prompt)
                page.clock.run_for(1)
                self.assertNotEqual(page.locator("#season-prompt").inner_text(), prompt)
                self.assertEqual(note.inner_text(), "")

    def test_modal_focus_escape_next_race_final_and_navigation(self):
        page = self.page(width=320, height=480)
        page.goto(self.url)
        page.get_by_role("link", name="きせつカード").tap()
        page.clock.install(time=0)
        page.clock.pause_at(100)
        page.locator("#season-start").press("Enter")
        self.assertEqual(page.locator("#season-question-cue").count(), 0)
        self.assertNotIn("どの きせつかな？", page.locator("#game-season").inner_text())
        choices = page.locator("#season-choices")
        dialog = page.locator("#season-reveal")
        next_button = page.get_by_role("button", name="つぎへ")
        score = 0
        for i in range(1, 11):
            label = page.locator("#season-prompt").inner_text()
            season = page.evaluate("text => SEASON_CARDS.find(c => c.label === text).season", label)
            choice = choices.locator(f'[data-season="{season}"]')
            choice.press("Enter")
            score += 1
            self.assertTrue(dialog.evaluate("el => el.matches(':modal')"))
            self.assertTrue(next_button.evaluate("el => document.activeElement === el"))
            page.keyboard.press("Escape")
            self.assertTrue(dialog.is_visible())
            page.keyboard.press("Tab")
            self.assertFalse(page.evaluate("document.activeElement.closest('#season-choices') !== null"))
            next_button.focus()
            # Even an artificially repeated answer event must not score twice.
            choice.evaluate("el => el.click()")
            self.assertEqual(page.locator("#season-count").inner_text(), f"{i} / 10")
            # Both sides of the deadline, including the fourth and final answer.
            if i == 4:
                page.clock.run_for(5000)
                page.locator("#season-next").evaluate("el => el.click()")
            else:
                page.clock.run_for(4999 if i == 10 else 0)
                next_button.press("Enter")
                page.clock.run_for(5000)
            self.assertFalse(dialog.is_visible())
            if i < 10:
                self.assertEqual(page.locator("#season-count").inner_text(), f"{i+1} / 10")
                self.assertEqual(page.evaluate("document.activeElement.id"), "season-prompt")
        self.assertEqual(page.locator("#season-result").inner_text(), f"10もん ちゅう {score}もん せいかい！")
        self.assertEqual(page.evaluate("document.activeElement.id"), "season-result")

        # Native modality makes the reset/chooser inert during feedback, but
        # explicit reset or browser history still cleanly cancels the timer.
        for exit_round in ("reset", "history"):
            if exit_round == "history":
                page.locator("#season-start").tap()
            else:
                page.get_by_role("button", name="もういちど").press("Enter")
            choices.locator("button").first.press("Enter")
            self.assertTrue(dialog.is_visible())
            if exit_round == "reset":
                page.locator("#season-reset").evaluate("el => el.click()")
            else:
                page.go_back()
                self.assertTrue(page.get_by_role("link", name="きせつカード").is_visible())
                self.assertTrue(page.get_by_role("link", name="きせつカード").evaluate("el => document.activeElement === el"))
                page.get_by_role("link", name="きせつカード").tap()
            page.clock.run_for(5500)
            self.assertFalse(dialog.is_visible())
            self.assertTrue(page.locator("#season-start").is_visible())
            self.assertTrue(choices.is_hidden())

    def test_same_coordinate_double_tap_cannot_skip_modal(self):
        for width, height in ((320, 480), (320, 568), (390, 844), (768, 1024), (1280, 800)):
            with self.subTest(size=(width, height)):
                page = self.page(width, height)
                page.goto(self.url + "#season")
                page.clock.install(time=0)
                page.clock.pause_at(100)
                page.locator("#season-start").tap()
                choices = page.locator("#season-choices button")
                next_button = page.locator("#season-next")
                for i in (0, 2, 1, 3):
                    boxes = [button.bounding_box() for button in choices.all()]
                    b = boxes[i]
                    x, y = b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
                    count = page.locator("#season-count").inner_text()
                    expected = page.evaluate(
                        "label => SEASON_CARDS.find(c=>c.label===label).season",
                        page.locator("#season-prompt").inner_text())
                    page.touchscreen.tap(x, y)
                    self.assertTrue(next_button.is_visible())
                    self.assertEqual(page.locator("#season-feedback-en").inner_text(),
                                     f"The answer is {expected}.")
                    self.assertGreaterEqual(next_button.bounding_box()["y"],
                                            max(b["y"] + b["height"] for b in boxes))
                    page.clock.run_for(100)
                    page.touchscreen.tap(x, y)
                    self.assertTrue(next_button.is_visible())
                    self.assertEqual(page.locator("#season-count").inner_text(), count)
                    next_button.tap()
                    self.assertFalse(next_button.is_visible())
                    self.assertNotEqual(page.locator("#season-count").inner_text(), count)

    def test_long_explanation_remains_large_and_fits_modal_at_portrait_sizes(self):
        for width, height in ((320, 480), (320, 568), (390, 844)):
            with self.subTest(size=(width, height)):
                page = self.page(width, height)

                def deal_long_note(route):
                    response = route.fetch()
                    route.fulfill(response=response, body=response.text() + """
                      makeSeasonDealer = () => ({ show() {}, draw() {
                        return [[...SEASON_CARDS].sort((a,b) => b.note.length-a.note.length)[0]];
                      }});
                    """)
                page.route("**/js/season-dealer.js", deal_long_note)
                page.goto(self.url + "#season")
                page.clock.install(time=0)
                page.clock.pause_at(100)
                page.locator("#season-start").tap()
                page.locator("#season-choices button").first.tap()
                dialog = page.get_by_role("dialog")
                self.assertTrue(dialog.is_visible())
                title = page.locator("#season-feedback")
                explanation = page.locator("#season-answer-text")
                self.assert_whole_words(explanation)
                self.assertGreaterEqual(title.evaluate("el => parseFloat(getComputedStyle(el).fontSize)"), 32)
                self.assertGreaterEqual(explanation.evaluate("el => parseFloat(getComputedStyle(el).fontSize)"), 18)
                for control in (dialog, title, explanation, page.get_by_role("button", name="つぎへ")):
                    b = control.bounding_box()
                    self.assertGreaterEqual(b["x"], 0)
                    self.assertGreaterEqual(b["y"], 0)
                    self.assertLessEqual(b["x"]+b["width"], width)
                    self.assertLessEqual(b["y"]+b["height"], height)
                self.assertEqual(dialog.evaluate("el => el.scrollHeight <= el.clientHeight"), True)
                self.assertEqual(page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight, scrollY]"),
                                 [width, height, 0])

    def test_every_picture_fits_and_centers_its_painted_area(self):
        measure = """async () => {
            const img = document.querySelector("#season-art");
            await img.decode();
            const canvas = document.createElement("canvas");
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0);
            const bytes = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            let l = canvas.width, t = canvas.height, r = 0, b = 0, n = 0, sx = 0, sy = 0;
            for (let q = 3; q < bytes.length; q += 4) {
              const alpha = bytes[q];
              if (alpha < 96) continue;
              const p = (q - 3) / 4, x = p % canvas.width, y = Math.floor(p / canvas.width);
              l = Math.min(l, x); r = Math.max(r, x + 1);
              t = Math.min(t, y); b = Math.max(b, y + 1);
              sx += alpha * (x + .5); sy += alpha * (y + .5); n += alpha;
            }
            const stage = document.querySelector("#season-art-slot").getBoundingClientRect();
            const picture = img.getBoundingClientRect(), unit = picture.width / canvas.width;
            const cx = picture.left + unit * (.8 * (l + r) / 2 + .2 * sx / n);
            const cy = picture.top + unit * (.8 * (t + b) / 2 + .2 * sy / n);
            return Math.max(Math.abs(cx - stage.left - stage.width / 2),
                            Math.abs(cy - stage.top - stage.height / 2)) < 1
                && picture.left + l * unit >= stage.left + 3
                && picture.left + r * unit <= stage.right - 3
                && picture.top + t * unit >= stage.top + 3
                && picture.top + b * unit <= stage.bottom - 3;
        }"""
        for width, height in [(320, 480), (390, 844)]:
            for category in ("event", "flower", "life", "vegetable", "fruit"):
                with self.subTest(size=(width, height), category=category):
                    page = self.page(width, height)
                    page.goto(self.url + "#season")
                    page.clock.install()
                    page.locator(f'#season-filters button[data-category="{category}"]').tap()
                    page.locator("#season-start").tap()
                    stage = page.locator("#season-art-slot").bounding_box()
                    choices = page.locator("#season-choices")
                    expected = set(page.evaluate(
                        "cat => SEASON_CARDS.filter(c => c.category === cat).map(c => c.label)",
                        category))
                    prompt = page.locator("#season-prompt")
                    feedback = page.locator("#season-answer-text")
                    seen = set()
                    # Replay real rounds until every month/illustration has
                    # appeared, rather than checking one randomized sample.
                    for _ in range(35):
                        for _ in range(8):
                            label = page.locator("#season-prompt").inner_text()
                            first_appearance = label not in seen
                            if first_appearance:
                                self.assertTrue(page.evaluate(measure), label)
                                self.assertEqual(page.locator("#season-art-slot").bounding_box(), stage)
                                self.assert_whole_words(prompt)
                                self.assertEqual(feedback.inner_text(), "", label)
                                seen.add(label)
                            before = choices.bounding_box()
                            choices.locator("button").first.evaluate("el => el.click()")
                            if first_appearance:
                                self.assertTrue(feedback.inner_text(), label)
                                self.assert_whole_words(feedback)
                                note_box = feedback.bounding_box()
                                dialog_box = page.get_by_role("dialog").bounding_box()
                                self.assertGreaterEqual(note_box["y"], dialog_box["y"], label)
                                self.assertLessEqual(note_box["y"] + note_box["height"],
                                                     dialog_box["y"] + dialog_box["height"], label)
                            self.assertEqual(choices.bounding_box(), before)
                            self.assertEqual(page.evaluate("document.documentElement.scrollHeight"), height)
                            page.clock.fast_forward(5050)
                        if seen == expected:
                            break
                        page.get_by_role("button", name="もういちど").evaluate("el => el.click()")
                    self.assertEqual(seen, expected)

    def test_normal_run_also_exercises_the_node_scheduler(self):
        root = Path(__file__).resolve().parents[1]
        completed = subprocess.run(
            ["node", "--test", str(root / "tests" / "test_season_scheduler.cjs")],
            cwd=root.parent, capture_output=True, text=True, timeout=90,
        )
        self.assertEqual(completed.returncode, 0, completed.stdout + completed.stderr)

    def test_only_the_existing_quiz_is_offered(self):
        page = self.page()
        page.goto(self.url + "#season")
        self.assertEqual(page.locator("#game-season .actions button:visible").all_inner_texts(),
                         ["はじめる"])
        self.assertEqual(page.locator("#season-study-start").count(), 0)
        self.assertTrue(page.locator("#season-reveal #season-next").is_hidden())

    def test_english_covers_card_ids_and_renders_under_japanese(self):
        for height in (480, 568):
            with self.subTest(height=height):
                page = self.page(320, height)

                # Exercise the real renderer on the most demanding titles and
                # notes regardless of which cards the normal dealer selects.
                def deal_long_cards(route):
                    response = route.fetch()
                    route.fulfill(response=response, body=response.text() + """
                      makeSeasonDealer = () => ({
                        show() {},
                        draw() {
                          const longest = fn => [...SEASON_CARDS].sort((a,b) => fn(b)-fn(a)).slice(0, 3);
                          return [...new Set([...longest(c => c.label.length),
                            ...longest(c => SEASON_ENGLISH[c.id].length), ...longest(c => c.note.length)])];
                        }
                      });
                    """)
                page.route("**/js/season-dealer.js", deal_long_cards)
                page.goto(self.url + "#season")
                self.assertEqual(page.locator("#season-prompt-en").inner_text(), "Which season?")
                cards = {c["label"]: c for c in page.evaluate("SEASON_CARDS")}
                names = page.evaluate("SEASON_ENGLISH")
                self.assertEqual(set(names), {c["id"] for c in cards.values()})
                self.assertTrue(all(name.strip() for name in names.values()))
                page.clock.install(time=0)
                page.clock.pause_at(100)
                page.locator("#season-start").tap()
                count = int(page.locator("#season-count").inner_text().split(" / ")[1])
                for n in range(count):
                    jp = page.locator("#season-prompt")
                    en = page.locator("#season-prompt-en")
                    card = cards[jp.inner_text()]
                    self.assertEqual(en.inner_text(), names[card["id"]])
                    self.assertGreaterEqual(en.bounding_box()["y"], jp.bounding_box()["y"] + jp.bounding_box()["height"] - 1)
                    self.assertGreaterEqual(en.evaluate("el=>parseFloat(getComputedStyle(el).fontSize)"), 12)
                    self.assertTrue(page.locator("#season-art").evaluate("async img => { await img.decode(); return img.naturalWidth > 0; }"))
                    choices = page.locator("#season-choices")
                    before = choices.bounding_box()
                    answer = choices.locator(f'[data-season="{card["season"]}"]')
                    answer.tap()
                    self.assertEqual(page.locator("#season-feedback-en").inner_text(), f'The answer is {card["season"]}.')
                    self.assertEqual(page.locator("#season-answer-text").inner_text(), card["note"])
                    self.assert_whole_words(page.locator("#season-answer-text"))
                    self.assertEqual(choices.bounding_box(), before)
                    for locator in (en, choices, page.locator("#season-feedback-en"),
                                    page.locator("#season-answer-text"), page.locator("#season-reset")):
                        box = locator.bounding_box()
                        self.assertGreaterEqual(box["x"], 0)
                        self.assertLessEqual(box["x"] + box["width"], 320)
                        self.assertGreaterEqual(box["y"], 0)
                        self.assertLessEqual(box["y"] + box["height"], height)
                    self.assertEqual(page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight, scrollX, scrollY]"), [320, height, 0, 0])
                    page.clock.run_for(5000)
                self.assertTrue(page.locator("#season-result").is_visible())
                self.assertTrue(page.locator("#season-prompt-en").is_hidden())
                self.assertTrue(page.locator("#season-feedback-en").is_hidden())

    def test_two_by_two_touch_answers_fit_and_stay_put(self):
        for width,height in [(320,480),(320,568),(390,844)]:
            with self.subTest(size=(width,height)):
                page=self.page(width,height)
                failed=[]
                page.on("response", lambda response: failed.append(response.url) if response.status>=400 else None)
                page.goto(self.url+"#season")
                self.assertEqual(page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"),[width,height])
                filters = page.locator("#season-filters button")
                self.assertEqual(filters.all_inner_texts(),
                                 ["ぜんぶ", "イベント", "はな・くさき", "くらし", "やさい", "くだもの"])
                filter_boxes = [button.bounding_box() for button in filters.all()]
                self.assertEqual(len({round(box["y"]) for box in filter_boxes}), 2)
                for box in filter_boxes:
                    self.assertGreaterEqual(box["width"], 44)
                    self.assertGreaterEqual(box["height"], 44)
                    self.assertLessEqual(box["x"] + box["width"], width)
                page.locator("#season-start").tap()
                page.locator("#season-art").evaluate("img=>img.decode()")
                choices = page.locator("#season-choices button")
                self.assertEqual(choices.locator("span:not([lang])").all_inner_texts(), ["はる", "なつ", "あき", "ふゆ"])
                self.assertEqual(choices.locator("[lang=en]").all_inner_texts(), ["Spring", "Summer", "Autumn", "Winter"])
                boxes = [choice.bounding_box() for choice in choices.all()]
                self.assertEqual(len(boxes), 4)
                self.assertAlmostEqual(boxes[0]["y"], boxes[1]["y"], delta=1)
                self.assertAlmostEqual(boxes[2]["y"], boxes[3]["y"], delta=1)
                self.assertAlmostEqual(boxes[0]["x"], boxes[2]["x"], delta=1)
                self.assertAlmostEqual(boxes[1]["x"], boxes[3]["x"], delta=1)
                self.assertGreaterEqual(boxes[2]["y"] - boxes[0]["y"] - boxes[0]["height"], 8)
                for box in boxes:
                    self.assertGreaterEqual(box["height"], 52)
                    self.assertGreaterEqual(box["width"], 130)
                    self.assertLessEqual(box["y"] + box["height"], height)
                self.assertEqual(page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"),[width,height])
                before = [page.locator(sel).bounding_box() for sel in ("#season-art", "#season-prompt", "#season-choices")]
                page.locator("#season-choices button").first.tap()
                self.assertEqual(before, [page.locator(sel).bounding_box() for sel in ("#season-art", "#season-prompt", "#season-choices")])
                self.assertEqual(page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"),[width,height])
                self.assertFalse(failed)


if __name__ == "__main__": main()
