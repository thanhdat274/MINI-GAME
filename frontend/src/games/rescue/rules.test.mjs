import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,control,cell} from './rules.mjs'
test('Solo bots can reach civilians on all six maps',()=>{
 for(let id=1;id<=6;id++){
  const g=start(id,1,0)
  advance(g,120000)
  assert.ok(g.victims.every(v=>v.by===-2))
  assert.equal(g.phase,'end')
  if(id===1)assert.ok(g.stars)
 }
})
test('Spray uses water, then carry to safety to finish',()=>{
 const g=start(1,3,0),p=g.people[0]
 p.x=1;p.z=0
 g.fire={0:.6}
 g.victims=[{k:0,by:-1}]
 control(g,0,{spray:true,match:1},0)
 advance(g,400)
 assert.ok(p.water<100)
 assert.deepEqual(g.fire,{})
 control(g,0,{action:'grab',match:1},400)
 assert.equal(p.hold,0)
 p.x=6;p.z=8;advance(g,500)
 assert.equal(g.stars,3)
 assert.ok(p.water>99)
})
test('Spread, walls, heat and stale movement',()=>{
 const g=start(1,3,0),p=g.people[0]
 p.x=2;p.z=0
 control(g,0,{x:1,match:1},0)
 advance(g,500)
 assert.equal(cell(p.x,p.z),2)
 p.x=6
 advance(g,8100)
 assert.equal(g.hits,1)
 assert.equal(Object.keys(g.fire).length,8)
 assert.equal(p.z,8)
})
