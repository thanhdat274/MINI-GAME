import test from 'node:test'
import assert from 'node:assert/strict'
import { COLS, RAIL_WARN_TIME, createGame, movePlayer, stepGame } from './rules.mjs'

function makeRng(seed = 42) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

test('createGame initializes player at row 0 col 4 on grass', () => {
  const g = createGame('classic', makeRng(1))
  assert.equal(g.status, 'playing')
  assert.equal(g.player.row, 0)
  assert.equal(g.player.col, 4)
  assert.equal(g.score, 0)
  assert.equal(g.lanes[0].type, 'grass')
})

test('movePlayer advances row and updates score', () => {
  let g = createGame('classic', makeRng(2))
  g.lanes[1] = { row: 1, type: 'grass', trees: [], items: [], dir: 1, speed: 0, coin: 4 }
  const res = movePlayer(g, 'up', makeRng(2))
  assert.equal(res.moved, true)
  assert.equal(res.scored, true)
  assert.equal(res.collectedCoin, true)
  assert.equal(res.state.player.row, 1)
  assert.equal(res.state.score, 1)
  assert.equal(res.state.coins, 1)
})

test('movePlayer is blocked by tree and horizontal bounds', () => {
  let g = createGame('classic', makeRng(3))
  g.lanes[1] = { row: 1, type: 'grass', trees: [4], items: [], dir: 1, speed: 0, coin: null }
  const blocked = movePlayer(g, 'up', makeRng(3))
  assert.equal(blocked.moved, false)
  assert.equal(blocked.state.player.row, 0)

  g.player.x = 0
  g.player.col = 0
  const leftBound = movePlayer(g, 'left', makeRng(3))
  assert.equal(leftBound.moved, false)

  g.player.x = COLS - 1
  g.player.col = COLS - 1
  const rightBound = movePlayer(g, 'right', makeRng(3))
  assert.equal(rightBound.moved, false)
})

test('stepGame detects car collision on road lane', () => {
  let g = createGame('classic', makeRng(4))
  g.lanes[1] = {
    row: 1,
    type: 'road',
    trees: [],
    dir: 1,
    speed: 2,
    coin: null,
    items: [{ x: 3.8, len: 1.2, kind: 'car', color: '#ef4444' }],
  }
  g = movePlayer(g, 'up', makeRng(4)).state
  const next = stepGame(g, 0.02)
  assert.equal(next.status, 'over')
  assert.equal(next.reason, 'car')
})

test('stepGame carries player on river log and drowns when off log', () => {
  let g = createGame('classic', makeRng(5))
  g.lanes[1] = {
    row: 1,
    type: 'river',
    trees: [],
    dir: 1,
    speed: 2,
    coin: null,
    items: [{ x: 3.5, len: 2.0, kind: 'log' }],
  }
  g = movePlayer(g, 'up', makeRng(5)).state
  const riding = stepGame(g, 0.05)
  assert.equal(riding.status, 'playing')
  assert.ok(riding.player.x > 4)

  // Move to empty water
  const waterState = {
    ...g,
    lanes: {
      ...g.lanes,
      1: { ...g.lanes[1], items: [{ x: 0, len: 1.5, kind: 'log' }] },
    },
  }
  const drowned = stepGame(waterState, 0.02)
  assert.equal(drowned.status, 'over')
  assert.equal(drowned.reason, 'water')
})


test('rail lane warns for 1.5s then spawns fast train that collides with player', () => {
  let g = createGame('classic', makeRng(6))
  g.lanes[1] = {
    row: 1,
    type: 'rail',
    trees: [],
    items: [],
    dir: 1,
    speed: 20,
    coin: null,
    railState: 'idle',
    railTimer: 0.02,
    railInterval: 4,
  }
  // Idle -> warning
  let s = stepGame(g, 0.03)
  assert.equal(s.lanes[1].railState, 'warning')
  assert.equal(s.lanes[1].railTimer, RAIL_WARN_TIME)

  // Warning -> passing
  s.lanes[1] = { ...s.lanes[1], railTimer: 0.02 }
  s = stepGame(s, 0.03)
  assert.equal(s.lanes[1].railState, 'passing')
  assert.equal(s.lanes[1].items.length, 1)

  // Train collision
  s = movePlayer(s, 'up', makeRng(6)).state
  s.lanes[1] = { ...s.lanes[1], items: [{ x: 3.5, len: 6.5, kind: 'train' }] }
  const hit = stepGame(s, 0.02)
  assert.equal(hit.status, 'over')
  assert.equal(hit.reason, 'train')
})
