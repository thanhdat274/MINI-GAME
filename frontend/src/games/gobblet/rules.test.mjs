import test from 'node:test'
import assert from 'node:assert/strict'
import {
  P1,
  P2,
  createInitialState,
  applyMove,
  topPiece,
  chooseBotMove,
} from './rules.mjs'

test('đặt quân từ khay và chụp đè quân nhỏ hơn', () => {
  let s = createInitialState()
  s = applyMove(s, { type: 'place', size: 1, to: 4 })
  assert.equal(s.reserve[P1][1], 1)
  assert.equal(topPiece(s.board, 4).player, P1)
  assert.equal(topPiece(s.board, 4).size, 1)

  // P2 chụp quân Vừa lên quân Nhỏ của P1 ở ô 4
  s = applyMove(s, { type: 'place', size: 2, to: 4 })
  assert.equal(s.board[4].length, 2)
  assert.equal(topPiece(s.board, 4).player, P2)
  assert.equal(topPiece(s.board, 4).size, 2)

  // P1 không thể chụp quân Nhỏ hoặc Vừa lên quân Vừa
  const unchanged = applyMove(s, { type: 'place', size: 2, to: 4 })
  assert.equal(unchanged, s)
})

test('tạo hàng 3 ngang/dọc/chéo thắng ngay', () => {
  let s = createInitialState()
  s = applyMove(s, { type: 'place', size: 2, to: 0 }) // P1
  s = applyMove(s, { type: 'place', size: 1, to: 3 }) // P2
  s = applyMove(s, { type: 'place', size: 2, to: 4 }) // P1
  s = applyMove(s, { type: 'place', size: 1, to: 5 }) // P2
  s = applyMove(s, { type: 'place', size: 3, to: 8 }) // P1 chéo 0-4-8

  assert.equal(s.done, true)
  assert.equal(s.winner, P1)
  assert.deepEqual(s.winLine, [0, 4, 8])
})

test('nhấc quân làm lộ hàng 3 của đối thủ thì đối thủ thắng', () => {
  let s = createInitialState()
  // P2 có quân ở 0, 1, 2 nhưng ô 1 bị P1 chụp đè
  s.board[0] = [{ player: P2, size: 1 }]
  s.board[1] = [{ player: P2, size: 1 }, { player: P1, size: 3 }]
  s.board[2] = [{ player: P2, size: 1 }]
  s.turn = P1

  s = applyMove(s, { type: 'move', from: 1, to: 4 })
  assert.equal(s.done, true)
  assert.equal(s.winner, P2)
  assert.equal(s.winReason, 'uncovered')
  assert.deepEqual(s.winLine, [0, 1, 2])
})

test('bot chọn nước thắng ngay khi có hàng 2', () => {
  let s = createInitialState()
  s.board[0] = [{ player: P2, size: 2 }]
  s.board[1] = [{ player: P2, size: 2 }]
  s.board[2] = [{ player: P1, size: 1 }]
  s.turn = P2

  const move = chooseBotMove(s, 'kho')
  assert.ok(move)
  const next = applyMove(s, move)
  assert.equal(next.done, true)
  assert.equal(next.winner, P2)
})
