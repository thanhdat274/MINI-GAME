const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Online host, shared world, control ownership, rejoin and bot substitution',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./haunt')(db)
 const original=Date.now
 let now=100000,code
 Date.now=()=>now
 function call(op,id,data={}){
  let output
  api(op,{code,...data},id,(body,status)=>{output=status||body})
  return output
 }
 try{
  code=call('create','a',{mode:1,map:2,size:4}).code
  call('join','b')
  assert.equal(call('start','b'),409)
  const g=call('start','a')
  assert.equal(g.players.length,4)
  assert.deepEqual(g.bots,[2,3])
  now=g.begin+200
  const data={match:g.match,commands:[{seq:1,key:'right'}]}
  assert.equal(call('sync','c',data),403)
  call('sync','a',data)
  now+=400
  const other=call('sync','b')
  assert.equal(other.players[0].dir,1)
  assert.equal(other.players[1].dir,0)
  assert.deepEqual(other.seals,g.seals)
  assert.equal(call('join','a').players[0].seq,1)
  call('leave','a')
  const next=call('sync','b')
  assert.equal(next.host,1)
  assert.ok(next.bots.includes(0))
  while(now<g.begin+190000&&call('sync','b').phase==='play')now+=10000
  assert.equal(call('sync','b').phase,'end')
 }finally{Date.now=original;db.close()}
})
