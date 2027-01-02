import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_JUMPERS,
  getJumperCount,
  getRopeSpeed,
  evaluateJumpClearance,
  calculateJumpPoints,
  createInitialState,
} from './rules.mjs'

test('getJumperCount adds a friend every 10 jumps up to 4', () => {
  assert.equal(getJumperCount(0), 1)
  assert.equal(getJumperCount(9), 1)
  assert.equal(getJumperCount(10), 2)
  assert.equal(getJumperCount(20), 3)
  assert.equal(getJumperCount(30), 4)
  assert.equal(getJumperCount(100), MAX_JUMPERS)
})

test('getRopeSpeed scales with jumps and turbo mode is faster', () => {
  const c0 = getRopeSpeed(0, 'classic')
  const c15 = getRopeSpeed(15, 'classic')
  const t0 = getRopeSpeed(0, 'turbo')
  assert.ok(c15 > c0)
  assert.ok(t0 > c0)
})

test('evaluateJumpClearance distinguishes perfect, good, and miss', () => {
  assert.deepEqual(evaluateJumpClearance(0.5), { cleared: true, grade: 'perfect' })
  assert.deepEqual(evaluateJumpClearance(0.25), { cleared: true, grade: 'good' })
  assert.deepEqual(evaluateJumpClearance(0), { cleared: false, grade: 'miss' })
  assert.deepEqual(evaluateJumpClearance(0.95), { cleared: false, grade: 'miss' })
})

test('calculateJumpPoints rewards perfect, combo, team size, and turbo', () => {
  const pGood = calculateJumpPoints({ grade: 'good', combo: 1, jumpers: 1, mode: 'classic' })
  const pPerfect = calculateJumpPoints({ grade: 'perfect', combo: 5, jumpers: 3, mode: 'classic' })
  const pTurbo = calculateJumpPoints({ grade: 'perfect', combo: 5, jumpers: 3, mode: 'turbo' })
  assert.ok(pPerfect > pGood)
  assert.ok(pTurbo > pPerfect)
  assert.equal(calculateJumpPoints({ grade: 'miss', combo: 5, jumpers: 2, mode: 'classic' }), 0)
})

test('createInitialState sets lives by mode', () => {
  assert.equal(createInitialState('classic').lives, 3)
  assert.equal(createInitialState('turbo').lives, 1)
})
