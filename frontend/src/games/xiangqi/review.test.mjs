import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, current, play, result } from './rules.mjs'
import { MATE } from './ai.mjs'
import { finalScore, inspect, judge, sideOf, verdict } from './review.mjs'

const line = moves => moves.reduce((game, [from, to]) => { const next = play(game, { from, to }); assert.notEqual(next, game); return next }, createGame())
const at = (game, ply) => ({ ...game, positions: game.positions.slice(0, ply + 1), moves: game.moves.slice(0, ply) })
const look = (game, ply, time = 200) => inspect({ game: at(game, ply), played: game.moves[ply], time })

test('bỏ không xe là nước sai, ra quân bình thường thì không', () => {
  // Đỏ đưa xe ra trước miệng tốt: xe a0 đi lên, rồi chui vào ô bị xe đen ăn.
  const game = line([[70, 67], [1, 20], [81, 72], [0, 9], [72, 75], [9, 12], [75, 12]])
  assert.ok(['best', 'great', 'good'].includes(judge(game.moves[6], look(game, 6), look(game, 7), game.moves[5])))
  assert.ok(['wrong', 'blunder'].includes(judge(game.moves[5], look(game, 5), look(game, 6), game.moves[4])))
  assert.ok(!['wrong', 'blunder'].includes(judge(game.moves[0], look(game, 0), look(game, 1))))
})

test('điểm thế cuối và lời nhận xét', () => {
  const won = { ...createGame(), resigned: -1 }
  assert.equal(finalScore(result(won), current(won).turn), MATE)
  assert.equal(finalScore({ winner: 0 }, 1) + 0, 0)
  assert.equal(verdict(-MATE, 1), 'Đen đã thắng')
  assert.equal(verdict(MATE - 1, -1), 'Đen chiếu hết sau 1 nước')
  assert.equal(verdict(20, 1), 'Cân bằng')
  assert.match(verdict(500, -1), /^Đen hơn/)
  assert.deepEqual([0, 1, 2].map(sideOf), [1, -1, 1])
})
