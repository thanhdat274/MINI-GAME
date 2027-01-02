import test from 'node:test'
import assert from 'node:assert/strict'
import { createState, GLIDE_DURATION, KITE_STYLES, stepGame, WORLD, windLabel } from './rules.mjs'

test('createState initializes valid state for relax and gale modes', () => {
  const s1 = createState('relax')
  assert.equal(s1.mode, 'relax')
  assert.equal(s1.lives, 3)
  assert.equal(s1.over, false)

  const s2 = createState('gale')
  assert.equal(s2.mode, 'gale')
  assert.equal(s2.lives, 3)
})

test('pulling lifts kite upward and releasing lets gravity pull it down', () => {
  const s0 = { ...createState('relax'), wind: { strength: 0, target: 0, timer: 5 } }
  const sUp = stepGame(s0, 0.05, true, () => 0.5)
  assert.ok(sUp.kiteY < s0.kiteY, 'kite should rise when pulling')

  const sDown = stepGame(s0, 0.05, false, () => 0.5)
  assert.ok(sDown.kiteY > s0.kiteY, 'kite should fall when not pulling')
})

test('collecting star and gold cloud increases score and combo', () => {
  let s = createState('relax')
  s.entities = [
    { id: 1, type: 'star', x: WORLD.kiteX + 4, y: s.kiteY, baseY: s.kiteY, vx: -100, radius: 15, phase: 0 },
  ]
  s = stepGame(s, 0.016, false, () => 0.5)
  assert.equal(s.lastEvent, 'star')
  assert.equal(s.combo, 1)
  assert.ok(s.score >= 25)
  assert.equal(s.entities.length, 0)
})

test('hitting storm cloud reduces lives and triggers game over at 0 lives', () => {
  let s = createState('relax')
  s.lives = 1
  s.entities = [
    { id: 2, type: 'storm', x: WORLD.kiteX + 2, y: s.kiteY, baseY: s.kiteY, vx: -100, radius: 24, phase: 0 },
  ]
  s = stepGame(s, 0.016, false, () => 0.5)
  assert.equal(s.lastEvent, 'hit')
  assert.equal(s.lives, 0)
  assert.equal(s.over, true)
})

test('windLabel describes wind direction', () => {
  assert.match(windLabel(0.6), /nâng/)
  assert.match(windLabel(-0.6), /ép xuống/)
  assert.match(windLabel(0), /êm/)
})

test('ăn Luồng gió nâng kích hoạt 3 giây bất tử và hút sao gió', () => {
  let s = createState('relax')
  s.entities = [
    { id: 10, type: 'vortex', x: WORLD.kiteX + 2, y: s.kiteY, baseY: s.kiteY, vx: -100, radius: 19, phase: 0 },
  ]
  s = stepGame(s, 0.016, false, () => 0.5)
  assert.equal(s.lastEvent, 'vortex')
  assert.equal(s.glideTimer, GLIDE_DURATION)

  // Miễn sát thương khi chạm chim trời và mây sét trong lúc glideTimer > 0
  s.entities = [
    { id: 11, type: 'storm', x: WORLD.kiteX + 2, y: s.kiteY, baseY: s.kiteY, vx: -100, radius: 24, phase: 0 },
    { id: 12, type: 'star', x: WORLD.kiteX + 80, y: s.kiteY + 40, baseY: s.kiteY + 40, vx: -100, radius: 15, phase: 0 },
  ]
  const livesBefore = s.lives
  const starDistBefore = Math.hypot(80, 40)
  s = stepGame(s, 0.04, false, () => 0.5)
  assert.equal(s.lives, livesBefore)
  const starAfter = s.entities.find(e => e.id === 12)
  assert.ok(starAfter)
  const starDistAfter = Math.hypot(starAfter.x - WORLD.kiteX, starAfter.y - s.kiteY)
  assert.ok(starDistAfter < starDistBefore, 'sao gió phải bị hút lại gần diều')
})

test('KITE_STYLES có đủ 3 mẫu diều dân gian', () => {
  assert.deepEqual(Object.keys(KITE_STYLES), ['flute', 'phoenix', 'carp'])
})
