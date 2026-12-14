(() => {
  const get = id => document.getElementById(id);
  const root = get("game-story-reader"), list = get("srList"), book = get("srBook");
  const bookTitle = get("srBookTitle"), image = get("srImage"), caption = get("srCaption");
  const sheet = image.closest(".readerPage");
  const progress = get("srProgress"), status = get("srStatus"), languages = get("srLanguages");
  const previous = get("srPrevious"), next = get("srNext"), shelf = get("srShelf");

  const copy = {
    ja: {
      title: "おはなしを よむ",
      grownup: "おうちの ひとに よんでもらおう。えは じぶんで めくれるよ。",
      language: "おはなしの ことば", previous: "まえへ", next: "つぎへ",
      shelf: "いちらんへ", regions: { japan: "にほんの おはなし", world: "せかいの おはなし" }, progress: (n, total) => `${n} / ${total}`,
      end: "おしまい",
    },
    en: {
      title: "Read a Story",
      grownup: "Ask a grown-up to read with you. You can turn the pages!",
      language: "Story language", previous: "Back", next: "Next",
      shelf: "Story list", regions: { japan: "Stories from Japan", world: "Stories from around the world" }, progress: (n, total) => `${n} / ${total}`,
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
    button.addEventListener("click", () => {
      story = item;
      index = 0;
      pages = storyReadingPages(item, language);
      list.hidden = true;
      book.hidden = false;
      shelf.hidden = false;
      paintPage();
      focusTop(bookTitle);
    });
    card.append(button);
    return card;
  }

  function paintShelf() {
    const collator = new Intl.Collator(language);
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
      shelfGrid.append(...stories.map(shelfCard));
      group.append(heading, shelfGrid);
      return group;
    });
    list.replaceChildren(...regions);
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
    previous.disabled = index === 0;
    next.disabled = last;
    if (announce) {
      const focused = document.activeElement;
      if (focused === next && last) previous.focus({ preventScroll: true });
      if (focused === previous && !index) next.focus({ preventScroll: true });
    }
  }

  function showShelf(restoreFocus = false) {
    const opened = story?.id;
    story = null;
    pages = [];
    index = 0;
    book.hidden = true;
    shelf.hidden = true;
    list.hidden = false;
    status.textContent = "";
    if (restoreFocus) list.querySelector(`[data-story="${opened}"]`)?.focus();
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
    next.textContent = t.next;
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
  previous.addEventListener("click", () => {
    if (index > 0) { index--; paintPage(true); }
  });
  next.addEventListener("click", () => {
    if (index + 1 < pages.length) { index++; paintPage(true); }
  });
  shelf.addEventListener("click", () => showShelf(true));
  root.addEventListener("beforegamehide", () => showShelf());
  paintLanguage();
})();
