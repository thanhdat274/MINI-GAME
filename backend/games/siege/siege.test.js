const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('room enforces balanced teams, timeout, turn, seat limit and walkover',()=>{
 const db=new DatabaseSync(':memory:')
 let now=100000,code
 const api=require('./siege')(db,()=>now)
 function call(i,op,data={},status=200){
  let out
  api(op,{code,...data},'siege'+i,(r,s=200)=>{assert.equal(s,status,r.error);out=r})
  return out
 }
 code=call(0,'create').code
 for(let i=1;i<8;i++){
  call(i,'join')
  if(i===2)call(0,'start',{},409)
 }
 assert.equal(call(8,'join').me,-1)
 call(1,'start',{},409)
 const g=call(0,'start').game
 const shot={match:g.match,rev:0,power:76,angle:41,type:1}
 call(1,'move',shot,409)
 assert.equal(call(0,'move',shot).game.turn,1)
 now+=40000
 assert.equal(call(2,'sync').game.turn,2)
 for(const i of [2,0,4,6])call(i,'leave')
 const end=call(1,'sync').game
 assert.equal(end.winner,1)
 assert.equal(end.phase,'end')
 db.close()
})
