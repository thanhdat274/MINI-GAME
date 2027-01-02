import test from 'node:test'
import assert from 'node:assert/strict'
import {
  WIDTH,
  BALL_R,
  createGame,
  getRiseSpeed,
  isOverGap,
  stepGame,
} from './rules.mjs'

test('createGame creates initial platforms and centered ball', () => {
  const g = createGame('classic')
  assert.equal(g.status, 'playing')
  assert.equal(g.ball.x, WIDTH / 2)
  assert.ok(g.platforms.length >= 6)
})

test('speed mode rises faster than classic mode', () => {
  assert.ok(getRiseSpeed('speed', 0, 0) > getRiseSpeed('classic', 0, 0))
  assert.ok(getRiseSpeed('classic', 20, 10) > getRiseSpeed('classic', 0, 0))
})

test('isOverGap detects whether ball is aligned with a gap', () => {
  const gaps = [{ x: 100, w: 60 }]
  assert.equal(isOverGap(130, gaps), true)
  assert.equal(isOverGap(40, gaps), false)
  assert.equal(isOverGap(102, gaps), false)
})

test('ball moves horizontally with inputDir and stays within walls', () => {
  let g = createGame('classic')
  for (let i = 0; i < 40; i++) g = stepGame(g, 0.016, -1)
  assert.ok(g.ball.x < WIDTH / 2)
  assert.ok(g.ball.x >= BALL_R)

  for (let i = 0; i < 120; i++) g = stepGame(g, 0.016, 1)
  assert.ok(g.ball.x <= WIDTH - BALL_R)
})

test('ball crushed at ceiling ends the game', () => {
  let g = createGame('classic')
  g = {
    ...g,
    ball: { ...g.ball, y: BALL_R - 2, vy: -50 },
  }
  g = stepGame(g, 0.016, 0)
  assert.equal(g.status, 'lost')
})
