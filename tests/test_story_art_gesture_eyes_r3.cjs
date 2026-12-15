const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const hash=require("node:crypto").createHash;
const {test}=require("node:test"), eyes=require("./story-art-gesture-eyes-r3.json");
const ctx=vm.createContext({});
for(const f of ["js/story-order-data.js","js/story-order-en.js"]) vm.runInContext(fs.readFileSync(f,"utf8"),ctx);
const d=vm.runInContext("({stories:STORY_READING_STORIES, img:storySceneImagePath, read:storyReadingPages})",ctx);
test("changed face art is versioned in both modes without modifying previous assets",()=>{
  assert.equal(Object.keys(eyes).length,15);
  for(const [k,a] of Object.entries(eyes)){
    const [id,scene]=k.split("/");
    const story=d.stories.find(s=>s.id===id);
    assert.equal(hash("sha256").update(fs.readFileSync(a.old)).digest("hex"),a.sha,k);
    assert.equal(fs.readFileSync(a.new).subarray(8,12).toString(),"WEBP",k);
    for(const lang of ["ja","en"]) assert.equal(d.read(story,lang).find(s=>s.id===scene).image,a.new,k);
    if(a.mode==="order") assert.equal(d.img(story,scene),a.new,k);
    else assert.notEqual(d.img(story,scene),a.new,k);
  }
});
