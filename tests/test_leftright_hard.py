"""Exercise the real picker, level controls and scored hard rounds."""
import os
import threading
import unittest
from collections import Counter, defaultdict
from http.server import ThreadingHTTPServer

from playwright.sync_api import sync_playwright
from test_games import StaticFiles


# Independent transcription of the reviewed handstand and lateral proof keys.
ANSWER = {
    "handstand-front-a": "left", "handstand-front-b": "right",
    "handstand-rear-a": "right", "handstand-rear-b": "left",
    "lateral-0-0-right": "left", "lateral-0-1-right": "right",
    "lateral-0-0-left": "right", "lateral-0-1-left": "left",
    "lateral-1-0-right": "right", "lateral-1-1-right": "left",
    "lateral-1-0-left": "left", "lateral-1-1-left": "right",
}


class LeftRightHard(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        httpd = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        cls.addClassCleanup(httpd.server_close)
        cls.addClassCleanup(httpd.shutdown)
        cls.url = f"http://127.0.0.1:{httpd.server_port}/gesture-game-poc/"
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        cls.browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        cls.addClassCleanup(cls.browser.close)

    def open(self, w=320, h=480, seed=42, prepare=None):
        page = self.browser.new_page(viewport={"width": w, "height": h},
                                     is_mobile=True, has_touch=True, reduced_motion="reduce")
        self.addCleanup(page.close)
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.on("response", lambda res: errors.append(f"{res.status}: {res.url}") if res.status >= 400 else None)
        page.add_init_script(f"let state={seed}; Math.random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);")
        if prepare:
            prepare(page)
        page.goto(self.url)
        page.locator('a[href="#leftright"]').tap()
        page.clock.install()
        return page, errors

    def test_hard_decks_are_balanced_unique_and_view_alone_never_scores(self):
        page, _ = self.open()
        rounds = page.evaluate("Array.from({length:128},()=>leftRightHardRound())")
        seen = set()
        for cards in rounds:
            ids = {c["id"] for c in cards}
            self.assertEqual(len(ids), 10)
            seen.update(ids)
            self.assertEqual(Counter(c["side"] for c in cards), {"left": 5, "right": 5})
            by_view, by_pose = defaultdict(set), defaultdict(set)
            for c in cards:
                self.assertEqual(c["side"], ANSWER[c["id"]])
                by_view[c["view"]].add(c["side"])
                if c["id"].startswith("lateral"):
                    pair = c["id"].split("-")[1], c["view"]
                    by_pose[pair].add(c["depth"])
            self.assertEqual(set(by_view), {"front", "rear", "left", "right"})
            self.assertTrue(all(sides == {"left", "right"} for sides in by_view.values()))
            self.assertEqual(len(by_pose), 3)
            self.assertTrue(all(depths == {"near", "far"} for depths in by_pose.values()))
        self.assertEqual(seen, set(ANSWER))

    def test_default_flag_mode_and_opt_in_reset_without_changing_normal(self):
        page, errors = self.open()
        level = page.get_by_role("group", name="むずかしさ")
        self.assertEqual(level.get_by_role("button", name="ふつう").get_attribute("aria-pressed"), "true")
        self.assertEqual(page.evaluate("[document.documentElement.scrollWidth,document.documentElement.scrollHeight]"),
                         [320, 480])
        self.assertTrue(page.locator("#lHardQuestion").is_hidden())
        page.locator("#lStart").tap()
        self.assertTrue(level.is_hidden())
        self.assertIn("/full/", page.locator("#lFig img").get_attribute("src"))
        self.assertTrue(page.locator("#lHardQuestion").is_hidden())
        page.locator("#lReset").tap()
        level.get_by_role("button", name="むずかしい").tap()
        self.assertIn("みどりの わ", page.locator("#lIntro h2").inner_text())
        self.assertTrue(page.locator("#lHardQuestion").is_hidden())
        page.locator("#lStart").tap()
        self.assertTrue(level.is_hidden())
        self.assertTrue(page.locator("#lHardQuestion").is_visible())
        page.locator('#lLevels [data-level=normal]').evaluate('el=>el.click()')
        self.assertTrue(page.locator("#lHardQuestion").is_visible())
        page.locator("#lReset").tap()
        self.assertTrue(level.is_visible())
        self.assertEqual(level.get_by_role("button", name="むずかしい").get_attribute("aria-pressed"), "true")
        level.get_by_role("button", name="ふつう").tap()
        page.locator("#lStart").tap()
        self.assertTrue(page.locator("#lHardQuestion").is_hidden())
        self.assertIn("/full/", page.locator("#lFig img").get_attribute("src"))
        self.assertEqual(errors, [])

    def test_real_mobile_hard_rounds_score_time_fit_and_replay(self):
        # The painted art must remain as large as the blind-reviewed 130px proof
        # without moving the score/buttons or crowding feedback on short phones.
        measure = """async image => {
          await image.decode();
          const canvas=document.createElement('canvas'); canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
          const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
          const bytes=ctx.getImageData(0,0,canvas.width,canvas.height).data;
          let l=canvas.width,t=canvas.height,r=0,b=0;
          for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(bytes[(y*canvas.width+x)*4+3]>=112){
            l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);
          }
          const rendered=image.getBoundingClientRect(),u=Math.min(rendered.width/canvas.width,rendered.height/canvas.height);
          const x=rendered.x+(rendered.width-canvas.width*u)/2,y=rendered.y+(rendered.height-canvas.height*u)/2;
          return { left:x+l*u, right:x+r*u, top:y+t*u, bottom:y+b*u, height:(b-t)*u };
        }"""
        all_seen = set()
        for w, h, seed in ((320, 480, 42), (320, 568, 1), (390, 844, 532), (1024, 768, 741)):
            with self.subTest(phone=(w, h)):
                page, errors = self.open(w, h, seed)
                page.get_by_role("button", name="むずかしい", exact=True).tap()
                page.locator("#lStart").tap()
                seen = set()
                card = page.locator("#lCard")
                cue = page.locator("#lHardQuestion")
                self.assertTrue(cue.is_visible())
                card_before = card.bounding_box()
                for i in range(10):
                    fig = page.locator("#lFig [data-hard-pose]")
                    id = fig.get_attribute("data-hard-pose")
                    self.assertNotIn(id, seen)
                    seen.add(id)
                    label = fig.get_attribute("aria-label")
                    self.assertIn("みどりの わ", label)
                    self.assertNotIn("こたえ", label)
                    bounds = page.locator("#lFig img").evaluate(measure)
                    self.assertGreaterEqual(bounds["height"], 130)
                    self.assertGreaterEqual(bounds["left"] - card_before["x"], 15)
                    self.assertGreaterEqual(card_before["x"] + card_before["width"] - bounds["right"], 15)
                    self.assertLessEqual(bounds["bottom"] + 8, cue.bounding_box()["y"])
                    self.assertEqual(page.evaluate("[document.documentElement.scrollWidth,document.documentElement.scrollHeight]"),
                                     [w, h])
                    good = ANSWER[id]
                    right = i % 2 == 0
                    clicked = good if right else ("right" if good == "left" else "left")
                    buttons = page.locator("#lAnswers button")
                    self.assertTrue(all(b.bounding_box()["height"] >= 44 for b in buttons.all()))
                    page.locator(f'#lAnswers [data-side="{clicked}"]').tap()
                    self.assertTrue(cue.is_hidden())
                    self.assertIn("こたえは" + ("みぎて" if good == "right" else "ひだりて"),
                                  page.locator("#lStatus").text_content())
                    self.assertIn("せいかい" if right else "おしい", page.locator("#lMark").inner_text())
                    feedback = page.locator("#lFeedback").bounding_box()
                    self.assertLessEqual(bounds["bottom"] + 8, feedback["y"])
                    self.assertEqual(card.bounding_box(), card_before)
                    page.clock.fast_forward(1100)
                self.assertEqual(page.locator("#lResultScore").inner_text(), "10もん ちゅう 5もん せいかい！")
                self.assertTrue(page.locator("#lLevels").is_hidden())
                page.get_by_role("button", name="もういちど").tap()
                self.assertTrue(page.locator("#lFig [data-hard-pose]").is_visible())
                self.assertEqual(page.locator("#lCount").inner_text(), "0 / 0")
                self.assertEqual(errors, [])
                all_seen.update(seen)
        self.assertEqual(all_seen, set(ANSWER))

    def test_mixed_cache_and_missing_deck_preserve_default_mode(self):
        def old_html(page):
            def strip_controls(route):
                response = route.fetch()
                text = response.text()
                start = text.index('<div class="chips" id="lLevels"')
                end = text.index('</div>', start) + len('</div>')
                line = '          <p id="lHardQuestion" hidden>みどりの わを つけた ては？</p>\n'
                route.fulfill(response=response, body=(text[:start] + text[end:]).replace(line, ''))
            page.route(self.url, strip_controls)

        def missing_module(page):
            page.route('**/js/leftright-hard.js', lambda route: route.abort())

        for setup in (old_html, missing_module):
            with self.subTest(setup=setup.__name__):
                page, errors = self.open(prepare=setup)
                self.assertTrue(page.locator("#lLevels").is_hidden())
                page.locator("#lStart").tap()
                card = page.locator("#lFig img")
                self.assertIn("/full/", card.get_attribute("src"))
                self.assertTrue(card.evaluate("async i=>{await i.decode();return i.naturalWidth>0}"))
                page.locator("#lAnswers button").first.tap()
                page.clock.fast_forward(1100)
                self.assertIn("/full/", card.get_attribute("src"))
                self.assertTrue(page.locator("#lHardQuestion").is_hidden())
                self.assertEqual(errors, [])

    def test_art_pairs_hold_the_same_silhouette_and_hands_support_handstand(self):
        page, errors = self.open()
        stats = page.evaluate("""async () => {
          const W=400,H=520;
          async function body(id) {
            const img=new Image();
            img.src=hardWristImage({id}); await img.decode();
            const canvas=document.createElement('canvas');
            canvas.width=W; canvas.height=H;
            const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
            return ctx.getImageData(0,0,W,H).data;
          }
          const pairs=[
            ['lateral-0-0-right','lateral-0-1-right'],
            ['lateral-1-0-right','lateral-1-1-right'],
            ['handstand-front-a','handstand-front-b'],
            ['handstand-rear-a','handstand-rear-b'],
          ];
          return Promise.all(pairs.map(async ([a,b])=>{
            const [first,second]=await Promise.all([body(a),body(b)]);
            let both=0,either=0;
            for(let idx=3;idx<first.length;idx+=4) {
              const f=first[idx]>=112,s=second[idx]>=112;
              both+=f&&s;either+=f||s;
            }
            function headClearance(data) {
              let left=-1,right=-1,center=-1;
              for(let y=330;y<H;y++)for(let x=0;x<W;x++) {
                if(data[(y*W+x)*4+3]<112)continue;
                if(x<160)left=y;
                else if(x>240)right=y;
                else center=y;
              }
              return {clearance:Math.min(left,right)-center, level:Math.abs(left-right)};
            }
            return {a, overlap:both/either,clearances:a.startsWith('handstand')
                ? [headClearance(first),headClearance(second)] : []};
          }));
        }""")
        for item in stats:
            # Paired images only meaningfully differ by the wristband; don't let
            # outline placement provide a proxy for the answer.
            self.assertGreaterEqual(item["overlap"], .97, item)
            for handstand in item["clearances"]:
                self.assertGreaterEqual(handstand["clearance"], 15, item)
                self.assertLessEqual(handstand["level"], 6, item)
        self.assertEqual(errors, [])

    def test_keyboard_and_asset_decodes(self):
        page, errors = self.open()
        result = page.evaluate("""async ids => {
          return Promise.all(ids.map(async id => {
            const image = new Image(); image.src = hardWristImage({id});
            await image.decode(); return [image.naturalWidth, image.naturalHeight];
          }));
        }""", list(ANSWER))
        self.assertEqual(result, [[400, 520]] * 12)
        page.get_by_role("button", name="むずかしい", exact=True).press("Enter")
        page.locator("#lStart").press("Enter")
        self.assertEqual(page.evaluate("document.activeElement.dataset.side"), "left")
        page.keyboard.press("Enter")
        page.clock.fast_forward(1100)
        self.assertEqual(page.evaluate("document.activeElement.dataset.side"), "left")
        self.assertTrue(page.locator("#lHardQuestion").is_visible())
        self.assertEqual(errors, [])


if __name__ == "__main__":
    unittest.main()
