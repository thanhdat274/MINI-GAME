import test from 'node:test'
import assert from 'node:assert/strict'
import { land, nextShot } from './replay.mjs'
import { report } from './rules.mjs'

const ships = [0,20,40,60,80].map(at=>({at,down:false}))
const room = (own,foe,extra={}) => ({code:'1',round:'r',phase:'battle',rules:{size:10},mine:true,last:null,
  own:report({ships,shots:own},10),foe:report({ships,shots:foe},10),...extra})

test('shots replay one at a time with combo and sinking',()=>{
  let shown = room([],[99])
  const next = room([],[99,80,81],{mine:false,last:{own:false,cell:81}})
  const kinds = []
  for (let shot;(shot=nextShot(shown,next));) {
    const result = land(shown,next,shot)
    kinds.push([result.impact.cell,result.impact.kind,result.impact.combo,result.impact.ships[0]?.index ?? null])
    shown = result.room
    assert.equal(shown.mine,true)
  }
  assert.deepEqual(kinds,[[80,'hit',1,null],[81,'sunk',2,4]])
  assert.deepEqual(shown.foe,next.foe)
})

test('the side of the latest shot is replayed last',()=>{
  assert.equal(nextShot(room([],[]),room([5],[7],{last:{own:true,cell:5}})).own,false)
  assert.equal(nextShot(room([],[]),room([5],[7],{last:{own:false,cell:7}})).own,true)
})

test('a miss resets the combo; other rounds and phases are not replayed',()=>{
  assert.deepEqual(land(room([],[0]),room([],[0,99]),{own:false,cell:99}).impact,{own:false,cell:99,combo:0,kind:'miss',found:[],struck:[],ships:[]})
  assert.equal(nextShot(room([],[]),room([],[1],{round:'other'})),null)
  assert.equal(nextShot(room([],[],{phase:'done'}),room([],[1])),null)
  assert.equal(nextShot(null,room([],[1])),null)
  assert.equal(nextShot(room([],[1]),room([],[1],{phase:'done'})),null)
})

test('a bomb lands as one strike and a shield block is replayed before later shots',()=>{
  const start = {bombs:[],blocks:[]}
  let shown = room([],[]), next = room([],[79,70,90,80,81,99],{last:{own:false,cell:99}})
  Object.assign(shown.foe,start)
  Object.assign(next.foe,{bombs:[{at:0,cell:80,count:5}],blocks:[{at:5,cell:40}]})
  const seen = []
  for (let shot;(shot=nextShot(shown,next));) {
    const result = land(shown,next,shot)
    seen.push([result.impact.cell,result.impact.kind,result.impact.struck.length])
    shown = result.room
  }
  assert.deepEqual(seen,[[80,'sunk',2],[40,'shield',0],[99,'miss',0]])
})
