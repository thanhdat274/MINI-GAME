import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,input,snapshot,route,places,needed,walkable,distance,profile,sites,majority} from './rules.mjs'
test('Each case has exactly one solution from the evidence, with one true testimony',()=>{
 for(let map=0;map<3;map++)for(let i=0;i<80;i++){
  const g=start(2,i%3,map,[],0)
  const witness=g.words[2].includes(sites[3])?3:4
  const clues=[g.words[0],g.words[1],g.words[witness]].join(' ').toLowerCase()
  const candidates=g.suspects.filter(n=>profile(n).every(word=>clues.includes(word.toLowerCase())))
  assert.deepEqual(candidates,[g.suspects[g.culprit]])
  assert.ok(!g.words[7-witness].includes(profile(candidates[0])[2].toLowerCase()))
  const view=snapshot(g)
  for(const field of ['words','honest','culprit'])assert.ok(!(field in view))
 }
})
test('Every open tile can reach all six stations without walking through furniture',()=>{
 for(let from=0;from<108;from++)if(walkable(from))for(const id of places){
  let pos=from
  for(const k of route(from,id)){
   assert.ok(walkable(k));assert.equal(distance(k,pos),1);pos=k
  }
  assert.equal(distance(pos,id),1)
 }
})
test('Evidence requires proximity and correct tool. No early votes or repeated discoveries',()=>{
 const g=start(2,0,0,[],0)
 const inspect={type:'inspect',k:0,tool:0}
 assert.ok(!input(g,0,{type:'vote',suspect:0},0))
 assert.ok(!input(g,0,{type:'walk',id:39},0))
 assert.ok(input(g,0,{type:'visit',k:0},0))
 assert.ok(!input(g,0,inspect,0))
 advance(g,6000)
 assert.ok(!input(g,0,{...inspect,tool:2},6000))
 assert.ok(input(g,0,inspect,6000))
 assert.ok(!input(g,0,inspect,6001))
 assert.equal(snapshot(g).found[0].by,0)
})
test('Assistants collect two clues and never cast a vote',()=>{
 const g=start(4,0,0,[1,2,3],0)
 for(let t=0;t<50000;t+=250)advance(g,t)
 assert.equal(g.found.filter(Boolean).length,2)
 assert.equal(majority(g),1)
 assert.ok(!input(g,1,{type:'visit',k:5},51000))
})
test('All human votes count once, can change and end the case on majority',()=>{
 for(const right of [true,false]){
  const g=start(3,0,2,[],0)
  let time=0
  for(let k=0;k<6;k++){
   input(g,0,{type:'visit',k},time)
   time+=6000;advance(g,time)
   assert.ok(input(g,0,{type:'inspect',k,tool:needed[k]},time))
  }
  const suspect=right?g.culprit:(g.culprit+1)%8
  input(g,0,{type:'vote',suspect:(suspect+1)%8},time)
  input(g,1,{type:'vote',suspect},time)
  assert.equal(g.phase,'play')
  input(g,0,{type:'vote',suspect},time)
  assert.equal(g.phase,'end')
  assert.equal(g.winner,right?0:1)
  assert.equal(snapshot(g).culprit,g.culprit)
 }
})
test('Pause prevents timeout, deadline closes voting',()=>{
 const g=start(2,2,0,[1],0)
 g.paused=true;advance(g,200000);assert.equal(g.phase,'play')
 g.paused=false;advance(g,g.deadline);assert.equal(g.winner,1)
})
