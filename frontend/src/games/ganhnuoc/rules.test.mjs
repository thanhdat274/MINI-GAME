import test from 'node:test'
import assert from 'node:assert/strict'
import { createRun, stepTrip, nextTrip, tiltZone, tripScore, SAFE_TILT, MAX_TILT } from './rules.mjs'

test('createRun khởi tạo đúng chế độ Cổ điển và Vô tận', () => {
  const classic = createRun('classic', 7)
  assert.equal(classic.mode, 'classic')
  assert.equal(classic.targetTrips, 5)
  assert.equal(classic.lives, 3)
  assert.equal(classic.water, 100)
  assert.equal(classic.status, 'playing')

  const endless = createRun('endless', 3)
  assert.equal(endless.mode, 'endless')
  assert.equal(endless.targetTrips, Infinity)
})

test('tiltZone phân loại đúng vùng an toàn, cảnh báo và nguy hiểm', () => {
  assert.equal(tiltZone(0), 'safe')
  assert.equal(tiltZone(SAFE_TILT), 'safe')
  assert.equal(tiltZone(-0.6), 'warn')
  assert.equal(tiltZone(0.85), 'danger')
})

test('nghiêng quá giới hạn sẽ đổ nước và mất tim, hết tim thì thua', () => {
  let state = createRun('classic', 1)
  state = { ...state, tilt: 0.98, tiltVel: 1.5 }
  state = stepTrip(state, 0.05, { steer: 1 })
  assert.equal(state.status, 'spilled')
  assert.equal(state.lives, 2)
  assert.equal(state.water, 0)
  assert.equal(Math.abs(state.tilt), MAX_TILT)

  state = nextTrip(state)
  assert.equal(state.status, 'playing')
  assert.equal(state.trip, 1)
  assert.equal(state.water, 100)

  state = { ...state, lives: 1, tilt: -0.98, tiltVel: -1.5 }
  state = stepTrip(state, 0.05, { steer: -1 })
  assert.equal(state.status, 'lost')
  assert.equal(state.lives, 0)
})

test('qua cầu thành công cộng điểm và hoàn thành 5 gánh ở Cổ điển sẽ thắng', () => {
  let state = createRun('classic', 2)
  for (let i = 0; i < 5; i++) {
    state = { ...state, progress: 0.995, tilt: 0.1, tiltVel: 0, water: 95 }
    state = stepTrip(state, 0.05, { steer: 0, boost: true })
    if (i < 4) {
      assert.equal(state.status, 'trip_done')
      assert.equal(state.delivered, i + 1)
      assert.ok(state.lastGain >= tripScore(95, i + 1, i + 1) - 2)
      state = nextTrip(state)
      assert.equal(state.trip, i + 2)
    } else {
      assert.equal(state.status, 'won')
      assert.equal(state.delivered, 5)
    }
  }
})
