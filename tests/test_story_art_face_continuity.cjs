const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const hash=require("node:crypto").createHash;
const {test}=require("node:test");
const manifest=require("./story-art-face-continuity.json");
const context=vm.createContext({});
for(const f of ["js/story-order-data.js","js/story-order-en.js"]){
  vm.runInContext(fs.readFileSync(f,"utf8"),context);
}
const data=vm.runInContext("({stories:STORY_READING_STORIES,read:storyReadingPages,img:storySceneImagePath})",context);
test("targeted eye and cheek changes use versioned shared paths with legacy bytes intact",()=>{
  for(const [key,x] of Object.entries(manifest)){
    const [storyId,scene]=key.split("/");
    const s=data.stories.find(e=>e.id===storyId);
    assert.ok(s.scenes[scene],key);
    assert.equal(data.img(s,scene),x.new,key);
    for(const l of ["ja","en"]){
      const p=data.read(s,l).find(e=>e.id===scene);
      assert.equal(p.image,x.new,key);
      assert.ok(p.caption);
    }
    assert.equal(hash("sha256").update(fs.readFileSync(x.old)).digest("hex"),x.old_sha256,key);
    assert.equal(fs.readFileSync(x.new).subarray(8,12).toString(),"WEBP",key);
  }
});
