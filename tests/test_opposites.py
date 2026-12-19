import os
import threading
import unittest
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from test_games import StaticFiles


class OppositeContextPilot(unittest.TestCase):
    def test_mobile_entry_ja_en_including_feedback(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        self.addCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.shutdown)
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
            for wave in (3,):
                for language in ("ja", "en"):
                    with self.subTest(wave=wave, language=language):
                        page = browser.new_page(viewport={"width": 320, "height": 480},
                                                is_mobile=True, has_touch=True)
                        errors = []
                        page.on("pageerror", lambda error: errors.append(str(error)))
                        page.add_init_script("""let seed=3;
                            Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);""")
                        page.goto(f"http://127.0.0.1:{server.server_port}/gesture-game-poc/")
                        page.locator(".gameTile[href='#opposites']").tap()
                        page.locator(f'[data-op-language="{language}"]').tap()
                        example = page.locator("#opExample")
                        self.assertTrue(example.is_visible())
                        if language == "ja":
                            self.assertEqual(example.locator("span").all_text_contents(),
                                             ["「おおきい」の はんたいは", "「ちいさい」。"])
                        intro_geometry = example.evaluate("""el => {
                          const phrases = [...el.children].map(phrase => {
                            const range = document.createRange();
                            range.selectNodeContents(phrase);
                            return [...range.getClientRects()].map(r => [r.left, r.right]);
                          });
                          return {phrases, width:document.documentElement.clientWidth};
                        }""")
                        self.assertEqual(len(intro_geometry["phrases"]), 2)
                        for phrase in intro_geometry["phrases"]:
                            self.assertEqual(len(phrase), 1, "Intro phrase should not split")
                            left, right = phrase[0]
                            self.assertGreaterEqual(left, 0)
                            self.assertLessEqual(right, intro_geometry["width"])
                        page.locator("#opStart").tap()
                        page.evaluate("document.fonts.ready")
                        seen = set()
                        for i in range(10):
                            self.assertEqual(page.locator("#opCount").inner_text(), f"{i+1} / 10")
                            prompt = page.locator("#opPromptArt")
                            pair = prompt.get_attribute("data-op-pair")
                            side = prompt.get_attribute("data-op-side")
                            seen.add((pair, side))
                            self.assertTrue(prompt.locator("svg").is_visible())
                            picks = page.locator("#opChoices button")
                            self.assertEqual(picks.count(), 3)
                            self.assertEqual(picks.locator(f'[data-op-pair="{pair}"] svg').count(), 3)
                            right = page.locator(f'#opChoices button:has([data-op-side="{1-int(side)}"])')
                            self.assertEqual(right.count(), 1)
                            if wave == 3:
                                split = picks.locator(".opChoiceWord").evaluate_all("""labels => labels.some(el => {
                                  const text = el.firstChild;
                                  return [...text.data.matchAll(/[^\\s]+/g)].some(m => {
                                    const r = document.createRange();
                                    r.setStart(text,m.index); r.setEnd(text,m.index + m[0].length);
                                    return r.getClientRects().length > 1;
                                  });
                                })""")
                                self.assertFalse(split, "Choice words should not be split internally at 320px")
                            for pick in picks.all():
                                box = pick.bounding_box()
                                self.assertGreaterEqual(box["height"], 44)
                                self.assertLessEqual(box["x"] + box["width"], 321)
                            wrong = picks.filter(has=page.locator(f"[data-op-art-key]:not([data-op-art-key=plain])")).first
                            (wrong if i == 0 else right).tap()
                            self.assertEqual(right.get_attribute("data-mark"), "correct")
                            button = page.locator("#opAdvance")
                            self.assertTrue(button.is_visible())
                            rect = button.bounding_box()
                            self.assertLessEqual(rect["y"] + rect["height"], 481)
                            self.assertLessEqual(page.evaluate("document.scrollingElement.scrollHeight"), 481)
                            button.tap()
                        self.assertEqual(len(seen), 10)
                        if wave == 3:
                            self.assertEqual(len({pair for pair, _ in seen}), 10)
                        self.assertIn("9", page.locator("#opScore").inner_text())
                        if wave == 3:
                            sweep = page.evaluate(r"""() => {
                              const axes=new Set(), breaks=new Set();
                              for(let i=0;i<150;i++) {
                                if(i%10===0)document.querySelector("#opReplay").click();
                                const p=document.querySelector("#opPromptArt").dataset;
                                axes.add(p.opPair+"/"+p.opSide);
                                for(const el of document.querySelectorAll(".opChoiceWord")) {
                                  const t=el.firstChild;
                                  for(const word of t.data.matchAll(/[^\s]+/g)) {
                                    const r=document.createRange();
                                    r.setStart(t,word.index); r.setEnd(t,word.index+word[0].length);
                                    if(r.getClientRects().length>1) breaks.add(el.textContent);
                                  }
                                }
                                document.querySelector("#opChoices button").click();
                                document.querySelector("#opAdvance").click();
                              }
                              return {axes:axes.size,breaks:[...breaks]};
                            }""")
                            self.assertEqual(sweep, {"axes": 24, "breaks": []})

                        self.assertEqual(errors, [])
                        page.close()
            browser.close()
