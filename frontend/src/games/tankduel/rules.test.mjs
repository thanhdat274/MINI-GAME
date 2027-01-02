import test from 'node:test'
import assert from 'node:assert/strict'
import { createDuel, fire, aim, trace } from './rules.mjs'

const seeded = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
test('máy ngắm chuẩn thì trúng và hạ được đối thủ', () => {
  const rng = seeded(11)
  let duel = createDuel(rng)
  for (let i = 0; i < 40 && duel.winner === null; i++) {
    const shot = aim(duel, 'hard', () => 0.5)
    duel = fire(duel, shot.angle, shot.power, rng)
  }
  assert.notEqual(duel.winner, null)
})
test('đạn chạm đất thì khoét hố và đổi lượt', () => {
  const duel = createDuel(seeded(3)), { hit } = trace(duel, 45, 40)
  const next = fire(duel, 45, 40)
  assert.equal(next.turn, 1)
  assert.ok(next.ground[Math.round(hit[0])] > duel.ground[Math.round(hit[0])] - 1)
  assert.notDeepEqual(next.ground, duel.ground)
})
