import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,control} from './rules.mjs'

test('Red holds the train, owner can release it, stale commands ignored',()=>{
 const g=start(1,2,0)
 const d={k:0,was:0,match:1}
 control(g,1,d)
 assert.equal(g.bits[0],0)
 control(g,0,d);control(g,0,d)
 advance(g,3500)
 assert.equal(g.trains[0].x,-7)
 control(g,0,{match:1,action:'leave'})
 control(g,1,{...d,was:1})
 advance(g,3900)
 assert.ok(g.trains[0].x>-7)
})
test('All shifts playable with correctly timed releases and switches',()=>{
 for(const id of [1,2,3,4]){
  const g=start(id,1,5678)
  for(let i=0;i<2250&&g.phase==='play';i++){
   g.bits[0]=g.bits[1]=1
   const next=g.trains.find(t=>t.x<=-7)
   if(next&&!g.trains.some(t=>t.x>-7&&t.x< 0))g.bits[next.lane]=0
   for(const t of g.trains){
    if(t.x<0&&t.x>-1)g.bits[2]=t.target>>1
    if(t.x<5&&t.x>4)g.bits[3+t.branch]=t.target%2
   }
   advance(g,g.time+50)
  }
  assert.equal(g.lives,3,id+" "+g.notice)
  if(id===4)assert.ok(g.score>=15)
  else assert.equal(g.stars,3)
 }
})
test('Collision costs one life, finite shift expires',()=>{
 const g=start(1,1,0)
 g.trains=[0,1].map(lane=>({lane,x:-4.6,speed:2}))
 g.next=1e6
 advance(g,100)
 assert.equal(g.lives,2)
 advance(g,95000)
 assert.equal(g.phase,'end')
})
