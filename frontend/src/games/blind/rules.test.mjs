import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,input,snapshot,neighbor} from './rules.mjs'
test('Bots complete 90 seeded layouts with all gems',()=>{
 let seed=33
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let m=0;m<3;m++)for(let j=0;j<30;j++){
  const g=start(2,m,j%2,[0,1],0,1,random)
  for(let t=0;g.phase==='play';t+=150)advance(g,t)
  assert.equal(g.winner,0)
  assert.equal(g.teams[0].left.length,0)
 }
})
test('Team privacy, direction limit, roles and blocked cells',()=>{
 const g=start(4,0,0,[],0)
 const signal={type:'signal',d:3}
 assert.ok(!input(g,1,signal,1))
 assert.ok(!input(g,0,{type:'step',d:3},1))
 for(let j=0;j<5;j++)assert.ok(input(g,0,signal,1))
 assert.ok(!input(g,0,signal,2))
 assert.equal(snapshot(g,3).queue.length,0)
 assert.equal(snapshot(g,1).tiles.length,3)
 assert.equal(snapshot(g,1).grid,undefined)
 assert.equal(snapshot(g,0).tiles.length,49)
 assert.equal(neighbor(g.home,3,g.n),-1)
 input(g,1,{type:'step',d:3},2)
 assert.equal(g.teams[0].bumps,1)
 assert.equal(g.teams[0].queue.length,0)
 assert.ok(!input(g,1,{type:'step',d:0},3))
 advance(g,120000)
 assert.equal(g.phase,'end')
 assert.equal(g.winner,2)
})
test('Spikes delay steps and flag requires gems',()=>{
 const g=start(2,1,1,[],0),t=g.teams[0]
 t.at=g.exit-1
 const move=(d,time)=>input(g,0,{type:'step',d},time)
 move(1,1)
 assert.equal(g.phase,'play')
 g.grid[g.exit-1]=2
 move(3,300)
 assert.ok(!move(1,2200))
 t.left=[]
 assert.ok(move(1,2300))
 assert.equal(g.winner,0)
})
