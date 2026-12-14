(() => {
  const get = id => document.getElementById(id);
  const root = get("game-story-reader"), list = get("srList"), book = get("srBook");
  const bookTitle = get("srBookTitle"), image = get("srImage"), caption = get("srCaption");
  const sheet = image.closest(".readerPage");
  const progress = get("srProgress"), status = get("srStatus"), languages = get("srLanguages");
  const previous = get("srPrevious"), next = get("srNext"), shelf = get("srShelf");

  const nextStory = get("srNextStory"), home = get("gameHome");
  const homeLabel = home.querySelector(".homeDefaultLabel");
  const gameChooserLabel = homeLabel.textContent;
  let closing = false, shelfOrder = [], opener = null;

  const copy = {
    ja: {
      title: "おはなしを よむ",
      grownup: "おうちの ひとに よんでもらおう。えは じぶんで めくれるよ。",
      language: "おはなしの ことば", previous: "まえへ", previousPage: "まえへ（まえのページ）", next: "つぎのページ",
      nextStory: "つぎのおはなし", shelf: "いちらんへ", regions: { japan: "にほんの おはなし", world: "せかいの おはなし" }, progress: (n, total) => `${n} / ${total}`,
      end: "おしまい",
    },
    en: {
      title: "Read a Story",
      grownup: "Ask a grown-up to read with you. You can turn the pages!",
      language: "Story language", previous: "Back", previousPage: "Back to previous page", next: "Next page",
      nextStory: "Next story", shelf: "Story list", regions: { japan: "Stories from Japan", world: "Stories from around the world" }, progress: (n, total) => `${n} / ${total}`,
      end: "The end",
    },
  };
  const preference = "asobi.storyReader.language.v1";
  let language = "ja", story = null, pages = [], index = 0;
  try { if (localStorage.getItem(preference) === "en") language = "en"; } catch { /* Storage is optional. */ }

  const titleOf = item => language === "en" ? STORY_ORDER_EN[item.id].title : item.title;
  const focusTop = element => {
    element.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };

  function shelfCard(item) {
    const card = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.story = item.id;
    const cover = document.createElement("img");
    cover.width = 120;
    cover.height = 120;
    cover.loading = "lazy";
    cover.decoding = "async";
    cover.alt = "";
    cover.src = storyReadingPages(item, language)[0].image;
    const title = document.createElement("span");
    title.textContent = titleOf(item);
    title.className = "readerStoryName";
    if (language === "ja" && title.textContent.split(" ").some(word => word.length >= 8)) {
      title.classList.add("readerLongWord");
    }
    button.append(cover, title);
    button.addEventListener("click", () => openBook(item));
    card.append(button);
    return card;
  }

  function paintShelf() {
    const collator = new Intl.Collator(language);
    shelfOrder = [];
    const regions = ["japan", "world"].map(region => {
      const group = document.createElement("section");
      group.className = "readerRegion";
      group.dataset.region = region;
      const heading = document.createElement("h3");
      heading.id = "srRegion-" + region;
      heading.textContent = copy[language].regions[region];
      group.setAttribute("aria-labelledby", heading.id);
      const shelfGrid = document.createElement("ul");
      shelfGrid.className = "readerShelf";
      const stories = STORY_READING_STORIES.filter(item => item.category === region);
      stories.sort((a, b) => collator.compare(titleOf(a), titleOf(b)));
      shelfOrder.push(...stories);
      shelfGrid.append(...stories.map(shelfCard));
      group.append(heading, shelfGrid);
      return group;
    });
    list.replaceChildren(...regions);
  }

  const followingStory = () => story && shelfOrder[shelfOrder.indexOf(story) + 1];
  const inReader = () => location.hash === "#story-reader";

  function readEntry(entry, focus = true) {
    const item = STORY_READING_STORIES.find(candidate => candidate.id === entry?.asobiReaderBook);
    if (!inReader() || !item) return false;
    story = item;
    opener = entry.asobiReaderOpener ?? item.id;
    pages = storyReadingPages(story, language);
    const initial = entry.asobiReaderPage;
    index = Number.isInteger(initial) && initial >= 0 && initial < pages.length ? initial : 0;
    list.hidden = true;
    book.hidden = false;
    shelf.hidden = false;
    paintPage();
    if (focus) focusTop(bookTitle);
    return true;
  }

  function openBook(item, replace = false) {
    if (closing || !inReader()) return;
    const entry = {
      ...history.state,
      asobiReaderBook: item.id,
      asobiReaderOpener: replace ? history.state.asobiReaderOpener : item.id,
      asobiReaderPage: 0,
    };
    // The hash still identifies the app's reader. History distinguishes shelf and book.
    if (replace) history.replaceState(entry, "");
    else history.pushState(entry, "");
    readEntry(entry);
  }

  function closeBook() {
    if (closing || !story || !inReader()) return;
    closing = true;
    history.back();
  }

  function flipPage(delta) {
    const destination = index + delta;
    if (!story || closing || destination < 0 || destination >= pages.length) return;
    index = destination;
    history.replaceState({ ...history.state, asobiReaderPage: index }, "");
    paintPage(true);
  }

  function updateHomeLabel() {
    homeLabel.textContent = story ? copy[language].shelf : gameChooserLabel;
    if (story) homeLabel.lang = language;
    else homeLabel.removeAttribute("lang");
  }

  function paintPage(announce = false) {
    const page = pages[index], t = copy[language];
    const last = index === pages.length - 1;
    bookTitle.textContent = titleOf(story);
    sheet.scrollTop = 0;
    image.src = page.image;
    image.alt = page.alt;
    caption.textContent = page.caption;
    progress.textContent = t.progress(index + 1, pages.length) + (last ? "  " + t.end : "");
    status.textContent = announce ? `${progress.textContent}。 ${page.caption}` : "";
    const focused = announce ? document.activeElement : null;
    previous.disabled = index === 0;
    next.disabled = last;
    nextStory.disabled = !followingStory();
    const promote = last && !nextStory.disabled;
    next.classList.toggle("primary", !promote);
    next.classList.toggle("secondary", promote);
    nextStory.classList.toggle("primary", promote);
    nextStory.classList.toggle("secondary", !promote);
    updateHomeLabel();
    if (announce) {
      if (focused === next && last) (promote ? nextStory : previous).focus({ preventScroll: true });
      if (focused === previous && !index) next.focus({ preventScroll: true });
    }
  }

  function showShelf(opener = null) {
    story = null;
    pages = [];
    index = 0;
    book.hidden = true;
    shelf.hidden = true;
    list.hidden = false;
    status.textContent = "";
    updateHomeLabel();
    if (opener) list.querySelector(`[data-story="${opener}"]`)?.focus();
  }

  function paintLanguage() {
    const t = copy[language];
    root.lang = language;
    get("srTitle").textContent = t.title;
    get("srGrownup").textContent = t.grownup;
    languages.setAttribute("aria-label", t.language);
    languages.querySelectorAll("button").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.language === language));
    });
    previous.textContent = t.previous;
    previous.setAttribute("aria-label", t.previousPage);
    next.textContent = t.next;
    nextStory.textContent = t.nextStory;
    shelf.textContent = t.shelf;
    paintShelf();
    if (story) {
      const scene = pages[index].id;
      pages = storyReadingPages(story, language);
      index = Math.max(0, pages.findIndex(page => page.id === scene));
      paintPage();
    }
  }
  languages.addEventListener("click", event => {
    const value = event.target.closest("button")?.dataset.language;
    if (!value || value === language) return;
    language = value;
    try { localStorage.setItem(preference, language); } catch { /* Storage is optional. */ }
    paintLanguage();
  });
  previous.addEventListener("click", () => flipPage(-1));
  next.addEventListener("click", () => flipPage(1));
  nextStory.addEventListener("click", () => {
    const item = followingStory();
    if (item) openBook(item, true);
  });
  shelf.addEventListener("click", closeBook);
  // Let the existing game chooser handle the same link normally from the shelf.
  home.addEventListener("click", event => {
    if (!story || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    closeBook();
  }, { capture: true });
  function restoreEntry() {
    closing = false;
    if (readEntry(history.state)) return;
    if (story) showShelf(inReader() ? opener : null);
    opener = null;
  }
  window.addEventListener("popstate", restoreEntry);
  root.addEventListener("beforegamehide", () => { closing = false; showShelf(); });
  paintLanguage();
  readEntry(history.state, false);
})();
