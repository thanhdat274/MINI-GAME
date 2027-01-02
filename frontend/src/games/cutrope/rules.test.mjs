import test from 'node:test'
import assert from 'node:assert/strict'
import {
  LEVELS,
  WIDTH,
  HEIGHT,
  createLevelState,
  segmentsIntersect,
  pointToSegmentDist,
  cutRopesBySwipe,
  cutRopeAtPoint,
  popBalloonAtPoint,
  triggerAirCushionAtPoint,
  stepPhysics,
} from './rules.mjs'

test('Có đủ 18 màn chơi hợp lệ với 3 ngôi sao và 1-3 dây treo', () => {
  assert.equal(LEVELS.length, 18)
  for (const lvl of LEVELS) {
    assert.equal(lvl.stars.length, 3)
    assert.ok(lvl.ropes.length >= 1 && lvl.ropes.length <= 3)
    assert.ok(lvl.candy.x > 0 && lvl.candy.x < WIDTH)
    assert.ok(lvl.candy.y > 0 && lvl.candy.y < HEIGHT)
    assert.ok(lvl.frog.x > 0 && lvl.frog.x < WIDTH)
    assert.ok(lvl.frog.y > 0 && lvl.frog.y < HEIGHT)
  }
})

test('segmentsIntersect và pointToSegmentDist hoạt động chính xác', () => {
  assert.equal(
    segmentsIntersect({ x: 0, y: 50 }, { x: 100, y: 50 }, { x: 50, y: 0 }, { x: 50, y: 100 }),
    true
  )
  assert.equal(
    segmentsIntersect({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }, { x: 10, y: 10 }),
    false
  )
  assert.equal(pointToSegmentDist({ x: 50, y: 10 }, { x: 0, y: 0 }, { x: 100, y: 0 }), 10)
})

test('Màn 1: cắt dây cho kẹo rơi ăn đủ 3 sao và vào miệng ếch', () => {
  let state = createLevelState(0)
  const { state: afterCut, cutCount } = cutRopesBySwipe(
    state,
    { x: 140, y: 100 },
    { x: 220, y: 100 }
  )
  assert.equal(cutCount, 1)
  assert.equal(afterCut.ropes[0].cut, true)

  state = afterCut
  for (let i = 0; i < 240 && state.status === 'playing'; i++) {
    state = stepPhysics(state, 1 / 60)
  }
  assert.equal(state.status, 'won')
  assert.equal(state.starsCollected, 3)
})

test('cutRopeAtPoint cắt được dây khi bấm trực tiếp', () => {
  const state = createLevelState(0)
  const { state: next, cutCount } = cutRopeAtPoint(state, { x: 185, y: 100 }, 18)
  assert.equal(cutCount, 1)
  assert.equal(next.ropes[0].cut, true)
})

test('Bóng bay nâng kẹo lên và có thể bấm để làm vỡ', () => {
  let state = createLevelState(5) // Màn 6 có bóng bay
  const { state: cutState } = cutRopeAtPoint(state, { x: 180, y: 290 }, 20)
  state = cutState
  const startY = state.candy.y
  for (let i = 0; i < 30; i++) {
    state = stepPhysics(state, 1 / 60)
  }
  assert.ok(state.candy.y < startY, 'Kẹo phải được bóng bay nâng lên')

  const { state: poppedState, popped } = popBalloonAtPoint(state, { x: state.candy.x, y: state.candy.y })
  assert.equal(popped, true)
  assert.equal(poppedState.balloons[0].popped, true)
})

test('Đệm gió thổi đẩy viên kẹo bay theo hướng đệm', () => {
  const state = createLevelState(12) // Màn 13 có đệm gió hướng sang phải
  assert.ok(state.cushions.length >= 1)
  const c = state.cushions[0]
  const { state: afterPuff, triggered, pushed } = triggerAirCushionAtPoint(state, { x: c.x, y: c.y })
  assert.equal(triggered, true)
  assert.equal(pushed, true)
  assert.ok(afterPuff.candy.vx > 0, 'Kẹo phải được đẩy sang phải')
  assert.ok(afterPuff.cushions[0].puffTimer > 0)
})
