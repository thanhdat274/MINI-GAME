import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SIZE,
  SHAPES,
  canPlace,
  canPlaceAny,
  createEmptyBoard,
  createGame,
  placePiece,
} from './rules.mjs'

function makeRng(seed = 7) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

test('createGame initializes empty 8x8 board and 3 tray pieces', () => {
  const g = createGame('classic', makeRng(1))
  assert.equal(g.board.length, SIZE)
  assert.equal(g.board[0].length, SIZE)
  assert.equal(g.tray.length, 3)
  assert.equal(g.status, 'playing')
  assert.equal(canPlaceAny(g.board, g.tray), true)
})

test('canPlace validates bounds and occupied cells', () => {
  const board = createEmptyBoard()
  const sq = SHAPES.find(s => s.id === '2x2')
  assert.equal(canPlace(board, sq, 0, 0), true)
  assert.equal(canPlace(board, sq, 7, 7), false)
  board[1][1] = 2
  assert.equal(canPlace(board, sq, 0, 0), false)
})

test('placePiece clears full row and full column simultaneously and awards combo points', () => {
  const board = createEmptyBoard()
  // Fill row 0 except col 0, and fill col 0 except row 0
  for (let c = 1; c < SIZE; c++) board[0][c] = 1
  for (let r = 1; r < SIZE; r++) board[r][0] = 2
  const dot = { ...SHAPES.find(s => s.id === '1x1'), uid: 99 }
  const state = {
    ...createGame('classic', makeRng(2)),
    board,
    tray: [dot, dot, dot],
  }
  const next = placePiece(state, 0, 0, 0, makeRng(3))
  assert.equal(next.event, 'clear')
  assert.equal(next.linesCleared, 2)
  assert.equal(next.combo, 1)
  assert.equal(next.score, 1 + 2 * 10 * 2 * 1)
  // Entire board should now be empty
  assert.equal(next.board.every(row => row.every(v => v === null)), true)
})

test('tray refills with 3 new pieces after all 3 are placed', () => {
  const dot = { ...SHAPES.find(s => s.id === '1x1'), uid: 1 }
  let state = {
    ...createGame('classic', makeRng(4)),
    tray: [dot, { ...dot, uid: 2 }, { ...dot, uid: 3 }],
  }
  state = placePiece(state, 0, 0, 0, makeRng(5))
  state = placePiece(state, 1, 0, 1, makeRng(6))
  state = placePiece(state, 2, 0, 2, makeRng(7))
  assert.equal(state.tray.filter(Boolean).length, 3)
})

test('game ends when no remaining tray piece can be placed', () => {
  // Checkerboard-like board: no row or column is full, and no 3x3 fits
  const board = Array.from({ length: SIZE }, (_, r) =>
    Array.from({ length: SIZE }, (_, c) => ((r + c) % 2 === 0 ? 1 : null))
  )
  board[0][1] = null
  const dot = { ...SHAPES.find(s => s.id === '1x1'), uid: 10 }
  const big = { ...SHAPES.find(s => s.id === '3x3'), uid: 11 }
  const state = {
    ...createGame('hard', makeRng(8)),
    board,
    tray: [dot, big, null],
  }
  const next = placePiece(state, 0, 0, 1, makeRng(9))
  assert.equal(next.status, 'lost')
  assert.equal(next.event, 'lost')
})

test('gems mode spawns gems, collects them on line clear, and levels up with bonus', () => {
  const g = createGame('gems', makeRng(11))
  assert.equal(g.mode, 'gems')
  assert.equal(g.level, 1)
  assert.equal(g.gemsTarget, 6)
  let gemCount = 0
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (g.gems[r][c]) gemCount++
    }
  }
  assert.equal(gemCount, 6)

  // Prepare a board where clearing row 0 collects the last needed gem
  const board = createEmptyBoard()
  const gems = Array.from({ length: SIZE }, () => Array(SIZE).fill(false))
  for (let c = 1; c < SIZE; c++) board[0][c] = 1
  gems[0][3] = true
  const dot = { ...SHAPES.find(s => s.id === '1x1'), uid: 55 }
  const almostDone = {
    ...g,
    board,
    gems,
    gemsCollected: 5,
    gemsTarget: 6,
    score: 100,
    tray: [dot, dot, dot],
  }
  const leveled = placePiece(almostDone, 0, 0, 0, makeRng(12))
  assert.equal(leveled.event, 'levelup')
  assert.equal(leveled.level, 2)
  assert.equal(leveled.gemsCollected, 0)
  assert.equal(leveled.gemsTarget, 8)
  assert.ok(leveled.score > 100 + 150)
})

test('comboBanner returns Tuyệt vời!, Siêu đỉnh!, Hủy diệt! for >= 2 lines', () => {
  const board = createEmptyBoard()
  for (let c = 1; c < SIZE; c++) board[0][c] = 1
  for (let r = 1; r < SIZE; r++) board[r][0] = 2
  const dot = { ...SHAPES.find(s => s.id === '1x1'), uid: 77 }
  const state = {
    ...createGame('classic', makeRng(2)),
    board,
    tray: [dot, dot, dot],
  }
  const next = placePiece(state, 0, 0, 0, makeRng(3))
  assert.equal(next.lastLinesCleared, 2)
  assert.equal(next.comboBanner, 'Tuyệt vời!')
})
