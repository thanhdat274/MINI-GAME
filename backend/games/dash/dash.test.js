const {test}=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {start,advance,input,obstacles,roll,tile}=require('../../../frontend/src/games/dash/rules.mjs')
test('All sizes and three knockout rounds',()=>{
 for(let n=6;n<=30;n++){
  const g=start(n,0,Array.from({length:n},(_,i)=>i))
  let ids=g.runners.map(b=>b.i)
  for(let r=0;r<3;r++){
   assert.equal(g.round,r)
   advance(g,g.begin+50000)
   assert.equal(g.order.length,g.limit)
   assert.equal(new Set(g.order).size,g.limit)
   assert.ok(g.order.every(i=>ids.includes(i)))
   ids=g.order
   if(r<2)advance(g,g.until)
  }
  assert.equal(g.phase,'end')
  assert.equal(g.winner,ids[0])
 }
})
test('Movement bounds, jump and obstacle collisions',()=>{
 const g=start(6,0)
 g.map=[0,1,2]
 assert.equal(input(g,0,3,1),false)
 advance(g,3050)
 input(g,0,0,1)
 advance(g,3500)
 assert.ok(g.runners[0].y>2)
 for(const o of obstacles[0].slice(0,4)){
  const b=g.runners[0]
  if(o.kind==='tiles')while(tile(o,g.time+.05,0)<2.3)advance(g,g.at+50)
  Object.assign(b,{x:o.kind==='bridge'?4.8:o.kind==='ball'?roll(o,g.time+.05):0,lane:o.kind==='bridge'?2:0,y:0,vy:0,z:o.z-.4,stun:0})
  advance(g,g.at+50)
  assert.ok(b.stun,o.kind)
  assert.equal(b.z,o.z-8)
 }
})
test('30 player server race, reject extra seat, replay and results',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./dash')(db)
 let code
 function call(i,op,status=200,d={}){
  let result
  api(op,{code,name:'P'+i,...d},String(i),(r,s=200)=>{
   assert.equal(s,status)
   result=JSON.parse(JSON.stringify(r))
  })
  return result
 }
 code=call(0,'create').code
 for(let i=1;i<30;i++)call(i,'join')
 call(30,'join',409)
 call(1,'start',409)
 const saved=Date.now
 let now=saved()
 try{
  Date.now=()=>now
  let s=call(0,'start')
  assert.equal(s.runners.length,30)
  assert.equal(s.ids,undefined)
  for(let r=0;r<3;r++){
   now=s.begin+100
   for(let i=0;i<30;i++)call(i,'sync',200,{round:r,match:1,lane:0,jump:1,z:5000})
   assert.ok(call(0,'join').runners.every(b=>b.z<2))
   now+=49000
   s=call(0,'sync')
   assert.equal(s.order.length,[17,10,1][r])
   if(r<2){now+=4000;s=call(1,'sync')}
  }
  assert.equal(s.phase,'end')
  assert.equal(call(29,'sync').winner,s.winner)
  assert.equal(db.prepare("SELECT count(*) n FROM game_results WHERE src='dash'").get().n,30)
  assert.equal(call(0,'start').match,2)
 }finally{Date.now=saved;db.close()}
})

test('Bỏ trận, chủ phòng vắng và vào lại sau khi xong ván',()=>{
 const db=new DatabaseSync(':memory:'),api=require('./dash')(db),saved=Date.now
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
test('Phòng chạy đường tự vẽ: một vòng, chờ mọi người chơi về đích',()=>{
 const {startOwn,setOwn,OWN}=require('../../../frontend/src/games/dash/rules.mjs'),{encode,sample,toCourse}=require('../../../frontend/src/games/dash/own.mjs')
 const db=new DatabaseSync(':memory:'),api=require('./dash')(db),own=encode(sample(),20)
 let code
 const call=(id,op,d={},status=200)=>{let out;api(op,{name:'P'+id,code,...d},String(id),(r,s=200)=>{assert.equal(s,status,JSON.stringify(r));out=r});return out}
 code=call(0,'create',{own:'hỏng'}).code;assert.equal(call(1,'join').course,'')
 assert.equal(call(0,'configure',{own}).course,own)
 call(1,'configure',{own:''},409)
 const s=call(0,'start');assert.ok(s.own);assert.equal(s.course,own);assert.equal(s.match,1)
 setOwn(toCourse(sample()))
 const g=startOwn(3,0,[2],4);assert.equal(g.match,4)
 g.runners[0].done=true;advance(g,4000);assert.equal(g.phase,'race')
 g.runners[1].done=true;advance(g,4100);assert.equal(g.phase,'end');assert.equal(OWN>0,true);db.close()
})
