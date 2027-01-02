import test from 'node:test'
import assert from 'node:assert/strict'
import {
  EMPTY,
  RED,
  RED_KING,
  BLACK,
  BLACK_KING,
  idxOf,
  createInitialState,
  countPieces,
  getLegalMoves,
  applyMove,
  chooseBotMove,
} from './rules.mjs'

test('bàn khởi tạo có 12 quân đỏ và 12 quân đen', () => {
  const state = createInitialState()
  const counts = countPieces(state.board)
  assert.equal(counts.red, 12)
  assert.equal(counts.black, 12)
  assert.equal(state.turn, RED)
  assert.equal(getLegalMoves(state).length, 7)
})

test('bắt buộc ăn khi có nước ăn', () => {
  const board = new Array(64).fill(EMPTY)
  board[idxOf(5, 2)] = RED
  board[idxOf(4, 3)] = BLACK
  board[idxOf(6, 1)] = RED
  const state = { board, turn: RED, chainFrom: -1, done: false, winner: null, lastMove: null, moveCount: 0 }
  const moves = getLegalMoves(state)
  assert.equal(moves.length, 1)
  assert.equal(moves[0].from, idxOf(5, 2))
  assert.equal(moves[0].to, idxOf(3, 4))
  assert.equal(moves[0].captured, idxOf(4, 3))
})

test('hỗ trợ ăn liên hoàn nhiều quân trong 1 lượt', () => {
  const board = new Array(64).fill(EMPTY)
  board[idxOf(6, 1)] = RED
  board[idxOf(5, 2)] = BLACK
  board[idxOf(3, 4)] = BLACK
  board[idxOf(0, 7)] = BLACK
  const state = { board, turn: RED, chainFrom: -1, done: false, winner: null, lastMove: null, moveCount: 0 }

  const s1 = applyMove(state, idxOf(6, 1), idxOf(4, 3))
  assert.ok(s1)
  assert.equal(s1.turn, RED)
  assert.equal(s1.chainFrom, idxOf(4, 3))
  assert.equal(s1.board[idxOf(5, 2)], EMPTY)

  const moves2 = getLegalMoves(s1)
  assert.equal(moves2.length, 1)
  assert.equal(moves2[0].to, idxOf(2, 5))

  const s2 = applyMove(s1, idxOf(4, 3), idxOf(2, 5))
  assert.ok(s2)
  assert.equal(s2.turn, BLACK)
  assert.equal(s2.chainFrom, -1)
  assert.equal(s2.board[idxOf(3, 4)], EMPTY)
})

test('chạm hàng cuối phong Vua và Vua đi được cả lùi', () => {
  const board = new Array(64).fill(EMPTY)
  board[idxOf(1, 2)] = RED
  board[idxOf(0, 7)] = BLACK
  const state = { board, turn: RED, chainFrom: -1, done: false, winner: null, lastMove: null, moveCount: 0 }

  const s1 = applyMove(state, idxOf(1, 2), idxOf(0, 1))
  assert.equal(s1.board[idxOf(0, 1)], RED_KING)

  const s2 = applyMove(s1, idxOf(0, 7), idxOf(1, 6))
  const kingMoves = getLegalMoves(s2)
  assert.ok(kingMoves.some(m => m.from === idxOf(0, 1) && m.to === idxOf(1, 2)))
  assert.ok(kingMoves.some(m => m.from === idxOf(0, 1) && m.to === idxOf(1, 0)))
})

test('ăn hết quân đối thủ thì thắng', () => {
  const board = new Array(64).fill(EMPTY)
  board[idxOf(4, 3)] = RED
  board[idxOf(3, 4)] = BLACK
  const state = { board, turn: RED, chainFrom: -1, done: false, winner: null, lastMove: null, moveCount: 0 }

  const s1 = applyMove(state, idxOf(4, 3), idxOf(2, 5))
  assert.equal(s1.done, true)
  assert.equal(s1.winner, RED)
})

test('AI chọn được nước đi hợp lệ ở cả mức Dễ và Khó', () => {
  const state = createInitialState()
  const easyMove = chooseBotMove(state, 'de')
  const hardMove = chooseBotMove(state, 'kho')
  assert.ok(easyMove && applyMove(state, easyMove.from, easyMove.to))
  assert.ok(hardMove && applyMove(state, hardMove.from, hardMove.to))
})
