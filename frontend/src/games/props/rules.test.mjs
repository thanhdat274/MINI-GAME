import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,hide,limit,input,snapshot} from './rules.mjs'

test('Both sides always present, unique props and masked hunter view',()=>{
 for(let n=2;n<=12;n++)for(const mode of [0,1]){
  const g=start(n,mode,0,[],0)
  const hunter=g.players.find(p=>!p.team)
  assert.equal(g.players[0].team,mode)
  assert.deepEqual(snapshot(g,hunter.i).objects,[])
  advance(g,hide*50)
  const view=snapshot(g,hunter.i)
  assert.equal(view.players.find(p=>p.team).x,undefined)
  assert.equal(view.objects.length,38+g.players.filter(p=>p.team).length)
  assert.equal(new Set(view.objects.map(o=>o.x+11*o.y)).size,view.objects.length)
 }
})
test('Scan misses diagonals, respects cooldown, captures adjacent hider',()=>{
 const g=start(2,0,0,[],0)
 Object.assign(g.players[1],{x:6,y:5})
 advance(g,hide*50)
 const scan=()=>{input(g,0,16);input(g,0,0);advance(g,g.at+50)}
 scan()
 assert.equal(g.players[0].scan.hits,0)
 g.players[1].y=4
 scan()
 assert.equal(g.phase,'play')
 advance(g,g.at+4000)
 scan()
 assert.equal(g.winner,0)
})
test('Disguise, timeout, hints and invalid keys',()=>{
 const g=start(2,1,1,[],0),form=g.players[0].form
 assert.equal(input(g,0,32),false)
 input(g,0,16)
 advance(g,32000)
 assert.equal(g.players[0].form,(form+1)%5)
 assert.ok(g.hint)
 advance(g,limit*50)
 assert.equal(g.winner,1)
})
test('Bots complete a full round after serialization',()=>{
 const g=start(12,1,2,Array.from({length:12},(_,i)=>i),0)
 advance(g,18000)
 const copy=JSON.parse(JSON.stringify(g))
 advance(copy,limit*50)
 assert.equal(copy.phase,'end')
 assert.ok(copy.players.some(p=>p.scan))
})
