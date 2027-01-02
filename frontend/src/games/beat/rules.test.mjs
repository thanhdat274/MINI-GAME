import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,tap,charts,input} from './rules.mjs'
test('Three charts fit the audio and grade timing and combos',()=>{
 for(const chart of charts){
  const p=start(2,0,0,[],0).players[0]
  assert.ok(chart.at(-1).t<48000)
  assert.equal(tap(p,chart,0,1500),'Perfect')
  assert.equal(tap(p,chart,1,chart[1].t+80),'Great')
  assert.equal(p.score,171)
  assert.equal(tap(p,chart,2,chart[2].t),'Miss')
  assert.equal(p.combo,0)
 }
})
test('Server rejects repeats and impossible timestamps',()=>{
 const g=start(2,1,0,[1],0)
 const hits=[{lane:0,t:1500}]
 assert.equal(input(g,0,hits,10),false)
 assert.equal(input(g,0,hits,5600),true)
 assert.equal(input(g,0,hits,5700),false)
 assert.equal(g.players[0].score,100)
 advance(g,54000)
 assert.equal(g.winner,1)
 assert.equal(g.players[0].miss,charts[1].length-1)
})
test('Equal scores tie and paused time is ignored',()=>{
 const g=start(2,0,0,[],0)
 g.paused=true
 advance(g,60000)
 assert.equal(g.phase,'play')
 g.paused=false
 advance(g,60000)
 assert.equal(g.winner,-1)
})
