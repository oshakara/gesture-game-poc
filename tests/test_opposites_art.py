"""Check every illustration and its pairing in the actual game."""
import json
import os
import subprocess
import threading
import unittest
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from test_games import StaticFiles


class IllustratedOpposites(unittest.TestCase):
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
        cls.bank = json.loads(subprocess.check_output([
            "node", "-p", "JSON.stringify(require('./js/opposites-game.js').pairs)"
        ], text=True))

    def test_every_label_has_matching_safe_art_and_fits_in_both_languages(self):
        for language, width, height, inset in [("ja", 320, 480, 0), ("en", 320, 480, 24), ("ja", 710, 740, 0)]:
            with self.subTest(language=language, width=width, height=height, inset=inset):
                page = self.browser.new_page(viewport={"width": width, "height": height},
                                             is_mobile=True, has_touch=True)
                self.addCleanup(page.close)
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.add_init_script("""let seed = 73;
                    Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
                """)
                if inset:
                    session = page.context.new_cdp_session(page)
                    session.send("Emulation.setSafeAreaInsetsOverride",
                                 {"insets": {"top": inset, "bottom": inset, "bottomMax": inset}})
                page.goto(self.url)
                page.locator(".gameTile[href='#opposites']").tap()
                page.locator(f'[data-op-language="{language}"]').tap()
                page.locator("#opStart").tap()
                fonts_ready = page.evaluate("document.fonts.ready.then(() => true)")
                self.assertTrue(fonts_ready)
                actual = page.evaluate("""({bank,language}) => {
                    const find = s => document.querySelector(s);
                    const known = new Map(bank.map(pair => [pair.id, pair]));
                    const registry=window.ASOBI_OPPOSITES_ART;
                    if (Object.keys(registry).sort().join() !== [...known.keys()].sort().join())
                      throw Error("Registry keys don't match word bank");
                    const cards = [...document.querySelectorAll("#opChoices button")];
                    const checked = new Set();
                    const input = find("#opPromptArt");
                    const errors = [];
                    const next = find("#opAdvance"), replay = find("#opReplay");
                    const bad = message => { if (errors.length < 10) errors.push(message); };
                    const fits = element => {
                      const box = element.getBoundingClientRect();
                      return box.left >= -.5 && box.right <= innerWidth+.5 &&
                        box.top >= -.5 && box.bottom <= innerHeight+.5;
                    };
                    const scan = (art, label) => {
                      const {opPair: id, opSide: side} = art.dataset;
                      const svg = art.querySelector("svg");
                      if (!svg || !registry[id]?.[side]) return bad("missing: " + id + "/" + side);
                      const canonical = document.createElementNS(svg.namespaceURI, "svg");
                      canonical.innerHTML = registry[id][side];
                      if (canonical.innerHTML !== svg.innerHTML ||
                          known.get(id)[language][Number(side)] !== label ||
                          svg.getAttribute("viewBox") !== "0 0 120 100" ||
                          svg.getAttribute("aria-hidden") !== "true" ||
                          svg.getAttribute("focusable") !== "false")
                        bad("incorrect card: " + label + "/" + id + "/" + side);
                      const permittedTags = new Set(["g", "path", "circle", "ellipse", "rect"]);
                      if ([...svg.querySelectorAll("*")].some(node => !permittedTags.has(node.localName) ||
                          [...node.attributes].some(attr => /^on/i.test(attr.name) || /href|tabindex|style/i.test(attr.name))))
                        bad("non-static artwork: " + id);
                      const box = svg.getBoundingClientRect(), ink = svg.getBBox();
                      if (box.width < 48 || box.height < 35 || !fits(svg) ||
                          ink.width < 12 || ink.height < 12 || ink.x < -1 || ink.y < -1 ||
                          ink.x+ink.width > 121 || ink.y+ink.height > 101)
                        bad("svg layout/viewport: " + id + "/" + side + "/" +
                            [box.width,box.height,box.x,box.y,ink.x,ink.y,ink.width,ink.height]);
                      checked.add(id + "/" + side);
                    };
                    let rounds=0;
                    do {
                      for(let i=0; i<10; i++) {
                        scan(input,find("#opPrompt").textContent);
                        for (const card of cards){
                          scan(card.querySelector(".opArt"),card.querySelector(".opChoiceWord").textContent);
                          if (!fits(card) || card.getBoundingClientRect().height < 44) bad("choice outside viewport");
                        }
                        cards[0].click();
                        if (!fits(next) || !fits(find("#opFeedback")) || !fits(find(".opPromptCard")))
                          bad("feedback/next outside viewport: " + innerHeight + "/" + next.getBoundingClientRect().bottom +
                              "/" + find("#opPrompt").textContent + "/" + cards.map(b=>b.textContent).join(","));
                        if (document.scrollingElement.scrollHeight > innerHeight+1)
                          bad("accidental overflow: " + document.scrollingElement.scrollHeight);
                        next.click();
                      }
                      if (checked.size < 66) replay.click();
                      rounds++;
                    } while (checked.size < 66 && rounds < 24);
                    return {checked: checked.size, rounds, errors};
                }""", {"bank": self.bank, "language": language})
                self.assertEqual(actual["errors"], [], actual)
                self.assertEqual(actual["checked"], 66, actual)
                self.assertEqual(errors, [])
                if language == "ja" and width > 500 and os.environ.get("OPPOSITES_ART_SHEET"):
                    self.capture_sheet(page, os.environ["OPPOSITES_ART_SHEET"])

    def capture_sheet(self, page, path):
        # Local proof only. No publication and no production code hook.
        page.set_viewport_size({"width": 1220, "height": 740})
        page.evaluate("""bank => {
          const figures = document.createElement('div');
          figures.style.cssText = 'display:grid;grid-template-columns:repeat(6,1fr);gap:8px;background:#fff6eb;padding:12px;width:100%;color:#2e2427';
          const head = document.createElement('h1');
          head.style.cssText='grid-column:1/-1;font-size:22px';
          head.textContent='はんたいことば：66枚';
          figures.append(head);
          for (const pair of bank) {
            const group=document.createElement('div');
            group.style.cssText='display:grid;grid-template-columns:1fr 1fr;background:#fefefe;border:1px solid #8a6c95;border-radius:9px;padding:4px;text-align:center';
            pair.ja.forEach((label, i) => {
              const item=document.createElement('div');
              const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
              svg.setAttribute('viewBox','0 0 120 100');
              svg.style.cssText='width:80px;height:67px;vertical-align:middle';
              svg.innerHTML=window.ASOBI_OPPOSITES_ART[pair.id][i];
              const caption=document.createElement('div');
              caption.style.cssText='font-size:13px;font-weight:700;white-space:nowrap';
              caption.textContent=label;
              item.append(svg,caption);
              group.append(item);
            });
            figures.append(group);
          }
          document.body.removeAttribute('data-game');
          document.body.replaceChildren(figures);
        }""", self.bank)
        page.screenshot(path=path, full_page=True)

    def test_missing_art_retains_readable_choices_and_scoring(self):
        page = self.browser.new_page(viewport={"width": 320, "height": 480}, is_mobile=True, has_touch=True)
        self.addCleanup(page.close)
        page.route("**/js/opposites-art-*.js", lambda route: route.abort())
        page.goto(self.url + "#opposites")
        page.locator("#opStart").tap()
        self.assertFalse(page.locator("#opPromptArt svg").count())
        self.assertTrue(page.locator("#opPrompt").inner_text())
        buttons = page.locator("#opChoices button")
        for button in buttons.all():
            self.assertTrue(button.inner_text())
            self.assertGreaterEqual(button.bounding_box()["height"], 44)
        buttons.first.tap()
        self.assertIn(page.locator("#opResultLabel").inner_text(), ["せいかい！", "おしい！"])
        page.locator("#opAdvance").tap()
        self.assertEqual(page.locator("#opCount").inner_text(), "2 / 10")
