import test from 'node:test'
import assert from 'node:assert/strict'
import {maps,start,play,hp,total,trace,bot} from './rules.mjs'
const input={angle:41,power:76,type:0,rev:0,match:1}
test('four projectiles, collapse and frost lock',()=>{
 for(let type=0;type<4;type++){
  const g=start(1,2,0,1,1),d={...input,type}
  const shot=trace(g,d)
  if(type===1)assert.ok(shot.frames.some(f=>f.length===3))
  assert.ok(play(g,0,d,0))
  assert.equal(g.turn,1)
  assert.equal(hp(g,0)+hp(g,1),38-g.last.loss)
  if(type===0)assert.ok(g.last.loss>4)
  if(type===3){
   assert.equal(g.ice[1],true)
   assert.equal(play(g,1,{...d,rev:1},g.ready),false)
   assert.ok(play(g,1,{...input,rev:1},g.ready))
   assert.equal(g.ice[1],false)
  }
 }
})
test('reject wrong player, repeated shots and illegal inputs',()=>{
 const g=start(2,4,0)
 for(const bad of [{power:101},{angle:-1},{type:5},{power:NaN},{match:9}]){
  assert.equal(play(g,0,{...input,...bad},0),false)
 }
 assert.equal(play(g,1,input,0),false)
 assert.ok(play(g,0,input,0))
 assert.equal(play(g,1,input,g.ready),false)
 assert.equal(play(g,1,{...input,rev:1},1),false)
})
test('bot games always finish on each map',()=>{
 for(let id=1;id<=maps.length;id++){
  const g=start(id,2,0)
  while(g.phase==='play'&&g.rev<=32)assert.ok(play(g,g.turn,bot(g),g.ready))
  assert.equal(g.phase,'end')
  assert.ok(g.rev<=32)
  assert.ok(hp(g,0)+hp(g,1)<total(g)*1.9,maps[id-1]+': máy phải bắn trúng')
 }
})
