import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BOARD_CELLS,
  HOME_ZONES,
  bestMove,
  countInTarget,
  createGame,
  getValidMoves,
  makeMove,
} from './rules.mjs'

test('bàn ngôi sao 6 cánh có đúng 121 ô và mỗi đỉnh có 10 quân', () => {
  assert.equal(BOARD_CELLS.length, 121)
  for (let tip = 0; tip < 6; tip++) {
    assert.equal(HOME_ZONES[tip].length, 10)
  }

  const g2 = createGame(2)
  const p1Count = Object.values(g2.board).filter(v => v === 1).length
  const p2Count = Object.values(g2.board).filter(v => v === 2).length
  assert.equal(p1Count, 10)
  assert.equal(p2Count, 10)

  const g3 = createGame(3)
  assert.equal(Object.values(g3.board).filter(v => v === 3).length, 10)
})

test('di chuyển 1 bước và nhảy liên tiếp qua nhiều quân', () => {
  const g = createGame(2)
  // Xóa hết quân để dựng tình huống nhảy chuỗi
  for (const k of Object.keys(g.board)) g.board[k] = 0
  g.board['0,4'] = 1 // quân đang xét
  g.board['0,3'] = 2 // quân để nhảy qua -> đáp 0,2
  g.board['0,1'] = 2 // quân thứ 2 để nhảy tiếp -> đáp 0,0

  const moves = getValidMoves(g, '0,4')
  assert.equal(moves.includes('1,3'), true) // 1 bước kề
  assert.equal(moves.includes('0,2'), true) // nhảy 1 lần
  assert.equal(moves.includes('0,0'), true) // nhảy liên tiếp 2 lần

  const next = makeMove(g, '0,4', '0,0')
  assert.ok(next)
  assert.equal(next.board['0,4'], 0)
  assert.equal(next.board['0,0'], 1)
  assert.equal(next.turnIndex, 1)
})

test('thắng khi đưa đủ 10 quân sang đỉnh đối diện', () => {
  const g = createGame(2)
  for (const k of Object.keys(g.board)) g.board[k] = 0
  const target = HOME_ZONES[3] // đỉnh Bắc của P1
  // Đặt 9 quân P1 vào đỉnh đích, quân thứ 10 ở sát ngoài (0,-4) -> nhảy/bước vào (0,-5)?
  // Kiểm tra 1 ô trong target kề với ô ngoài: (1,-5) kề (1,-4)
  for (const k of target) g.board[k] = 1
  const missing = '1,-5'
  g.board[missing] = 0
  g.board['1,-4'] = 1
  assert.equal(countInTarget(g, g.players[0]), 9)

  const won = makeMove(g, '1,-4', missing)
  assert.ok(won)
  assert.equal(won.winner, 1)
})

test('AI trả về nước đi hợp lệ ở cả mức Dễ và Khó', () => {
  const g = createGame(2)
  const mEasy = bestMove(g, 'easy', () => 0.1)
  const mHard = bestMove(g, 'hard', () => 0.1)
  assert.ok(mEasy && makeMove(g, mEasy.from, mEasy.to))
  assert.ok(mHard && makeMove(g, mHard.from, mHard.to))
})
