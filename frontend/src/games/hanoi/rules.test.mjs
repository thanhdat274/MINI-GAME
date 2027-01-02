import test from 'node:test'
import assert from 'node:assert/strict'
import {
  canMove,
  createGame,
  moveDisk,
  optimalMoves,
  solveHanoi,
  undoMove,
} from './rules.mjs'

test('optimalMoves tính đúng 2^n - 1', () => {
  assert.equal(optimalMoves(3), 7)
  assert.equal(optimalMoves(4), 15)
  assert.equal(optimalMoves(8), 255)
})

test('không cho phép đặt đĩa lớn lên đĩa nhỏ', () => {
  let g = createGame(3)
  g = moveDisk(g, 0, 2) // đĩa 1 sang cọc 2
  assert.equal(canMove(g, 0, 2), false) // đĩa 2 không đè được đĩa 1
  const same = moveDisk(g, 0, 2)
  assert.equal(same, g)
})

test('hoàn tác trả lại đúng trạng thái trước đó', () => {
  let g = createGame(3)
  g = moveDisk(g, 0, 2)
  g = moveDisk(g, 0, 1)
  g = undoMove(g)
  assert.equal(g.moves, 1)
  assert.deepEqual(g.pegs, [[3, 2], [], [1]])
})

test('solveHanoi giải chính xác và tối ưu cho 3 đến 8 đĩa', () => {
  for (let n = 3; n <= 8; n++) {
    const steps = solveHanoi(n)
    assert.equal(steps.length, optimalMoves(n))
    let g = createGame(n)
    for (const [from, to] of steps) {
      assert.equal(canMove(g, from, to), true)
      g = moveDisk(g, from, to)
    }
    assert.equal(g.status, 'won')
    assert.equal(g.pegs[2].length, n)
  }
})
