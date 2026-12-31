import test from 'node:test'
import assert from 'node:assert/strict'
import {ARENAS,BREAK,R,start,move,bot,live,nextRadius,simulate,tick} from './rules.mjs'

test('Khởi tạo sân băng và thu nhỏ bán kính',()=>{
 const g=start(4,1000)
 assert.equal(g.pieces.length,4)
 assert.equal(g.radius,R)
 assert.equal(nextRadius(g),R-16)
 assert.equal(live(g).length,4)
})

test('Đẩy chim cánh cụt, mô phỏng và kết thúc vòng',()=>{
 const g=start(4,1000)
 move(g,0,0,80)
 assert.ok(g.moves[0])
 for(const p of live(g))if(p.i)bot(g,p.i)
 const res=simulate(g,true)
 assert.ok(Array.isArray(res.film)&&res.film.length>0)
 assert.equal(tick(g,g.until+1),true)
})

test('Băng nứt: ô nứt chỉ vỡ ở cuối vòng, vòng sau thành hố và có ô nứt mới',()=>{
 const g=start(4,1000,1,'crack')
 assert.deepEqual([g.holes.length,g.cracks.length],[0,1])
 g.cracks=[{x:0,y:0,r:27}];g.pieces.forEach((p,i)=>{p.x=i*60;p.y=0})
 const {film}=simulate(g,true)
 assert.equal(film[BREAK-2].pieces[0].out,undefined)
 assert.equal(film[BREAK-1].pieces[0].fell,BREAK)
 for(const p of live(g))move(g,p.i,0,0)
 tick(g,1001);tick(g,g.until)
 assert.equal(g.round,2)
 assert.deepEqual(g.holes,[{x:0,y:0,r:27}])
 assert.ok(g.cracks.length===1&&Math.hypot(g.cracks[0].x,g.cracks[0].y)>27)
 g.pieces[1].x=20;g.pieces[1].y=0
 assert.equal(simulate(g,true).film[0].pieces[1].fell,1)
})

test('Băng trôi: chim đứng yên bị đẩy đúng hướng đã báo, mỗi vòng một hướng',()=>{
 const g=start(2,1000,1,'drift'),{x,y}=g.drift
 g.pieces[0].x=g.pieces[0].y=0
 const [p]=simulate(g).pieces
 assert.ok(Math.hypot(p.x-x,p.y-y)<1e-6)
 for(const b of live(g))move(g,b.i,0,0)
 g.pieces[1].x=0;g.pieces[1].y=60
 tick(g,1001);tick(g,g.until)
 assert.equal(g.round,2);assert.notDeepEqual(g.drift,{x,y})
})

test('Máy né ô nứt và mép băng, ván nào cũng kết thúc, ván lưu ra JSON tính y hệt',()=>{
 let safe=0
 for(let n=0;n<200;n++){
  const g=start(4,1000,1,n%2?'crack':'drift')
  bot(g,0)
  for(const p of g.pieces)if(p.i)p.out=1
  if(!simulate(g).pieces[0].out)safe++
 }
 assert.ok(safe>=194,safe+'/200')
 for(const [arena] of ARENAS)for(const n of [2,7,16]){
  const g=start(n,0,1,arena);let now=0
  while(g.phase!=='end'){
   for(const b of live(g))if(!g.moves[b.i])bot(g,b.i)
   assert.equal(JSON.stringify(simulate(JSON.parse(JSON.stringify(g)))),JSON.stringify(simulate(g)))
   tick(g,now);now=g.until;tick(g,now)
   assert.ok(g.round<30)
  }
 }
})

test('Máy không tự lao xuống lỗ băng',()=>{
 for(let n=0;n<200;n++){
  const g=start(4,1000,1,'donut')
  if(n%2)g.pieces.forEach((p,i)=>{const a=n+i*1.6,r=75+n%60;p.x=r*Math.cos(a);p.y=r*Math.sin(a)})
  bot(g,0)
  for(const p of g.pieces)if(p.i)p.out=1
  const p=simulate(g).pieces[0]
  assert.ok(!p.out&&Math.hypot(p.x,p.y)>42)
 }
})
