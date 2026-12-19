const { test } = require("node:test");
const assert = require("node:assert/strict");
const { versionedPaths, violations } = require("../tools/check_story_asset_paths.cjs");

const legacy = "images/story-order/pancake-escape-polish-v2.webp";
const newer = "images/story-order/pancake-escape-v4.webp";

test("fixed scene and distinctly named reader/cover roles are valid", () => {
  assert.deepEqual(violations([
    "images/story-order/pancake-escape.webp",
    "images/story-reader/pancake-escape.webp",
    "images/story-reader/covers/pancake.webp",
    "images/story-reader/story-village.webp",
    "images/story-reader/story-twelve.webp",
  ], [legacy], [legacy]), []);
});

test("a new exact revision path is invalid even when another path is deleted", () => {
  assert.deepEqual(violations([newer], [legacy], [legacy]), [newer]);
  assert.deepEqual(violations([newer], [legacy]), [newer]);
});

test("legacy files can stay or shrink, but an already removed legacy path cannot return", () => {
  assert.deepEqual(violations([legacy], [legacy], [legacy]), []);
  assert.deepEqual(violations([], [legacy], [legacy]), []);
  assert.deepEqual(violations([legacy], [legacy], []), [legacy]);
});

test("matching is limited to story image files and catches case and separator variants", () => {
  const scoped = [
    "images/story-reader/covers/kaguya_V3.PNG",
    "images/story-order/dragon.v02.svg",
    "images/story-order/dragon-v3-pencil.avif",
  ];
  assert.deepEqual(versionedPaths([
    ...scoped, legacy, legacy,
    "docs/kaguya-v3.webp",
    "images/gesture/kaguya-v3.webp",
    "images/story-reader/kaguya-v3.md",
    "images/story-reader/village.webp",
  ]), [...scoped, legacy].sort());
});
