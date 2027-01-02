import test from 'node:test'
import assert from 'node:assert/strict'
import { RACE_DISTANCE, createGame, pressFoot, stepGame } from './rules.mjs'

test('createGame initializes 100m time mode and 1v1 mode', () => {
  const t = createGame('time', 'easy')
  assert.equal(t.status, 'playing')
  assert.equal(t.bot, null)
  assert.equal(t.player.distance, 0)

  const v = createGame('vs', 'hard')
  assert.ok(v.bot !== null)
  assert.ok(v.bot.speed > 6)
})

test('alternating left and right steps advances player smoothly', () => {
  let g = createGame('time')
  let r1 = pressFoot(g, 'left')
  assert.equal(r1.event, 'good')
  assert.ok(r1.state.player.distance > 0)

  g = stepGame(r1.state, 0.05).state
  g = { ...g, time: g.time + 0.2 }
  let r2 = pressFoot(g, 'right')
  assert.equal(r2.event, 'good')
  assert.ok(r2.state.player.distance > r1.state.player.distance)
})

test('pressing the same foot repeatedly causes a fall', () => {
  let g = createGame('time')
  g = pressFoot(g, 'left').state
  let r2 = pressFoot(g, 'left')
  assert.equal(r2.event, 'wrong')
  assert.ok(r2.state.player.tilt < 0)

  let r3 = pressFoot(r2.state, 'left')
  let r4 = pressFoot(r3.state, 'left')
  assert.equal(r4.event, 'fall')
  assert.equal(r4.state.player.falls, 1)
  assert.ok(r4.state.player.fallenTimer > 0)

  // Cannot step while fallen
  const ignored = pressFoot(r4.state, 'right')
  assert.equal(ignored.event, 'ignored')
})

test('reaching RACE_DISTANCE finishes the race with player as winner', () => {
  let g = createGame('time')
  g = { ...g, player: { ...g.player, distance: RACE_DISTANCE - 1 } }
  const res = pressFoot(g, 'left')
  assert.equal(res.state.status, 'over')
  assert.equal(res.state.winner, 'player')
})

test('bot can win in 1v1 mode if player does not move', () => {
  let g = createGame('vs', 'hard')
  g = { ...g, bot: { ...g.bot, distance: RACE_DISTANCE - 0.1 } }
  const { state, finished } = stepGame(g, 0.05)
  assert.equal(finished, true)
  assert.equal(state.status, 'over')
  assert.equal(state.winner, 'bot')
})
