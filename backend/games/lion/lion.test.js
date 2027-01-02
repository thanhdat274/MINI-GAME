const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Three guests share a chart, bot fills the fourth seat and scores persist across rejoin',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./lion')(db)
 const original=Date.now
 let now=100000,code
 Date.now=()=>now
 function call(op,id,data={}){
  let output
  api(op,{code,...data},id,(body,status)=>{output=status||body})
  return output
 }
 try{
  code=call('create','a',{size:2}).code
  call('join','b');call('join','c')
  assert.equal(call('start','b'),409)
  const g=call('start','a')
  assert.deepEqual(g.bots,[3])
  assert.equal(g.troupes.length,2)
  assert.deepEqual(call('join','b').chart,g.chart)
  for(const [id,t] of [['a',2000],['b',2500]]){
   now=g.begin+t
   call('sync',id,{match:g.match,commands:[{j:0,t,key:g.chart[0]}]})
  }
  now+=300
  assert.equal(call('join','a').troupes[0].score,205)
  now+=700
  assert.equal(call('sync','b').troupes[0].score,205)
  call('leave','a')
  assert.equal(call('sync','b').host,1)
  assert.ok(call('sync','b').bots.includes(0))
  for(let i=0;i<5;i++){now+=10000;call('sync','b');call('sync','c')}
  assert.equal(call('sync','c').phase,'end')
  assert.equal(call('start','b').match,2)
 }finally{Date.now=original;db.close()}
})
