import test from 'node:test'
import assert from 'node:assert/strict'
import { shuffleBack, validBack, K, R, parseFen, legalMoves, applyMove, createGame, play, undo, result, current, squareIndex, START, Q, N, WHITE, BLACK } from './rules.mjs'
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

test('Cờ 960: hàng quân hợp lệ, nhập thành vào xe, số nước khớp bảng perft', () => {
  for (let i = 0; i < 200; i++) assert.ok(validBack(shuffleBack()))
  assert.ok(!validBack('krrbbnnq') && !validBack('rnbkqbrn'.replace('n', 'x')))
  const count = (pos, depth) => depth ? legalMoves(pos).reduce((n, m) => n + count(applyMove(pos, m), depth - 1), 0) : 1
  assert.equal(count(current(createGame(undefined, 'rnbqkbnr')), 3), 8902)
  // Hai thế đầu trong bảng perft Fischer Random công khai.
  const from = (fen, home) => ({ ...parseFen(fen), home })
  assert.equal(count(from('bqnb1rkr/pp3ppp/3ppn2/2p5/5P2/P2P4/NPP1P1PP/BQ1BNRKR w KQkq - 2 9', [6, 7, 5]), 3), 12189)
  assert.equal(count(from('2nnrbkr/p1qppppp/8/1ppb4/6PP/3PP3/PPP2P2/BQNNRBKR w KQkq - 1 9', [6, 7, 4]), 3), 18002)
  // Vua f1, xe g1 và e1 (hàng trống): nhập thành hai cánh.
  const set = createGame(undefined, 'bbqnrkrn'), pos = current(set)
  const board = pos.board.slice()
  for (const sq of [56, 57, 58, 59, 63]) board[sq] = 0
  const game = { ...set, positions: [{ ...pos, board, ids: pos.ids.map((id, sq) => board[sq] ? id : -1) }] }
  const short = play(game, { from: 61, to: 62 }), long = play(game, { from: 61, to: 60 })
  assert.deepEqual([current(short).board[62], current(short).board[61], short.moves[0].san, short.moves[0].captured], [K, R, 'O-O', 0])
  assert.deepEqual([current(long).board[58], current(long).board[59], current(long).kings[0], long.moves[0].san], [K, R, 58, 'O-O-O'])
  assert.equal(new Set(current(long).ids.filter(id => id >= 0)).size, current(long).board.filter(Boolean).length)
  assert.equal(current(long).castle, 12)
})

test('Cờ 960: máy chơi hết ván luôn đi nước hợp lệ', () => {
  for (let n = 0; n < 4; n++) {
    let game = createGame(undefined, shuffleBack())
    while (!result(game) && game.moves.length < 60) {
      const next = play(game, chooseMove(current(game), { level: 'easy' }))
      assert.notEqual(next, game)
      assert.equal(current(next).board.indexOf(K), current(next).kings[0])
      game = next
    }
  }
})
