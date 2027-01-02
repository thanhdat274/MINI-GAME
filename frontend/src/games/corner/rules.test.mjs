import test from 'node:test'
import assert from 'node:assert/strict'
import { PIECES, FORMS, STARTS, createGame, place, moves, choose, score, legal } from './rules.mjs'

test('đủ 21 khối, tổng 89 ô', () => {
  assert.equal(PIECES.length, 21)
  assert.equal(PIECES.reduce((s, p) => s + p.length, 0), 89)
  assert.equal(new Set(FORMS.map(f => JSON.stringify(f.map(x => JSON.stringify(x)).sort()))).size, 21)
})
test('khối đầu phải phủ ô xuất phát, khối sau chỉ chạm góc', () => {
  let game = createGame()
  assert.equal(place(game, 0, [[0, 0]]), game)
  game = place(game, 0, [STARTS[0]])
  assert.equal(game.turn, 1)
  const [x, y] = STARTS[0]
  assert.equal(legal(game.board, 0, [[x + 1, y]], false), false)
  assert.equal(legal(game.board, 0, [[x + 1, y + 1]], false), true)
})
test('hai máy đánh hết ván', () => {
  let game = createGame(), guard = 0
  while (!game.over && guard++ < 50) { const m = choose(game, 'hard', () => 0.3); game = place(game, m.piece, m.cells) }
  assert.equal(game.over, true)
  assert.ok(score(game, 0) > 30 && score(game, 1) > 30)
  assert.equal(moves(game).length, 0)
})
