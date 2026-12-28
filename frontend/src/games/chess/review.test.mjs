import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, play, current, result, squareIndex } from './rules.mjs'
import { finalScore, inspect, judge, verdict } from './review.mjs'

const line = text => text.split(' ').reduce((game, m) => play(game, { from: squareIndex(m.slice(0, 2)), to: squareIndex(m.slice(2)) }), createGame())

test('chỉ ra nước thua ngay và nước chiếu hết', () => {
  const game = line('f2f3 e7e5 g2g4 d8h4')
  const scores = game.positions.slice(0, -1).map((pos, i) => inspect({ pos, played: game.moves[i], time: 200 }))
  scores.push({ score: finalScore(result(game)), move: null })
  const marks = game.moves.map((move, i) => judge(move, scores[i], scores[i + 1], game.moves[i - 1]))
  assert.equal(marks[2], 'blunder')
  assert.ok(['best', 'great'].includes(marks[3]))
  assert.equal(scores[3].move.to, squareIndex('h4'))
  assert.equal(verdict(scores[4].score, 1), 'Đen đã chiếu hết')
  assert.match(verdict(scores[3].score, -1), /^Đen chiếu hết sau 1 nước/)
})

test('mất hậu là sai lầm lớn, khai cuộc bình thường thì không', () => {
  const game = line('e2e4 e7e5 d1g4 d7d6 g4d7')
  const at = ply => inspect({ pos: current({ positions: game.positions.slice(0, ply + 1) }), played: game.moves[ply], time: 200 })
  assert.equal(judge(game.moves[4], at(4), at(5), game.moves[3]), 'blunder')
  assert.ok(!['wrong', 'blunder'].includes(judge(game.moves[0], at(0), at(1))))
})
