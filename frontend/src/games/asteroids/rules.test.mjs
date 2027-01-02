import test from 'node:test'
import assert from 'node:assert/strict'
import { WIDTH, HEIGHT, UFO_POINTS, POWERUP_DURATION, createAsteroid, createGame, fireBullet, stepGame, wrapPos } from './rules.mjs'

function makeRng(seed = 7) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

test('wrapPos wraps coordinates around screen bounds', () => {
  assert.deepEqual(wrapPos(-5, HEIGHT + 10), { x: WIDTH - 5, y: 10 })
  assert.deepEqual(wrapPos(WIDTH + 4, -2), { x: 4, y: HEIGHT - 2 })
})

test('createGame starts with 3 lives, level 1, and asteroids', () => {
  const g = createGame('classic', makeRng(1))
  assert.equal(g.status, 'playing')
  assert.equal(g.lives, 3)
  assert.equal(g.level, 1)
  assert.ok(g.asteroids.length >= 4)
})

test('fireBullet creates bullet and enforces cooldown', () => {
  const g = createGame('classic', makeRng(2))
  const first = fireBullet(g)
  assert.equal(first.fired, true)
  assert.equal(first.state.bullets.length, 1)

  const second = fireBullet(first.state)
  assert.equal(second.fired, false)
  assert.equal(second.state.bullets.length, 1)
})

test('bullet splits large asteroid into 2 medium asteroids and adds score', () => {
  const rng = makeRng(3)
  const g = createGame('classic', rng)
  const target = createAsteroid('large', 220, 180, 0, rng)
  target.vx = 0
  target.vy = 0
  const custom = {
    ...g,
    asteroids: [target],
    bullets: [{ x: 220, y: 185, vx: 0, vy: -100, life: 1 }],
  }
  const { state, events } = stepGame(custom, {}, 0.02, rng)
  assert.equal(events.hit, true)
  assert.equal(state.score, 20)
  assert.equal(state.asteroids.length, 2)
  assert.equal(state.asteroids[0].size, 'medium')
  assert.equal(state.asteroids[1].size, 'medium')
})

test('ship collision reduces lives and triggers game over at 0 lives', () => {
  const rng = makeRng(4)
  const g = createGame('classic', rng)
  const danger = createAsteroid('large', g.ship.x, g.ship.y, 0, rng)
  danger.vx = 0
  danger.vy = 0
  const custom = {
    ...g,
    lives: 1,
    ship: { ...g.ship, invuln: 0 },
    asteroids: [danger],
  }
  const { state, events } = stepGame(custom, {}, 0.016, rng)
  assert.equal(events.shipHit, true)
  assert.equal(state.lives, 0)
  assert.equal(state.status, 'over')
})

test('classic mode advances level when all asteroids are cleared', () => {
  const rng = makeRng(5)
  const g = createGame('classic', rng)
  const cleared = { ...g, asteroids: [] }
  const { state, events } = stepGame(cleared, {}, 0.016, rng)
  assert.equal(events.levelUp, true)
  assert.equal(state.level, 2)
  assert.ok(state.asteroids.length >= 5)
})


test('destroying UFO awards 200 points', () => {
  const rng = makeRng(11)
  const g = createGame('classic', rng)
  const custom = {
    ...g,
    asteroids: [],
    ufo: { x: 200, y: 120, vx: 78, radius: 16, fireTimer: 2 },
    bullets: [{ x: 200, y: 122, vx: 0, vy: -100, life: 1 }],
  }
  const { state, events } = stepGame(custom, {}, 0.016, rng)
  assert.equal(events.ufoHit, true)
  assert.equal(state.ufo, null)
  assert.equal(state.score, UFO_POINTS)
})

test('triple shot powerup fires 3 bullets at once', () => {
  const rng = makeRng(12)
  const g = createGame('classic', rng)
  const boosted = { ...g, tripleTimer: POWERUP_DURATION.triple }
  const res = fireBullet(boosted)
  assert.equal(res.fired, true)
  assert.equal(res.state.bullets.length, 3)
})

test('shield powerup absorbs one collision without losing a life', () => {
  const rng = makeRng(13)
  const g = createGame('classic', rng)
  const danger = createAsteroid('large', g.ship.x, g.ship.y, 0, rng)
  danger.vx = 0
  danger.vy = 0
  const custom = {
    ...g,
    lives: 2,
    shieldTimer: POWERUP_DURATION.shield,
    ship: { ...g.ship, invuln: 0 },
    asteroids: [danger],
  }
  const { state, events } = stepGame(custom, {}, 0.016, rng)
  assert.equal(events.shieldBreak, true)
  assert.equal(events.shipHit, false)
  assert.equal(state.lives, 2)
  assert.equal(state.shieldTimer, 0)
  assert.equal(state.status, 'playing')
})
