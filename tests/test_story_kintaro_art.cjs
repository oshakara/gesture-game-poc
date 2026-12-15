const {readFileSync}=require("node:fs");
const {resolve}=require("node:path");
const {createHash}=require("node:crypto");
const vm=require("node:vm");
const test=require("node:test");
const assert=require("node:assert/strict");
const root=resolve(__dirname,"..");
const src=name=>readFileSync(resolve(root,"js",name),"utf8");
const model=vm.runInNewContext([src("story-order-data.js"),src("story-order-en.js"),
  "({reader: STORY_READING_STORIES, order: STORY_ORDER_STORIES, path: storySceneImagePath, pages: storyReadingPages})"].join("\n"));
const files=[
 ["bank","36daf125a197fa987199cf54cf8d9709838aec943e6b86df63a1439dde156f8b","b569a0eed089cbe0d761d8ad61ee8f63ef1bcc360cbec3bdb9d3480b10054332","ee741808021175b3f55693b0623d3e7b5bdceac9ff56ad614750b2dedb4d6e02"],
 ["bridge","ad40128ac04613bb7749ea5e4931fa10f32173ca790ef58759570924e3b5f433","b07870af0f3f07eafe4e48f11765465f1bbe4335c2d4049cc49fb8ec0b9f6c05","8f398386155bbcfb47245fc204738b2263a4707d5058c5957e9a62ddfa777c61"],
];
const hash=path=>createHash("sha256").update(readFileSync(resolve(root,path))).digest("hex");
test("Kintaro keeps previous URLs byte-exact while both modes use the review pair",()=>{
 const book=model.reader.find(x=>x.id==="kintaro"), game=model.order.find(x=>x.id==="kintaro");
 assert.equal(model.pages(book,"en").find(p=>p.id==="bridge").caption,"There was no bridge. Kintaro brought down a large tree to make one.");
 for(const [scene,oldSha,reviewDraftSha,newSha] of files){
  const prefix="images/story-order/kintaro-"+scene;
  assert.equal(hash(prefix+".webp"),oldSha);
  assert.equal(hash(prefix+"-cedar.webp"),reviewDraftSha);
  assert.equal(hash(prefix+"-cedar-v2.webp"),newSha);
  assert.equal(model.path(game,scene),prefix+"-cedar-v2.webp");
  for(const locale of ["ja","en"])
   assert.equal(model.pages(book,locale).find(p=>p.id===scene).image,prefix+"-cedar-v2.webp");
 }
 assert.equal(JSON.stringify(game.cuts),'{"3":["sumo","bridge","depart"],"4":["sumo","bridge","invite","depart"],"5":["sumo","bank","bridge","invite","depart"]}');
});
