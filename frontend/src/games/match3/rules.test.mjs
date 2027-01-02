import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SIZE,
  createBoard,
  createGame,
  findMatches,
  hasValidMoves,
  makeMove,
  tickTimer,
} from './rules.mjs'

function makeRng(seed = 42) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

function boardFromMatrix(mat) {
  let id = 1000
  return mat.map(row =>
    row.map(v => {
      if (typeof v === 'object') return { id: id++, ...v }
      return { id: id++, color: v, special: null }
    })
  )
}

test('createBoard produces 8x8 board with no initial matches and at least one valid move', () => {
  const rng = makeRng(1)
  const board = createBoard(6, rng)
  assert.equal(board.length, SIZE)
  assert.equal(board[0].length, SIZE)
  assert.equal(findMatches(board).length, 0)
  assert.equal(hasValidMoves(board), true)
})

test('makeMove rejects non-adjacent or non-matching swaps', () => {
  const rng = makeRng(2)
  const state = createGame('classic', 'normal', rng)
  const res1 = makeMove(state, 0, 0, 2, 2, rng)
  assert.equal(res1.event, 'invalid')

  // Build a deterministic board where (0,0)-(0,1) does not match
  const mat = Array.from({ length: SIZE }, (_, r) =>
    Array.from({ length: SIZE }, (_, c) => (r * 2 + c) % 6)
  )
  const s2 = { ...state, board: boardFromMatrix(mat) }
  const res2 = makeMove(s2, 0, 0, 0, 1, rng)
  assert.equal(res2.event, 'invalid')
  assert.equal(res2.score, 0)
})

test('makeMove clears 3-in-a-row and awards score', () => {
  const rng = makeRng(3)
  const mat = Array.from({ length: SIZE }, (_, r) =>
    Array.from({ length: SIZE }, (_, c) => (r * 3 + c) % 6)
  )
  // Setup row 7: [0, 0, 1, 0, ...] -> swap (7,2) and (7,3) makes 3 zeros at (7,0..2)
  mat[7][0] = 0
  mat[7][1] = 0
  mat[7][2] = 1
  mat[7][3] = 0
  const state = { ...createGame('classic', 'normal', rng), board: boardFromMatrix(mat) }
  const next = makeMove(state, 7, 2, 7, 3, rng)
  assert.notEqual(next.event, 'invalid')
  assert.ok(next.score >= 75)
  assert.ok(next.combo >= 1)
})

test('4-in-a-row creates row/col special gem and 5-in-a-row creates rainbow gem', () => {
  const rng = makeRng(4)
  // 4-in-a-row horizontal at row 7
  const mat4 = Array.from({ length: SIZE }, (_, r) =>
    Array.from({ length: SIZE }, (_, c) => (r * 2 + c + 1) % 5 + 1)
  )
  mat4[7][0] = 0
  mat4[7][1] = 0
  mat4[7][2] = 1
  mat4[7][3] = 0
  mat4[7][4] = 0
  mat4[6][2] = 0
  // Swap (6,2) and (7,2) -> row 7 has 5 zeros!
  const state5 = { ...createGame('classic', 'normal', rng), board: boardFromMatrix(mat4) }
  const next5 = makeMove(state5, 6, 2, 7, 2, rng)
  const hasRainbow = next5.board.some(row => row.some(cell => cell.special === 'rainbow'))
  assert.equal(hasRainbow, true)

  // 4-in-a-row: remove mat4[7][4]
  mat4[7][4] = 2
  const state4 = { ...createGame('classic', 'normal', rng), board: boardFromMatrix(mat4) }
  const next4 = makeMove(state4, 6, 2, 7, 2, rng)
  const hasRowSpecial = next4.board.some(row => row.some(cell => cell.special === 'row'))
  assert.equal(hasRowSpecial, true)
})

test('rainbow gem swap clears all gems of the swapped color', () => {
  const rng = makeRng(5)
  const mat = Array.from({ length: SIZE }, (_, r) =>
    Array.from({ length: SIZE }, (_, c) => (r * 2 + c) % 5 + 1)
  )
  mat[4][4] = { color: 0, special: 'rainbow' }
  mat[4][5] = { color: 2, special: null }
  const state = { ...createGame('classic', 'normal', rng), board: boardFromMatrix(mat) }
  const next = makeMove(state, 4, 4, 4, 5, rng)
  assert.ok(next.score >= 200)
})

test('classic mode ends when timer reaches 0', () => {
  const state = createGame('classic', 'normal', makeRng(6))
  const mid = tickTimer(state, 30000)
  assert.equal(mid.status, 'playing')
  assert.equal(mid.timeLeft, 30000)
  const end = tickTimer(mid, 30000)
  assert.equal(end.status, 'lost')
  assert.equal(end.timeLeft, 0)
})

test('endless mode decrements moves and restores moves on level up', () => {
  const rng = makeRng(7)
  const mat = Array.from({ length: SIZE }, (_, r) =>
    Array.from({ length: SIZE }, (_, c) => (r * 3 + c) % 6)
  )
  mat[7][0] = 0
  mat[7][1] = 0
  mat[7][2] = 1
  mat[7][3] = 0
  const state = {
    ...createGame('endless', 'easy', rng),
    board: boardFromMatrix(mat),
    score: 780,
    movesLeft: 5,
  }
  const next = makeMove(state, 7, 2, 7, 3, rng)
  assert.equal(next.level, 2)
  assert.equal(next.event, 'levelup')
  assert.ok(next.movesLeft > 5)
})

test('mission mode melts ice on cleared cells and advances level when all ice is gone', () => {
  const rng = makeRng(8)
  const mat = Array.from({ length: SIZE }, (_, r) =>
    Array.from({ length: SIZE }, (_, c) => (r * 3 + c) % 6)
  )
  mat[7][0] = 0
  mat[7][1] = 0
  mat[7][2] = 1
  mat[7][3] = 0
  const ice = Array.from({ length: SIZE }, () => Array(SIZE).fill(0))
  ice[7][0] = 1
  ice[7][1] = 1
  ice[7][2] = 1

  const state = {
    ...createGame('mission', 'normal', rng),
    board: boardFromMatrix(mat),
    ice,
    iceLeft: 3,
    movesLeft: 10,
  }
  const next = makeMove(state, 7, 2, 7, 3, rng)
  assert.equal(next.level, 2)
  assert.equal(next.event, 'levelup')
  assert.ok(next.iceLeft > 0)
  assert.ok(next.score >= 375)
})

test('rainbow + row/col special combo detonates all gems of that color as line bombs', () => {
  const rng = makeRng(9)
  const mat = Array.from({ length: SIZE }, (_, r) =>
    Array.from({ length: SIZE }, (_, c) => (r * 2 + c) % 5 + 1)
  )
  mat[3][3] = { color: 0, special: 'rainbow' }
  mat[3][4] = { color: 2, special: 'row' }
  const state = { ...createGame('classic', 'normal', rng), board: boardFromMatrix(mat) }
  const next = makeMove(state, 3, 3, 3, 4, rng)
  assert.equal(next.event, 'supercombo')
  assert.ok(next.score >= 600)
})
