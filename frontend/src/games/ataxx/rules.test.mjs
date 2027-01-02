import test from 'node:test'
import assert from 'node:assert/strict'
import {
  EMPTY,
  RED,
  BLUE,
  WALL,
  idxOf,
  createInitialState,
  countPieces,
  getLegalMoves,
  applyMove,
  chooseBotMove,
} from './rules.mjs'

test('khởi tạo bàn 7×7 trống và có tường chắn', () => {
  const sEmpty = createInitialState('empty')
  const c1 = countPieces(sEmpty.board)
  assert.equal(c1.red, 2)
  assert.equal(c1.blue, 2)
  assert.equal(c1.empty, 45)

  const sWalls = createInitialState('walls')
  assert.equal(sWalls.board[idxOf(2, 2)], WALL)
  assert.equal(sWalls.board[idxOf(4, 4)], WALL)
  assert.equal(countPieces(sWalls.board).empty, 41)
})

test('nhân bản khoảng cách 1 giữ quân gốc, nhảy khoảng cách 2 xóa quân gốc', () => {
  const s0 = createInitialState('empty')
  const sClone = applyMove(s0, idxOf(0, 0), idxOf(0, 1))
  assert.ok(sClone)
  assert.equal(sClone.board[idxOf(0, 0)], RED)
  assert.equal(sClone.board[idxOf(0, 1)], RED)
  assert.equal(sClone.lastMove.type, 'clone')

  const sJump = applyMove(s0, idxOf(0, 0), idxOf(0, 2))
  assert.ok(sJump)
  assert.equal(sJump.board[idxOf(0, 0)], EMPTY)
  assert.equal(sJump.board[idxOf(0, 2)], RED)
  assert.equal(sJump.lastMove.type, 'jump')
})

test('lây nhiễm toàn bộ quân đối thủ ở 8 ô kề quanh đích', () => {
  const board = new Array(49).fill(EMPTY)
  board[idxOf(2, 2)] = RED
  board[idxOf(2, 4)] = BLUE
  board[idxOf(1, 3)] = BLUE
  board[idxOf(3, 3)] = BLUE
  board[idxOf(6, 6)] = BLUE
  const state = { map: 'empty', board, turn: RED, done: false, winner: null, lastMove: null, passed: false, moveCount: 0 }

  const next = applyMove(state, idxOf(2, 2), idxOf(2, 3))
  assert.ok(next)
  assert.equal(next.board[idxOf(2, 4)], RED)
  assert.equal(next.board[idxOf(1, 3)], RED)
  assert.equal(next.board[idxOf(3, 3)], RED)
  assert.equal(next.lastMove.infected.length, 3)
  assert.equal(next.board[idxOf(6, 6)], BLUE)
})

test('lây nhiễm hết quân đối thủ thì thắng ngay', () => {
  const board = new Array(49).fill(EMPTY)
  board[idxOf(2, 2)] = RED
  board[idxOf(2, 4)] = BLUE
  const state = { map: 'empty', board, turn: RED, done: false, winner: null, lastMove: null, passed: false, moveCount: 0 }

  const next = applyMove(state, idxOf(2, 2), idxOf(2, 3))
  assert.equal(next.done, true)
  assert.equal(next.winner, RED)
})

test('AI chọn được nước đi hợp lệ ở cả Dễ và Khó', () => {
  const state = createInitialState('walls')
  const easy = chooseBotMove(state, 'de')
  const hard = chooseBotMove(state, 'kho')
  assert.ok(easy && applyMove(state, easy.from, easy.to))
  assert.ok(hard && applyMove(state, hard.from, hard.to))
  assert.ok(getLegalMoves(state.board, RED).length > 0)
})
