import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ALL_LINES,
  BOARD_CELLS,
  RADIUS,
  canPlace,
  createEmptyGrid,
  createGame,
  hasAnyValidMove,
  keyOf,
  placePiece,
} from './rules.mjs'

test('bàn lục giác bán kính 4 có đúng 61 ô và 27 hàng theo 3 trục', () => {
  assert.equal(RADIUS, 4)
  assert.equal(BOARD_CELLS.length, 61)
  assert.equal(ALL_LINES.length, 27)
})

test('đặt mảnh hợp lệ và từ chối đặt chồng hoặc ra ngoài bàn', () => {
  const state = createGame('classic', () => 0) // mảnh 1 ô
  const piece = { id: 1, cells: [[0, 0], [1, 0]], color: '#f59e0b' }
  assert.equal(canPlace(state.grid, piece, 0, 0), true)
  assert.equal(canPlace(state.grid, piece, 4, 0), false) // (5,0) ngoài bàn

  const next = placePiece({ ...state, tray: [piece, null, null] }, 0, 0, 0, () => 0)
  assert.equal(next.grid[keyOf(0, 0)], '#f59e0b')
  assert.equal(next.grid[keyOf(1, 0)], '#f59e0b')
  assert.equal(canPlace(next.grid, piece, 0, 0), false)
})

test('phủ kín 1 hàng ngang tự động xóa hàng và cộng điểm combo', () => {
  const grid = createEmptyGrid()
  // Hàng r = -4 gồm q = 0, 1, 2, 3, 4 (5 ô). Điền sẵn 4 ô.
  for (let q = 0; q <= 3; q++) grid[keyOf(q, -4)] = '#3b82f6'
  const piece = { id: 99, cells: [[0, 0]], color: '#10b981' }
  const state = {
    mode: 'classic',
    grid,
    tray: [piece, piece, piece],
    score: 0,
    combo: 0,
    linesCleared: 0,
    moves: 0,
    status: 'playing',
    lastCleared: [],
    lastEvent: null,
  }
  const next = placePiece(state, 0, 4, -4, () => 0)
  assert.equal(next.linesCleared, 1)
  assert.equal(next.combo, 1)
  assert.equal(next.score, 110) // 10 (đặt 1 ô) + 100 (xóa 1 hàng)
  for (let q = 0; q <= 4; q++) {
    assert.equal(next.grid[keyOf(q, -4)], null)
  }
})

test('phát hiện game over khi không còn nước đi hợp lệ', () => {
  const grid = createEmptyGrid()
  for (const c of BOARD_CELLS) grid[c.key] = '#ef4444'
  // Chừa đúng 1 ô trống nhưng mảnh cần 2 ô
  grid[keyOf(0, 0)] = null
  const bigPiece = { id: 1, cells: [[0, 0], [1, 0]], color: '#f59e0b' }
  assert.equal(hasAnyValidMove(grid, [bigPiece, null, null]), false)
})
