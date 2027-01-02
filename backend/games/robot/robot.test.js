const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Shared room, seats, rejoin, movement, substitution, timeout and replay',()=>{
 const db=new DatabaseSync(':memory:')
 let now=100000,code
 const api=require('./robot')(db,()=>now)
 function call(i,op,data={},status=200){
  let out
  api(op,{code,...data},'mover'+i,(res,s=200)=>{assert.equal(s,status,res.error);out=res})
  return out
 }
 code=call(0,'create',{mode:3}).code
 for(let i=1;i<8;i++)assert.equal(call(i,'join').me,i)
 assert.equal(call(8,'join').me,-1)
 call(1,'start',{},409)
 call(1,'equip',{kit:7})
 const {match}=call(0,'start').game
 call(8,'move',{match,x:1},403)
 const move=(i,data)=>call(i,'move',{match,...data}).game

 move(0,{x:1,score:9,phase:'end'})
 now+=200
 const state=call(1,'sync').game
 assert.equal(state.people.length,8)
 assert.ok(state.people[0].x>0)
 assert.equal(state.phase,'play')
 assert.equal(state.people[0].score,0)
 assert.equal(state.people[1].frame,2)
 assert.equal(state.people[1].gun,1)
 assert.equal(call(0,'join').game.id,3)
 call(0,'leave')
 assert.ok(call(1,'sync').game.people[0].bot)
 assert.equal(call(1,'sync').host,1)
 for(let j=0;j<6;j++){
  now+=35000
  for(let i=1;i<8;i++)call(i,'sync')
 }
 const end=call(1,'sync').game
 assert.equal(end.phase,'end')

 assert.equal(call(1,'start').game.match,2)
 db.close()
})
