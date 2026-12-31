const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {level,deck,sample}=require('../../../frontend/src/games/bridge/rules.mjs')
test('room permissions, verification, cheapest bridge, rematch and timeout',()=>{
 const db=new DatabaseSync(':memory:')
 let now=100000,code
 const api=require('./bridge')(db,()=>now)
 function call(i,op,data={},status=200){
  let out
  api(op,{code,...data},'p'+i,(res,s=200)=>{assert.equal(s,status);out=res})
  return out
 }
 code=call(0,'create').code
 for(let i=1;i<4;i++)assert.equal(call(i,'join').me,i)
 assert.equal(call(4,'join').me,-1)
 call(1,'start',{},409)
 const l=level(1),{match}=call(0,'start').game
 call(4,'move',{match,edges:sample(l)},403)
 call(0,'move',{match,edges:deck(l),cost:1},409)
 call(0,'move',{match,edges:sample(l),cost:1})
 call(1,'move',{match,edges:sample(l,1)})
 call(2,'move',{match,edges:sample(l,1)})
 call(3,'leave')
 assert.equal(call(1,'sync').game.winner,1)
 assert.equal(call(0,'start').game.match,2)
 assert.equal(call(0,'move',{match,edges:sample(l)}).game.scores[0],null)
 now+=300001
 assert.equal(call(0,'sync').game.phase,'end')
 db.close()
})
