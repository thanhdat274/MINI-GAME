const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Secret choices, rejoin, host transfer and bot substitution',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./mind')(db)
 const original=Date.now
 let now=100000,code
 Date.now=()=>now
 function call(op,id,action){
  let result
  api(op,{code,match:1,action,size:3,mode:0,map:0},id,(body,status)=>{result=status||body})
  return result
 }
 try{
  code=call('create','a').code
  call('join','b')
  assert.equal(call('start','b'),409)
  const initial=call('start','a')

  assert.deepEqual(initial.bots,[2])

  call('sync','a',{type:'pick',round:0,value:3})
  assert.equal(call('join','a').mine,3)
  const other=call('sync','b')
  assert.equal(other.mine,-1)
  for(const field of ['history','answers','deck','picks'])assert.ok(!(field in other))
  now+=3000
  const revealed=call('sync','b',{type:'pick',round:0,value:3})
  assert.ok(revealed.reveal)
  assert.equal(revealed.answers[0],3)
  call('leave','a')
  const view=call('sync','b')
  assert.equal(view.host,1)
  assert.ok(view.bots.includes(0))
 }finally{Date.now=original;db.close()}
})
