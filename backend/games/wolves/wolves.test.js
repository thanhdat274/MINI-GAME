const {test}=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Room membership, host transfer, capacity and reconnect',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./wolves')(db)
 let code
 function call(i,op,fields={},status=200){
  let result
  api(op,{name:'P'+i,code,step:0,...fields},String(i),(r,s=200)=>{
   assert.equal(s,status)
   result=JSON.parse(JSON.stringify(r))
  })
  return result
 }
 code=call(0,'create').code
 call(1,'sync',{},403)
 call(1,'join')
 call(0,'leave')
 assert.equal(call(1,'sync').me,0)
 call(1,'start',{},400)
 for(let i=2;i<=50;i++)call(i,'join')
 call(51,'join',{},400)
 call(2,'start',{},400)
 const r=call(1,'start')
 assert.ok(r.card)
 assert.equal(call(1,'join').card,r.card)
 assert.equal(r.cards,undefined)
 assert.equal(r.ids,undefined)
 call(1,'pick',{value:-1},409)
 call(1,'pick',{value:-1,step:r.step})
 call(1,'pick',{value:-1,step:r.step},400)
 db.close()
})

test('Phòng có máy: chủ phòng là người, chơi hết ván, không ghi kết quả của máy',t=>{
 t.mock.timers.enable({apis:['Date'],now:1e12})
 const db=new DatabaseSync(':memory:')
 const api=require('./wolves')(db)
 let code
 function call(i,op,fields={},status=200){
  let result
  api(op,{name:'P'+i,code,step:0,...fields},String(i),(r,s=200)=>{assert.equal(s,status,JSON.stringify(r));result=JSON.parse(JSON.stringify(r))})
  return result
 }
 code=call(0,'create').code
 for(let i=0;i<5;i++)call(0,'bot',{value:1})
 call(0,'bot',{value:-1})
 call(1,'join')
 call(1,'bot',{value:1},403)
 call(0,'leave')
 let r=call(1,'sync')
 assert.equal(r.me,0);assert.equal(r.names.length,5);assert.equal(r.bots.length,4)
 call(2,'join')
 r=call(1,'start')
 for(let i=0;i<200&&r.phase!=='end';i++){t.mock.timers.tick(30000);call(2,'sync');r=call(1,'sync')}
 assert.equal(r.phase,'end')
 assert.deepEqual(db.prepare('SELECT player FROM game_results ORDER BY player').all().map(v=>v.player),['guest:1','guest:2'])
 r=call(1,'start',{step:r.step})
 assert.equal(r.bots.length,4)
 db.close()
})
