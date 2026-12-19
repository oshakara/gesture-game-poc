const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const migration = require("./story-art-stable-wave5.json");
const hash = bytes => createHash("sha256").update(bytes).digest("hex");

// Only the explicitly audited scene files update in place. Other historical
// paths remain byte-pinned, including the adopted alias of each migrated scene.
function assertSharedCompatibility(key, contents, historicalHash, root) {
  const scene = migration[key];
  if (scene) {
    assert.equal(historicalHash, scene.priorCanonicalSha256, key);
    assert.equal(hash(contents), scene.sha256, scene.stable);
    assert.equal(hash(readFileSync(resolve(root, scene.adopted))), scene.sha256, scene.adopted);
  } else {
    assert.equal(hash(contents), historicalHash, key);
  }
}
module.exports = { assertSharedCompatibility };
