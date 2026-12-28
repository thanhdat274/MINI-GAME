import test from 'node:test'
import assert from 'node:assert/strict'
import { award, today, gain, puzzle } from './challenges.mjs'
import { moves, play } from './rules.mjs'

test('Mỗi ngày có một thế cờ giải được, cùng ngày cùng bàn', () => {
  for (let d = 20000; d < 20365; d++) {
    const { game, target } = puzzle(d)
    assert.deepEqual(puzzle(d), { game, target })
    assert.equal(game.turn, 0)
    const scores = moves(game).map(move => {
      const frames = []
      play(game, ...move, frames)
      return gain(frames)
    })
    assert.equal(Math.max(...scores), target)
    assert.ok(Math.min(...scores) < target)
  }
})

test('Sao chỉ cộng một lần mỗi ngày, chuỗi thắng và kỷ lục qua ngày mới', () => {
  let s = today(null, 1)
  for (const task of ['win','win','puzzle','puzzle','online','online']) s = award(s, task)
  assert.deepEqual([s.stars, s.streak, s.done.length], [7,2,4])
  s = today(s, 2)
  assert.deepEqual([s.stars, s.streak, s.done.length], [7,2,0])
  s = award(s, 'finish')
  assert.deepEqual([s.stars, s.streak, s.best], [8,0,2])
})
