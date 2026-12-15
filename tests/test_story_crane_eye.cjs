const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { createHash } = require("node:crypto");
const { test } = require("node:test");
const vm = require("node:vm");
const map = require("./story-art-polish-paths.json");
test("Crane's promise uses the eye retouch in both modes and retains its original URL bytes", () => {
  const ctx=vm.createContext({});
  for (const file of ["js/story-order-data.js","js/story-order-en.js"]) vm.runInContext(readFileSync(file,"utf8"),ctx);
  const data=vm.runInContext(`(() => {
    const s=STORY_READING_STORIES.find(s=>s.id==="tsuru");
    return {pictures:["ja","en"].map(lang=>storyReadingPages(s,lang)[2].image),
            position:["ja","en"].map(lang=>storyReadingPages(s,lang)[2].id),
            orderImage:storySceneImagePath(s,"loom"),
            uses:[s.cuts[3],s.cuts[4],s.cuts[5]].map(c=>c.includes("loom"))};
  })()`,ctx);
  const image=map.order["tsuru/loom"];
  assert.deepEqual(Array.from(data.pictures),[image,image]);
  assert.deepEqual(Array.from(data.position),["loom","loom"]);
  assert.deepEqual(Array.from(data.uses),[false,true,true]);
  assert.equal(data.orderImage,image);
  assert.equal(readFileSync(image).subarray(8,12).toString(),"WEBP");
  const old="tsuru-loom-clear.webp";
  assert.equal(createHash("sha256").update(readFileSync("images/story-order/"+old)).digest("hex"),map.legacy[old]);
});
