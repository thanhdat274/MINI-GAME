import test from 'node:test'
import assert from 'node:assert/strict'
import {deck,sample,level,simulate} from './rules.mjs'

test('All 50 challenges require supports and have an affordable solution',()=>{
 for(let i=1;i<=50;i++){
  const l=level(i),r=simulate(l,sample(l))
  assert.ok(simulate(l,deck(l)).fail)
  assert.equal(r.fail,'')
  assert.ok(r.cost<=l.budget)
 }
})
test('Moving load, fracture and replay agree with server',()=>{
 for(const i of [1,10]){
  const l=level(i),e=sample(l,1),r=simulate(l,e,true)
  assert.equal(!!r.fail,i===10)
  assert.equal(r.fail,simulate(l,e).fail)
  assert.ok(r.frames.length>1)
  assert.ok(r.frames.every(f=>Object.values(f.p).flat().every(Number.isFinite)))
 }
})
test('Reject malformed designs, duplicate beams and missing deck',()=>{
 const l=level(1),e=sample(l)
 for(const d of [null,[],e.slice(1),[...e,e[0]],[...e,[0,99,2]],[...e,[1,2,4]]])assert.equal(simulate(l,d),null)
})
