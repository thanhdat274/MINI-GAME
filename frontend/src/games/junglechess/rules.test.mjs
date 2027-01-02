import test from 'node:test'
import assert from 'node:assert/strict'
import {
  RED,
  BLUE,
  ROWS,
  COLS,
  BLUE_DEN,
  RED_DEN,
  idxOf,
  createInitialState,
  getValidDestinations,
  applyMove,
  canCapture,
  chooseBotMove,
  suggestBestMove,
  undoHistory,
  countPieces,
} from './rules.mjs'

test('bàn cờ khởi tạo đủ 16 quân, mỗi bên 8 thú', () => {
  const state = createInitialState()
  assert.equal(state.board.length, ROWS * COLS)
  const counts = countPieces(state.board)
  assert.equal(counts[RED], 8)
  assert.equal(counts[BLUE], 8)
  assert.equal(state.turn, RED)
  assert.equal(state.done, false)
})

test('Chuột ăn được Voi nhưng Voi không ăn được Chuột', () => {
  const rat = { side: RED, rank: 1 }
  const elephant = { side: BLUE, rank: 8 }
  assert.equal(canCapture(rat, idxOf(2, 0), elephant, idxOf(2, 1)), true)
  assert.equal(canCapture(elephant, idxOf(2, 1), rat, idxOf(2, 0)), false)
})

test('Chuột bơi được xuống sông nhưng không ăn Voi từ dưới sông lên bờ', () => {
  const state = createInitialState()
  state.board.fill(null)
  state.board[idxOf(3, 1)] = { side: RED, rank: 1 } // Chuột Đỏ dưới sông
  state.board[idxOf(3, 0)] = { side: BLUE, rank: 8 } // Voi Xanh trên bờ
  state.board[idxOf(3, 2)] = { side: BLUE, rank: 1 } // Chuột Xanh dưới sông

  const dests = getValidDestinations(state.board, idxOf(3, 1))
  assert.equal(dests.includes(idxOf(3, 0)), false)
  assert.equal(dests.includes(idxOf(3, 2)), true)
})

test('Sư tử và Hổ nhảy qua sông khi không có Chuột chắn', () => {
  const state = createInitialState()
  state.board.fill(null)
  state.board[idxOf(3, 0)] = { side: RED, rank: 7 } // Sư tử cạnh sông trái
  const destsClear = getValidDestinations(state.board, idxOf(3, 0))
  assert.equal(destsClear.includes(idxOf(3, 3)), true)

  // Đặt Chuột chắn giữa sông
  state.board[idxOf(3, 2)] = { side: BLUE, rank: 1 }
  const destsBlocked = getValidDestinations(state.board, idxOf(3, 0))
  assert.equal(destsBlocked.includes(idxOf(3, 3)), false)
})

test('Quân vào bẫy đối phương bị hạ sức mạnh về 0', () => {
  const state = createInitialState()
  state.board.fill(null)
  const blueElephant = { side: BLUE, rank: 8 }
  const redCat = { side: RED, rank: 2 }
  // Ô (7, 3) là bẫy của Đỏ -> Voi Xanh đứng đây bị hạ về 0
  assert.equal(canCapture(redCat, idxOf(7, 2), blueElephant, idxOf(7, 3)), true)
})

test('Không được vào hang của chính mình, vào hang đối phương thì thắng ngay', () => {
  const state = createInitialState()
  state.board.fill(null)
  state.board[idxOf(8, 2)] = { side: RED, rank: 3 }
  state.board[idxOf(0, 2)] = { side: RED, rank: 5 }
  state.board[idxOf(2, 6)] = { side: BLUE, rank: 4 }

  // Không thể vào hang Đỏ (8, 3)
  assert.equal(getValidDestinations(state.board, idxOf(8, 2)).includes(RED_DEN), false)
  // Vào hang Xanh (0, 3) -> thắng
  const next = applyMove(state, idxOf(0, 2), BLUE_DEN)
  assert.ok(next)
  assert.equal(next.done, true)
  assert.equal(next.winner, RED)
  assert.equal(next.reason, 'den')
})

test('AI chọn được nước đi hợp lệ ở cả mức Dễ và Khó', () => {
  const state = createInitialState(BLUE)
  const easyMove = chooseBotMove(state, 'de')
  const hardMove = chooseBotMove(state, 'kho')
  assert.ok(easyMove)
  assert.ok(hardMove)
  assert.ok(applyMove(state, easyMove.from, easyMove.to))
  assert.ok(applyMove(state, hardMove.from, hardMove.to))
})

test('suggestBestMove gợi ý nước đi hợp lệ và undoHistory lùi đúng số lượt', () => {
  const s0 = createInitialState(RED)
  const hint = suggestBestMove(s0)
  assert.ok(hint)
  const s1 = applyMove(s0, hint.from, hint.to)
  assert.ok(s1)

  const botMove = chooseBotMove(s1, 'de')
  const s2 = applyMove(s1, botMove.from, botMove.to)
  assert.ok(s2)

  // Chế độ 2 người: lùi 1 lượt
  const afterLocalUndo = undoHistory([s0, s1, s2], 'local')
  assert.equal(afterLocalUndo.length, 2)
  assert.equal(afterLocalUndo[afterLocalUndo.length - 1].turn, BLUE)

  // Chế độ Đấu máy: lùi cả lượt máy + người (2 lượt)
  const afterBotUndo = undoHistory([s0, s1, s2], 'bot')
  assert.equal(afterBotUndo.length, 1)
  assert.equal(afterBotUndo[0].turn, RED)
})
