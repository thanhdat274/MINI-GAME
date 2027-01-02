import test from 'node:test'
import assert from 'node:assert/strict'
import {
  GROUND_Y,
  PLAYER_X,
  STAND_H,
  DUCK_H,
  MAGNET_DURATION,
  createRunnerState,
  jump,
  setDuck,
  getPlayerBox,
  boxesOverlap,
  stepRunner,
} from './rules.mjs'

test('jump hỗ trợ nhảy đôi (Double Jump) tối đa 2 lần trên không', () => {
  const st = createRunnerState('normal')
  assert.equal(jump(st), true)
  assert.equal(st.player.onGround, false)
  assert.equal(jump(st), true) // nhảy đôi trên không
  assert.equal(jump(st), false) // hết lượt nhảy
})

test('setDuck thu nhỏ chiều cao hitbox khi đang ở mặt đất', () => {
  const st = createRunnerState('normal')
  const standBox = getPlayerBox(st.player)
  setDuck(st, true)
  const duckBox = getPlayerBox(st.player)
  assert.ok(duckBox.h < standBox.h)
  assert.equal(standBox.h, STAND_H - 6)
  assert.equal(duckBox.h, DUCK_H - 6)
})

test('boxesOverlap phát hiện va chạm AABB chính xác', () => {
  assert.equal(boxesOverlap({ x: 0, y: 0, w: 20, h: 20 }, { x: 10, y: 10, w: 20, h: 20 }), true)
  assert.equal(boxesOverlap({ x: 0, y: 0, w: 20, h: 20 }, { x: 25, y: 0, w: 20, h: 20 }), false)
})

test('khiên bảo vệ đỡ 1 cú va chạm không bị thua', () => {
  const st = createRunnerState('normal')
  st.player.shield = true
  st.obstacles.push({ x: PLAYER_X + 10, y: GROUND_Y - 36, w: 30, h: 36, kind: 'low' })
  stepRunner(st, 0.02)
  assert.equal(st.over, false)
  assert.equal(st.player.shield, false)
  assert.ok(st.player.invuln > 0)
})

test('va chạm khi không có khiên sẽ kết thúc ván', () => {
  const st = createRunnerState('normal')
  st.obstacles.push({ x: PLAYER_X + 10, y: GROUND_Y - 36, w: 30, h: 36, kind: 'low' })
  stepRunner(st, 0.02)
  assert.equal(st.over, true)
})

test('ăn xu cộng điểm và số xu', () => {
  const st = createRunnerState('normal')
  st.items.push({ x: PLAYER_X + 15, y: GROUND_Y - 25, r: 12, kind: 'coin' })
  stepRunner(st, 0.02)
  assert.equal(st.coins, 1)
  assert.ok(st.score >= 15)
})

test('ăn nam châm kích hoạt 5 giây và tự hút xu gần đó về phía nhân vật', () => {
  const st = createRunnerState('normal', 'robot')
  assert.equal(st.character, 'robot')
  st.items.push({ x: PLAYER_X + 15, y: GROUND_Y - 25, r: 14, kind: 'magnet' })
  stepRunner(st, 0.02)
  assert.equal(st.player.magnetTime, MAGNET_DURATION)

  // Đặt 1 xu ở phía trên cách nhân vật ~120px
  const coin = { x: PLAYER_X + 100, y: GROUND_Y - 120, r: 11, kind: 'coin' }
  st.items.push(coin)
  const startY = coin.y
  stepRunner(st, 0.04)
  assert.ok(coin.y > startY, 'xu phải bị hút về phía nhân vật')
  assert.ok(st.player.magnetTime < MAGNET_DURATION)
})
