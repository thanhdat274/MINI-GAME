import test from 'node:test'
import assert from 'node:assert/strict'
import {
  P1,
  P2,
  createInitialState,
  pieceAttrs,
  checkQuarto,
  givePiece,
  placePiece,
  chooseBotPlace,
  chooseBotGive,
} from './rules.mjs'

test('createInitialState has 16 available pieces and empty board', () => {
  const s = createInitialState()
  assert.equal(s.board.length, 16)
  assert.equal(s.available.length, 16)
  assert.equal(s.phase, 'give')
  assert.equal(s.turn, P1)
})

test('givePiece and placePiece alternate turns properly', () => {
  let s = createInitialState()
  s = givePiece(s, 5)
  assert.equal(s.turn, P2)
  assert.equal(s.phase, 'place')
  assert.equal(s.pendingPiece, 5)
  assert.equal(s.available.length, 15)

  s = placePiece(s, 0)
  assert.equal(s.turn, P2)
  assert.equal(s.phase, 'give')
  assert.equal(s.board[0], 5)
  assert.equal(s.pendingPiece, null)
})

test('checkQuarto detects shared 1-bit and 0-bit attributes on row, col, diagonal', () => {
  const b = Array(16).fill(null)
  // Pieces 0, 2, 4, 6 all have tall=0 (bit 0 is 0)
  b[0] = 0
  b[1] = 2
  b[2] = 4
  b[3] = 6
  const res = checkQuarto(b)
  assert.ok(res)
  assert.deepEqual(res.line, [0, 1, 2, 3])
  assert.equal(pieceAttrs(0).tall, false)

  // Diagonal with hollow=1 (bit 3 = 8)
  const b2 = Array(16).fill(null)
  b2[0] = 8
  b2[5] = 9
  b2[10] = 10
  b2[15] = 15
  const res2 = checkQuarto(b2)
  assert.ok(res2)
  assert.deepEqual(res2.line, [0, 5, 10, 15])
})

test('hard AI takes immediate winning placement and avoids giving winning piece', () => {
  let s = createInitialState()
  // Put 3 tall pieces (1, 3, 5) on top row
  s.board[0] = 1
  s.board[1] = 3
  s.board[2] = 5
  s.available = s.available.filter(p => ![1, 3, 5, 7].includes(p))
  s.pendingPiece = 7 // also tall
  s.phase = 'place'
  s.turn = P2

  const cell = chooseBotPlace(s, 'kho')
  assert.equal(cell, 3)

  // Now test chooseBotGive: board has 1, 3, 5 on top row (all tall, all solid).
  // Piece 8 is short (0), light (0), square (0), hollow (1) -> shares NO attribute with 1(0001), 3(0011), 5(0101)?
  // Wait: 1, 3, 5 all have bit 3 = 0 (solid) and bit 0 = 1 (tall).
  // Piece 8 (1000) has bit 0 = 0 and bit 3 = 1, so it does NOT complete Quarto on [0,1,2,3]!
  // Piece 7 (0111) has bit 0 = 1 (tall), so it WOULD complete Quarto.
  const sGive = {
    ...createInitialState(),
    board: [1, 3, 5, null, ...Array(12).fill(null)],
    available: [7, 8],
    phase: 'give',
    turn: P2,
  }
  const given = chooseBotGive(sGive, 'kho')
  assert.equal(given, 8)
})
