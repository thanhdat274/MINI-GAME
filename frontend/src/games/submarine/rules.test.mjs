import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,control} from './rules.mjs'
test('Lệnh né vẫn đúng vật cản khi hai máy cập nhật lệch nhịp',()=>{
 const server=start(1,2,0,1,3),client=structuredClone(server)
 for(const time of [10000,28650]){
  advance(server,time-11)
  advance(client,time-29)
  advance(server,time+36)
  advance(client,time+7)
  assert.equal(client.hazard.at,server.hazard.at)
  const cmd={match:1,action:'turn',event:client.hazard.at,dir:client.hazard.safe}
  for(const g of [server,client])control(g,1,cmd)
  advance(server,time+10013)
  advance(client,time+10024)
  assert.equal(server.hits,0)
 }
})
test('Solo crew repair, drain and steer to safety',()=>{
 const g=start(1,1,0,1,3)
 while(g.phase==='play'){
  advance(g,g.time+250)
  if(g.hazard&&!g.faults[2])control(g,0,{match:1,action:'turn',dir:g.hazard.safe,event:g.hazard.at})
 }
 assert.equal(g.distance,g.goal)
 assert.ok(g.fixed>0)
 assert.equal(g.hits,0)
 assert.equal(g.stars,3)
})
test('Missing helm, stale turns and invalid commands',()=>{
 const g=start(1,1,0,1,5)
 advance(g,10100)
 const event=g.hazard.at
 for(const action of [{match:2,action:'station',k:1},{match:1,action:'station',k:8},{match:1,action:'turn',dir:1,event:event-1}])control(g,0,action)
 assert.equal(g.people[0].target,-1)
 advance(g,event+20)
 assert.equal(g.hits,1)
 assert.ok(g.water>=22)
 assert.ok(g.faults[0]>0)
})
test('Hull breach, oxygen loss and time limit end the mission',()=>{
 for(const [patch,reason] of [[{water:99.99},'Tàu đã ngập nước'],[{air:.01},'Đã hết oxy'],[{until:50},'Hết giờ cứu hộ']]){
  const g=Object.assign(start(1,4,0),patch)
  advance(g,100)
  assert.equal(g.phase,'end')
  assert.equal(g.reason,reason)
  assert.equal(g.stars,0)
 }
})
test('Two players can repair faster together and bots take over on leave',()=>{
 const g=start(2,3,0)
 for(const i of [0,1])control(g,i,{match:1,action:'station',k:4})
 advance(g,1800)
 assert.equal(g.faults[4],0)
 control(g,0,{match:1,action:'leave'})
 assert.ok(g.people[0].bot)
})
