// Check new story images by executing the published resolvers, not by grepping filenames.
const { execFileSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { runInNewContext } = require("node:vm");

const isStoryImage = path => /^images\/story-(?:order|reader)\/.+\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(path);

function inspectPaths(current, base, used) {
  const before = new Set(base);
  // No mutable grandfather list: only files actually present in the base are exempt.
  return [...new Set(current)].filter(path => isStoryImage(path) && !before.has(path) && !used.has(path)).sort();
}

function newlyUnreferencedPaths(tracked, previous, current) {
  return [...previous].filter(path => tracked.has(path) && !current.has(path)).sort();
}

function staticIntroPaths(html) {
  // Only actual static img src attributes in the app shell; comments, script, and alt text do not count.
  return [...html.replace(/<!--[\s\S]*?-->|<(?:script|style)\b[^>]*>[\s\S]*?<\/(?:script|style)\s*>/gi, "")
    .matchAll(/<img\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi)]
    .flatMap(([element]) => {
      const attributes = [...element.matchAll(/\s+([^\s=<>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)];
      const src = attributes.find(([, attribute]) => attribute.toLowerCase() === "src");
      return src ? [src[2] ?? src[3] ?? src[4]].filter(isStoryImage) : [];
    });
}

const run = (source) => runInNewContext(source, Object.create(null), {
  timeout: 4000, contextCodeGeneration: { strings: false, wasm: false },
});

function referencesFrom(source) {
  const catalog = [source("js/story-order-data.js"), source("js/story-order-en.js")].join("\n");
  const reader = source("js/story-reader-game.js");
  const modePaths = run([
    catalog,
    '(() => { const order = STORY_ORDER_STORIES.flatMap(story => [3, 4, 5].flatMap(count =>',
    '  (story.cuts[count] ?? []).map(scene => storySceneImagePath(story, scene))));',
    '  const body = ["ja", "en"].flatMap(lang => STORY_READING_STORIES.flatMap(story =>',
    '    storyReadingPages(story, lang).map(page => page.image).filter(Boolean)));',
    '  return {paths: [...order, ...body], count: STORY_READING_STORIES.length};',
    '})()',
  ].join("\n"));
  if (!modePaths.paths.length || !modePaths.count) throw Error("No story catalog paths found.");

  // Drive the real Reader shelf in both languages. Provide only the minimal DOM methods
  // it uses; this VM has no process, require, filesystem, or network hooks.
  const shelfPaths = ["ja", "en"].flatMap(lang => {
    const shelf = run([
      catalog,
      'class MockNode { constructor(tag) { this.tag = tag; this.dataset = {}; this.children = []; this.classList = {add() {}}; }',
      '  append(...nodes) { this.children.push(...nodes); }',
      '  replaceChildren(...nodes) { this.children = nodes; }',
      '  before() {} after() {} setAttribute() {} addEventListener() {}',
      '  closest() { return new MockNode("section"); }',
      '  querySelector() { return new MockNode("span"); } querySelectorAll() { return []; }',
      '}',
      'const rootNodes = new Map();',
      'const document = {createElement(tag) { return new MockNode(tag); }, getElementById(id) {',
      '  if (!rootNodes.has(id)) rootNodes.set(id, new MockNode("section")); return rootNodes.get(id);',
      '}};',
      'const window = {addEventListener() {}}; const history = {state: null}; const location = {hash: ""};',
      'const localStorage = {getItem() { return ' + JSON.stringify(lang) + '; }};',
      reader,
      'function shelfImages(node) { return (node?.tag === "img" ? [node.src] : []).concat(',
      '  (node?.children ?? []).flatMap(shelfImages)); }',
      'shelfImages(rootNodes.get("srList"));',
    ].join("\n"));
    if (shelf.length !== modePaths.count) {
      throw Error("Reader shelf did not cover the complete catalog in " + lang + ".");
    }
    return Array.from(shelf).filter(Boolean);
  });

  return new Set([...modePaths.paths, ...shelfPaths, ...staticIntroPaths(source("index.html"))].filter(isStoryImage));
}

function storyReferences(root) {
  return referencesFrom(path => readFileSync(resolve(root, path), "utf8"));
}

function previousReferences(root, commit) {
  // Read only the four known source blobs from the validated base commit.
  // No checkout, index update, temporary worktree, or input from another branch.
  return referencesFrom(path => execFileSync("git", ["show", commit + ":" + path], {
    cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024,
  }));
}

function gitPaths(root, args) {
  return execFileSync("git", args, {cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024})
    .split("\0").filter(Boolean);
}
function main(args) {
  if (args.length !== 2 || args[0] !== "--base" || !/^[0-9a-f]{40}$/.test(args[1])) {
    console.error("Usage: node tools/check_story_asset_reachability.cjs --base <full-commit-sha>");
    return 2;
  }
  const root = resolve(__dirname, "..");
  const current = gitPaths(root, ["ls-files", "-z"]);
  const base = gitPaths(root, ["ls-tree", "-rz", "--name-only", args[1]]);
  const used = storyReferences(root);
  const unreachable = inspectPaths(current, base, used);
  const tracked = new Set(current);
  const missing = [...used].filter(path => !tracked.has(path)).sort();
  for (const path of unreachable) console.error("New story image has no known app reference: " + path);
  for (const path of missing) console.error("Story image reference has no tracked file: " + path);
  if (unreachable.length || missing.length) return 1;
  // Leaving a previous URL around may be intentional during a migration.
  // Diagnose it, but do not require its deletion or fail existing hard checks.
  try {
    const previous = previousReferences(root, args[1]);
    for (const path of newlyUnreferencedPaths(tracked, previous, used)) {
      console.warn("Warning: previously referenced story image is still tracked but no longer used: " + JSON.stringify(path));
    }
  } catch (error) {
    console.warn("Warning: could not evaluate previous story images for the informational check: " +
      JSON.stringify(error.message));
  }
  console.log("Story image reachability: " + used.size + " live paths; no unreferenced new images or missing references.");
  return 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = { inspectPaths, newlyUnreferencedPaths, staticIntroPaths, storyReferences };
