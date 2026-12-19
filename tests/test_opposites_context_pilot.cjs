
const assert=require('node:assert/strict');
const {pairs,deal,dealPilot}=require('../js/opposites-game.js');
const rng=(seed)=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(const wave of [1,2])for(const lang of ['ja','en'])for(let i=1;i<=300;i++){
 const round=dealPilot(lang,rng(i),wave);assert.equal(round.length,10);
 assert.equal(new Set(round.map(q=>q.id)).size,5);
 assert.deepEqual([0,1,2].map(j=>round.filter(q=>q.answerIndex===j).length),[4,3,3]);
 assert.equal(new Set(round.map(q=>q.prompt.label)).size,10);
 for(const q of round){
  const p=pairs.find(p=>p.id===q.id);
  assert(q.context);
  assert.equal(q.options.length,3);
  assert.equal(q.prompt.label,p[lang][q.prompt.side]);
  assert.equal(q.answer,p[lang][1-q.prompt.side]);
  assert.equal(q.options[q.answerIndex].label,q.answer);
  for(const [j,o] of q.options.entries()){
    assert.equal(o.id,q.prompt.id,"Every choice shares the same subject");
    assert.equal(o.side,j===q.answerIndex ? 1-q.prompt.side : ["right-left","up-down"].includes(q.id)?null:q.prompt.side,
      "Only the answer flips the target axis");
    assert(!/<(?:image|foreignObject|script)|\bon[a-z]+=|href=/i.test(o.art));
  }
  assert.equal(new Set(q.options.map(o=>o.art)).size,3);
  assert.equal(new Set(q.options.map(o=>o.label)).size,3);
  assert(q.options.every(o=>o.art!==q.prompt.art));
 }
 assert.equal(deal(lang,rng(i)).length,10,"default deck is unchanged");
}
