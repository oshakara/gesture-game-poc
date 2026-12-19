// Stable story-asset naming check. No runtime or dependency changes.
const { execFileSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const storyImage = /^images\/story-(?:order|reader)\/.+\.(?:avif|gif|jpe?g|png|svg|webp)$/i;
const revisionToken = /(?:^|[-_.])v\d+(?=$|[-_.])/i;

function versionedPaths(paths) {
  return [...new Set(paths.filter(path => storyImage.test(path) &&
    revisionToken.test(path.slice(path.lastIndexOf("/") + 1))))].sort();
}

function violations(paths, legacyPaths, basePaths) {
  const legacy = new Set(legacyPaths);
  // Use exact paths, not a file count. A different v-numbered file cannot
  // replace one that was removed. In a PR, a removed legacy name cannot return.
  const base = basePaths === undefined ? null : new Set(basePaths);
  return versionedPaths(paths).filter(path => !legacy.has(path) || (base && !base.has(path)));
}

function gitPaths(args) {
  return execFileSync("git", args, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 })
    .split("\0").filter(Boolean);
}

function main(args) {
  if (args.length && (args.length !== 2 || args[0] !== "--base" || !/^[0-9a-f]{40}$/.test(args[1]))) {
    console.error("Usage: node tools/check_story_asset_paths.cjs [--base <full-commit-sha>]");
    return 2;
  }

  const legacy = readFileSync(join(__dirname, "../tests/story-legacy-versioned-paths.txt"), "utf8")
    .split(/\r?\n/).filter(line => line && !line.startsWith("#"));
  const basePaths = args.length ? gitPaths(["ls-tree", "-rz", "--name-only", args[1]]) : undefined;
  const invalid = violations(gitPaths(["ls-files", "-z"]), legacy, basePaths);

  if (invalid.length) {
    console.error("New or restored revision-numbered story image paths:");
    for (const path of invalid) console.error("  " + path);
    console.error("Update the established filename in place, or name genuinely different art by its role.");
    return 1;
  }
  console.log("Story image paths: no new revision-numbered filenames.");
  return 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = { versionedPaths, violations };
