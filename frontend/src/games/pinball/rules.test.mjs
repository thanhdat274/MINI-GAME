import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ARCH_CX,
  ARCH_CY,
  ARCH_R,
  BALL_R,
  BALL_SAVER_DURATION,
  PLUNGER_WALL_X,
  RAMP,
  TABLE_H,
  TABLE_W,
  freshTable,
  launchPlunger,
  stepTable,
} from './rules.mjs'

test('plunger launch propels ball around top arch into playfield and starts ball saver', () => {
  let state = freshTable('neon')
  assert.equal(state.balls.length, 1)
  assert.equal(state.balls[0].inPlay, false)
  assert.ok(state.balls[0].x >= PLUNGER_WALL_X)

  state = launchPlunger(state, 0.95)
  assert.ok(state.balls[0].vy < -800, 'launched ball should have strong upward velocity')
  assert.equal(state.ballSaverTimer, BALL_SAVER_DURATION)
  assert.ok(state.events.some(e => e.type === 'launch'))

  // Step forward ~1.2 seconds and verify ball curves around top arch into playfield
  let enteredPlayfield = false
  for (let i = 0; i < 80; i++) {
    state = stepTable(state, 1 / 60)
    const b = state.balls[0]
    if (b && b.inPlay && b.x < PLUNGER_WALL_X) {
      enteredPlayfield = true
      break
    }
  }
  assert.ok(enteredPlayfield, 'ball should curve around top arch into the playfield')
})

test('wall and top arch containment keeps fast ball inside table bounds', () => {
  let state = freshTable('vu_tru')
  // Launch a very fast ball diagonally toward top-left arch & walls
  state.balls[0] = { id: 1, x: 180, y: 120, vx: -950, vy: -950, r: BALL_R, inPlay: true }

  for (let i = 0; i < 120; i++) {
    state = stepTable(state, 1 / 60)
    for (const b of state.balls) {
      assert.ok(b.x >= 12 + BALL_R - 0.5, `ball escaped left wall: x=${b.x}`)
      assert.ok(b.x <= 348 - BALL_R + 0.5, `ball escaped right wall: x=${b.x}`)
      assert.ok(b.y >= 8 + BALL_R - 0.5, `ball escaped top wall: y=${b.y}`)
      if (b.y <= ARCH_CY) {
        const dist = Math.hypot(b.x - ARCH_CX, b.y - ARCH_CY)
        assert.ok(dist <= ARCH_R - BALL_R + 1.5, `ball escaped top arch: dist=${dist}`)
      }
    }
  }
})

test('bumper collision bounces ball energetically, increments score by 100, and sets flash timer', () => {
  let state = freshTable('neon')
  const bumper = state.bumpers[0]
  // Place ball just above bumper heading straight into it
  state.balls[0] = {
    id: 1,
    x: bumper.x,
    y: bumper.y - bumper.r - BALL_R - 2,
    vx: 0,
    vy: 260,
    r: BALL_R,
    inPlay: true,
  }

  let hitBumper = false
  for (let i = 0; i < 6; i++) {
    state = stepTable(state, 1 / 60)
    if (state.events.some(e => e.type === 'bumper')) {
      hitBumper = true
      break
    }
  }

  assert.ok(hitBumper, 'ball should collide with bumper')
  assert.ok(state.score >= 100, `score should increase by at least 100, got ${state.score}`)
  assert.ok(state.bumpers[0].flash > 0, 'bumper flash timer should be active')
  assert.ok(state.balls[0].vy < -300, `ball should bounce upward off top of bumper, got vy=${state.balls[0].vy}`)
})

test('rising flipper applies strong upward impulse to ball', () => {
  let state = freshTable('neon')
  const left = state.flippers.left
  // Position ball directly above the middle-to-tip of the left flipper falling down onto it
  const midX = left.x + Math.cos(left.restAngle) * (left.length * 0.72)
  const midY = left.y + Math.sin(left.restAngle) * (left.length * 0.72) - BALL_R - left.radius - 1
  state.balls[0] = {
    id: 1,
    x: midX,
    y: midY,
    vx: 10,
    vy: 140,
    r: BALL_R,
    inPlay: true,
  }

  let kickedUp = false
  for (let i = 0; i < 8; i++) {
    state = stepTable(state, 1 / 60, { left: true })
    if (state.balls[0].vy < -350) {
      kickedUp = true
      break
    }
  }

  assert.ok(kickedUp, `rising flipper should launch ball upward, final vy=${state.balls[0].vy}`)
  assert.ok(state.flippers.left.angle < left.restAngle, 'left flipper should rotate upward')
})

test('knocking down all 3 side drop targets triggers MULTIBALL and x2 multiplier', () => {
  let state = freshTable('neon')
  assert.equal(state.balls.length, 1)
  assert.equal(state.multiplier, 1)

  // Knock down targets 0 and 1 first, then hit target 2 with the ball
  state.targets[0].down = true
  state.targets[1].down = true
  const t2 = state.targets[2]
  const ty = (t2.y1 + t2.y2) * 0.5
  state.balls[0] = {
    id: 1,
    x: t2.x2 + BALL_R + 5,
    y: ty,
    vx: -420,
    vy: 0,
    r: BALL_R,
    inPlay: true,
  }

  let multiballEvent = false
  for (let i = 0; i < 5; i++) {
    state = stepTable(state, 1 / 60)
    if (state.events.some(e => e.type === 'multiball')) {
      multiballEvent = true
      break
    }
  }

  assert.ok(multiballEvent, 'hitting the 3rd drop target should emit a multiball event')
  assert.equal(state.balls.length, 2, 'multiball should spawn a 2nd steel ball')
  assert.ok(state.multiplier >= 2, `multiplier should be at least 2x, got ${state.multiplier}`)
  assert.ok(state.multiballBanner > 0, 'multiball banner timer should be set')
})

test('ball saver rescues early drain, and losing all 3 balls triggers game over', () => {
  let state = freshTable('neon')
  state.ballSaverTimer = 3.0
  state.balls[0] = { id: 1, x: 164, y: TABLE_H + BALL_R * 3, vx: 0, vy: 200, r: BALL_R, inPlay: true }

  // Drain while Ball Saver is active -> rescued, still 3 balls left
  state = stepTable(state, 1 / 60)
  assert.ok(state.events.some(e => e.type === 'ball_saved'), 'early drain should trigger ball_saved')
  assert.equal(state.ballsLeft, 3, 'ball saver should not decrement ballsLeft')
  assert.equal(state.gameOver, false)

  // Now drain 3 balls with ballSaverTimer = 0 -> gameOver
  for (let loss = 1; loss <= 3; loss++) {
    state.ballSaverTimer = 0
    state.balls = [{ id: 10 + loss, x: 164, y: TABLE_H + BALL_R * 3, vx: 0, vy: 220, r: BALL_R, inPlay: true }]
    state = stepTable(state, 1 / 60)
    assert.equal(state.ballsLeft, 3 - loss)
  }

  assert.equal(state.gameOver, true, 'losing all 3 balls should trigger gameOver')
  assert.ok(state.events.some(e => e.type === 'game_over'))
  assert.equal(state.balls.length, 0)
})

test('đường dốc: đủ nhanh mới lên, chạy hết vòng thì thả bi bên trái, đi liên tiếp được nhân điểm', () => {
  const shot = vy => ({ id: 1, x: RAMP.x, y: RAMP.y + 8, vx: 0, vy, r: BALL_R, inPlay: true })
  let slow = freshTable('neon')
  slow.balls[0] = shot(-200)
  slow = stepTable(slow, 1 / 60)
  assert.equal(slow.score, 0, 'bi chậm không lên được dốc')

  let state = freshTable('neon')
  state.balls[0] = shot(-600)
  state = stepTable(state, 1 / 60)
  assert.deepEqual(state.events.find(e => e.type === 'ramp'), { type: 'ramp', combo: 1, points: 300 })
  for (let i = 0; i < 200 && state.balls[0].ramp != null; i++) state = stepTable(state, 1 / 60)
  assert.equal(state.balls[0].ramp, null)
  assert.ok(state.balls[0].x < 60, 'bi được thả ở bên trái')
  assert.equal(state.score, 300, 'trên dốc không chạm gì khác')

  state.balls[0] = shot(-600)
  state = stepTable(state, 1 / 60)
  assert.equal(state.score, 900, 'lần thứ hai liên tiếp được ×2')
})

test('table dimensions and themes are valid', () => {
  const neon = freshTable('neon')
  const space = freshTable('vu_tru')
  assert.equal(neon.width, TABLE_W)
  assert.equal(neon.height, TABLE_H)
  assert.equal(space.theme, 'vu_tru')
  assert.notEqual(neon.gravity, space.gravity)
})
