import test from 'node:test'
import assert from 'node:assert/strict'
import {maps,modes,start,ledge,wind,rock,top,input,advance} from './rules.mjs'

test('Khởi tạo đủ 5 tuyến núi và 4 chế độ Leo núi nối dây',()=>{
 assert.equal(maps.length,5)
 for(let m=0;m<maps.length;m++){
  const g=start(4,m%modes.length,m,[1,2,3],1000)
  assert.equal(g.players.length,4)
  assert.equal(g.map,m)
  assert.ok(ledge(g,0))
  assert.ok(top(g)>=12)
  assert.equal(typeof wind(g),'number')
  assert.ok(rock(g,2)>=0||rock(g,2)===Infinity)
  assert.equal(input(g,0,2),true)
  advance(g,g.begin+500)
  assert.ok(g.tick>=0)
 }
})
