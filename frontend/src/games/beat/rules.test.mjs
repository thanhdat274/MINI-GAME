import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,tap,charts,input,maps} from './rules.mjs'
import {songs,eighth,LENGTH} from './songs.mjs'
import {render,RATE} from './synth.mjs'
test('Five songs last 48 seconds, each level adds notes and stays playable',()=>{
 assert.equal(maps.length,5);assert.equal(new Set(maps).size,5)
 songs.slice(1).forEach((song,k)=>{
  assert.ok(Math.abs(song.bars.length*8*eighth(song)-LENGTH)<1,song.name)
  assert.ok(song.bars.every(b=>/^[.0-9a-f]{8}$/.test(b)),song.name)
  const levels=charts[k+1]
  assert.ok(levels[0].length>=35&&levels[0].length*1.15<levels[1].length&&levels[1].length*1.15<levels[2].length,song.name+levels.map(c=>c.length))
  for(const chart of levels){
   assert.ok(chart[0].t>=1500&&chart.at(-1).t<=47500)
   chart.slice(1).forEach((n,i)=>assert.ok(n.t-chart[i].t>=185,song.name+n.t))
   for(let lane=0;lane<4;lane++)assert.ok(chart.filter(n=>n.lane===lane).length>=chart.length*.1,song.name+' làn '+lane)
  }
 })
})
test('Synth fills the whole song without clipping',()=>{
 for(const map of [1,2,3,4]){
  const job=render(map);let r
  do r=job.next();while(!r.done)
  const out=r.value
  assert.equal(out.length,LENGTH/1000*RATE)
  let top=0;for(const v of out)top=v===v?Math.max(top,Math.abs(v)):9
  assert.ok(top<.95)
  for(let s=1;s<46;s++){let sum=0;for(let i=s*RATE;i<(s+1)*RATE;i++)sum+=out[i]**2;assert.ok(Math.sqrt(sum/RATE)>.03,maps[map]+' lặng ở giây '+s)}
 }
})
test('Server scores the chart of the chosen song',()=>{
 const g=start(2,0,4,[1],0),note=charts[4][0][0]
 assert.ok(input(g,0,[{lane:note.lane,t:note.t}],4000+note.t))
 assert.equal(g.players[0].score,100)
})
test('Three charts fit the audio and grade timing and combos',()=>{
 for(const chart of charts[0]){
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
 assert.equal(g.players[0].miss,charts[0][1].length-1)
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
