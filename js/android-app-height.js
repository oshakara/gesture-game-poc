/* Cap the installed Android app shell only when CSS reports more height than
   is actually visible. Do not intercept scrolling, refresh, or pinch zoom. */
(function () {
  const viewport = window.visualViewport;
  if (!viewport || !/Android/i.test(navigator.userAgent) ||
      !window.matchMedia || !window.CSS || !CSS.supports("height", "100dvh")) return;

  const standalone = window.matchMedia("(display-mode: standalone)");
  const root = document.documentElement;
  const property = "--android-app-height";
  const probe = document.createElement("div");
  probe.hidden = true;
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100dvh;visibility:hidden;pointer-events:none";
  let frame = 0;
  let applied = "";
  const keyboardInput = /^(text|search|email|tel|url|password|number)$/;

  function measure() {
    frame = 0;
    const active = document.activeElement;
    let next = "";
    if (standalone.matches && Math.abs(viewport.scale - 1) < 0.01 &&
        Math.abs(viewport.offsetTop) < 1 && Math.abs(viewport.offsetLeft) < 1 &&
        viewport.width < viewport.height &&
        Math.abs(viewport.width - root.clientWidth) < 2 &&
        !(active && (active.isContentEditable || active.matches("textarea") ||
          (active.matches("input") && keyboardInput.test(active.type))))) {
      if (!probe.isConnected) document.body.appendChild(probe);
      probe.hidden = false;
      const cssHeight = probe.getBoundingClientRect().height;
      probe.hidden = true;
      if (cssHeight - viewport.height >= 3) next = Math.floor(viewport.height) + "px";
    }
    if (applied === next) return;
    applied = next;
    root.toggleAttribute("data-android-short-viewport", Boolean(next) && parseInt(next, 10) <= 520);
    if (next) root.style.setProperty(property, next);
    else root.style.removeProperty(property);
  }

  function queueMeasure() {
    if (!frame) frame = requestAnimationFrame(measure);
  }
  viewport.addEventListener("resize", queueMeasure, { passive: true });
  viewport.addEventListener("scroll", queueMeasure, { passive: true });
  window.addEventListener("resize", queueMeasure, { passive: true });
  window.addEventListener("pageshow", queueMeasure);
  document.addEventListener("focusin", queueMeasure);
  document.addEventListener("focusout", queueMeasure);
  if (standalone.addEventListener) standalone.addEventListener("change", queueMeasure);
  else if (standalone.addListener) standalone.addListener(queueMeasure);
  queueMeasure();
})();
