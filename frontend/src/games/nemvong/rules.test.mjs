import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computeTargetFromAim,
  createInitialState,
  launchRing,
  resolveRingLanding,
  stepRing,
} from './rules.mjs'

test('createInitialState tạo đủ 12 cổ chai ở 3 hàng và đúng số vòng', () => {
  const classic = createInitialState('classic')
  assert.equal(classic.ringsLeft, 10)
  assert.equal(classic.pegs.length, 12)
  assert.equal(classic.pegs.filter(p => p.kind === 'gold').length, 1)

  const endless = createInitialState('endless')
  assert.equal(endless.ringsLeft, 5)
})

test('computeTargetFromAim tính tọa độ hợp lệ theo hướng và lực', () => {
  const near = computeTargetFromAim(0, 0.2)
  const far = computeTargetFromAim(0, 1.0)
  assert.ok(far.targetY < near.targetY)

  const left = computeTargetFromAim(-1, 0.6)
  const right = computeTargetFromAim(1, 0.6)
  assert.ok(left.targetX < right.targetX)
})

test('launchRing, stepRing và resolveRingLanding tính điểm trúng chai Vàng', () => {
  let s = createInitialState('endless')
  const gold = s.pegs.find(p => p.kind === 'gold')
  s = launchRing(s, gold.x, gold.y)
  assert.equal(s.phase, 'flying')
  assert.equal(s.ringsLeft, 4)

  let done = false
  let ring = s.activeRing
  for (let i = 0; i < 60 && !done; i++) {
    const res = stepRing(ring, 1 / 60)
    ring = res.ring
    done = res.done
  }
  assert.equal(done, true)

  s = resolveRingLanding({ ...s, activeRing: ring })
  assert.equal(s.score, 100)
  assert.equal(s.hits, 1)
  // Chế độ vô tận: trúng chai Vàng được +2 vòng (4 + 2 = 6)
  assert.equal(s.ringsLeft, 6)
  assert.equal(s.phase, 'aiming')
})

test('hết vòng chuyển sang trạng thái over', () => {
  let s = createInitialState('classic')
  s = { ...s, ringsLeft: 1 }
  s = launchRing(s, 130, 140) // ném trượt xa tất cả chai
  s = resolveRingLanding(s)
  assert.equal(s.ringsLeft, 0)
  assert.equal(s.phase, 'over')
})
