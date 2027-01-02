const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Private maze, rejoin, host transfer and bot substitution',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./blind')(db)
 const original=Date.now
 let now=100000,code
 Date.now=()=>now
 function call(op,id,action){
  let result
  api(op,{code,match:1,action,size:4,mode:0,map:0},id,(body,status)=>{result=status||body})
  return result
 }
 try{
  code=call('create','a').code
  call('join','b')
  assert.equal(call('start','b'),409)
  const initial=call('start','a')


  assert.deepEqual(initial.bots,[2,3])
  assert.equal(initial.guide,true)
  call('sync','a',{type:'signal',d:1})
  const b=call('join','b')
  assert.deepEqual(b.queue,[1])
  assert.equal(b.guide,false)
  assert.equal(b.grid,undefined)
  assert.equal(b.tiles.length,3)
  call('sync','b',{type:'step',d:1})
  assert.equal(call('sync','a').steps,1)
  now+=120001
  assert.equal(call('sync','a').phase,'end')
  call('sync','b')
  const replay=call('start','a')
  assert.equal(replay.guide,false)
  assert.equal(replay.match,2)
  call('leave','a')
  const view=call('sync','b')
  assert.equal(view.host,1)
  assert.ok(view.bots.includes(0))
 }finally{Date.now=original;db.close()}
})
