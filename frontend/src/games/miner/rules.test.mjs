import test from 'node:test'
import assert from 'node:assert/strict'
import {create,start,tick,fire,destroy,skip,buy,total,loot} from './rules.mjs'
function run(g,seconds){
 for(let i=0;i<seconds*120;i++)tick(g,1/120)
}
test('Kéo vàng, không thả trùng, phá vật và hết giờ',()=>{
 const g=create();start(g)
 const old=g.items
 assert.ok(fire(g));assert.ok(!fire(g))
 run(g,.2)
 assert.equal(g.held.kind,'gold')
 assert.equal(old.length,20)
 assert.equal(g.items.length,19)
 assert.ok(destroy(g));assert.equal(g.bomb,0)
 run(g,1);assert.equal(g.total,0)
 run(g,50);assert.equal(g.phase,'loss')
})
test('Đủ 8 màn, mua tời và đồng hồ không trừ điểm',()=>{
 const g=create()
 for(let i=1;i<=total;i++){
   start(g)
   assert.equal(g.level,i)
   assert.equal(g.left,i===1?50:60)
   assert.equal(g.motor,i>1)
   for(const a of g.items)for(const b of g.items){
    if(a!==b&&!a.vx&&!b.vx)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>loot[a.kind][1]+loot[b.kind][1])
   }
   assert.ok(!skip(g))
   while(g.earned<g.target){
     g.clock=0;g.angle=0
     g.items=[{kind:'gold',x:240,y:180,value:300},{kind:'rock',x:20,y:460,value:20}]
     assert.ok(fire(g))
     run(g,1.5)
   }
   assert.equal(g.phase,'play')
   if(i%2)run(g,61)
   else assert.ok(skip(g))
   if(i<total){
     const score=g.total
     assert.ok(buy(g,'motor'));assert.ok(!buy(g,'motor'))
     assert.ok(buy(g,'time'));assert.equal(g.total,score)
   }
 }
 assert.equal(g.phase,'won')
})

test('Chuột chạy, TNT nổ quanh, đồ mới và chế độ vô tận',()=>{
 const g=create(true);g.level=8;start(g)
 assert.equal(g.level,9);assert.equal(g.target,2000)
 assert.ok(g.items.some(o=>o.kind==='thief')&&g.items.filter(o=>o.kind==='tnt').length===2)
 const mouse=g.items.find(o=>o.vx),x=mouse.x
 run(g,.2);assert.notEqual(mouse.x,x)
 g.clock=0;g.angle=0
 g.items=[{kind:'tnt',x:240,y:200},{kind:'gold',x:300,y:200,value:300},{kind:'gem',x:420,y:200,value:450}]
 fire(g);run(g,1)
 assert.deepEqual(g.items.map(o=>o.kind),['gem']);assert.equal(g.total,0)
 g.earned=g.target;skip(g);assert.equal(g.phase,'shop')
 g.cash=1000;assert.ok(buy(g,'luck')&&buy(g,'book'));start(g)
 assert.ok(g.items.filter(o=>o.kind==='bag').every(o=>o.value>=250))
 assert.ok(g.items.filter(o=>o.kind==='rock').every(o=>o.value===100))
})
