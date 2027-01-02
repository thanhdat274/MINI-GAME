const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {solve}=require('../../../frontend/src/games/defuse/rules.mjs')
test('Only the assigned seat can submit, private views survive rejoin and a bot replaces a leaver',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./defuse')(db)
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
  const first=call('start','a')
  assert.deepEqual(first.bots,[2])
  assert.equal(first.manual,undefined)
  assert.equal(call('sync','c'),403)
  const action={round:0,retry:0}
  call('sync','a',{...action,type:'send'})
  const expert=call('join','b')
  assert.equal(expert.panel,undefined)
  const row=expert.manual.findIndex(v=>v.code===expert.signal)
  call('sync','b',{...action,type:'hint',row})
  const answer={...action,type:'answer',values:solve(first.panel,expert.manual[row].rule)}
  assert.equal(call('sync','b',answer).round,0)
  assert.equal(call('sync','a',answer).round,1)
  assert.equal(call('join','a').panel,undefined)
  call('leave','b')
  now+=2000
  const next=call('sync','a')
  assert.ok(next.bots.includes(1))
  assert.ok(next.sent)
 }finally{Date.now=original;db.close()}
})
