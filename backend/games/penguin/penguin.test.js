const {test}=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {start,move,simulate,tick,bot,live}=require('../../../frontend/src/games/penguin/rules.mjs')
test('Impact transfers momentum and last survivor wins',()=>{
 const g=start(2,0)
 g.pieces=[{i:0,x:0,y:0},{i:1,x:90,y:0}]
 move(g,0,0,100);move(g,1,0,0)
 tick(g,1)
 const replay=simulate(g,true)
 assert.deepEqual(replay.pieces,simulate(g).pieces)
 tick(g,g.until)
 assert.equal(g.winner,0)
 assert.equal(g.pieces[1].out,1)
})
test('Idle seats, melting, simultaneous falls, invalid shots',()=>{
 const g=start(2,0)
 assert.throws(()=>move(g,0,0,101))
 assert.throws(()=>move(g,0,NaN,10))
 assert.equal(tick(g,19999),false)
 tick(g,20000);tick(g,g.until)
 assert.equal(g.radius,194)
 assert.equal(g.round,2)
 move(g,0,Math.PI/2,100);move(g,1,-Math.PI/2,100)
 tick(g,g.until);tick(g,g.until)
 assert.equal(g.winner,-1)
})
test('All sizes terminate with bots',()=>{
 for(let n=2;n<=16;n++){
  const g=start(n,0)
  while(g.phase!=='end'){
   assert.ok(g.round<=14)
   for(const b of live(g))bot(g,b.i)
   tick(g,0);tick(g,g.until)
  }
  assert.ok(live(g).length<=1)
 }
})
test('16 seats, private choices and replay',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./penguin')(db)
 let code
 function call(i,op,status=200){
  let result
  api(op,{code,name:'P'+i,a:0,p:45,round:1,match:1},String(i),(r,s=200)=>{
   assert.equal(s,status)
   result=JSON.parse(JSON.stringify(r))
  })
  return result
 }
 code=call(0,'create').code
 for(let i=1;i<16;i++)call(i,'join')
 call(16,'join',409)
 call(1,'start',409)
 assert.equal(call(0,'start').pieces.length,16)
 call(0,'move')
 call(0,'move',409)
 assert.deepEqual(call(1,'sync').moves,{})
 for(let i=1;i<16;i++)call(i,'move')
 const s=call(2,'join')
 assert.equal(s.phase,'slide')
 assert.equal(Object.keys(s.moves).length,16)
 assert.equal(s.ids,undefined)
 db.close()
})

test('Bỏ trận, chủ phòng vắng và vào lại sau khi xong ván',()=>{
 const db=new DatabaseSync(':memory:'),api=require('./penguin')(db),saved=Date.now
 let now=saved(),code
 Date.now=()=>now
 const call=(i,op,status=200)=>{
  let result
  api(op,{code,name:'P'+i},String(i),(r,s=200)=>{assert.equal(s,status,op+' '+JSON.stringify(r));result=JSON.parse(JSON.stringify(r))})
  return result
 }
 const results=()=>Object.fromEntries(db.prepare("SELECT player,res FROM game_results").all().map(r=>[r.player.slice(6),r.res]))
 const clear=()=>db.exec('DELETE FROM game_results')
 // Chơi tới hết ván với những người còn mở trang.
 const finish=ids=>{
  for(let k=0;k<400;k++){
   const s=ids.map(i=>call(i,'sync')).at(-1)
   if(s.phase==='end')return s
   now+=5000
  }
  assert.fail('Ván không kết thúc')
 }
 try{
  // Rời giữa trận: thua, người ở lại thắng.
  code=call(0,'create').code;call(1,'join');call(0,'start');call(0,'leave')
  finish([1]);assert.deepEqual(results(),{0:-1,1:1})
  assert.equal(call(1,'sync').host,1)
  // Người mới vào sau khi xong ván, chơi tiếp được.
  let s=call(2,'join')
  assert.equal(s.phase,'lobby');assert.deepEqual(s.names,['P1','P2']);assert.equal(s.host,0)
  assert.equal(call(1,'start').match,2)
  clear()
  // Cả hai lần lượt rời: người rời trước thua.
  call(2,'leave');call(1,'leave');assert.deepEqual(results(),{1:1,2:-1})
  call(1,'sync',404);clear()
  // Chủ phòng đóng trang giữa ván: chuyển quyền, chủ cũ thua, ván sau không còn chủ cũ.
  code=call(0,'create').code;call(1,'join');call(2,'join');call(0,'start')
  for(let k=0;k<10;k++){now+=5000;call(1,'sync');call(2,'sync')}
  assert.notEqual(call(1,'sync').host,0)
  finish([1,2])
  assert.equal(results()[0],-1);assert.equal(Object.keys(results()).length,3)
  s=call(1,'sync')
  s=call(s.names[s.host]==='P1'?1:2,'start')
  assert.equal(s.match,2);assert.ok(!s.names.includes('P0'));assert.equal(s.me,0)
  clear()
  // Chủ phòng đóng trang ở màn kết thúc.
  finish([1,2]);assert.equal(Object.keys(results()).length,2)
  const host=call(1,'sync').host,other=s.names[1-host]==='P1'?1:2
  for(let k=0;k<11;k++){now+=5000;call(other,'sync')}
  assert.equal(call(other,'sync').host,1-host)
  assert.equal(call(other,'start').phase,'lobby')
  assert.equal(call(3,'join').names.length,2)
 }finally{Date.now=saved;db.close()}
})
