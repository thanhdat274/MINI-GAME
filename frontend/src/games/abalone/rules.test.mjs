import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ALL_CELLS, P1, P2, EMPTY, TARGET_CAPTURES, keyOf,
  createState, isValidSelection, simulateMove, applyMove, chooseAIMove,
} from './rules.mjs'

test('radius-3 hex board has exactly 37 cells and 9 marbles per side', () => {
  assert.equal(ALL_CELLS.length, 37)
  const s = createState()
  const p1 = Object.values(s.board).filter(v => v === P1).length
  const p2 = Object.values(s.board).filter(v => v === P2).length
  assert.equal(p1, 9)
  assert.equal(p2, 9)
})

test('isValidSelection validates 1-3 collinear contiguous marbles', () => {
  const s = createState()
  assert.equal(isValidSelection(s.board, [keyOf(0, 2)], P1), true)
  assert.equal(isValidSelection(s.board, [keyOf(0, 2), keyOf(-1, 2)], P1), true)
  assert.equal(isValidSelection(s.board, [keyOf(0, 2), keyOf(-1, 2), keyOf(-2, 2)], P1), true)
  // Không liên tiếp
  assert.equal(isValidSelection(s.board, [keyOf(1, 2), keyOf(-1, 2)], P1), false)
  // Sai màu
  assert.equal(isValidSelection(s.board, [keyOf(0, -2)], P1), false)
})

test('2 marbles can push 1 opponent marble off the board and score a capture', () => {
  const s = createState()
  for (const c of ALL_CELLS) s.board[c.key] = EMPTY
  // P1 ở (1, 0) và (2, 0), P2 ở (3, 0) sát mép phải, đẩy theo hướng 0 ([1, 0])
  s.board[keyOf(1, 0)] = P1
  s.board[keyOf(2, 0)] = P1
  s.board[keyOf(3, 0)] = P2

  const next = applyMove(s, [keyOf(1, 0), keyOf(2, 0)], 0)
  assert.equal(next.captured[P1], 1)
  assert.equal(next.board[keyOf(1, 0)], EMPTY)
  assert.equal(next.board[keyOf(2, 0)], P1)
  assert.equal(next.board[keyOf(3, 0)], P1)
  assert.equal(next.turn, P2)
})

test('1 marble cannot push 1 opponent marble', () => {
  const s = createState()
  for (const c of ALL_CELLS) s.board[c.key] = EMPTY
  s.board[keyOf(2, 0)] = P1
  s.board[keyOf(3, 0)] = P2
  assert.equal(simulateMove(s.board, [keyOf(2, 0)], 0, P1), null)
})

test('broadside move shifts 2 marbles sideways into empty cells', () => {
  const s = createState()
  // P1 ở (0, 2) và (-1, 2) đẩy lên hướng 2 ([0, -1]) sang (0, 1) và (-1, 1)
  const sim = simulateMove(s.board, [keyOf(0, 2), keyOf(-1, 2)], 2, P1)
  assert.ok(sim)
  assert.equal(sim.board[keyOf(0, 1)], P1)
  assert.equal(sim.board[keyOf(-1, 1)], P1)
  assert.equal(sim.board[keyOf(0, 2)], EMPTY)
})

test('reaching 4 captures wins the game and AI picks winning push', () => {
  const s = createState()
  for (const c of ALL_CELLS) s.board[c.key] = EMPTY
  s.turn = P2
  s.captured[P2] = TARGET_CAPTURES - 1
  s.board[keyOf(-1, 0)] = P2
  s.board[keyOf(-2, 0)] = P2
  s.board[keyOf(-3, 0)] = P1

  const move = chooseAIMove(s, 'hard', () => 0.5)
  assert.ok(move)
  const next = applyMove(s, move.keys, move.dirIndex)
  assert.equal(next.winner, P2)
})

test('standard board has 61 cells, 14 marbles per side and needs 6 captures', () => {
  const s = createState('standard')
  assert.equal(Object.keys(s.board).length, 61)
  for (const p of [P1, P2]) assert.equal(Object.values(s.board).filter(v => v === p).length, 14)
  // Ô ngoài mép bàn mini vẫn nằm trong bàn chuẩn: đẩy tới đó chưa tính là rơi.
  for (const key of Object.keys(s.board)) s.board[key] = EMPTY
  s.board[keyOf(1, 0)] = P1
  s.board[keyOf(2, 0)] = P1
  s.board[keyOf(3, 0)] = P2
  const inside = applyMove(s, [keyOf(1, 0), keyOf(2, 0)], 0)
  assert.equal(inside.captured[P1], 0)
  assert.equal(inside.board[keyOf(4, 0)], P2)
  assert.equal(inside.variant, 'standard')

  s.captured[P1] = 4
  s.board[keyOf(3, 0)] = EMPTY
  s.board[keyOf(3, 0)] = P1
  s.board[keyOf(4, 0)] = P2
  const fifth = applyMove(s, [keyOf(2, 0), keyOf(3, 0)], 0)
  assert.equal(fifth.captured[P1], 5)
  assert.equal(fifth.winner, null)
})

test('AI finds a legal move on the standard board', () => {
  const s = createState('standard')
  const move = chooseAIMove(s, 'hard', () => 0.5)
  assert.notEqual(applyMove(s, move.keys, move.dirIndex), s)
})
