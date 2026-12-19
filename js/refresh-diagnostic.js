/* Deliberate, temporary Android installed-app test. Never sends records anywhere. */
(() => {
  const key = "asobi-refresh-diagnostic-v1";
  const maxEvents = 70;
  const milestones = new Set(["start", "resume", "before-pull", "after-pull", "pagehide", "fonts-ready"]);
  const standalone = matchMedia("(display-mode: standalone)");
  if (!/Android/i.test(navigator.userAgent) || !standalone.matches) return;
  const home = document.getElementById("gamePicker");
  const header = document.querySelector(".top");
  const brand = header?.querySelector(".appName");
  if (!home || !brand) return;
  const create = (tag, text) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  };
  function makeTrigger(id) {
    const button = create("button", "がめんの しんだん");
    button.id = id;
    button.type = "button";
    button.setAttribute("aria-expanded", "false");
    button.style.cssText = "position:absolute;display:block;z-index:2;border:0;background:transparent;color:inherit;text-decoration:underline;font:700 12px/1.2 var(--font-reading);padding:0 4px;white-space:nowrap;cursor:pointer";
    return button;
  }
  const homeTrigger = makeTrigger("refreshDiagHome");
  homeTrigger.setAttribute("aria-label", "おとなの かたへ、がめんの しんだん");
  homeTrigger.style.cssText += ";inset-block-start:0;inset-inline-end:0;min-height:30px";
  home.style.position = "relative";
  home.append(homeTrigger);
  const gameTrigger = makeTrigger("refreshDiagGame");
  // Reuse the brand's footprint; no extra header column or layout width.
  gameTrigger.style.cssText += ";inset:50% auto auto 0;transform:translateY(-50%);font-size:clamp(10px,3.6vw,13px);margin:0;min-width:100%;height:44px;padding:0";
  let state, cleanup, openControls, sourceButton, run = 0;
  function place(panel, trigger) {
    const edge = document.body.dataset.game ? header : home.querySelector(".appName");
    panel.style.top = Math.max(0, edge.getBoundingClientRect().bottom + 6) + "px";
    panel.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    sourceButton = trigger;
  }
  function hide(panel) {
    panel.hidden = true;
    sourceButton?.setAttribute("aria-expanded", "false");
  }
  function makePanel(id) {
    const panel = create("section");
    panel.id = id;
    panel.hidden = true;
    panel.setAttribute("aria-label", "おとなの かたへ、がめんの しんだん");
    panel.style.cssText = "position:fixed;z-index:50;left:0;right:0;max-width:calc(100% - 16px);width:max-content;margin-inline:auto;max-height:min(55dvh, calc(100dvh - 75px));overflow:auto;background:#fff;color:#302a32;border:1px solid #795c93;border-radius:10px;font:14px/1.35 system-ui,sans-serif;box-shadow:0 2px 8px #3333;padding:6px";
    return panel;
  }
  const store = (value) => {
    try {
      if (value) sessionStorage.setItem(key, JSON.stringify(value));
      else sessionStorage.removeItem(key);
      return true;
    } catch { return false; }
  };
  const fromStorage = () => {
    try {
      const value = JSON.parse(sessionStorage.getItem(key));
      return value?.v === 1 && Number.isSafeInteger(value.run) &&
        Array.isArray(value.events) ? { v: 1, run: value.run, events: value.events.slice(-maxEvents) } : null;
    } catch { return null; }
  };
  homeTrigger.addEventListener("click", () => {
    if (state) return openControls(homeTrigger);
    if (document.getElementById("refreshDiagConsent")) return;
    const dialog = makePanel("refreshDiagConsent");
    const note = create("p", "おとなの かたへ。がめんの たかさや スクロールの いちを このアプリに きろくします。じどうでは おくりません。");
    note.style.cssText = "margin:4px;max-width:26ch";
    const begin = create("button", "きろくを はじめる");
    const cancel = create("button", "とじる");
    for (const b of [begin, cancel]) { b.type = "button"; b.style.minHeight = "44px"; }
    const close = () => {
      window.removeEventListener("hashchange", close);
      window.removeEventListener("popstate", close);
      hide(dialog);
      dialog.remove();
      if (!document.body.dataset.game) homeTrigger.focus({preventScroll:true});
    };
    window.addEventListener("hashchange", close);
    window.addEventListener("popstate", close);
    cancel.addEventListener("click", close);
    dialog.addEventListener("keydown", event => { if (event.key === "Escape") close(); });
    begin.addEventListener("click", () => {
      const initial = {v: 1, run: 0, events: []};
      if (!store(initial)) return alert("ログを のこせないため、きろくを はじめられません。");
      close();
      start(initial);
      openControls(homeTrigger);
    });
    dialog.append(note, begin, cancel);
    document.body.append(dialog);
    place(dialog, homeTrigger);
    cancel.focus({preventScroll:true});
  });
  const restored = fromStorage();
  if (restored) start(restored);

  function start(saved) {
    state = saved;
    run = ++state.run;
    const navigation = performance.getEntriesByType("navigation")[0]?.type;
    const nav = ["navigate", "reload", "back_forward", "prerender"].includes(navigation) ? navigation : null;
    const body = document.body;
    const root = document.documentElement;
    const visual = window.visualViewport;
    const controller = new AbortController();
    const timers = [];
    let last = "", frame = 0, copyVersion = 0;
    const listen = (target, type, handler) => target?.addEventListener(type, handler, {
      passive: true, signal: controller.signal
    });
    const probe = create("div");
    probe.id = "refreshDiagProbe";
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:fixed;inset:0 auto auto 0;width:0;height:0;visibility:hidden;pointer-events:none;contain:strict;overflow:hidden";
    const units = {};
    for (const u of ["dvh", "svh", "lvh"]) {
      if (!CSS.supports("height", "100" + u)) continue;
      const e = units[u] = create("div");
      e.style.height = "100" + u;
      probe.append(e);
    }
    const inset = create("div");
    inset.style.padding = "env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)";
    probe.append(inset);
    body.append(probe);
    const panel = makePanel("refreshDiagnostic");
    const summary = create("strong", "がめんの しんだん、きろくちゅう");
    summary.style.cssText = "display:block;padding:4px";
    brand.style.position = "relative";
    brand.style.color = "transparent";
    gameTrigger.style.color = "var(--stroke)";
    brand.append(gameTrigger);
    const close = () => {
      hide(panel);
      sourceButton?.focus({preventScroll:true});
    };
    listen(gameTrigger, "click", () => openControls(gameTrigger));
    listen(panel, "keydown", event => { if (event.key === "Escape") close(); });
    listen(window, "hashchange", () => hide(panel));
    listen(window, "popstate", () => hide(panel));
    listen(window, "resize", () => { if (!panel.hidden) place(panel, sourceButton); });
    openControls = trigger => {
      place(panel, trigger);
      summary.focus({preventScroll:true});
    };
    summary.tabIndex = -1;
    const actions = create("div");
    actions.style.cssText = "display:flex;flex-wrap:wrap;gap:3px;padding:4px";
    const status = create("p");
    status.setAttribute("role", "status");
    status.style.cssText = "margin:0;padding:0 8px 4px;max-width:35ch";
    const output = create("textarea");
    output.readOnly = true;
    output.hidden = true;
    output.setAttribute("aria-label", "コピーする しんだんログ");
    output.style.cssText = "width:100%;height:6lh";
    function action(text, fn) {
      const button = create("button", text);
      button.type = "button";
      button.style.cssText = "min-height:44px;padding-inline:6px";
      listen(button, "click", fn);
      actions.append(button);
    }
    function mark(event) {
      close();
      record(event);
      status.textContent = "がめんを きろくしました。";
    }
    action("こうしんまえを きろく", () => mark("before-pull"));
    action("こうしんごを きろく", () => {
      mark("after-pull");
      openControls(sourceButton);
    });
    action("ログをコピー", async () => {
      const version = ++copyVersion;
      record("copy");
      const text = JSON.stringify(state, null, 2);
      try {
        if (!navigator.clipboard?.writeText) throw new Error();
        await navigator.clipboard.writeText(text);
        if (version !== copyVersion) return;
        output.hidden = true;
        output.value = "";
        status.textContent = "コピーしました。";
      } catch {
        if (version !== copyVersion) return;
        output.hidden = false;
        output.value = text;
        output.focus({preventScroll: true});
        output.select();
        status.textContent = "じどうで コピーできませんでした。えらんだ ログを コピーできます。";
      }
    });
    action("とめて けす", () => {
      if (!confirm("しんだんを とめて、このアプリに のこっているログを けしますか？")) return;
      cleanup();
    });
    action("とじる", close);
    panel.append(summary, actions, output, status);
    body.append(panel);

    const n = (value) => Number.isFinite(value) ? Math.round(value * 100) / 100 : null;
    const box = (selector) => {
      const e = document.querySelector(selector);
      if (!e?.getClientRects().length) return null;
      const r = e.getBoundingClientRect();
      return [n(r.top), n(r.bottom), n(r.height)];
    };
    const scroll = (e) => e ? [n(e.scrollTop), e.scrollHeight, e.clientHeight] : null;
    function record(event, force = true) {
      if (!state || controller.signal.aborted) return;
      const route = body.dataset.game;
      const reader = route === "story-reader";
      const season = route === "season";
      const book = reader && Boolean(document.querySelector("#srBook:not([hidden])"));
      const cover = reader && Boolean(document.querySelector("#srCover:not([hidden])"));
      const entry = book || cover ? history.state : null;
      const readerLang = reader ? document.getElementById("game-story-reader")?.lang : null;
      const language = readerLang === "ja" || readerLang === "en" ? readerLang : null;
      const item = entry && typeof STORY_READING_STORIES !== "undefined"
        ? STORY_READING_STORIES.find(story => story.id === entry.asobiReaderBook) : null;
      // Log only IDs that actually occur in the app's built-in reading sequence.
      // The app resolves old numeric entries via the five-card cut; mirror that here.
      const structure = item && typeof STORY_READER_STRUCTURE !== "undefined" ? STORY_READER_STRUCTURE[item.id] : null;
      const pages = item ? (structure?.order ?? item.reading ?? item.cuts[5]) : [];
      const requestedScene = item && book ? (entry.asobiReaderScene ?? item.cuts[5][entry.asobiReaderPage]) : null;
      const index = Math.max(0, pages.indexOf(requestedScene));
      const intro = season && Boolean(document.querySelector("#season-start:not([hidden])"));
      const safe = getComputedStyle(inset);
      const viewport = Object.fromEntries(Object.entries(units).map(([u, e]) => [u, n(e.getBoundingClientRect().height)]));
      const data = {
        route: reader ? "reader" : season ? "season" : route ? "other-game" : "home",
        phase: book ? "book" : cover ? "cover" : reader ? "shelf" : intro ? "intro" : season ? "play" : null,
        language,
        book: item?.id ?? null,
        scene: book ? pages[index] ?? null : null,
        page: book && pages.length ? index + 1 : null,
        layout: [window.innerWidth, window.innerHeight, root.clientWidth, root.clientHeight],
        visual: visual ? [visual.width, visual.height, visual.offsetLeft, visual.offsetTop, visual.scale].map(n) : null,
        css: viewport,
        safe: [safe.paddingTop, safe.paddingRight, safe.paddingBottom, safe.paddingLeft],
        body: [getComputedStyle(body).height, getComputedStyle(body).minHeight],
        cap: root.style.getPropertyValue("--android-app-height") || null,
        rootScroll: scroll(document.scrollingElement),
        inner: scroll(book ? document.querySelector(".readerPage") : null),
        header: box(".top"),
        card: box(book ? ".readerPage" : cover ? "#srCover" : season ? "#season-card" : "nosuch-element"),
        buttons: box(book ? ".readerControls" : cover ? "#srCoverStart" : intro ? "#season-start" : "nosuch-element"),
        standalone: standalone.matches
      };
      const shape = JSON.stringify(data);
      if (!force && last === shape) return;
      last = shape;
      state.events.push({run, nav, event, ms: n(performance.now()), ...data});
      if (state.events.length > maxEvents) {
        const oldestSample = state.events.findIndex(row => !milestones.has(row.event));
        state.events.splice(Math.max(0, oldestSample), 1);
      }
      if (!store(state)) status.textContent = "よみこみなおすと ログがきえます。さきに コピーしてください。";
    }
    function queue(event) {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        record(event, false);
      });
    }
    for (const e of ["resize", "scroll", "hashchange", "popstate"]) listen(window, e, () => queue(e));
    for (const e of ["resize", "scroll"]) listen(visual, e, () => queue("visual." + e));
    listen(window, "pagehide", () => record("pagehide"));
    listen(window, "pageshow", () => record("pageshow"));
    listen(document, "visibilitychange", () => record("visibility." + (document.hidden ? "hidden" : "visible")));
    // Listen only while active; neither intercepts nor changes touch or refresh handling.
    listen(document, "click", () => queue("click"));
    listen(document, "touchend", () => queue("touchend"));
    listen(document, "touchcancel", () => record("touchcancel"));
    for (const ms of [100, 300, 650, 1200, 2200]) timers.push(setTimeout(() => record("settle." + ms, (ms === 650 || ms === 1200)), ms));
    cleanup = () => {
      ++copyVersion;
      state = null;
      controller.abort();
      timers.forEach(clearTimeout);
      cancelAnimationFrame(frame);
      hide(panel);
      panel.remove();
      gameTrigger.remove();
      brand.style.removeProperty("position");
      brand.style.removeProperty("color");
      if (!document.body.dataset.game) homeTrigger.focus({preventScroll:true});
      else document.getElementById("gameHome")?.focus({preventScroll:true});
      probe.remove();
      if (!store(null)) alert("ログを けせませんでした。アプリを とじてください。");
    };
    record(saved.run > 1 ? "resume" : "start");
    document.fonts?.ready.then(() => record("fonts-ready"));
  }
})();
