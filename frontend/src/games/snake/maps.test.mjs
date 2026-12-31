import test from 'node:test'
import assert from 'node:assert/strict'
import { ARENA_RADIUS, createSnakeEngine } from './engine.mjs'
import { cleanMap, clearPoint, exitOf, MAPS, portalsOf, rocksOf } from './maps.mjs'

const seeded = (seed) => () => {
  let t = (seed = (seed + 0x6d2b79f5) >>> 0)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const game = (o) => createSnakeEngine({ botCount: 0, rng: seeded(5), ...o })
function put(engine, x, y, angle) {
  const p = engine.getPlayer()
  Object.assign(p, { x, y, angle, targetAngle: angle, vx: Math.cos(angle) * 210, vy: Math.sin(angle) * 210, invulnerableTimer: 0 })
  p.segments.forEach((s, i) => { s.x = x - Math.cos(angle) * i * 8; s.y = y - Math.sin(angle) * i * 8 })
  return p
}

test('Sân lạ thì về sân trống', () => {
  assert.equal(cleanMap('toString'), 'classic')
  assert.equal(game({ map: 'x' }).state.map, 'classic')
})

test('Đá nằm trong sân, cách nhau đủ cho rắn lách, sân nới ra không dời đá cũ', () => {
  for (const radius of [1200, 1450, 1650, ARENA_RADIUS]) {
    const rocks = rocksOf('rocks', radius)
    assert.ok(rocks.length >= 13)
    for (const [i, a] of rocks.entries()) {
      assert.ok(Math.hypot(a.x, a.y) + a.r < radius - 100)
      for (const b of rocks.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r > 150)
    }
    assert.deepEqual(rocksOf('rocks', ARENA_RADIUS).slice(0, rocks.length), rocks)
  }
})

test('Rắn, mồi và vật phẩm không sinh ra trong đá hay trong cổng', () => {
  for (const map of ['rocks', 'portal']) for (let seed = 1; seed < 15; seed++) {
    const { state } = createSnakeEngine({ map, rng: seeded(seed) })
    const solids = [...state.rocks, ...state.portals]
    for (const item of [...state.snakes, ...state.food, ...state.powerups])
      for (const s of solids) assert.ok(Math.hypot(item.x - s.x, item.y - s.y) > s.r + 5)
  }
  assert.deepEqual(clearPoint(0, 0, [{ x: 0, y: 0, r: 10 }], 5), { x: 15, y: 0 })
})

test('Đâm đá là thua, có khiên thì vỡ khiên và trượt theo mép', () => {
  const crash = (shield) => {
    const e = game({ map: 'rocks' }), r = e.state.rocks[0]
    const p = put(e, r.x - r.r - 40, r.y, 0)
    p.powerups.shield = shield
    for (let i = 0; i < 40; i++) e.step(1 / 60)
    return { e, p, r }
  }
  const dead = crash(0)
  assert.equal(dead.p.alive, false)
  assert.equal(dead.e.state.playerStats.causeOfDeath, 'rock')
  const safe = crash(5)
  assert.equal(safe.p.alive, true)
  assert.equal(safe.p.powerups.shield, 0)
  assert.ok(Math.hypot(safe.p.x - safe.r.x, safe.p.y - safe.r.y) >= safe.r.r)
})

test('Trên băng rẽ gắt vẫn trượt theo hướng cũ xa hơn sân thường', () => {
  const slide = (map) => {
    const e = game({ map, maxFood: 20 }), p = put(e, 0, 0, 0)
    p.targetAngle = Math.PI / 2
    for (let i = 0; i < 60; i++) { p.targetAngle = Math.PI / 2; e.step(1 / 60) }
    return p.x
  }
  assert.ok(slide('ice') > slide('classic') + 40)
})

test('Chui cổng ra cổng đối diện, giữ hướng, thân đi theo và không bật lại ngay', () => {
  const gates = portalsOf('portal')
  for (const [i, gate] of gates.entries()) {
    assert.equal(exitOf(exitOf(i)), i)
    const e = game({ map: 'portal' }), out = Math.atan2(gate.y, gate.x), p = put(e, gate.x - Math.cos(out) * 60, gate.y - Math.sin(out) * 60, out)
    for (let k = 0; k < 30; k++) e.step(1 / 60)
    const to = gates[exitOf(i)]
    assert.ok(p.alive)
    assert.ok(Math.hypot(p.x - to.x, p.y - to.y) < 160)
    assert.ok(p.segments.every((s) => Math.hypot(s.x - to.x, s.y - to.y) < 160))
    assert.equal(e.drainEvents().filter((ev) => ev.type === 'portal').length, 1)
  }
})

test('Vòng bo thu qua cổng thì cổng đóng', () => {
  const e = game({ map: 'portal', mode: 'royale', botCount: 1 }), gate = e.state.portals[0]
  e.state.zoneRadius = 800
  put(e, gate.x - 20, gate.y, 0)
  e.step(1 / 60)
  assert.equal(e.drainEvents().some((ev) => ev.type === 'portal'), false)
})

test('Phòng online: nhận sân từ máy chủ', () => {
  const e = game({ online: true })
  e.applyRemoteSnapshot({ map: 'rocks', arenaRadius: 1200 }, 'player')
  assert.equal(e.state.map, 'rocks')
  assert.deepEqual(e.state.rocks, rocksOf('rocks', 1200))
})

test('Rắn máy sống được trên mọi sân', () => {
  for (const map of Object.keys(MAPS)) {
    let lone = 0
    for (let seed = 1; seed <= 4; seed++) {
      const e = createSnakeEngine({ map, rng: seeded(seed), difficulty: 'medium', timedDuration: 60, mode: 'timed' })
      for (let i = 0; i < 60 * 30; i++) e.step(1 / 60)
      lone += e.drainEvents().filter((ev) => ev.type === 'death' && !ev.isPlayer && ['wall', 'rock'].includes(ev.cause)).length
    }
    // 4 trận × 12 rắn × 30 giây
    assert.ok(lone <= 14, `${map}: ${lone} rắn máy tự đâm tường hoặc đá`)
  }
})
