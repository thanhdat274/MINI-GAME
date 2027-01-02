import test from 'node:test'
import assert from 'node:assert/strict'
import { ATT, DEF, KING, createGame, move, targets, choose } from './rules.mjs'

const empty = (pieces, turn) => { const g = createGame(); g.board = Array(81).fill(''); for (const [i, p] of pieces) g.board[i] = p; g.turn = turn; return g }
test('thế ban đầu: 16 quân vây, 8 hộ vệ và vua', () => {
  const b = createGame().board
  assert.deepEqual([ATT, DEF, KING].map(p => b.filter(x => x === p).length), [16, 8, 1])
})
test('kẹp hai bên thì ăn quân', () => {
  const g = move(empty([[10, ATT], [11, DEF], [21, ATT], [76, KING]], ATT), 21, 12)
  assert.equal(g.board[11], '')
})
test('vua tới góc thì hộ vệ thắng, bị vây bốn phía thì phe vây thắng', () => {
  assert.equal(move(empty([[5, KING], [50, ATT]], DEF), 5, 8).winner, DEF)
  assert.equal(move(empty([[20, KING], [19, ATT], [21, ATT], [11, ATT], [38, ATT]], ATT), 38, 29).winner, ATT)
})
test('quân thường không đứng lên ngai, máy chọn được nước thắng', () => {
  assert.ok(!targets(empty([[36, ATT]], ATT).board, 36).includes(40))
  assert.deepEqual(choose(empty([[5, KING], [50, ATT]], DEF), 'hard', () => 0), [5, 8])
})
