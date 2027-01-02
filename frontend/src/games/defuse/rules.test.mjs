import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,snapshot,input,solve} from './rules.mjs'

const act=(g,i,type,fields={})=>input(g,i,{type,round:g.round,retry:g.retry,...fields},g.begin+1)
const row=g=>g.manual.findIndex(m=>m.code===g.signal)
test('Private panel, manual and signal reveal by role',()=>{
 const g=start(3,1,0,[],0)
 assert.equal(snapshot(g,0).manual,undefined)
 assert.equal(snapshot(g,1).panel,undefined)
 assert.equal(snapshot(g,1).signal,null)
 assert.equal(act(g,1,'send'),false)
 assert.equal(act(g,1,'hint',{row:0}),false)
 assert.ok(act(g,0,'send'))
 assert.equal(snapshot(g,1).signal,g.signal)
 assert.equal(act(g,0,'hint',{row:1}),false)
 assert.equal(act(g,1,'hint',{row:-1}),false)
 assert.ok(act(g,2,'hint',{row:row(g)}))
 assert.equal(act(g,1,'answer',{values:[1]}),false)
 assert.equal(act(g,0,'answer',{values:[1,1]}),false)
})
test('Each of the four puzzles has distinct results for each possible rule',()=>{
 for(let kind=0;kind<4;kind++){
  const items=kind===0?[5,7,2,1]:kind===1?[1,2,3,4,5,6,7,8,9]:['a','b','c','d']
  const panel={kind,items,strip:['c','a','d','b'],direction:2}
  const results=Array.from({length:kind===1?8:4},(_,rule)=>solve(panel,rule))
  assert.equal(new Set(results.map(a=>a.join(','))).size,results.length)
  assert.ok(results.flat().every(v=>v>=0&&v<items.length))
  if(kind===0)assert.deepEqual(results,[[3,2,0,1],[1,0,2,3],[2,3,1,0],[0,1,3,2]])
 }
})
test('Bot supports both roles for all levels and roles rotate after each lock',()=>{
 for(const level of [0,1,2])for(const first of [0,1]){
  const g=start(2,level,first,[1],0)
  let time=0
  for(let j=0;j<g.total;j++){
   assert.equal(g.operator,(j+first)%2)
   if(g.operator===0){
    act(g,0,'send')
    time+=2000;advance(g,time)
    assert.ok(act(g,0,'answer',{values:solve(g.panel,g.reply.rule)}))
   }else{
    time+=2000;advance(g,time)
    assert.ok(g.sent)
    assert.ok(act(g,0,'hint',{row:row(g)}))
    time+=2000;advance(g,time)
   }
  }
  assert.equal(g.winner,0)
  assert.equal(g.errors,0)
 }
})
test('Three mistakes end play, stale confirmations and paused actions ignored',()=>{
 const g=start(2,0,0,[],0)
 g.paused=true
 assert.equal(act(g,0,'send'),false)
 g.paused=false
 act(g,0,'send')
 for(let i=0;i<3;i++){
  act(g,1,'hint',{row:row(g)})
  const values=solve(g.panel,g.manual[(row(g)+1)%4].rule)
  const cmd={type:'answer',round:0,retry:i,values}
  assert.equal(input(g,0,cmd,50),true)
  assert.equal(input(g,0,cmd,60),false)
 }
 assert.equal(g.winner,1)
 assert.equal(g.errors,3)
})
test('Deadline wins over a late answer',()=>{
 const g=start(2,2,0,[],0)
 assert.equal(input(g,0,{type:'send',round:0,retry:0},g.deadline),false)
 assert.ok(advance(g,g.deadline))
 assert.equal(g.winner,1)
})
