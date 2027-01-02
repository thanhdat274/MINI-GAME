import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,input,path,lockers,gate,dirs,floors} from './rules.mjs'
const game=()=>start(2,1,0,[],0)
const ticks=(g,n)=>advance(g,g.at+100*n)
test('Spawn, patrol and all possible seals reachable from exit',()=>{
 for(let map=0;map<3;map++)for(const r of [0,.35,.55,.8,.99]){
  const g=start(6,2,map,[],0,1,()=>r)
  assert.equal(new Set(g.seals).size,6)
  for(const id of [...g.seals,...lockers,...g.players.map(p=>p.id),...g.ghosts.map(m=>m.id)]){
   assert.equal(floors[map][id],'.')
   if(id!==gate)assert.ok(path(map,gate,id).length)
  }
 }
})
test('Queued movement respects walls, cooldown and command sequence',()=>{
 const g=game(),p=g.players[0],id=p.id
 assert.ok(input(g,0,[{key:'up',seq:1}]))
 assert.equal(input(g,0,[{key:'up',seq:1}]),false)
 ticks(g,1);assert.equal(p.id,id+dirs[0])
 input(g,0,[{key:'down',seq:2},{key:'down',seq:3}])
 ticks(g,2);assert.notEqual(p.id,id)
 ticks(g,6);assert.equal(p.id,id)
 assert.equal(input(g,1,[{key:'warp',seq:7}]),false)
})
test('Hiding prevents capture and restores battery, rescue grants immunity',()=>{
 const g=game(),[p,q]=g.players,m=g.ghosts[0]
 Object.assign(p,{id:lockers[0],battery:100,immune:0})
 m.id=p.id
 input(g,0,[{key:'hide',seq:1}]);ticks(g,4)
 assert.ok(p.hidden&&!p.down&&p.battery>100)
 input(g,0,[{key:'hide',seq:2}]);ticks(g,1)
 assert.ok(p.down)
 q.id=p.id+1;ticks(g,1)
 assert.ok(!p.down&&p.immune>g.tick)
 assert.equal(q.saves,1)
})
test('Ghost hears movement behind a corner, loses hidden targets',()=>{
 const g=game(),p=g.players[0],m=g.ghosts[0]
 Object.assign(p,{id:lockers[0],noise:99,immune:0,light:false})
 Object.assign(m,{id:36,next:1})
 ticks(g,1);assert.equal(m.target,0)
 input(g,0,[{key:'hide',seq:1}]);ticks(g,8)
 assert.equal(m.target,-1)
})
test('Bot rescues, collects and waits for human at gate',()=>{
 const g=start(2,1,0,[1],0)
 g.ghosts=[];g.players[0].down=true;g.seals=[178]
 ticks(g,300)
 assert.equal(g.players[1].saves,1)
 assert.equal(g.seals.length,0)
 assert.equal(g.players[1].id,gate)
 assert.equal(g.phase,'play')
 g.players[0].id=gate;ticks(g,1)
 assert.equal(g.winner,0)
})
test('Time limit, party wipe and pause',()=>{
 const g=game();g.paused=true;ticks(g,100)
 assert.equal(g.tick,0)
 g.paused=false;g.tick=g.limit-1;ticks(g,1)
 assert.equal(g.winner,1)
 const other=game()
 for(const p of other.players){p.immune=0;p.id=gate}
 ticks(other,1);assert.equal(other.winner,1)
})
