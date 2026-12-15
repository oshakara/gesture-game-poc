const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const assert = require("node:assert/strict");
const test = require("node:test");

test("roster images resolve even when Object.hasOwn is unavailable", () => {
  const source = readFileSync(join(__dirname, "../js/people.js"), "utf8");
  const paths = runInNewContext("Object.hasOwn = undefined;\n" + source + "\n" + "[\n  figureArtPath({ id: \"adult_f_af\" }, { base: \"flag\" }, false),\n  figureArtPath({ id: \"adult_f_af\" }, { base: \"flag\" }, true),\n  figureArtPath({ id: \"kid_m_ea\" }, { base: \"flag\" }, false),\n]");
  assert.deepEqual(Array.from(paths), [
    "images/people/full/adult_f_af_flag-eye-v2.png",
    "images/people/full/adult_f_af_flag_back.png",
    "images/people/full/kid_m_ea_flag.png"
  ]);
});
