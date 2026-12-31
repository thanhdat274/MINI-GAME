const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {start,advance,hit,windowOf,position}=require('../../../frontend/src/games/badminton/rules.mjs')
function data(g,kind){return {serial:g.serial,match:g.match,kind}}
function shot(g,kind,u=.82){return hit(g,g.receiver,data(g,kind),g.at+g.ms*u)}
test('đánh đôi chia sân, chỉ nhận đúng người và đúng nhịp',()=>{
 const g=start(4,5,1,[],0)
 const old=data(g,1)
 assert.equal(g.receiver,1)
 assert.ok(!shot(g,1,.2))
 assert.ok(!hit(g,3,old,3000))
 assert.ok(shot(g,1))
 assert.equal(g.receiver,2)
 assert.ok(!hit(g,2,old,g.at+g.ms*.8))
 assert.ok(shot(g,1))
 assert.equal(g.receiver,3)
 assert.ok(shot(g,0))
 assert.equal(g.receiver,0)
})
test('tích năng lượng, dùng chiêu, đập muộn mất điểm',()=>{
 const g=start(2,11,1,[],0)
 assert.ok(!shot(g,3))
 for(let i=0;i<6;i++)assert.ok(shot(g,0))
 assert.ok(shot(g,3))
 assert.equal(g.energy[1],0)
 assert.ok(shot(g,2,.93))
 assert.deepEqual(g.points,[0,1])
})
test('đường cầu qua lưới, có thời gian đỡ, không bay khỏi khung hình',()=>{
 const g=start(4,21,1,[],0)
 for(let i=0;i<400;i++){
  const cross=(480-g.from)/(g.to-g.from)
  assert.ok(position(g,g.at+cross*g.ms).y<280)
  assert.ok(windowOf(g)<.85)
  for(let j=0;j<=20;j++)assert.ok(position(g,g.at+g.ms*j/20).y>0)
  assert.ok(shot(g,i%3,windowOf(g)+.05))
 }
})
test('hòa, cách hai điểm, điểm trần và luyện tập',()=>{
 for(const goal of [5,11,21]){
  const g=start(2,goal,0,[],0)
  g.points=[goal-1,goal-1]
  advance(g,g.at+g.ms)
  assert.equal(g.phase,'play')
  advance(g,g.at+g.ms)
  assert.equal(g.winner,0)
  const cap=start(2,goal,1,[],0)
  cap.points=[goal+8,goal+8]
  advance(cap,cap.at+cap.ms)
  assert.equal(cap.winner,0)
 }
 const h=start(2,5,2,[1],0,1,true)
 advance(h,100000)
 assert.equal(h.phase,'play')
})
test('phòng 4 người, khán giả, điểm đồng đội và tái đấu',()=>{
 const db=new DatabaseSync(':memory:')
 let now=Date.now(),code
 const api=require('./badminton')(db,()=>now)
 function call(i,op,d={},status=200){
  let out
  api(op,{code,name:'P'+i,...d},'guest'+i,(r,s=200)=>{assert.equal(s,status,r.error);out=r})
  return out
 }
 code=call(0,'create',{size:4}).code
 call(1,'join')
 call(0,'start',{},409)
 call(2,'join');call(3,'join')
 const g=call(0,'start').game
 assert.equal(call(4,'join').me,-1)
 now=g.at+1500
 assert.equal(call(1,'move',data(g,1)).game.receiver,2)
 now+=22000
 assert.equal(call(2,'sync').game.winner,1)
 assert.equal(db.prepare("SELECT count(*) n FROM game_results WHERE src='badminton' AND res=1").get().n,2)
 assert.equal(call(0,'start').game.match,2)
 call(0,'leave')
 assert.equal(call(1,'sync').game.winner,1)
 db.close()
})

test('giao cầu chéo sân theo điểm chẵn lẻ, đánh đôi xoay người giao',()=>{
 const {evenServe,inBox}=require('../../../frontend/src/games/badminton/rules.mjs')
 const g=start(4,21,1,[],0)
 const lose=side=>{ // Đội side để cầu rơi.
  while(g.receiver%2!==side)assert.ok(shot(g,0))
  advance(g,g.at+g.ms)
  const right=evenServe(g)
  assert.equal(g.server,inBox(g,g.serving,right))
  assert.equal(g.receiver,inBox(g,1-g.serving,right))
 }
 assert.deepEqual([g.server,g.receiver],[0,1])
 lose(1) // Xanh giao và ghi điểm: vẫn người 0 giao, sang ô trái, người đỡ là 3.
 assert.deepEqual([g.server,g.receiver],[0,3])
 lose(0) // Cam giành quyền giao ở điểm 1: người ô trái là 3.
 assert.deepEqual([g.server,g.receiver],[3,0])
 lose(1) // Xanh được 2 điểm: người ô phải bây giờ là 2.
 assert.deepEqual([g.server,g.receiver],[2,1])
})

test('trận 3 ván: thắng 2 ván mới hết trận, ván sau tính lại từ 0',()=>{
 const g=start(2,5,1,[],0,1,false,3)
 const win=side=>{
  const n=g.scores.length
  while(g.phase==='play'&&g.scores.length===n){
   while(g.receiver%2===side)assert.ok(shot(g,0))
   advance(g,g.at+g.ms)
  }
 }
 win(0)
 assert.deepEqual([g.phase,g.games,g.points,g.serving],['play',[1,0],[0,0],0])
 win(1);assert.deepEqual([g.phase,g.games],['play',[1,1]])
 win(1);assert.deepEqual([g.phase,g.winner,g.games,g.scores],['end',1,[1,2],[[5,0],[0,5],[0,5]]])
})
test('thời tiết: gió đổi nhịp cầu theo chiều, mưa nhanh hơn, tuyết chậm hơn, cầu vẫn qua lưới',()=>{
 const time=w=>start(2,5,1,[],0,1,false,1,w).ms
 assert.ok(time(2)<time(0)&&time(0)<time(3))
 const g=start(2,5,1,[],0,1,false,1,1)
 assert.equal(g.ms<time(0),g.wind>0)
 for(const w of [1,2,3]){
  const h=start(4,21,1,[],0,1,false,1,w)
  for(let i=0;i<300;i++){
   const cross=(480-h.from)/(h.to-h.from)
   assert.ok(position(h,h.at+cross*h.ms).y<280&&windowOf(h)<.86)
   for(let j=0;j<=20;j++)assert.ok(position(h,h.at+h.ms*j/20).y>0)
   if(i%40===39)advance(h,h.at+h.ms)
   else assert.ok(shot(h,i%3,windowOf(h)+.05))
  }
 }
 assert.equal(start(2,5,1,[],0,1,false,1,'x').weather,0)
})
