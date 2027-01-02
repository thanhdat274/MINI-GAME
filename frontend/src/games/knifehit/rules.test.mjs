import test from 'node:test'
import assert from 'node:assert/strict'
import {
  TWO_PI,
  KNIFE_SKINS,
  isSkinUnlocked,
  normalizeAngle,
  angleDiff,
  checkKnifeCollision,
  checkAppleHit,
  createStage,
  stepTargetRotation,
} from './rules.mjs'

test('normalizeAngle và angleDiff tính góc chính xác qua mốc 0/2π', () => {
  assert.ok(Math.abs(normalizeAngle(-0.5) - (TWO_PI - 0.5)) < 1e-9)
  assert.ok(Math.abs(angleDiff(0.05, TWO_PI - 0.05) - 0.1) < 1e-9)
})

test('checkKnifeCollision phát hiện va chạm dao cắm sẵn', () => {
  const stuck = [0.5, 2.0]
  assert.equal(checkKnifeCollision(0.6, stuck, 0.21), true)
  assert.equal(checkKnifeCollision(1.2, stuck, 0.21), false)
})

test('checkAppleHit phát hiện chém trúng táo chưa cắt', () => {
  const apples = [{ angle: 1.0, sliced: false }, { angle: 3.0, sliced: true }]
  assert.equal(checkAppleHit(1.1, apples, 0.24), 0)
  assert.equal(checkAppleHit(3.05, apples, 0.24), -1)
})

test('createStage sinh Boss ở mỗi 5 màn', () => {
  const s4 = createStage(4, 'normal', () => 0.4)
  assert.equal(s4.isBoss, false)
  assert.equal(s4.boss, null)

  const s5 = createStage(5, 'normal', () => 0.4)
  assert.equal(s5.isBoss, true)
  assert.equal(s5.boss.name, 'Dưa hấu khổng lồ')
})

test('stepTargetRotation cập nhật góc quay khúc gỗ', () => {
  const st = createStage(1, 'normal', () => 0.5)
  const before = st.angle
  stepTargetRotation(st, 0.05)
  assert.notEqual(st.angle, before)
})

test('isSkinUnlocked mở khóa skin dao theo số táo tích lũy', () => {
  assert.equal(isSkinUnlocked('classic', 0), true)
  assert.equal(isSkinUnlocked('sword', 0), false)
  assert.equal(isSkinUnlocked('sword', KNIFE_SKINS.sword.cost), true)
  assert.equal(isSkinUnlocked('crystal', 20), false)
  assert.equal(isSkinUnlocked('crystal', KNIFE_SKINS.crystal.cost), true)
})
