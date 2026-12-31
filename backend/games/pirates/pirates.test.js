const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {start,advance,input,trade,portPrice,ports,dist,weather,side}=require('../../../frontend/src/games/pirates/rules.mjs')
test('đủ bảy chế độ, hai quái vật và kết thúc theo luật',()=>{
 for(let mode=0;mode<7;mode++)for(const map of [0,1]){
  const g=start(mode===6?1:4,mode,map,[],10000)
  const p=g.players[0]
  for(const a of g.loot)for(const b of g.loot)if(a!==b)assert.ok(dist(a,b)>=10)
  if(mode===0){p.chests=3;p.kills=1}
  if(mode===1)p.kills=3
  if(mode===2)for(const q of g.players.slice(1)){q.hp=0;q.dead=999999}
  if(mode===3)g.score[0]=10
  if(mode===4)p.chests=6
  if(mode===5)g.boss.hp=0
  advance(g,g.begin+50)
  assert.equal(g.phase,mode===6?'play':'end')
  if(mode!==6)assert.equal(g.winner,0)
 }
})
test('giao thương, giới hạn hàng, vũ khí và thời tiết',()=>{
 const g=start(1,6,0,[],0)
 const p=g.players[0],buy=portPrice(g,0),sell=portPrice(g,2)
 p.gold=buy*10
 for(let i=0;i<10;i++)trade(g,'buy')
 assert.equal(p.cargo,8)
 assert.equal(p.gold,buy*2)
 Object.assign(p,ports[2])
 trade(g,'sell')
 assert.equal(p.gold,buy*2+sell)
 for(let tick=0;tick<3000;tick+=50)for(const i of [0,1,2]){const v=portPrice({...g,tick},i);assert.ok(v>=8&&v<=34)}
 assert.equal(input(g,0,128),false)
 input(g,0,112)
 advance(g,g.begin+50)
 assert.deepEqual(g.shots.map(s=>s.kind),[0,1,2])
 assert.equal(weather({...g,tick:420}),1)
 assert.equal(weather({...g,tick:840}),2)
})
test('máy tự hành, trận đấu hữu hạn và giới hạn bản đồ',()=>{
 for(const mode of [1,2,3,4,5]){
  const ids=Array.from({length:mode===1?2:10},(_,i)=>i)
  const g=start(ids.length,mode,1,ids,0)
  for(let i=0;i<20&&g.phase==='play';i++)advance(g,g.at+10000)
  assert.equal(g.phase,'end')
  assert.ok(g.players.every(p=>p.x>=2&&p.y>=2&&p.hp>=0))
 }
})
test('đội 10v10, phân quyền, tàu, phím, rời phòng và máy thay thế',()=>{
 const db=new DatabaseSync(':memory:')
 let now=Date.now(),code
 const api=require('./pirates')(db,()=>now)
 function call(i,op,d={},status=200){
  let result
  api(op,{code,name:'P'+i,...d},'guest'+i,(r,s=200)=>{assert.equal(s,status,r.error);result=r})
  return result
 }
 code=call(0,'create',{mode:3,size:20}).code
 for(let i=1;i<20;i++)call(i,'join')
 call(20,'join',{},409)
 call(1,'start',{},409)
 call(2,'pick',{ship:2})
 const g=call(0,'start')
 assert.equal(g.players[2].type,2)
 assert.equal(g.players.filter(p=>side(g,p.i)===0).length,10)
 now+=1900
 call(1,'sync',{keys:16,match:g.match})
 now+=100
 assert.ok(call(0,'sync').shots.some(s=>s.owner===1))
 call(0,'leave')
 const r=call(1,'sync')
 assert.ok(r.bots.includes(0))
 assert.equal(r.host,1)
 db.close()
})

