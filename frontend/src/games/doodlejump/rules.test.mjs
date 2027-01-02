import test from 'node:test'
import assert from 'node:assert/strict'
import {
  WIDTH,
  HEIGHT,
  PLAYER_W,
  PLAYER_H,
  JUMP_VY,
  SPRING_VY,
  ROCKET_VY,
  SHIELD_DURATION,
  MONSTER_BONUS,
  MONSTER_STOMP_VY,
  createGame,
  createMonster,
  stepGame,
} from './rules.mjs'

function makeRng(seed = 42) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

test('createGame initializes playable state with base platform', () => {
  const g = createGame('classic', makeRng(1))
  assert.equal(g.phase, 'play')
  assert.equal(g.mode, 'classic')
  assert.equal(g.score, 0)
  assert.ok(g.platforms.length >= 6)
  assert.equal(g.platforms[0].type, 'normal')
})

test('player wraps around left and right edges', () => {
  const g = createGame('classic', makeRng(2))
  g.player.x = -PLAYER_W - 2
  stepGame(g, 0.016, -1, makeRng(2))
  assert.equal(g.player.x, WIDTH)

  g.player.x = WIDTH + 2
  stepGame(g, 0.016, 1, makeRng(2))
  assert.equal(g.player.x, -PLAYER_W)
})

test('player bounces on normal platform and breaks fragile platform', () => {
  const g = createGame('classic', makeRng(3))
  g.platforms = [
    { id: 10, x: 140, y: 300, w: 68, h: 12, type: 'fragile', vx: 0, broken: false, item: null, itemUsed: false },
  ]
  g.player.x = 155
  g.player.y = 300 - PLAYER_H - 2
  g.player.vy = 220

  stepGame(g, 0.02, 0, makeRng(3))
  assert.equal(g.player.vy, JUMP_VY)
  assert.equal(g.lastEvent, 'break')
  assert.equal(g.bounces, 1)
})

test('spring and rocket items boost player velocity', () => {
  const g1 = createGame('classic', makeRng(4))
  g1.platforms = [
    { id: 20, x: 140, y: 300, w: 68, h: 12, type: 'normal', vx: 0, broken: false, item: 'spring', itemUsed: false },
  ]
  g1.player.x = 155
  g1.player.y = 300 - PLAYER_H - 2
  g1.player.vy = 200
  stepGame(g1, 0.02, 0, makeRng(4))
  assert.equal(g1.player.vy, SPRING_VY)
  assert.equal(g1.lastEvent, 'spring')

  const g2 = createGame('hard', makeRng(5))
  g2.platforms = [
    { id: 21, x: 140, y: 300, w: 68, h: 12, type: 'normal', vx: 0, broken: false, item: 'rocket', itemUsed: false },
  ]
  g2.player.x = 155
  g2.player.y = 300 - PLAYER_H - 2
  g2.player.vy = 200
  stepGame(g2, 0.02, 0, makeRng(5))
  assert.equal(g2.player.vy, ROCKET_VY)
  assert.ok(g2.player.rocketTime > 0)
  assert.equal(g2.lastEvent, 'rocket')
})

test('falling below camera triggers game over', () => {
  const g = createGame('classic', makeRng(6))
  g.player.y = g.cameraY + HEIGHT + 40
  g.player.vy = 300
  stepGame(g, 0.016, 0, makeRng(6))
  assert.equal(g.phase, 'over')
  assert.equal(g.lastEvent, 'over')
})

test('stomping flying monster gives +100 bonus and high bounce', () => {
  const g = createGame('classic', makeRng(7))
  g.platforms = []
  const m = createMonster(260, 'classic', makeRng(7))
  m.x = 140
  m.vx = 0
  g.monsters = [m]
  g.player.x = 144
  g.player.y = 260 - PLAYER_H - 2
  g.player.vy = 200

  stepGame(g, 0.02, 0, makeRng(7))
  assert.equal(g.lastEvent, 'stomp')
  assert.equal(g.player.vy, MONSTER_STOMP_VY)
  assert.equal(g.bonusScore, MONSTER_BONUS)
  assert.equal(g.score, g.maxHeight + MONSTER_BONUS)
  assert.equal(g.monsters.length, 0)
})

test('hitting monster from below ends game unless shield is active', () => {
  const g1 = createGame('classic', makeRng(8))
  g1.platforms = []
  const m1 = createMonster(240, 'classic', makeRng(8))
  m1.x = 140
  m1.vx = 0
  g1.monsters = [m1]
  g1.player.x = 144
  g1.player.y = 250
  g1.player.vy = -200
  stepGame(g1, 0.016, 0, makeRng(8))
  assert.equal(g1.phase, 'over')
  assert.equal(g1.lastEvent, 'monster-hit')

  const g2 = createGame('classic', makeRng(9))
  g2.platforms = [
    { id: 30, x: 140, y: 300, w: 68, h: 12, type: 'normal', vx: 0, broken: false, item: 'shield', itemUsed: false },
  ]
  g2.player.x = 155
  g2.player.y = 300 - PLAYER_H - 2
  g2.player.vy = 200
  stepGame(g2, 0.02, 0, makeRng(9))
  assert.equal(g2.lastEvent, 'shield')
  assert.equal(g2.player.shieldTime, SHIELD_DURATION)

  const m2 = createMonster(240, 'classic', makeRng(9))
  m2.x = 150
  m2.vx = 0
  g2.monsters = [m2]
  g2.player.y = 250
  g2.player.vy = -200
  stepGame(g2, 0.016, 0, makeRng(9))
  assert.equal(g2.phase, 'play')
  assert.equal(g2.lastEvent, 'shield-block')
  assert.equal(g2.monsters.length, 0)
})
