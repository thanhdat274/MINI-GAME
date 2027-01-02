import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,control} from './rules.mjs'
test('Bots fight to completion on each layout',()=>{
 for(let id=1;id<=3;id++){
  const g=start(id,0,0,1,8)
  advance(g,90000)
  assert.equal(g.phase,'end')
  assert.ok(g.people.some(p=>p.score>=5))
 }
})
test('Pillars block fire, guard stops bullets, cooldown cannot be bypassed',()=>{
 const g=start(1,2,0,1,2)
 advance(g,1100)
 control(g,0,{match:1,fire:true},1100)
 advance(g,1200)
 assert.equal(g.shots.length,0)
 const [p,q]=g.people
 p.x=q.x=2
 control(g,1,{match:1,action:'guard'},1200)
 control(g,1,{match:1,action:'guard'},1210)
 assert.equal(q.guard,8200)
 advance(g,2100)
 assert.equal(q.hp,110)
 advance(g,2800)
 control(g,0,{match:1,fire:true},2800)
 advance(g,3700)
 assert.ok(q.hp<110)
})
test('KO scores, respawns and ends match at five',()=>{
 const g=start(2,2,0,1,2)
 const [p,q]=g.people
 advance(g,1200)
 q.hp=1
 control(g,0,{match:1,fire:true},1200)
 advance(g,2000)
 assert.equal(p.score,1)
 assert.ok(q.down)
 advance(g,5000)
 assert.equal(q.hp,110)
 p.score=4;q.hp=1
 control(g,0,{match:1,fire:true},5000)
 advance(g,6000)
 assert.equal(g.winner,0)
 assert.equal(g.phase,'end')
})
test('No forged controls or invalid kits, timeout draw',()=>{
 const g=start(1,2,0,1,2,[99,-4])
 control(g,0,{match:2,x:1,fire:true},1)
 assert.equal(g.people[0].dx,0)
 assert.equal(g.people[0].frame,0)
 advance(g,90000)
 assert.equal(g.winner,-1)
})
