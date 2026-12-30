import test from 'node:test'
import assert from 'node:assert/strict'
import {create,step,cut,hit} from './rules.mjs'
const a={x:0,y:100},b={x:400,y:100},noop=()=>{}
const fruit=(kind,x=100)=>({x,y:100,kind,r:30,vy:0,gravity:900,vx:0,angle:0,spin:0})
test('Chém nhanh xuyên quả, tính combo một lần',()=>{
 const g=create('classic')
 g.items=[fruit(1),fruit(2,200),fruit(3,300)]
 cut(g,a,b,noop);cut(g,b,a,noop)
 assert.equal(g.score,45)
 assert.equal(g.best,3)
 assert.ok(!hit(a,a,fruit(1)))
 assert.ok(!hit(a,b,fruit(1,500)))
 g.time+=.4;g.items=[fruit('gold')]
 cut(g,a,b,noop)
 assert.equal(g.score,95)
})
test('Bom và giới hạn thời gian',()=>{
 for(const mode of ['classic','rush']){
  const g=create(mode)
  g.score=40;g.items=[fruit('bomb')]
  cut(g,a,b,noop)
  if(mode==='classic')assert.ok(g.end)
  else assert.equal(g.score,10)
 }
 for(const mode of ['rush','zen']){
  const g=create(mode)
  while(!g.end){
    step(g,400,.03,noop)
    if(mode==='zen')assert.ok(g.items.every(f=>f.kind!=='bomb'))
  }
  assert.ok(Math.abs(g.time-g.limit)<.04)
 }
})
test('Rơi bom không mất mạng, rơi ba quả hết ván',()=>{
 const g=create('classic')
 g.next=20
 for(const kind of ['bomb',1,2,3]){
  g.items=[{...fruit(kind),y:650,vy:200}]
  step(g,400,.01,noop)
  assert.equal(!!g.end,kind===3)
 }
})
