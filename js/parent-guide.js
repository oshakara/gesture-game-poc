/* No payment UI is shown until an owner-reviewed external page is configured. */
(() => {
  const guide = document.getElementById("parentGuide");
  const support = guide?.querySelector(".parentSupport");
  const link = support?.querySelector("a");
  const configured = guide?.dataset.supportUrl?.trim();
  if (!configured || !link) return;

  let url;
  try {
    url = new URL(configured);
  } catch {
    return;
  }
  if (url.protocol !== "https:" || !url.hostname || url.username || url.password ||
      url.origin === window.location.origin) return;

  link.href = url.href;
  support.hidden = false;
})();
