import test from 'node:test'
import assert from 'node:assert/strict'
import {
  P1,
  P2,
  createInitialState,
  getLegalMoves,
  applyMove,
  chooseBotMove,
  getBoxEdgeCount,
} from './rules.mjs'

test('createInitialState initializes 4x4 and 5x5 boards correctly', () => {
  const s4 = createInitialState(4)
  assert.equal(s4.size, 4)
  assert.equal(s4.h.length, 20)
  assert.equal(s4.v.length, 20)
  assert.equal(s4.boxes.length, 16)
  assert.equal(getLegalMoves(s4).length, 40)

  const s5 = createInitialState(5)
  assert.equal(s5.size, 5)
  assert.equal(s5.boxes.length, 25)
  assert.equal(getLegalMoves(s5).length, 60)
})

test('applyMove switches turn when no box is completed and keeps turn on box completion', () => {
  let s = createInitialState(4)
  s = applyMove(s, { dir: 'h', r: 0, c: 0 })
  assert.equal(s.turn, P2)
  assert.equal(s.scores[P1], 0)

  s = applyMove(s, { dir: 'h', r: 1, c: 0 })
  assert.equal(s.turn, P1)

  s = applyMove(s, { dir: 'v', r: 0, c: 0 })
  assert.equal(s.turn, P2)
  assert.equal(getBoxEdgeCount(s, 0, 0), 3)

  // P2 completes box (0,0) and keeps turn
  s = applyMove(s, { dir: 'v', r: 0, c: 1 })
  assert.equal(s.turn, P2)
  assert.equal(s.scores[P2], 1)
  assert.equal(s.boxes[0], P2)
  assert.deepEqual(s.lastBoxes, [0])

  // Duplicate move is rejected
  assert.equal(applyMove(s, { dir: 'v', r: 0, c: 1 }), null)
})

test('single edge can claim two adjacent boxes at once', () => {
  let s = createInitialState(4)
  // Prepare 3 sides of box (0,0) and box (0,1) sharing v(0,1)
  const setup = [
    { dir: 'h', r: 0, c: 0 },
    { dir: 'h', r: 1, c: 0 },
    { dir: 'v', r: 0, c: 0 },
    { dir: 'h', r: 0, c: 1 },
    { dir: 'h', r: 1, c: 1 },
    { dir: 'v', r: 0, c: 2 },
  ]
  for (const m of setup) s = applyMove(s, m)
  const mover = s.turn
  s = applyMove(s, { dir: 'v', r: 0, c: 1 })
  assert.equal(s.lastBoxes.length, 2)
  assert.equal(s.scores[mover], 2)
  assert.equal(s.turn, mover)
})

test('hard AI completes available box and avoids creating 3-edge box when safe moves exist', () => {
  let s = createInitialState(4)
  s = applyMove(s, { dir: 'h', r: 0, c: 0 })
  s = applyMove(s, { dir: 'h', r: 1, c: 0 })
  // Box (0,0) now has 2 edges. Hard AI should NOT play v(0,0) or v(0,1) since safe moves exist.
  const move = chooseBotMove(s, 'kho')
  assert.ok(move)
  const next = applyMove(s, move)
  assert.notEqual(getBoxEdgeCount(next, 0, 0), 3)

  // Now add 3rd edge to box (0,0)
  s = applyMove(s, { dir: 'v', r: 0, c: 0 })
  const take = chooseBotMove(s, 'kho')
  assert.deepEqual(take, { dir: 'v', r: 0, c: 1 })
})
