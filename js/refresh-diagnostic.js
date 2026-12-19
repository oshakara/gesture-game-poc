/* Deliberate, temporary Android installed-app test. Never sends records anywhere. */
(() => {
  const key = "asobi-refresh-diagnostic-v1";
  const maxEvents = 70;
  const milestones = new Set(["start", "resume", "before-pull", "after-pull", "pagehide", "fonts-ready"]);
  const standalone = matchMedia("(display-mode: standalone)");
  if (!/Android/i.test(navigator.userAgent) || !standalone.matches) return;
  const triggers = [...document.querySelectorAll(".top > .appName, #gamePicker > .appName")];
  let state, cleanup, openControls, lastTarget, lastTap = -Infinity, taps = 0;
  let run = 0;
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
  function requestStart() {
    if (state || !confirm("スクロールのしんだんを はじめますか？ このアプリのなかに、がめんのたかさや ボタンのいちを いちじてきに のこします。ログを じどうで おくることは ありません。")) return;
    const initial = {v: 1, run: 0, events: []};
    if (!store(initial)) {
      alert("ログを のこせないため、しんだんを はじめられません。");
      return;
    }
    start(initial);
  }
  for (const trigger of triggers) trigger.addEventListener("click", () => {
    const now = performance.now();
    taps = trigger === lastTarget && now - lastTap < 640 ? taps + 1 : 1;
    lastTarget = trigger;
    lastTap = now;
    if (taps !== 5) return;
    taps = 0;
    if (state) openControls();
    else requestStart();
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
    const create = (tag, text) => {
      const e = document.createElement(tag);
      if (text) e.textContent = text;
      return e;
    };
    const probe = create("div");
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
    const panel = create("details");
    panel.id = "refreshDiagnostic";
    panel.style.cssText = "position:fixed;z-index:50;inset:max(3px,env(safe-area-inset-top)) 0 auto;justify-self:center;max-width:calc(100% - 16px);width:max-content;margin-inline:auto;max-height:55dvh;overflow:auto;background:#fff;color:#302a32;border:1px solid #795c93;border-radius:10px;font:14px/1.35 system-ui,sans-serif;box-shadow:0 2px 8px #3333";
    panel.hidden = saved.run > 1;
    panel.open = saved.run === 1;
    openControls = () => {
      panel.hidden = false;
      panel.open = true;
    };
    const summary = create("summary", "しんだんちゅう");
    summary.style.cssText = "min-height:38px;display:list-item;padding:9px 10px;cursor:pointer;list-style-position:inside";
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
      panel.hidden = true;
      panel.open = false;
      record(event);
      status.textContent = "がめんを きろくしました。";
    }
    action("ひく まえ", () => mark("before-pull"));
    action("ひいた あと", () => {
      mark("after-pull");
      openControls();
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
      const entry = book ? history.state : null;
      const readerLang = reader ? document.getElementById("game-story-reader")?.lang : null;
      const language = readerLang === "ja" || readerLang === "en" ? readerLang : null;
      const item = entry && typeof STORY_READING_STORIES !== "undefined"
        ? STORY_READING_STORIES.find(story => story.id === entry.asobiReaderBook) : null;
      // Log only IDs that actually occur in the app's built-in reading sequence.
      // The app resolves old numeric entries via the five-card cut; mirror that here.
      const structure = item && typeof STORY_READER_STRUCTURE !== "undefined" ? STORY_READER_STRUCTURE[item.id] : null;
      const pages = item ? (structure?.order ?? item.reading ?? item.cuts[5]) : [];
      const requestedScene = item ? (entry.asobiReaderScene ?? item.cuts[5][entry.asobiReaderPage]) : null;
      const index = Math.max(0, pages.indexOf(requestedScene));
      const intro = season && Boolean(document.querySelector("#season-start:not([hidden])"));
      const safe = getComputedStyle(inset);
      const viewport = Object.fromEntries(Object.entries(units).map(([u, e]) => [u, n(e.getBoundingClientRect().height)]));
      const data = {
        route: reader ? "reader" : season ? "season" : route ? "other-game" : "home",
        phase: book ? "book" : reader ? "shelf" : intro ? "intro" : season ? "play" : null,
        language,
        book: pages.length ? item.id : null,
        scene: pages[index] ?? null,
        page: pages.length ? index + 1 : null,
        layout: [window.innerWidth, window.innerHeight, root.clientWidth, root.clientHeight],
        visual: visual ? [visual.width, visual.height, visual.offsetLeft, visual.offsetTop, visual.scale].map(n) : null,
        css: viewport,
        safe: [safe.paddingTop, safe.paddingRight, safe.paddingBottom, safe.paddingLeft],
        body: [getComputedStyle(body).height, getComputedStyle(body).minHeight],
        cap: root.style.getPropertyValue("--android-app-height") || null,
        rootScroll: scroll(document.scrollingElement),
        inner: scroll(book ? document.querySelector(".readerPage") : null),
        header: box(".top"),
        card: box(book ? ".readerPage" : season ? "#season-card" : "nosuch-element"),
        buttons: box(book ? ".readerControls" : intro ? "#season-start" : "nosuch-element"),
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
      panel.remove();
      probe.remove();
      if (!store(null)) alert("ログを けせませんでした。アプリを とじてください。");
    };
    record(saved.run > 1 ? "resume" : "start");
    document.fonts?.ready.then(() => record("fonts-ready"));
  }
})();
