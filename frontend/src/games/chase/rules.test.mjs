import test from 'node:test'
import assert from 'node:assert/strict'
import {maps,start,blocked,input,advance,escapesFor,side,jailTime} from './rules.mjs'

test('Một tên cướp có hai mạng, trận đông giam lâu và phải giam 5 giây mới cứu được',()=>{
 const g=start(2,0,0,[],0),[cop,thief]=g.players
 Object.assign(thief,{x:cop.x,y:cop.y})
 advance(g,g.at+50)
 assert.equal(g.phase,'play');assert.equal(g.lives,1);assert.equal(thief.jail,0)
 assert.ok(Math.hypot(thief.x-cop.x,thief.y-cop.y)>50)
 g.tick+=80
 Object.assign(thief,{x:cop.x,y:cop.y})
 advance(g,g.at+50)
 assert.equal(g.winner,0)
 const b=start(12,0,0,[],0),[a,x,,mate]=b.players
 Object.assign(x,{x:a.x,y:a.y});advance(b,b.at+50)
 assert.equal(x.jail,b.tick+jailTime(12))
 Object.assign(a,{x:0,y:100});Object.assign(mate,{x:x.x,y:x.y})
 advance(b,b.at+50);assert.ok(x.jail)
 advance(b,b.at+5100);assert.equal(x.jail,0)
})


test('Trận đông cần nửa đội Cướp thoát, người đã thoát không bị bắt lại',()=>{
 assert.deepEqual([2,4,6,10,20].map(escapesFor),[1,1,2,3,5])
 const g=start(6,0,0,[],0),[cop,a,,b]=g.players
 g.loot=g.need
 Object.assign(a,{x:0,y:0});advance(g,g.at+50)
 assert.ok(a.out);assert.equal(g.phase,'play')
 assert.equal(input(g,a.i,2),false)
 Object.assign(cop,{x:0,y:0});advance(g,g.at+50)
 assert.equal(a.jail,0)
 Object.assign(b,{x:100,y:0});advance(g,g.at+50)
 assert.equal(g.winner,1)
 const h=start(6,0,0,[],0)
 h.loot=h.need;Object.assign(h.players[1],{x:0,y:0});advance(h,h.at+50)
 Object.assign(h.players[3],{jail:9999});Object.assign(h.players[5],{jail:9999});advance(h,h.at+50)
 assert.equal(h.winner,0)
})

test('Khởi tạo đủ 7 thành phố Cảnh sát bắt cướp',()=>{
 assert.equal(maps.length,7)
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
