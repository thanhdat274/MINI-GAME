import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CENTER,
  ARENA_R,
  BALL_R,
  CONFIG,
  POWERUP_DURATION,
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


test('ăn vật phẩm mở rộng thanh đỡ, làm chậm bóng và nhân đôi điểm hoạt động đúng', () => {
  // wide powerup
  const s1 = createInitialState('classic', () => 0.5)
  s1.star = { x: CENTER + 10, y: CENTER, r: 13, kind: 'wide' }
  s1.ball = { x: CENTER, y: CENTER, vx: 100, vy: 0, r: BALL_R, speed: 100 }
  const r1 = stepGame(s1, {}, 0.02, () => 0.9)
  assert.ok(r1.events.includes('powerup'))
  assert.equal(r1.state.effects.wide, POWERUP_DURATION.wide)
  assert.ok(r1.state.paddleArc > CONFIG.classic.paddleArc)

  // slow powerup reduces ball displacement
  const s2 = createInitialState('classic', () => 0.5)
  s2.ball = { x: CENTER, y: CENTER, vx: 200, vy: 0, r: BALL_R, speed: 200 }
  s2.star = null
  const normal = stepGame(s2, {}, 0.02, () => 0.9).state
  const slowed = stepGame({ ...s2, effects: { wide: 0, slow: 5, double: 0 } }, {}, 0.02, () => 0.9).state
  assert.ok(slowed.ball.x - CENTER < normal.ball.x - CENTER)

  // double powerup doubles hit score
  const s3 = createInitialState('classic', () => 0.5)
  s3.paddleAngle = 0
  s3.effects = { wide: 0, slow: 0, double: 8 }
  s3.ball = { x: CENTER + ARENA_R - BALL_R - 1, y: CENTER, vx: 200, vy: 0, r: BALL_R, speed: 200 }
  const r3 = stepGame(s3, {}, 0.02, () => 0.9)
  assert.equal(r3.state.score, 2)
})
