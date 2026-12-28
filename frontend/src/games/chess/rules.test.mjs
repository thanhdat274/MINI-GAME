import test from 'node:test'
import assert from 'node:assert/strict'
import { parseFen, legalMoves, applyMove, createGame, play, undo, result, current, squareIndex, START, Q, N, WHITE, BLACK } from './rules.mjs'
import { chooseMove } from './ai.mjs'

const perft = (pos, depth) => {
  const moves = legalMoves(pos)
  return depth === 1 ? moves.length : moves.reduce((sum, m) => sum + perft(applyMove(pos, m), depth - 1), 0)
}
const run = (game, text) => text.split(' ').reduce((g, m) => {
  const next = play(g, { from: squareIndex(m.slice(0, 2)), to: squareIndex(m.slice(2, 4)), promo: ' pnbrq'.indexOf(m[4] || ' ') })
  assert.notEqual(next, g, 'Nước không hợp lệ: ' + m)
  return next
}, game)

// Số nút chuẩn đã công bố, bao phủ nhập thành, bắt qua đường, phong cấp và ghim quân.
test('sinh đúng số nước đi', () => {
  for (const [fen, depth, count] of [
    [START, 4, 197281],
    ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
    ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
    ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
    ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379]
  ]) assert.equal(perft(parseFen(fen), depth), count, fen)
})

test('chiếu hết và ký hiệu nước đi', () => {
  const game = run(createGame(), 'f2f3 e7e5 g2g4 d8h4')
  assert.deepEqual(result(game), { winner: BLACK, reason: 'mate' })
  assert.equal(game.moves.at(-1).san, '♛h4#')
})

test('các kiểu hòa', () => {
  assert.equal(result(createGame('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')).reason, 'stalemate')
  assert.equal(result(createGame('7k/8/6K1/8/8/8/8/6N1 b - - 0 1')).reason, 'material')
  assert.equal(result(createGame('7k/8/6K1/8/8/8/8/6R1 b - - 100 90')).reason, 'fifty')
  const cycle = 'g1f3 g8f6 f3g1 f6g8'
  assert.equal(result(run(createGame(), cycle)), null)
  assert.equal(result(run(createGame(), cycle + ' ' + cycle)).reason, 'repeat')
})

test('mã quân đi theo nhập thành, bắt qua đường và hoàn tác', () => {
  const castled = run(createGame(), 'g1f3 g8f6 g2g3 g7g6 f1g2 f8g7 e1g1')
  assert.equal(current(castled).ids[62], 60)
  assert.equal(current(castled).ids[61], 63)
  const taken = run(createGame(), 'e2e4 a7a6 e4e5 d7d5 e5d6')
  assert.equal(taken.moves.at(-1).captured, -1)
  assert.equal(current(taken).ids.filter(id => id >= 0).length, 31)
  assert.equal(current(undo(taken, 5)).ids.filter(id => id >= 0).length, 32)
})

test('phong cấp phải chọn quân', () => {
  const game = createGame('7k/P7/8/8/8/8/8/K7 w - - 0 1')
  assert.equal(play(game, { from: 8, to: 0 }), game)
  assert.equal(current(play(game, { from: 8, to: 0, promo: N })).board[0], N)
  assert.equal(current(play(game, { from: 8, to: 0, promo: Q })).board[0], Q)
})

test('máy thấy chiếu hết và luôn đi nước hợp lệ', () => {
  const mate = createGame('6k1/5ppp/8/8/8/8/8/K3R3 w - - 0 1')
  for (const level of ['medium', 'hard']) {
    assert.deepEqual(result(play(mate, chooseMove(current(mate), { level }))), { winner: WHITE, reason: 'mate' })
  }
  let game = createGame()
  while (!result(game) && game.moves.length < 60) {
    const next = play(game, chooseMove(current(game), { level: game.moves.length % 2 ? 'easy' : 'medium' }))
    assert.notEqual(next, game)
    game = next
  }
})
