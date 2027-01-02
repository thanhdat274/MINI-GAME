import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_ROW,
  createGame,
  clampAimAngle,
  shootBalls,
  stepGame,
} from './rules.mjs'

const seqRng = () => {
  let s = 0.23
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

test('createGame initializes aiming state with bricks and a +1 pickup', () => {
  const g = createGame('classic', seqRng())
  assert.equal(g.status, 'aiming')
  assert.equal(g.turn, 1)
  assert.equal(g.ballCount, 1)
  assert.ok(g.bricks.length >= 2)
  assert.equal(g.pickups.length, 1)
})

test('clampAimAngle prevents shooting too flat', () => {
  assert.ok(clampAimAngle(0) <= -0.16)
  assert.ok(clampAimAngle(-Math.PI) >= -Math.PI + 0.16)
})

test('shootBalls launches balls and eventually finishes turn and shifts bricks down', () => {
  const rng = seqRng()
  let g = createGame('classic', rng)
  g = shootBalls(g, -Math.PI / 2)
  assert.equal(g.status, 'shooting')

  let turnEnded = false
  for (let i = 0; i < 400; i++) {
    const res = stepGame(g, 0.025, rng)
    g = res.state
    if (res.events.turnEnd) {
      turnEnded = true
      break
    }
  }
  assert.equal(turnEnded, true)
  assert.equal(g.status, 'aiming')
  assert.equal(g.turn, 2)
})

test('game ends when a brick shifts down to MAX_ROW', () => {
  const rng = seqRng()
  let g = createGame('classic', rng)
  g.bricks = [{ id: 99, col: 0, row: MAX_ROW - 1, hp: 50, maxHp: 50 }]
  g.pickups = []
  g = shootBalls(g, -0.4)

  let over = false
  for (let i = 0; i < 400; i++) {
    const res = stepGame(g, 0.025, rng)
    g = res.state
    if (res.events.gameOver) {
      over = true
      break
    }
  }
  assert.equal(over, true)
  assert.equal(g.status, 'over')
})

test('bomb brick explodes 3x3 area when destroyed', () => {
  const rng = seqRng()
  let g = createGame('classic', rng)
  g.bricks = [
    { id: 1, col: 3, row: 2, hp: 1, maxHp: 3, kind: 'bomb' },
    { id: 2, col: 2, row: 2, hp: 3, maxHp: 3, kind: 'normal' },
    { id: 3, col: 4, row: 3, hp: 5, maxHp: 5, kind: 'normal' },
    { id: 4, col: 0, row: 2, hp: 5, maxHp: 5, kind: 'normal' },
  ]
  g.pickups = []
  g = shootBalls(g, -Math.PI / 2)

  let bombed = false
  for (let i = 0; i < 120; i++) {
    const res = stepGame(g, 0.02, rng)
    g = res.state
    if (res.events.bomb) {
      bombed = true
      break
    }
  }
  assert.equal(bombed, true)
  assert.equal(g.bricks.find((b) => b.id === 1), undefined)
  assert.equal(g.bricks.find((b) => b.id === 2), undefined)
  assert.equal(g.bricks.find((b) => b.id === 3).hp, 2)
  assert.equal(g.bricks.find((b) => b.id === 4).hp, 5)
})

test('laser brick damages all bricks in the same row when hit', () => {
  const rng = seqRng()
  let g = createGame('classic', rng)
  g.bricks = [
    { id: 10, col: 3, row: 2, hp: 4, maxHp: 4, kind: 'laser' },
    { id: 11, col: 0, row: 2, hp: 4, maxHp: 4, kind: 'normal' },
    { id: 12, col: 6, row: 2, hp: 4, maxHp: 4, kind: 'normal' },
    { id: 13, col: 0, row: 3, hp: 4, maxHp: 4, kind: 'normal' },
  ]
  g.pickups = []
  g = shootBalls(g, -Math.PI / 2)

  let lasered = false
  for (let i = 0; i < 120; i++) {
    const res = stepGame(g, 0.02, rng)
    g = res.state
    if (res.events.laser) {
      lasered = true
      break
    }
  }
  assert.equal(lasered, true)
  assert.equal(g.bricks.find((b) => b.id === 10).hp, 3)
  assert.equal(g.bricks.find((b) => b.id === 11).hp, 3)
  assert.equal(g.bricks.find((b) => b.id === 12).hp, 3)
  assert.equal(g.bricks.find((b) => b.id === 13).hp, 4)
})
