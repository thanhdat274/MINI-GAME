import test from 'node:test'
import assert from 'node:assert/strict'
import {
  GROUND_Y,
  HOLE_X,
  SWEET_Y_CENTER,
  TOTAL_TURNS,
  computeDistanceMeters,
  createInitialState,
  evaluateSwing,
  evaluateTap,
  finishTurn,
  nextTurn,
  simulateBotTurn,
  stepStickPhysics,
} from './rules.mjs'

test('createInitialState khởi tạo đúng trạng thái ban đầu', () => {
  const s = createInitialState('solo', 'normal', () => 0.5)
  assert.equal(s.mode, 'solo')
  assert.equal(s.turn, 1)
  assert.equal(s.totalTurns, TOTAL_TURNS)
  assert.equal(s.phase, 'tap_power')
  assert.equal(s.wind, 0)
  assert.equal(s.playerTotal, 0)
})

test('evaluateTap xử lý lực yếu và lực tối ưu', () => {
  const weak = evaluateTap(0.05)
  assert.equal(weak.ok, false)
  assert.equal(weak.launchVy, 0)

  const perfect = evaluateTap(0.82)
  assert.equal(perfect.ok, true)
  assert.equal(perfect.quality, 1)
  assert.ok(perfect.launchVy < -500)
})

test('evaluateSwing phân biệt trúng tâm, trượt và ảnh hưởng của gió', () => {
  const miss = evaluateSwing(50, 0.8, 0)
  assert.equal(miss.hit, false)

  const hitNoWind = evaluateSwing(SWEET_Y_CENTER, 1, 0)
  assert.equal(hitNoWind.hit, true)
  assert.equal(hitNoWind.label, 'Tuyệt đỉnh!')

  const hitTailWind = evaluateSwing(SWEET_Y_CENTER, 1, 3)
  assert.ok(hitTailWind.vx > hitNoWind.vx)
})

test('stepStickPhysics đưa thanh khăng chạm đất và dừng lại', () => {
  let stick = { x: HOLE_X, y: 240, vx: 380, vy: -220, angle: 0, vAngle: 8, bounces: 0 }
  let landed = false
  for (let i = 0; i < 600 && !landed; i++) {
    const res = stepStickPhysics(stick, 1.0, 1 / 60)
    stick = res.stick
    landed = res.landed
  }
  assert.equal(landed, true)
  assert.ok(stick.y <= GROUND_Y)
  assert.ok(computeDistanceMeters(stick.x) > 10)
})

test('finishTurn và nextTurn hoạt động đúng cho chế độ 1v1', () => {
  let s = createInitialState('bot', 'hard', () => 0.5)
  for (let t = 1; t <= TOTAL_TURNS; t++) {
    s = finishTurn(s, 45.5, 'Đánh chuẩn!', 0.9, () => 0.5)
    if (t < TOTAL_TURNS) {
      assert.equal(s.phase, 'turn_result')
      s = nextTurn(s, () => 0.5)
      assert.equal(s.turn, t + 1)
      assert.equal(s.phase, 'tap_power')
    }
  }
  assert.equal(s.phase, 'over')
  assert.equal(s.playerScores.length, TOTAL_TURNS)
  assert.equal(s.botScores.length, TOTAL_TURNS)
  assert.ok(s.playerTotal > 200)
  assert.ok(simulateBotTurn('easy', 0, () => 0.5).distance < simulateBotTurn('hard', 0, () => 0.5).distance)
})
