import test from 'node:test'
import assert from 'node:assert/strict'
import {
  HOLE_COUNT,
  TIMED_SECONDS,
  SURVIVAL_LIVES,
  FREEZE_DURATION,
  createGame,
  spawnMole,
  stepGame,
  whackHole,
} from './rules.mjs'

test('createGame sets up timed and survival modes correctly', () => {
  const t = createGame('timed')
  assert.equal(t.mode, 'timed')
  assert.equal(t.timeLeft, TIMED_SECONDS)
  assert.equal(t.holes.length, HOLE_COUNT)

  const s = createGame('survival')
  assert.equal(s.mode, 'survival')
  assert.equal(s.lives, SURVIVAL_LIVES)
})

test('whacking normal and gold moles increases score and combo', () => {
  const g = createGame('timed')
  g.holes[0] = { id: 1, kind: 'normal', ttl: 1, maxTtl: 1, whacked: false }
  g.holes[1] = { id: 2, kind: 'gold', ttl: 1, maxTtl: 1, whacked: false }
  g.holes[2] = { id: 3, kind: 'normal', ttl: 1, maxTtl: 1, whacked: false }

  const r1 = whackHole(g, 0)
  assert.equal(r1.delta, 10)
  assert.equal(g.combo, 1)

  const r2 = whackHole(g, 1)
  assert.equal(r2.delta, 30)
  assert.equal(g.combo, 2)

  const r3 = whackHole(g, 2)
  assert.equal(r3.delta, 15) // 10 + 5 combo bonus at combo 3
  assert.equal(g.combo, 3)
  assert.equal(g.score, 55)
})

test('whacking bomb deducts points in timed mode and lives in survival mode', () => {
  const t = createGame('timed')
  t.score = 20
  t.combo = 4
  t.holes[4] = { id: 1, kind: 'bomb', ttl: 1, maxTtl: 1, whacked: false }
  const rt = whackHole(t, 4)
  assert.equal(rt.kind, 'bomb')
  assert.equal(t.score, 5)
  assert.equal(t.combo, 0)

  const s = createGame('survival')
  s.holes[4] = { id: 2, kind: 'bomb', ttl: 1, maxTtl: 1, whacked: false }
  whackHole(s, 4)
  assert.equal(s.lives, SURVIVAL_LIVES - 1)
})

test('escaping mole in survival mode costs a life and ends game at 0 lives', () => {
  const s = createGame('survival')
  s.lives = 1
  s.holes[2] = { id: 1, kind: 'normal', ttl: 0.05, maxTtl: 1, whacked: false }
  stepGame(s, 0.08, () => 0.5)
  assert.equal(s.lives, 0)
  assert.equal(s.phase, 'over')
})

test('timed mode ends when timer reaches 0 and spawnMole populates empty hole', () => {
  const g = createGame('timed')
  assert.equal(spawnMole(g, () => 0.5), true)
  assert.equal(g.holes.filter(Boolean).length, 1)

  g.timeLeft = 0.04
  stepGame(g, 0.06, () => 0.5)
  assert.equal(g.phase, 'over')
  assert.equal(g.timeLeft, 0)
})

test('helmet mole requires 2 hits: first cracks helmet, second scores +25', () => {
  const g = createGame('timed')
  g.holes[0] = { id: 10, kind: 'helmet', hp: 2, maxHp: 2, ttl: 1.2, maxTtl: 1.2, whacked: false }

  const r1 = whackHole(g, 0)
  assert.equal(r1.hit, true)
  assert.equal(r1.kind, 'helmet-crack')
  assert.equal(r1.delta, 0)
  assert.equal(g.holes[0].hp, 1)
  assert.equal(g.holes[0].whacked, false)

  const r2 = whackHole(g, 0)
  assert.equal(r2.hit, true)
  assert.equal(r2.kind, 'helmet')
  assert.equal(r2.delta, 25)
  assert.equal(g.score, 25)
  assert.equal(g.holes[0].whacked, true)
})

test('freeze wave triggers at combo 10, pauses timer and slows mole ttl', () => {
  const g = createGame('timed')
  g.combo = 9
  g.holes[0] = { id: 11, kind: 'normal', hp: 1, maxHp: 1, ttl: 1, maxTtl: 1, whacked: false }
  g.holes[1] = { id: 12, kind: 'normal', hp: 1, maxHp: 1, ttl: 1, maxTtl: 1, whacked: false }

  const res = whackHole(g, 0)
  assert.equal(res.combo, 10)
  assert.equal(res.freezeTriggered, true)
  assert.equal(g.freezeTime, FREEZE_DURATION)

  const beforeTime = g.timeLeft
  stepGame(g, 0.1, () => 0.5)
  assert.equal(g.timeLeft, beforeTime, 'Timer should pause during freeze wave')
  assert.ok(g.holes[1].ttl > 0.94, 'Mole ttl should drain slower during freeze wave')
})
