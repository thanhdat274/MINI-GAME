const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {start,advance,input,top,side,distance,rope,ledge}=require('../../../frontend/src/games/climb/rules.mjs')
test('các tuyến chơi đơn và có máy hỗ trợ lên tới cờ cuối',()=>{
 for(const map of [0,1,2])for(const n of [1,2,8]){
  const g=start(n,0,map,Array.from({length:n-1},(_,i)=>i+1),0)
  for(let t=0;t<3000&&g.phase==='play';t++){
   input(g,0,t%60===0?16:0)
   advance(g,g.begin+1+t*34)
  }
  assert.equal(g.winner,0)
  assert.ok(g.players.every(p=>p.ground===top(g)))
 }
})
test('đội hai người lên được ba map khó với nhiều nhịp nhảy',()=>{
 for(const map of [2,3,4])for(const gap of [45,60,75,90])for(let off=0;off<gap;off+=15){
  const g=start(2,0,map,[1],0)
  for(let t=0;t<3000&&g.phase==='play';t++){
   input(g,0,(t+off)%gap===0?16:0)
   advance(g,g.begin+1+t*34)
  }
  assert.equal(g.winner,0,`map ${map}, nhịp ${gap}, lệch ${off}`)
 }
})
test('dây hãm rơi và neo kéo bạn lên',()=>{
 const g=start(2,0,0,[],0)
 const [a,b]=g.players
 Object.assign(b,{ground:-1,y:-6.8,vy:-8})
 advance(g,g.at+140)
 assert.ok(distance(a,b)<=rope+.01)
 assert.ok(b.y<-5)
 input(g,0,32)
 advance(g,g.at+100)
 assert.equal(a.rescues,1)
 assert.equal(b.ground,0)
 assert.equal(b.y,0)
})
test('rơi trở lại trạm, thử thách một mạng, hết thời gian và đua đội',()=>{
 const g=start(1,0,0,[],0)
 Object.assign(g.players[0],ledge(g,4),{ground:4,best:4,i:0})
 advance(g,g.at+40)
 assert.equal(g.flags[0],4)
 Object.assign(g.players[0],{y:-20,ground:-1})
 advance(g,g.at+40)
 assert.equal(g.falls[0],1)
 assert.equal(g.players[0].ground,4)
 const hard=start(1,3,0,[],0)
 input(hard,0,8);advance(hard,hard.at+3000)
 assert.equal(hard.winner,99)
 const timer=start(2,1,0,[],0)
 timer.tick=timer.limit-1
 advance(timer,timer.at+50)
 assert.equal(timer.winner,99)
 const race=start(4,2,0,[1,3],0)
 for(let k=0;k<10&&race.phase==='play';k++)advance(race,race.at+4000)
 assert.equal(race.winner,1)
 assert.equal(side(race,3),1)
})
test('phòng 8 người, quyền chủ, giới hạn ghế, máy thay người, về đích và chơi lại',()=>{
 let now=Date.now(),code
 const db=new DatabaseSync(':memory:'),api=require('./climb')(db,()=>now)
 function call(i,op,d={},status=200){
  let result
  api(op,{code,name:'P'+i,...d},'guest'+i,(r,s=200)=>{assert.equal(s,status,r.error);result=JSON.parse(JSON.stringify(r))})
  return result
 }
 code=call(0,'create',{size:8}).code
 for(let i=1;i<8;i++)call(i,'join')
 call(8,'join',{},409)
 call(1,'start',{},409)
 const g=call(0,'start')
 now=g.begin
 call(0,'leave')
 const sync=keys=>{for(let i=1;i<8;i++)call(i,'sync',{match:g.match,keys})}
 assert.equal(call(1,'sync').host,1)
 assert.deepEqual(call(1,'sync').bots,[0])
 for(let k=0;k<12;k++){
  sync(16);now+=100;sync(0);now+=2000
 }
 const end=call(1,'sync')
 assert.equal(end.winner,0)
 assert.equal(db.prepare("SELECT count(*) n FROM game_results WHERE src='climb' AND res=1").get().n,7)
 assert.equal(call(1,'start').match,2)
 db.close()
})
