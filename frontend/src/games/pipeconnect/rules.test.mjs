import test from 'node:test'
import assert from 'node:assert/strict'
import { N, E, S, W, rotateMask, classifyPipe, computeWaterFlow, createGame, rotateCell } from './rules.mjs'

function makeRng(seed = 42) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
}

test('rotateMask xoay đúng chiều kim đồng hồ', () => {
  assert.equal(rotateMask(N, 1), E)
  assert.equal(rotateMask(E, 1), S)
  assert.equal(rotateMask(S, 1), W)
  assert.equal(rotateMask(W, 1), N)
  assert.equal(rotateMask(N | E, 2), S | W)
  assert.equal(rotateMask(N | S, 1), E | W)
  assert.equal(rotateMask(N | E | S | W, 3), N | E | S | W)
})

test('classifyPipe phân loại đúng các đoạn ống', () => {
  assert.equal(classifyPipe(N), 'end')
  assert.equal(classifyPipe(N | S), 'straight')
  assert.equal(classifyPipe(E | W), 'straight')
  assert.equal(classifyPipe(N | E), 'corner')
  assert.equal(classifyPipe(N | E | S), 'tee')
  assert.equal(classifyPipe(N | E | S | W), 'cross')
})

test('createGame tạo bàn 5x5, 6x6, 7x7 luôn có lời giải 100% và chưa thắng sẵn', () => {
  for (const size of [5, 6, 7]) {
    for (let seed = 1; seed <= 5; seed++) {
      const game = createGame(size, makeRng(seed * 97 + size))
      assert.equal(game.size, size)
      assert.equal(game.status, 'playing')
      assert.equal(game.moves, 0)
      assert.equal(game.board[game.source.r][game.source.c].isSource, true)
      assert.equal(game.board[game.sink.r][game.sink.c].isSink, true)

      // Kiểm tra nếu đưa tất cả ô về solvedMask thì nước chảy tới đích
      const solvedBoard = game.board.map(row =>
        row.map(cell => ({ ...cell, mask: cell.solvedMask, rot: 0 }))
      )
      const flow = computeWaterFlow(solvedBoard, game.source, game.sink)
      assert.equal(flow.reachedSink, true)
    }
  }
})

test('rotateCell xoay ô thường, không xoay ô cố định, và thắng khi nối thông', () => {
  const game = createGame(5, makeRng(123))
  // Thử bấm nguồn -> không đổi
  const afterSource = rotateCell(game, game.source.r, game.source.c)
  assert.equal(afterSource, game)

  // Xoay tất cả các ô về đúng solvedMask
  let cur = game
  for (let r = 0; r < cur.size; r++) {
    for (let c = 0; c < cur.size; c++) {
      while (cur.status === 'playing' && cur.board[r][c].mask !== cur.board[r][c].solvedMask) {
        cur = rotateCell(cur, r, c)
      }
    }
  }
  assert.equal(cur.status, 'won')
  assert.ok(cur.moves > 0)
  assert.equal(cur.watered.has(`${cur.sink.r},${cur.sink.c}`), true)
})
