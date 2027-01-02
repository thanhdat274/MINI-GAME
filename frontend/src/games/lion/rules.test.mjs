import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,input,role,target,total,goal,duration} from './rules.mjs'

function hit(g,i,j,delta=0){
 const t=target(j,role(g,i))+delta
 return input(g,i,[{j,key:g.chart[j],t}],g.begin+t)
}
test('Either role can complete a full performance with a bot',()=>{
 for(const map of [0,1]){
  const g=start(2,1,map,[1],100)
  for(let j=0;j<total;j++){
   assert.ok(hit(g,0,j))
   advance(g,g.begin+target(j,1)+200)
  }
  advance(g,g.begin+duration)
  assert.equal(g.winner,0)
  assert.equal(g.troupes[0].steps,total)
  assert.equal(g.troupes[0].best,total)
 }
})
test('Bad input, early press, stale timestamps and duplicate taps do not add points',()=>{
 const g=start(2,2,0,[],0)
 assert.equal(input(g,0,[{j:0,key:1,t:2000}],g.begin),false)
 assert.equal(input(g,0,[{j:0,key:100,t:2000}],g.begin+2000),false)
 assert.ok(hit(g,0,0,-260))
 assert.equal(hit(g,0,0),false)
 assert.ok(hit(g,1,0))
 advance(g,g.begin+3500)
 assert.equal(g.troupes[0].steps,0)
 assert.equal(g.players[0].hits,0)
})
test('Cooperation has a threshold, missed beats break combos',()=>{
 const g=start(2,0,0,[1],0)
 for(let j=0;j<goal-1;j++)hit(g,0,j)
 advance(g,g.begin+duration)
 assert.equal(g.winner,1)
 assert.equal(g.troupes[0].combo,0)
 assert.equal(g.troupes[0].best,goal-1)
})
test('Two pairs compete, equal scores tie and pauses stop scoring',()=>{
 for(const tie of [true,false]){
  const g=start(4,1,1,[],0)
  g.paused=true;advance(g,99999)
  assert.equal(g.done,0)
  g.paused=false
  for(let i=0;i<(tie?4:2);i++)hit(g,i,0)
  advance(g,g.begin+duration)
  assert.equal(g.winner,tie?-1:0)
 }
})
