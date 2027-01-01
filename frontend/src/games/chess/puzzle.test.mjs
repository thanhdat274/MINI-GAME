import test from 'node:test'
import assert from 'node:assert/strict'
import { applyMove, current, inCheck, legalMoves, play, result } from './rules.mjs'
import { createPuzzle, defend, refute, sameMove, solutions, wins } from './puzzle.mjs'
import { PUZZLES } from './puzzles.mjs'

const at = ([from, to, promo = 0]) => ({ from, to, promo })

test('không có thế trùng, mỗi mức có đủ thế', () => {
  assert.equal(new Set(PUZZLES.map(p => p.fen)).size, PUZZLES.length)
  for (const n of [2, 3]) assert.ok(PUZZLES.filter(p => p.moves === n).length >= 20)
})

test('mọi thế có đúng một nước đầu và chiếu hết đúng hạn', () => {
  for (const { fen, moves, key, reply } of PUZZLES) {
    let game = createPuzzle({ fen })
    const pos = current(game), side = pos.turn
    assert.ok(!inCheck(pos), fen)
    assert.ok(!wins(pos, moves - 1), fen + ' thắng sớm hơn')
    assert.deepEqual(solutions(pos, moves).map(m => [m.from, m.to]), [key], fen)
    const wrong = legalMoves(pos).find(m => !sameMove(m, at(key))), out = refute(pos, wrong, moves)
    assert.ok(out.from < 0 || legalMoves(applyMove(pos, wrong)).some(m => sameMove(m, out)))
    game = play(game, at(key))
    for (let left = moves - 1; left > 0 && !result(game); left--) {
      game = play(game, left === 2 ? at(reply) : defend(current(game), left))
      game = play(game, solutions(current(game), left)[0])
    }
    assert.equal(game.moves.length, moves * 2 - 1, fen)
    assert.deepEqual(result(game), { winner: side, reason: 'mate' })
  }
})

test('nước làm đối thủ hết nước đi mà không chiếu thì không được tính', () => {
  const pos = current(createPuzzle({ fen: '7k/5Q2/8/6K1/8/8/8/8 w' }))
  assert.equal(refute(pos, { from: 30, to: 22, promo: 0 }, 1)?.from, -1) // Vua g5-g6: hết nước đi.
  assert.ok(refute(pos, { from: 13, to: 14, promo: 0 }, 1)) // Hậu g7 bị vua ăn.
})
