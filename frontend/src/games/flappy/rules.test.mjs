import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PLAY_H,
  BIRD_X,
  BIRD_R,
  FLAP_VY,
  COIN_BONUS,
  MODES,
  SKINS,
  getSkyTheme,
  createGame,
  flapBird,
  stepGame,
  getMedal,
} from './rules.mjs'

const fixedRng = () => 0.5

test('createGame initializes ready state with pipes', () => {
  const g = createGame('classic', fixedRng)
  assert.equal(g.status, 'ready')
  assert.equal(g.score, 0)
  assert.equal(g.pipes.length, 2)
  assert.equal(g.bird.x, BIRD_X)
})

test('flapBird starts the game and applies upward velocity', () => {
  const g0 = createGame('classic', fixedRng)
  const g1 = flapBird(g0)
  assert.equal(g1.status, 'playing')
  assert.equal(g1.bird.vy, FLAP_VY)
})

test('bird falls under gravity and hits ground to end game', () => {
  let g = flapBird(createGame('classic', fixedRng))
  g.pipes = []
  let hit = false
  for (let i = 0; i < 120; i++) {
    const res = stepGame(g, 0.03, fixedRng)
    g = res.state
    if (res.events.hit) {
      hit = true
      break
    }
  }
  assert.equal(hit, true)
  assert.equal(g.status, 'over')
  assert.equal(g.bird.y, PLAY_H - BIRD_R)
})

test('passing a pipe increments score', () => {
  let g = flapBird(createGame('classic', fixedRng))
  g.bird.y = 200
  g.pipes = [
    { id: 1, x: BIRD_X - 28, baseY: 200, gapY: 200, gap: 140, phase: 0, passed: false },
  ]
  const res = stepGame(g, 0.02, fixedRng)
  assert.equal(res.events.scored, true)
  assert.equal(res.state.score, 1)
})

test('hard mode moves pipes vertically', () => {
  let g = flapBird(createGame('hard', fixedRng))
  const startGapY = g.pipes[0].gapY
  const res = stepGame(g, 0.04, fixedRng)
  assert.notEqual(res.state.pipes[0].gapY, startGapY)
  assert.ok(MODES.hard.gap < MODES.classic.gap)
})

test('getMedal returns expected medal tiers', () => {
  assert.equal(getMedal(0), null)
  assert.equal(getMedal(4), null)
  assert.equal(getMedal(5).id, 'bronze')
  assert.equal(getMedal(15).id, 'silver')
  assert.equal(getMedal(30).id, 'gold')
  assert.equal(getMedal(50).id, 'platinum')
})

test('collecting gold coin inside pipe gap awards +2 bonus', () => {
  let g = flapBird(createGame('classic', fixedRng, 'phoenix'))
  assert.equal(g.skin, 'phoenix')
  assert.ok(SKINS.yellow && SKINS.blue && SKINS.phoenix)
  g.bird.y = 200
  g.pipes = [
    {
      id: 1,
      x: BIRD_X - 24,
      baseY: 200,
      gapY: 200,
      gap: 140,
      phase: 0,
      passed: true,
      coin: { offsetY: 0, collected: false },
    },
  ]
  const res = stepGame(g, 0.016, fixedRng)
  assert.equal(res.events.coin, true)
  assert.equal(res.state.score, COIN_BONUS)
  assert.equal(res.state.pipes[0].coin.collected, true)
})

test('getSkyTheme cycles day -> sunset -> night every 10 points', () => {
  assert.equal(getSkyTheme(0), 'day')
  assert.equal(getSkyTheme(9), 'day')
  assert.equal(getSkyTheme(10), 'sunset')
  assert.equal(getSkyTheme(19), 'sunset')
  assert.equal(getSkyTheme(20), 'night')
  assert.equal(getSkyTheme(29), 'night')
  assert.equal(getSkyTheme(30), 'day')
})
