import test from 'node:test'
import assert from 'node:assert/strict'
import {maps,start,blocked,input,advance,side} from './rules.mjs'

test('Khởi tạo đủ 5 thành phố Cảnh sát bắt cướp',()=>{
 assert.equal(maps.length,5)
 for(let m=0;m<maps.length;m++){
  const g=start(6,0,m,[1,2,3,4,5],1000)
  assert.equal(g.players.length,6)
  assert.equal(g.map,m)
  assert.equal(side(g,0),0)
  assert.equal(side(g,1),1)
  assert.equal(blocked(m,-10,0),true)
  assert.equal(input(g,0,2),true)
  advance(g,g.begin+500)
  assert.ok(g.tick>=0)
 }
})
