const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {points}=require('../../../frontend/src/games/spot/rules.mjs')
test('Only the host can start and the server awards each target once',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./spot')(db)
 const original=Date.now
 let now=100000,code
 Date.now=()=>now
 function call(op,id,data={}){
  let output
  api(op,{code,...data},id,(body,status)=>{output=status||body})
  return output
 }
 try{
  code=call('create','a',{mode:1,size:4}).code
  call('join','b')
  assert.equal(call('start','b'),409)
  const g=call('start','a')
  assert.equal(g.players.length,4)
  now=g.begin+500
  const [x,y]=points[g.targets[0]]
  const data={match:g.match,pick:{x,y,round:0}}
  assert.equal(call('sync','c',data),403)
  call('sync','a',data)
  const other=call('sync','b',data)
  assert.deepEqual(other.players.map(p=>p.score),[1,0,0,0])
  assert.deepEqual(other.pictureA,g.pictureA)
  assert.deepEqual(other.pictureB,g.pictureB)
  call('leave','a')
  assert.equal(call('sync','b').host,1)
 }finally{Date.now=original;db.close()}
})
