import test from 'node:test'
import assert from 'node:assert/strict'
import { GOAL, createRace, hop, tick, needle, aiTarget } from './rules.mjs'

test('kim chạy qua lại trong 0..1', () => {
  assert.equal(needle(0, 1), 0)
  assert.equal(needle(1, 1), 1)
  assert.equal(needle(1.5, 1), 0.5)
})
test('đúng nhịp thì tiến, lệch thì ngã và phải chờ', () => {
  const good = hop(createRace(), 0, 0.5)
  assert.equal(good.result, 'great')
  assert.equal(good.race.runners[0].pos, 2)
  const fall = hop(createRace(), 0, 0.1)
  assert.equal(fall.result, 'fall')
  assert.equal(hop(fall.race, 0, 0.5).result, null)
  assert.equal(hop(tick(fall.race, 2), 0, 0.5).result, 'great')
})
test('tới đích thì thắng', () => {
  let race = createRace()
  while (race.winner === null) race = tick(hop(race, 1, 0.5).race, 1)
  assert.equal(race.winner, 1)
  assert.equal(race.runners[1].pos, GOAL)
  assert.ok(aiTarget('hard', () => 0.5) >= 0.4)
})
