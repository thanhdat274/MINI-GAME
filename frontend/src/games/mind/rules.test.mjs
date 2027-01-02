import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,input,snapshot,side} from './rules.mjs'
const pick=(g,i,value)=>input(g,i,{type:'pick',round:g.round,value},g.begin)
test('Each deck has ten distinct questions and four choices per question',()=>{
 for(let map=0;map<4;map++){
  const g=start(12,2,map,[1],0)
  assert.equal(new Set(g.deck.map(q=>q.title)).size,10)
  assert.ok(g.deck.every(q=>q.options.length===4&&(!map||q.topic===map)))
 }
})
test('Timed-out players never match and old picks are rejected',()=>{
 const g=start(4,0,0,[],0)
 assert.equal(pick(g,0,4),false)
 assert.ok(pick(g,0,1))
 assert.equal(pick(g,0,2),false)
 pick(g,1,1)
 advance(g,g.deadline)
 assert.deepEqual(g.scores,[1,1,0,0])
 advance(g,g.deadline)
 assert.equal(input(g,0,{round:0,type:'pick',value:2},g.begin),false)
 assert.equal(snapshot(g,0).answers,undefined)
})
test('Bot choices locked before input and two players win together',()=>{
 const g=start(2,0,0,[1],0)
 for(let i=0;i<3;i++){
  const bot=g.deck[i].picks[1]
  pick(g,0,(bot+Number(i===0))%4)
  advance(g,g.begin+3000)
  assert.equal(g.answers[1],bot)
  if(i<2)advance(g,g.deadline)
 }
 assert.equal(g.phase,'end')
 assert.ok(g.duoWin)
 assert.equal(side(g,1),g.winner)
 assert.equal(snapshot(g,0).history.length,3)
})
test('Only tied leaders win when some have fewer matches',()=>{
 const g=start(3,0,0,[],0)
 for(let i=0;i<3;i++){
  pick(g,0,1);pick(g,1,1);pick(g,2,0)
  advance(g,g.deadline)
 }
 assert.deepEqual(g.scores,[3,3,0])
 assert.equal(side(g,1),g.winner)
 assert.notEqual(side(g,2),g.winner)
})
