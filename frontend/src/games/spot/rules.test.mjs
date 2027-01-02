import test from 'node:test'
import assert from 'node:assert/strict'
import {start,input,advance,points,radius} from './rules.mjs'
function pick(g,id){
 const [x,y]=points[id]
 return {x,y,round:g.round}
}
test('Distinct, non-overlapping targets match both images on every difficulty',()=>{
 for(const mode of [0,1,2]){
  const g=start(2,mode,0,[],0)
  const changes=points.map((_,i)=>i).filter(i=>g.pictureA.includes(i)!==g.pictureB.includes(i))
  assert.equal(changes.length,5+mode*2)
  assert.deepEqual(new Set(changes),new Set(g.targets))
 }
 for(const [i,[x,y]] of points.entries())for(const [a,b] of points.slice(i+1))
  assert.ok(Math.hypot(x-a,y-b)>2*radius)
})
test('Countdown, invalid inputs, wrong guesses, cooldown and duplicate claims',()=>{
 const g=start(2,0,0,[],0),hit=pick(g,g.targets[0])
 assert.equal(input(g,0,hit,1000),false)
 assert.equal(input(g,1,{...hit,x:NaN},2500),false)
 input(g,0,{round:0,x:1,y:1},2500)
 assert.equal(input(g,0,hit,4499),false)
 assert.ok(input(g,1,hit,4500))
 assert.equal(input(g,0,hit,4501),false)
 assert.deepEqual(g.players.map(p=>p.score),[0,1])
})
test('Bots finish three rounds, retaining scores and rejecting stale input',()=>{
 const g=start(4,1,2,[1,2,3],0)
 const old=pick(g,g.targets[0])
 const scenes=[]
 for(let i=0;i<3;i++){
  scenes.push(g.scene)
  if(i)assert.equal(input(g,0,old,g.begin),false)
  advance(g,g.deadline,()=>0)
  if(g.reveal&&g.phase==='play')advance(g,g.reveal)
 }
 assert.deepEqual(scenes,[2,0,1])
 assert.equal(g.phase,'end')
 assert.equal(g.players[1].score,21)
 assert.equal(g.winner,1)
})
test('Timeout shows missed targets before advancing and ties are possible',()=>{
 const g=start(2,0,1,[],0)
 for(let i=0;i<3;i++){
  advance(g,g.deadline)
  assert.ok(g.reveal)
  assert.equal(g.round,i)
  advance(g,g.reveal)
 }
 assert.equal(g.winner,-1)
})
