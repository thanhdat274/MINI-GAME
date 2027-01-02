import test from 'node:test'
import assert from 'node:assert/strict'
import {
  GOAT,
  TIGER,
  applyMove,
  createGame,
  getLegalMoves,
  getNeighbors,
  pickAiMove,
} from './rules.mjs'

test('Khởi tạo bàn cờ hùm với 4 Hổ ở 4 góc và 20 Dê dự bị', () => {
  const g = createGame()
  assert.equal(g.board[0], TIGER)
  assert.equal(g.board[4], TIGER)
  assert.equal(g.board[20], TIGER)
  assert.equal(g.board[24], TIGER)
  assert.equal(g.goatsLeft, 20)
  assert.equal(g.goatsEaten, 0)
  assert.equal(g.turn, GOAT)
  // 21 empty cells for first goat placement
  assert.equal(getLegalMoves(g).length, 21)
})

test('Các điểm chẵn có đường chéo, điểm lẻ chỉ đi ngang dọc', () => {
  // Center (2,2) -> idx 12, (2+2)%2 === 0 -> 8 neighbors
  assert.equal(getNeighbors(12).length, 8)
  // (0,1) -> idx 1, (0+1)%2 === 1 -> 3 neighbors (0, 2, 6)
  assert.deepEqual(getNeighbors(1).sort((a, b) => a - b), [0, 2, 6])
})

test('Hổ ăn Dê bằng cách nhảy qua ô trống và thắng khi ăn đủ 5 con', () => {
  let g = createGame()
  // Goat places at (0,1) idx 1
  g = applyMove(g, { type: 'place', to: 1 })
  assert.equal(g.board[1], GOAT)
  assert.equal(g.goatsLeft, 19)
  assert.equal(g.turn, TIGER)

  // Tiger at 0 jumps over 1 to 2
  const tigerMoves = getLegalMoves(g)
  const jump = tigerMoves.find(m => m.type === 'jump' && m.from === 0 && m.mid === 1 && m.to === 2)
  assert.ok(jump)
  g = applyMove(g, jump)
  assert.equal(g.board[0], null)
  assert.equal(g.board[1], null)
  assert.equal(g.board[2], TIGER)
  assert.equal(g.goatsEaten, 1)

  // Force 4 eaten then 5th eat -> Tiger wins
  const nearWin = { ...g, turn: TIGER, goatsEaten: 4 }
  nearWin.board = Array(25).fill(null)
  nearWin.board[0] = TIGER
  nearWin.board[1] = GOAT
  const won = applyMove(nearWin, { type: 'jump', from: 0, mid: 1, to: 2 })
  assert.equal(won.goatsEaten, 5)
  assert.equal(won.winner, TIGER)
})

test('Dê thắng khi vây kín khiến tất cả Hổ không còn nước đi', () => {
  const board = Array(25).fill(GOAT)
  board[0] = TIGER
  board[4] = TIGER
  board[20] = TIGER
  board[24] = TIGER
  board[12] = null // one empty spot not reachable by corner tigers
  const state = {
    board,
    turn: GOAT,
    goatsLeft: 1,
    goatsEaten: 0,
    winner: null,
    lastMove: null,
    movesCount: 20,
  }
  const after = applyMove(state, { type: 'place', to: 12 })
  assert.equal(after.winner, GOAT)
})

test('AI chọn được nước đi hợp lệ ở cả mức Dễ và Khó', () => {
  const g = createGame()
  const mEasy = pickAiMove(g, 'easy', () => 0.3)
  assert.ok(mEasy && mEasy.type === 'place')
  const g2 = applyMove(g, { type: 'place', to: 1 })
  // Tiger hard AI should prefer jumping over goat at 1
  const mHard = pickAiMove(g2, 'hard', () => 0.5)
  assert.equal(mHard.type, 'jump')
  assert.equal(mHard.mid, 1)
})
