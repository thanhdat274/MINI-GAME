const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Room validates host, scores, fills bot seats and restarts',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./beat')(db)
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
  now=g.begin+1650
  call('sync','a',{match:g.match,hits:[{lane:0,t:1500}]})
  assert.equal(call('sync','b').players[0].score,100)
  for(let i=0;i<5;i++){now+=10000;call('sync','a');call('sync','b')}
  assert.equal(call('sync','a').phase,'end')
  assert.equal(call('start','a').match,2)
 }finally{Date.now=original;db.close()}
})
