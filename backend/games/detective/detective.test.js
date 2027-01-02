const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Shared evidence, hidden solution, rejoin, host transfer and bot substitution',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./detective')(db)
 const original=Date.now
 let now=100000,code
 Date.now=()=>now
 function call(op,id,action){
  let result
  api(op,{code,match:1,action,size:2,mode:0,map:0},id,(body,status)=>{result=status||body})
  return result
 }
 try{
  code=call('create','a').code
  call('join','b')
  assert.equal(call('start','b'),409)
  const initial=call('start','a')
  assert.equal(initial.culprit,undefined)
  assert.equal(initial.words,undefined)
  assert.equal(call('sync','c'),403)
  call('sync','a',{type:'visit',k:0})
  now+=5000
  call('sync','a',{type:'inspect',k:0,tool:0})
  const other=call('join','b')
  assert.equal(other.found[0].by,0)
  assert.equal(other.honest,undefined)
  assert.deepEqual(other.suspects,initial.suspects)
  call('leave','a')
  const next=call('sync','b')
  assert.equal(next.host,1)
  assert.ok(next.bots.includes(0))
 }finally{Date.now=original;db.close()}
})
