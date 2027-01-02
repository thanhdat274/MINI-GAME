import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,control} from './rules.mjs'
test('Bots play all three team sizes and beaches to a result',()=>{
 for(const n of [2,4,6])for(const id of [1,2,3]){
  const g=start(id,0,0,1,n,id)
  advance(g,1200000)
  assert.equal(g.phase,'end')
  assert.ok(g.hits>7)
  assert.ok(g.scores[g.winner]>=7)
  assert.ok(g.scores[g.winner]-g.scores[1-g.winner]>=2)
 }
})
test('Serve permission, stale input and rotating service',()=>{
 const g=start(1,4,0,1,4,1)
 advance(g,800)
 control(g,1,{match:1,action:'jump'},800)
 control(g,0,{match:2,action:'jump'},800)
 assert.equal(g.hits,0)
 control(g,0,{match:1,action:'jump'},800)
 assert.equal(g.hits,1)
 Object.assign(g.ball,{x:5,y:.25,vy:-2})
 advance(g,830)
 assert.deepEqual(g.scores,[1,0])
 assert.equal(g.server,2)
})
test('Pass reaches teammate and third contact must cross',()=>{
 const g=start(1,4,0,1,4,0)
 advance(g,700)
 control(g,0,{match:1,action:'jump'},700)
 function receive(i){
  const p=g.people[i]
  Object.assign(g.ball,{x:p.x,z:p.z,y:1.75,vx:0,vy:-1,vz:0})
  g.contact=g.time-300
  control(g,i,{match:1,action:'pass'},g.time)
  advance(g,g.time+20)
 }
 receive(1);assert.equal(g.note,'Chuyền bóng')
 receive(3);assert.equal(g.target.team,1)
 receive(1);assert.equal(g.touches,3)
 assert.equal(g.target.team,0)
})
test('Jump at net blocks and an out ball loses a point',()=>{
 const g=start(1,2,0,1,2,0)
 advance(g,700)
 control(g,0,{match:1,action:'jump'},700)
 control(g,1,{match:1,action:'jump'},700)
 advance(g,1050)
 g.people[1].x=.7
 Object.assign(g.ball,{x:.4,z:0,y:2.55,vx:1,vy:1,vz:0})
 advance(g,1070)
 assert.equal(g.note,'Chắn bóng')
 Object.assign(g.ball,{x:-9,y:.25,vy:-2})
 advance(g,1100)
 assert.deepEqual(g.scores,[1,0])
})
test('Uneven lobby fills and net error ends match',()=>{
 const g=start(1,3,0,1,2)
 assert.equal(g.people.length,4)
 assert.equal(g.people[3].bot,true)
 advance(g,800)
 control(g,0,{match:1,action:'jump'},800)
 g.scores[1]=6
 Object.assign(g.ball,{x:-.05,y:1,vx:6,vy:0})
 advance(g,825)
 assert.equal(g.winner,1)
 assert.equal(g.phase,'end')
})
test('Matches to 15 and 21 need a two-point lead and have no clock',()=>{
 for(const goal of [15,21]){
  const g=start(1,0,0,1,2,1,goal)
  advance(g,3600000)
  assert.equal(g.phase,'end')
  assert.ok(g.scores[g.winner]>=goal)
  assert.ok(g.scores[g.winner]-g.scores[1-g.winner]>=2)
 }
 const g=start(1,2,0,1,2,0,15)
 const score=()=>{Object.assign(g,{serve:0,last:0,target:{x:5,z:0,team:1}});Object.assign(g.ball,{x:5,y:.25,vy:-2,vx:0,vz:0});advance(g,g.time+20)}
 g.scores=[14,14]
 score();assert.deepEqual(g.scores,[15,14]);assert.equal(g.phase,'play')
 score();assert.deepEqual(g.scores,[16,14]);assert.equal(g.winner,0)
 assert.equal(start(1,1,0,1,2,0,99).goal,7)
})
