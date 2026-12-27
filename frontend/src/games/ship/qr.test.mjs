import test from 'node:test'
import assert from 'node:assert/strict'
import {correction,qr} from './qr.mjs'

test('check bytes match the published HELLO WORLD example',()=>{
  assert.deepEqual(correction([32,91,11,120,209,114,220,77,67,64,236,17,236,17,236,17],10),[196,35,39,119,235,215,231,226,93,23])
})

test('codes grow with the text and refuse long text',()=>{
  assert.deepEqual([1,17,18,32,53,78,106].map(n=>qr('a'.repeat(n)).length),[21,21,25,25,29,33,37])
  assert.equal(qr('a'.repeat(107)),null)
  assert.ok(qr('https://example.com/#/ban-tau?phong=123456').every(row=>row.every(v=>typeof v==='boolean')))
})
