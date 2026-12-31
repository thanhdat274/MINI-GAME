const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Four dispatchers, spectator, shared switches, host leaves and replay',()=>{
 const db=new DatabaseSync(':memory:')
 let now=100000,code
 const api=require('./rail')(db,()=>now)
 function call(i,op,data={},status=200){
  let out
  api(op,{code,...data},'guest'+i,(res,s=200)=>{assert.equal(s,status,res.error);out=res})
  return out
 }
 code=call(0,'create',{mode:3}).code
 for(let i=1;i<4;i++)assert.equal(call(i,'join').me,i)
 assert.equal(call(4,'join').me,-1)
 call(1,'start',{},409)
 const {match}=call(0,'start').game
 call(4,'move',{match,k:2,was:0},403)
 for(let i=0;i<4;i++)call(i,'move',{k:i+1,was:0,match})
 assert.deepEqual(call(1,'sync').game.bits,[0,1,1,1,1])
 call(0,'leave')
 assert.equal(call(2,'move',{match,k:0,was:0}).game.bits[0],1)
 for(let j=0;j<12;j++){
  now+=10000
  for(let i=1;i<4;i++)call(i,'sync')
 }
 assert.equal(call(1,'sync').game.phase,'end')
 assert.equal(call(1,'start').game.match,match+1)
 db.close()
})
