import test from 'node:test'
import assert from 'node:assert/strict'
import {
  P1, P2, EMPTY,
  createState, idx, rotateQuadrant, findFiveInARow,
  placeMarble, applyRotate, chooseAIMove,
} from './rules.mjs'

test('createState initializes empty 6x6 board in place phase', () => {
  const s = createState()
  assert.equal(s.board.length, 36)
  assert.ok(s.board.every(c => c === EMPTY))
  assert.equal(s.turn, P1)
  assert.equal(s.phase, 'place')
  assert.equal(s.winner, null)
})

test('rotateQuadrant rotates 3x3 clockwise and counter-clockwise', () => {
  const s = createState()
  s.board[idx(0, 0)] = P1
  s.board[idx(0, 1)] = P2
  const cw = rotateQuadrant(s.board, 0, 1)
  assert.equal(cw[idx(0, 2)], P1)
  assert.equal(cw[idx(1, 2)], P2)
  assert.equal(cw[idx(0, 0)], EMPTY)

  const back = rotateQuadrant(cw, 0, -1)
  assert.deepEqual(back, s.board)
})

test('turn flow: place -> rotate -> switch player', () => {
  let s = createState()
  s = placeMarble(s, idx(1, 1))
  assert.equal(s.phase, 'rotate')
  assert.equal(s.board[idx(1, 1)], P1)
  assert.equal(s.turn, P1)

  s = applyRotate(s, 0, 1)
  assert.equal(s.phase, 'place')
  assert.equal(s.turn, P2)
})

test('detects 5 in a row horizontal, vertical, and diagonal', () => {
  const s = createState()
  for (let i = 0; i < 5; i++) s.board[idx(2, i)] = P1
  assert.equal(findFiveInARow(s.board, P1).length, 5)

  const s2 = createState()
  for (let i = 0; i < 5; i++) s2.board[idx(i, i + 1)] = P2
  assert.equal(findFiveInARow(s2.board, P2).length, 5)
})

test('winning via rotation ends game immediately', () => {
  let s = createState()
  // 3 viên P1 ở hàng 0 trong góc 0: (0,0), (0,1), (0,2), và 1 viên ở (0,5) trong góc 1
  s.board[idx(0, 0)] = P1
  s.board[idx(0, 1)] = P1
  s.board[idx(0, 2)] = P1
  s.board[idx(0, 5)] = P1
  // Đặt viên thứ 5 ở (1, 5) trong góc 1, sau đó xoay ngược chiều góc 1 -> (0,5)->(0,3) và (1,5)->(0,4)
  s = placeMarble(s, idx(1, 5))
  assert.equal(s.phase, 'rotate')
  s = applyRotate(s, 1, -1)
  assert.equal(s.phase, 'done')
  assert.equal(s.winner, P1)
  assert.equal(s.winLine.length, 5)
})

test('chooseAIMove finds winning move on hard level', () => {
  const s = createState()
  s.turn = P2
  for (let c = 0; c < 4; c++) s.board[idx(3, c)] = P2
  const move = chooseAIMove(s, 'hard', () => 0.5)
  assert.ok(move)
  const afterPlace = placeMarble(s, move.cell)
  const final = afterPlace.phase === 'rotate' ? applyRotate(afterPlace, move.quadrant, move.dir) : afterPlace
  assert.equal(final.winner, P2)
})
