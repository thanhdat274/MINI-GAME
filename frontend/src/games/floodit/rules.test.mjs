import test from 'node:test'
import assert from 'node:assert/strict'
import {
  COLORS,
  DIFFICULTIES,
  createGame,
  floodFill,
  getCoverage,
  getRegion,
  resetGame,
  undoMove,
} from './rules.mjs'

test('tạo bàn đúng kích thước và giới hạn lượt cho 3 độ khó', () => {
  for (const [id, cfg] of Object.entries(DIFFICULTIES)) {
    const g = createGame(id)
    assert.equal(g.size, cfg.size)
    assert.equal(g.maxMoves, cfg.maxMoves)
    assert.equal(g.board.length, cfg.size * cfg.size)
    assert.ok(g.board.every(c => c >= 0 && c < COLORS.length))
  }
})

test('floodFill loang đúng vùng liên thông và phát hiện thắng', () => {
  const game = {
    difficulty: 'easy',
    size: 2,
    maxMoves: 5,
    initialBoard: [0, 1, 0, 2],
    board: [0, 1, 0, 2],
    moves: 0,
    history: [],
    status: 'playing',
  }

  // Chọn cùng màu hiện tại không tốn lượt
  const same = floodFill(game, 0)
  assert.equal(same.moves, 0)

  // Đổi sang màu 1 -> (0,0), (1,0), (0,1) cùng màu 1
  const s1 = floodFill(game, 1)
  assert.equal(s1.moves, 1)
  assert.equal(getRegion(s1.board, 2).size, 3)
  assert.equal(getCoverage(s1.board, 2).percent, 75)

  // Đổi sang màu 2 -> phủ kín 100% -> thắng
  const s2 = floodFill(s1, 2)
  assert.equal(s2.moves, 2)
  assert.equal(s2.status, 'won')
  assert.equal(getCoverage(s2.board, 2).percent, 100)
})

test('hết lượt mà chưa phủ kín sẽ thua, hoàn tác và làm lại hoạt động đúng', () => {
  const game = {
    difficulty: 'easy',
    size: 2,
    maxMoves: 1,
    initialBoard: [0, 1, 0, 2],
    board: [0, 1, 0, 2],
    moves: 0,
    history: [],
    status: 'playing',
  }
  const lost = floodFill(game, 1)
  assert.equal(lost.status, 'lost')

  const undone = undoMove(lost)
  assert.equal(undone.status, 'playing')
  assert.equal(undone.moves, 0)
  assert.deepEqual(undone.board, game.initialBoard)

  const afterReset = resetGame(lost)
  assert.equal(afterReset.moves, 0)
  assert.equal(afterReset.status, 'playing')
  assert.deepEqual(afterReset.board, game.initialBoard)
})
