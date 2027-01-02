import test from 'node:test'
import assert from 'node:assert/strict'
import { SWING_BOUND, THEMES, getBlockHue, createStackState, stepMovingBlock, placeBlock } from './rules.mjs'

test('stepMovingBlock di chuyển và đảo chiều ở biên', () => {
  const st = createStackState('classic')
  st.moving.x = SWING_BOUND - 0.01
  st.moving.dir = 1
  stepMovingBlock(st, 0.05)
  assert.equal(st.moving.dir, -1)
})

test('placeBlock chuẩn khít (Perfect) tăng combo và giữ nguyên kích thước', () => {
  const st = createStackState('classic')
  st.moving.x = 0.02
  const res = placeBlock(st)
  assert.equal(res.ok, true)
  assert.equal(res.perfect, true)
  assert.equal(res.combo, 1)
  assert.equal(res.cut, null)
  assert.equal(st.score, 1)
  assert.equal(st.moving.axis, 'z')
})

test('placeBlock lệch một phần sẽ cắt phần thừa và thu nhỏ khối', () => {
  const st = createStackState('classic')
  st.moving.x = 0.3
  const res = placeBlock(st)
  assert.equal(res.ok, true)
  assert.equal(res.perfect, false)
  assert.ok(Math.abs(res.placed.w - 0.7) < 1e-6)
  assert.ok(Math.abs(res.cut.w - 0.3) < 1e-6)
})

test('placeBlock lệch hoàn toàn sẽ kết thúc ván', () => {
  const st = createStackState('classic')
  st.moving.x = 1.2
  const res = placeBlock(st)
  assert.equal(res.ok, false)
  assert.equal(st.over, true)
})

test('createStackState hỗ trợ các chủ đề màu tháp khác nhau', () => {
  const st = createStackState('classic', 'ice')
  assert.equal(st.themeId, 'ice')
  assert.equal(st.blocks[0].hue, getBlockHue('ice', 0))
  assert.ok(Object.keys(THEMES).length >= 4)
})
