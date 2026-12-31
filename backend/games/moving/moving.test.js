const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Shared room, seats, rejoin, movement, release, timeout and replay',()=>{
 const db=new DatabaseSync(':memory:')
 let now=100000,code
 const api=require('./moving')(db,()=>now)
 function call(i,op,data={},status=200){
  let out
  api(op,{code,...data},'mover'+i,(res,s=200)=>{assert.equal(s,status,res.error);out=res})
  return out
 }
 code=call(0,'create',{mode:3}).code
 for(let i=1;i<4;i++)assert.equal(call(i,'join').me,i)
 assert.equal(call(4,'join').me,-1)
 call(1,'start',{},409)
 const {match}=call(0,'start').game
 call(4,'move',{match,x:1},403)
 const move=(i,data)=>call(i,'move',{match,...data}).game
 assert.equal(move(0,{action:'grab'}).people[0].hold,0)
 for(let j=0;j<22;j++){
  move(0,{x:1,stars:3,phase:'end'})
  now+=120
 }
 assert.ok(call(1,'sync').game.items[0].loaded)
 assert.equal(call(0,'join').game.id,3)
 call(0,'leave')
 assert.equal(call(1,'sync').host,1)
 for(let j=0;j<6;j++){
  now+=35000
  for(let i=1;i<4;i++)call(i,'sync')
 }
 const end=call(1,'sync').game
 assert.equal(end.phase,'end')
 assert.equal(end.stars,0)
 assert.equal(call(1,'start').game.match,2)
 db.close()
})
