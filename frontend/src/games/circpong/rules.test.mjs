import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CENTER,
  ARENA_R,
  BALL_R,
  CONFIG,
  angleDiff,
  createInitialState,
  stepGame,
} from './rules.mjs'

test('khởi tạo đúng thông số cho chế độ Cổ điển và Siêu tốc', () => {
  const c = createInitialState('classic', () => 0.5)
  const t = createInitialState('turbo', () => 0.5)
  assert.equal(c.ball.speed, CONFIG.classic.startSpeed)
  assert.equal(t.ball.speed, CONFIG.turbo.startSpeed)
  assert.ok(t.ball.speed > c.ball.speed)
  assert.ok(t.paddleArc < c.paddleArc)
})

test('đỡ bóng trúng thanh đỡ làm bóng nảy ngược vào trong và tăng tốc', () => {
  const s = createInitialState('classic', () => 0.5)
  s.paddleAngle = 0
  s.ball = {
    x: CENTER + ARENA_R - BALL_R - 1,
    y: CENTER,
    vx: 200,
    vy: 0,
    r: BALL_R,
    speed: 200,
  }

  const { state: next, events } = stepGame(s, {}, 0.02, () => 0.5)
  assert.ok(events.includes('hit'))
  assert.equal(next.hits, 1)
  assert.equal(next.score, 1)
  assert.ok(next.ball.vx < 0)
  assert.ok(next.ball.speed > 200)
  assert.equal(next.done, false)
})

test('bóng bay qua chỗ không có thanh đỡ sẽ kết thúc ván', () => {
  const s = createInitialState('classic', () => 0.5)
  s.paddleAngle = Math.PI // Thanh đỡ ở bên trái
  s.ball = {
    x: CENTER + ARENA_R + BALL_R + 2,
    y: CENTER,
    vx: 200,
    vy: 0,
    r: BALL_R,
    speed: 200,
  }

  const { state: next, events } = stepGame(s, {}, 0.02, () => 0.5)
  assert.ok(events.includes('miss'))
  assert.equal(next.done, true)
})

test('ăn sao thưởng cộng 5 điểm và sinh sao mới', () => {
  const s = createInitialState('classic', () => 0.5)
  s.star = { x: CENTER + 10, y: CENTER, r: 13 }
  s.ball = { x: CENTER, y: CENTER, vx: 100, vy: 0, r: BALL_R, speed: 100 }

  const { state: next, events } = stepGame(s, {}, 0.02, () => 0.25)
  assert.ok(events.includes('star'))
  assert.equal(next.score, 5)
  assert.equal(next.stars, 1)
})

test('angleDiff tính đúng khoảng cách góc qua ranh giới PI/-PI', () => {
  const d = angleDiff(Math.PI - 0.1, -Math.PI + 0.1)
  assert.ok(Math.abs(d + 0.2) < 1e-6)
})
