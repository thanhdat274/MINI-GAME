import test from 'node:test'
import assert from 'node:assert/strict'
import {
  HEIGHT,
  TOTAL_LEVELS,
  createGame,
  findBestAnchor,
  attachHook,
  releaseHook,
  stepGame,
} from './rules.mjs'

test('createGame initializes levels and endless modes properly', () => {
  const lvl = createGame('levels', 1)
  assert.equal(lvl.mode, 'levels')
  assert.equal(lvl.level, 1)
  assert.equal(lvl.status, 'ready')
  assert.ok(lvl.anchors.length >= 6)
  assert.ok(lvl.finishX > 0)

  const end = createGame('endless', 1)
  assert.equal(end.mode, 'endless')
  assert.equal(end.finishX, null)
  assert.ok(end.anchors.length >= 10)
})

test('attachHook finds nearest anchor and constrains pendulum distance', () => {
  let g = createGame('levels', 1)
  g = attachHook(g)
  assert.equal(g.status, 'playing')
  assert.ok(g.rope, 'should attach to first anchor')

  for (let i = 0; i < 30; i++) {
    g = stepGame(g, 0.016)
  }
  const dist = Math.hypot(g.player.x - g.rope.ax, g.player.y - g.rope.ay)
  assert.ok(dist <= g.rope.len + 1.5, 'player stays within rope length')
})

test('releaseHook detaches rope and adds forward momentum', () => {
  let g = createGame('levels', 1)
  g = attachHook(g)
  assert.ok(g.rope)
  const vxBefore = g.player.vx
  g = releaseHook(g)
  assert.equal(g.rope, null)
  assert.ok(g.player.vx >= vxBefore)
})

test('falling below HEIGHT + 42 sets status to lost', () => {
  let g = createGame('levels', 1)
  g = { ...g, status: 'playing', player: { ...g.player, y: HEIGHT + 50, vy: 100 } }
  g = stepGame(g, 0.016)
  assert.equal(g.status, 'lost')
})

test('reaching finishX clears level or wins on final level', () => {
  let g1 = createGame('levels', 1)
  g1 = { ...g1, status: 'playing', player: { ...g1.player, x: g1.finishX + 5 } }
  g1 = stepGame(g1, 0.016)
  assert.equal(g1.status, 'level_clear')

  let gLast = createGame('levels', TOTAL_LEVELS)
  gLast = { ...gLast, status: 'playing', player: { ...gLast.player, x: gLast.finishX + 5 } }
  gLast = stepGame(gLast, 0.016)
  assert.equal(gLast.status, 'won')
})

test('findBestAnchor ignores anchors too far away', () => {
  const anchor = findBestAnchor({ x: 0, y: 300 }, [{ id: 'far', x: 500, y: 100 }])
  assert.equal(anchor, null)
})
