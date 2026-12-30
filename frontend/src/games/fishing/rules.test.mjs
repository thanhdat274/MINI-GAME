import test from 'node:test'
import assert from 'node:assert/strict'
import {hook,reel,quests,skies,skyAt,angler,play,tick,buy,collect,profile,fish,ranking} from './rules.mjs'
test('Giật sớm, trễ và đúng nhịp',()=>{
 const p=angler('An')
 const act=(cmd,now)=>play(p,cmd,now,0,[0,0],()=>0)
 act('cast',0);act('pull',1500)
 assert.equal(p.phase,'early')
 act('cast',2000);tick(p,5400)
 assert.equal(p.phase,'miss')
 act('cast',6000);act('pull',7700)
 assert.equal(p.log.length,1)
 assert.equal(p.log[0].coins,95)
 assert.equal(p.log[0].perfect,true)
 assert.ok(!act('pull',7750))
})
test('Câu đủ 24 loài, giới hạn bể 8 loài, tránh cộng lặp và nâng cấp',()=>{
 const v=profile()
 for(let i=0;i<24;i++){
  const p=angler('A'),k=i%6
  play(p,'cast',0,0,[0,0],()=>0)
  const values=[k<3?.9:k<5?.18:.01,k<3?k/3:(k-3)/2,.5]
  play(p,'pull',1800,Math.floor(i/6),[0,0],()=>values.shift())
  assert.equal(p.log[0].id,i)
  assert.ok(collect(v,p.log[0],String(i)))
  assert.ok(!collect(v,p.log[0],String(i)))
 }
 assert.equal(fish.length,24)
 assert.equal(Object.keys(v.album).length,24)
 assert.equal(v.tank.length,8)
 v.coins=2000
 for(const i of [0,1]){
  for(let n=0;n<4;n++)assert.ok(buy(v,i))
  assert.ok(!buy(v,i))
 }
 const p=angler('A')
 play(p,'cast',0,0,v.gear,()=>.1)
 assert.equal(p.until-p.bite,2770)
 play(p,'pull',p.bite+2100,0,v.gear,()=>.1)
 assert.equal(p.log[0].id,5)
})
test('Điểm cao xếp trước, bỏ qua người rời',()=>{
 assert.equal(ranking([{score:10},{score:30},{score:45,left:true}])[0].score,30)
})

function rare(slot){
 const p=angler('A'),v=[slot===5?.01:.2,.2,.5]
 play(p,'cast',0,0,[0,0],()=>0);play(p,'pull',1800,0,[0,0],()=>v.shift())
 return p
}
test('Kéo dây: giữ mãi thì đứt, bỏ mặc thì cá chạy, canh lực thì được cá',()=>{
 for(const slot of [3,5]){
  const run=choose=>{const p=rare(slot);assert.ok(hook(p));for(let i=0;i<2400&&p.phase==='fight';i++)reel(p,choose(p),1/60);return p}
  assert.equal(run(()=>true).phase,'snap')
  assert.equal(run(()=>false).phase,'away')
  let hold=true
  const p=run(p=>hold=p.tension>75?false:p.tension<35?true:hold)
  assert.equal(p.phase,'caught');assert.equal(p.log.length,1);assert.ok(p.clock<20)
 }
 const p=angler('A');play(p,'cast',0,0,[0,0],()=>0);play(p,'pull',1800,0,[0,0],()=>.9);assert.ok(!hook(p))
})
test('Nhiệm vụ ngày trả xu một lần, thời tiết đổi đủ bốn kiểu',()=>{
 const v=profile(),f={id:3,weight:40,coins:0,perfect:true}
 for(let i=0;i<30;i++)collect(v,f,'x'+i,'2026-12-30')
 const coins=v.coins,list=quests(v,'2026-12-30')
 assert.equal(list.length,3)
 assert.ok(coins>0)
 collect(v,f,'y','2026-12-30');assert.equal(v.coins,coins)
 assert.deepEqual(quests(v,'2026-12-31').map(q=>q.have),[0,0,0])
 for(let i=0;i<200;i++)assert.ok(skies[skyAt(1798600000000+i*90000,i%4)])
 assert.equal(new Set(Array.from({length:40},(_,i)=>skyAt(i*90000,1))).size,skies.length)
})
