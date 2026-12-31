import test from 'node:test'
import assert from 'node:assert/strict'
import {modes,maps,start,input,advance,zone} from './rules.mjs'

test('Khởi tạo đủ 5 bản đồ và 3 chế độ Người que',()=>{
 assert.equal(maps.length,5)
 for(let m=0;m<maps.length;m++){
  const g=start(4,m%modes.length,m,[0,1,2,3],[1,2,3],1000)
  assert.equal(g.fighters.length,4)
  assert.equal(g.map,m)
  assert.equal(g.platforms.length,5)
  assert.equal(input(g,0,2),true)
  advance(g,g.begin+500)
  assert.ok(g.tick>=0)
 }
})

test('Vòng bo chế độ sinh tồn thu dần sau tick 240',()=>{
 const g=start(2,2,0,[0,0],[1],1000)
 assert.equal(zone(g),0)
 g.tick=400
 assert.ok(zone(g)>0)
})
