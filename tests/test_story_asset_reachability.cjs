const test = require("node:test");
const assert = require("node:assert/strict");
const {resolve} = require("node:path");
const {inspectPaths, newlyUnreferencedPaths, staticIntroPaths, storyReferences} = require("../tools/check_story_asset_reachability.cjs");

test("unreferenced new assets fail without a revision suffix or mutable allowlist", () => {
  const old = "images/story-order/pancake-escape-polish-v2.webp";
  const unused = "images/story-order/pancake-escape-repainted.webp";
  const cover = "images/story-reader/covers/pancake.webp";
  assert.deepEqual(inspectPaths([old, unused, cover, "docs/example.webp"], [old], new Set([cover])), [unused]);
  assert.deepEqual(inspectPaths([old, cover], [old], new Set([cover])), []);
  assert.deepEqual(inspectPaths([old, cover], [], new Set([cover])), [old]);
});

test("only actual app-shell img src counts, not inactive examples", () => {
  const first = "images/story-order/peach-home.webp";
  const second = "images/story-reader/other.webp";
  const img = '<img data-src="images/story-order/not-live.webp" alt="some src=annotation" src="' + first + '">';
  assert.deepEqual(staticIntroPaths('<main>' + img +
    '<img src=' + second + '><!-- <img src="images/story-reader/comment.webp"> -->' +
    '<script>const example = \'<img src="images/story-reader/example.webp">\';</script>' +
    '<img alt=" src=images/story-reader/in-alt.webp " data-src="images/story-reader/only-data.webp">' +
    '</main>'), [first, second]);
});

test("current ordering, Reader body, shelf and shell resolve known story assets", () => {
  const paths = storyReferences(resolve(__dirname, ".."));
  assert.ok(paths.has("images/story-order/peach-home.webp"));
  assert.ok([...paths].some(path => path.startsWith("images/story-reader/covers/")));
  assert.ok([...paths].some(path => /^images\/story-reader\/[^/]+\.webp$/.test(path)));
});

test("warn only when this PR strands a previously referenced, still tracked story image", () => {
  const retained = "images/story-order/retained-canonical.webp";
  const removed = "images/story-order/removed.webp";
  const stillLive = "images/story-order/still-live.webp";
  const legacy = "images/story-reader/old-compatible.webp";
  const current = new Set([stillLive, "images/story-order/new-reference.webp"]);
  const previous = new Set([retained, removed, stillLive]);
  const tracked = new Set([retained, stillLive, legacy, ...current]);

  assert.deepEqual(newlyUnreferencedPaths(tracked, previous, current), [retained]);
  assert.deepEqual(newlyUnreferencedPaths(tracked, current, current), []);
});
