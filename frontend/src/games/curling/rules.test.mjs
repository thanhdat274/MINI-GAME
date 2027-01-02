import test from 'node:test'
import assert from 'node:assert/strict'
import {
  HOUSE_X,
  HOUSE_Y,
  STONE_R,
  createMatch,
  launchStone,
  resolveStoneCollisions,
  scoreEnd,
  stepPhysics,
  nextEnd,
  chooseAiShot,
} from './rules.mjs'

test('scoreEnd awards points only for stones closer than opponent closest', () => {
  const stones = [
    { active: true, team: 0, x: HOUSE_X + 10, y: HOUSE_Y },
    { active: true, team: 0, x: HOUSE_X + 25, y: HOUSE_Y },
    { active: true, team: 1, x: HOUSE_X + 40, y: HOUSE_Y },
    { active: true, team: 0, x: HOUSE_X + 60, y: HOUSE_Y },
  ]
  const res = scoreEnd(stones)
  assert.equal(res.winner, 0)
  assert.equal(res.points, 2)
})

test('scoreEnd returns null winner when no stones are in house', () => {
  const stones = [
    { active: true, team: 0, x: HOUSE_X, y: HOUSE_Y + 220 },
  ]
  const res = scoreEnd(stones)
  assert.equal(res.winner, null)
  assert.equal(res.points, 0)
})

test('elastic collision transfers momentum between two stones', () => {
  const stones = [
    { active: true, team: 0, x: 180, y: 200, vx: 0, vy: -200 },
    { active: true, team: 1, x: 180, y: 200 - STONE_R * 1.9, vx: 0, vy: 0 },
  ]
  const hit = resolveStoneCollisions(stones)
  assert.equal(hit, true)
  assert.ok(stones[1].vy < -150)
  assert.ok(Math.abs(stones[0].vy) < 40)
})

test('launchStone and stepPhysics advance turn after stone stops', () => {
  const m = createMatch({ mode: 'pvp', totalEnds: 2 })
  launchStone(m, 0, 320)
  assert.equal(m.phase, 'moving')
  assert.equal(m.thrown[0], 1)

  for (let i = 0; i < 200 && m.phase === 'moving'; i++) {
    stepPhysics(m, 0.03)
  }
  assert.equal(m.phase, 'aim')
  assert.equal(m.turn, 1)
})

test('nextEnd resets stones and advances end counter', () => {
  const m = createMatch({ mode: 'ai', difficulty: 'hard', totalEnds: 3 })
  m.phase = 'endSummary'
  m.lastEndResult = { winner: 1, points: 2 }
  m.stones = [{ active: true, team: 1, x: HOUSE_X, y: HOUSE_Y, vx: 0, vy: 0 }]
  m.thrown = [4, 4]

  nextEnd(m)
  assert.equal(m.end, 2)
  assert.equal(m.stones.length, 0)
  assert.deepEqual(m.thrown, [0, 0])
  assert.equal(m.phase, 'aim')
})

test('chooseAiShot returns valid angle and power', () => {
  const m = createMatch({ mode: 'ai', difficulty: 'hard' })
  const shot = chooseAiShot(m, () => 0.5)
  assert.ok(shot.angle >= -0.55 && shot.angle <= 0.55)
  assert.ok(shot.power >= 240 && shot.power <= 640)
})
