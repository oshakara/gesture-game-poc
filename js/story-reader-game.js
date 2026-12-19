(() => {
  const get = id => document.getElementById(id);
  // The shelf and title page share dedicated art, separate from body scenes.
  const coverImageByStory = new Map([
    ["peach", "images/story-reader/covers/momotaro-v1.webp"],
    ["red", "images/story-reader/covers/little-red-riding-hood-v1.webp"],
    ["snow-white", "images/story-reader/covers/snow-white-v1.webp"],
    ["three-pigs", "images/story-reader/covers/three-little-pigs-v1.webp"],
    ["kaguya", "images/story-reader/covers/kaguya.webp"],
    ["urashima", "images/story-reader/covers/urashima.webp"],
    ["kintaro", "images/story-reader/covers/kintaro.webp"],
    ["bremen", "images/story-reader/covers/bremen.webp"],
    ["hansel-gretel", "images/story-reader/covers/hansel-gretel.webp"],
    ["cinderella", "images/story-reader/covers/cinderella.webp"],
    ["northwind", "images/story-reader/covers/northwind.webp"],
    ["tortoise", "images/story-reader/covers/tortoise.webp"],
    ["sarukani", "images/story-reader/covers/sarukani.webp"],
  ]);
  const coverImagePath = item => coverImageByStory.get(item.id) ?? storySceneImagePath(item, item.cuts[5][0]);
  const root = get("game-story-reader"), list = get("srList"), book = get("srBook");
  const bookTitle = get("srBookTitle"), image = get("srImage"), caption = get("srCaption");
  const sheet = image.closest(".readerPage");
  // Create the divider in the reader, so it also works with a cached HTML shell.
  const cover = document.createElement("article");
  cover.id = "srCover";
  cover.className = "readerCover";
  cover.hidden = true;
  cover.setAttribute("aria-labelledby", "srCoverTitle");
  const coverTitle = document.createElement("h3");
  coverTitle.id = "srCoverTitle";
  coverTitle.tabIndex = -1;
  const coverArt = document.createElement("img");
  coverArt.id = "srCoverArt";
  coverArt.width = 240;
  coverArt.height = 240;
  coverArt.alt = "";
  coverArt.addEventListener("error", () => { coverArt.hidden = true; });
  const coverStart = document.createElement("button");
  coverStart.type = "button";
  coverStart.id = "srCoverStart";
  coverStart.className = "btn primary";
  cover.append(coverTitle, coverArt, coverStart);
  book.before(cover);
  let artPlaceholder = get("srArtPlaceholder");
  if (!artPlaceholder) {
    // An already-cached HTML shell may predate the reader's placeholder.
    artPlaceholder = document.createElement("div");
    artPlaceholder.id = "srArtPlaceholder";
    artPlaceholder.hidden = true;
    image.after(artPlaceholder);
  }
  const progress = get("srProgress"), status = get("srStatus"), languages = get("srLanguages");
  const previous = get("srPrevious"), next = get("srNext");

  const nextStory = get("srNextStory"), home = get("gameHome");
  const homeLabel = home.querySelector(".homeDefaultLabel");
  const gameChooserLabel = homeLabel.textContent;
  let closing = false, shelfOrder = [];

  const copy = {
    ja: {
      title: "おはなしを よむ",
      grownup: "おうちの ひとに よんでもらおう。えは じぶんで めくれるよ。",
      language: "おはなしの ことば", previous: "まえへ", previousPage: "まえへ（まえのページ）", next: "つぎの ページ",
      nextStory: "つぎの おはなし", shelf: "いちらんへ", regions: { japan: "にほんの おはなし", world: "せかいの おはなし" }, progress: (n, total) => `${n} / ${total}`,
      end: "おしまい", start: "はじめる", artPending: "えは じゅんびちゅう",
    },
    en: {
      title: "Read a Story",
      grownup: "Ask a grown-up to read with you. You can turn the pages!",
      language: "Story language", previous: "Back", previousPage: "Back to previous page", next: "Next page",
      nextStory: "Next story", shelf: "Story list", regions: { japan: "Stories from Japan", world: "Stories from around the world" }, progress: (n, total) => `${n} / ${total}`,
      end: "The end", start: "Start", artPending: "Illustration pending",
    },
  };
  const preference = "asobi.storyReader.language.v1";
  let language = "ja", story = null, pages = [], index = 0, onCover = false;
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
    const art = coverImagePath(item);
    if (art) cover.src = art;
    else cover.hidden = true;
    const title = document.createElement("span");
    title.textContent = titleOf(item);
    title.className = "readerStoryName";
    if (language === "ja" && title.textContent.split(" ").some(word => word.length >= 8)) {
      title.classList.add("readerLongWord");
    }
    button.append(cover, title);
    button.addEventListener("click", () => openCover(item));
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
    pages = storyReadingPages(story, language);
    onCover = entry.asobiReaderCover === true;
    if (onCover) {
      index = 0;
      paintCover();
      if (focus) focusTop(coverTitle);
      return true;
    }
    cover.hidden = true;
    // Previously saved numeric entries were positions in the five-card cut.
    const initial = entry.asobiReaderScene ?? item.cuts[5][entry.asobiReaderPage];
    index = Math.max(0, pages.findIndex(page => page.id === initial));
    list.hidden = true;
    book.hidden = false;
    nextStory.hidden = false;
    paintPage();
    if (focus) focusTop(bookTitle);
    return true;
  }

  function openCover(item, replaceBook = false) {
    if (closing || !inReader()) return;
    const entry = {
      ...history.state,
      asobiReaderBook: item.id,
      asobiReaderPage: null,
      asobiReaderScene: null,
      asobiReaderCover: true,
    };
    // The hash still identifies the app's reader. History distinguishes shelf and book.
    if (replaceBook) history.replaceState(entry, "");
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
    if (!story || closing || onCover || destination < 0 || destination >= pages.length) return;
    index = destination;
    history.replaceState({ ...history.state, asobiReaderPage: index, asobiReaderScene: pages[index].id }, "");
    paintPage(true);
  }

  function updateHomeLabel() {
    homeLabel.textContent = story ? copy[language].shelf : gameChooserLabel;
    if (story) homeLabel.lang = language;
    else homeLabel.removeAttribute("lang");
  }

  function paintCover() {
    const t = copy[language];
    coverTitle.textContent = titleOf(story);
    coverStart.textContent = t.start;
    const art = coverImagePath(story);
    if (coverArt.getAttribute("src") !== art) {
      coverArt.hidden = !art;
      if (art) coverArt.src = art;
      else coverArt.removeAttribute("src");
    }
    book.hidden = true;
    list.hidden = true;
    nextStory.hidden = true;
    cover.hidden = false;
    updateHomeLabel();
  }

  function paintPage(announce = false) {
    const page = pages[index], t = copy[language];
    const last = index === pages.length - 1;
    bookTitle.textContent = titleOf(story);
    sheet.scrollTop = 0;
    image.hidden = !page.image;
    artPlaceholder.hidden = Boolean(page.image);
    if (page.image) {
      image.src = page.image;
      image.alt = page.alt;
      artPlaceholder.replaceChildren();
    } else {
      image.removeAttribute("src");
      image.alt = "";
      const label = document.createElement("strong");
      const scene = document.createElement("span");
      label.textContent = t.artPending;
      scene.textContent = page.alt;
      artPlaceholder.replaceChildren(label, scene);
    }
    caption.textContent = page.caption;
    progress.textContent = t.progress(index + 1, pages.length);
    if (last) {
      const ending = document.createElement("strong");
      ending.className = "readerEnd";
      ending.textContent = t.end;
      progress.append("  ", ending);
    }
    status.textContent = announce ? `${progress.textContent}。 ${page.caption}` : "";
    const focused = announce ? document.activeElement : null;
    previous.disabled = index === 0;
    const hasFollowing = Boolean(followingStory());
    next.dataset.action = last ? "story" : "page";
    next.textContent = last && hasFollowing ? t.nextStory : t.next;
    next.disabled = last && !hasFollowing;
    // Keep the header row's dimensions stable without showing duplicate actions.
    nextStory.disabled = last || !hasFollowing;
    nextStory.classList.toggle("readerQuietUnavailable", nextStory.disabled);
    updateHomeLabel();
    if (focused === next && next.disabled) previous.focus({ preventScroll: true });
    if (focused === previous && !index) next.focus({ preventScroll: true });
  }

  function showShelf(selected = null) {
    story = null;
    pages = [];
    index = 0;
    onCover = false;
    book.hidden = true;
    cover.hidden = true;
    nextStory.hidden = true;
    list.hidden = false;
    status.textContent = "";
    updateHomeLabel();
    if (selected) list.querySelector(`[data-story="${selected}"]`)?.focus();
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
    paintShelf();
    if (onCover) {
      pages = storyReadingPages(story, language);
      paintCover();
    } else if (story) {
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
  coverStart.addEventListener("click", () => {
    if (!onCover || closing || !story) return;
    const entry = {
      ...history.state,
      asobiReaderCover: false,
      asobiReaderPage: 0,
      asobiReaderScene: pages[0].id,
    };
    history.replaceState(entry, "");
    readEntry(entry);
  });
  function advanceStory() {
    if (onCover || closing) return;
    const item = followingStory();
    if (item) openCover(item, true);
  }
  next.addEventListener("click", () => {
    if (index === pages.length - 1) advanceStory();
    else flipPage(1);
  });
  nextStory.addEventListener("click", advanceStory);
  // Let the existing game chooser handle the same link normally from the shelf.
  home.addEventListener("click", event => {
    if (!story || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    closeBook();
  }, { capture: true });
  function restoreEntry() {
    closing = false;
    if (readEntry(history.state)) return;
    if (story) showShelf(inReader() ? story.id : null);
  }
  window.addEventListener("popstate", restoreEntry);
  root.addEventListener("beforegamehide", () => { closing = false; showShelf(); });
  paintLanguage();
  readEntry(history.state, false);
})();
