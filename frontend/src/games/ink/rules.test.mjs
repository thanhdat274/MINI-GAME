import test from 'node:test'
import assert from 'node:assert/strict'
import {control,start,tick,W} from './rules.mjs'
for(const size of [0,2,3,4])test('180 giây, bảo toàn diện tích · '+(size||'tự do'),()=>{
 for(let map=0;map<6;map++){
  const g=start(size,map,12,0)
  const bots=g.players.map(()=>true)
  for(const p of g.players)assert.notEqual(g.grid[Math.floor(p.z)*W+Math.floor(p.x)],-2)
  tick(g,179999,bots)
  assert.equal(g.phase,'play')
  tick(g,180000,bots)
  assert.equal(g.phase,'end')
  assert.equal(g.scores.length,size?2:12)
  assert.ok(Math.max(...g.scores)>0)
  g.scores.forEach((v,i)=>assert.equal(v,g.grid.filter(x=>x===i).length))
  if(g.winner>=0)assert.equal(g.scores[g.winner],Math.max(...g.scores))
 }
})
test('Lựu đạn hồi trong 2,3 giây và không nhận vũ khí ngoài danh sách',()=>{
 const g=start(2,0,4,0),p=g.players[0]
 control(p,{x:0,z:0,a:0,fire:true,weapon:1},0)
 tick(g,100,[])
 assert.equal(p.wait,23)
 assert.ok(p.hit.u<7)
 control(p,{x:0,z:0,a:0,fire:true,weapon:9},1)
 tick(g,500,[])
 assert.equal(p.hit.t,1)
 assert.equal(p.weapon,1)
})
test('Búa sơn (vũ khí 3) hoạt động với tầm rộng và hồi 4 nhịp',()=>{
 const g=start(2,4,4,0),p=g.players[0]
 control(p,{x:0,z:0,a:0,fire:true,weapon:3},0)
 tick(g,100,[])
 assert.equal(p.weapon,3)
 assert.equal(p.wait,4)
 assert.equal(p.hit.r,2.6)
 assert.ok(p.painted>0)
})
test('Hòa khi không ai sơn',()=>{
 const g=start(0,0,2,0)
 tick(g,180000,[])
 assert.equal(g.winner,-1)
})
