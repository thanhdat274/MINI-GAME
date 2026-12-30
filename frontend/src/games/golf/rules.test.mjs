import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BALL_R,
  BORDER,
  COURSE_H,
  COURSE_W,
  COURSES,
  MAX_POWER,
  advanceTurn,
  chooseBotShot,
  formatRelativePar,
  newMatch,
  nextHole,
  scoreLabel,
  stepPhysics
} from './rules.mjs'

test('all 9 courses have valid bounds, par, tee and hole', () => {
  assert.equal(COURSES.length, 9)
  for (const c of COURSES) {
    assert.ok(c.par >= 2 && c.par <= 5, `course ${c.id} par valid`)
    assert.ok(c.tee.x > BORDER && c.tee.x < COURSE_W - BORDER)
    assert.ok(c.tee.y > BORDER && c.tee.y < COURSE_H - BORDER)
    assert.ok(c.hole.x > BORDER && c.hole.x < COURSE_W - BORDER)
    assert.ok(c.hole.y > BORDER && c.hole.y < COURSE_H - BORDER)
  }
})

test('scoreLabel and formatRelativePar return expected strings', () => {
  assert.equal(scoreLabel(1, 3), 'Hole-in-one!')
  assert.equal(scoreLabel(2, 4), 'Eagle!')
  assert.equal(scoreLabel(2, 3), 'Birdie!')
  assert.equal(scoreLabel(3, 3), 'Par')
  assert.equal(scoreLabel(4, 3), 'Bogey')
  assert.equal(scoreLabel(5, 3), 'Double Bogey')
  assert.equal(scoreLabel(6, 3), '+3')

  assert.equal(formatRelativePar(0), 'E')
  assert.equal(formatRelativePar(-2), '-2')
  assert.equal(formatRelativePar(3), '+3')
})

test('stepPhysics moves ball and slows to stop under friction', () => {
  const course = { ...COURSES[0], walls: [], segments: [], bumpers: [], movers: [], portals: [], water: [], sand: [], ice: [], slopes: [] }
  const ball = { x: 100, y: 240, vx: 6, vy: 0, lastX: 100, lastY: 240, strokes: 1, inHole: false, portalCooldown: 0 }
  for (let i = 0; i < 600; i++) stepPhysics(ball, course, i * 0.016, 1)
  assert.ok(ball.x > 300)
  assert.equal(ball.vx, 0)
  assert.equal(ball.vy, 0)
})

test('stepPhysics bounces off outer wall', () => {
  const course = { ...COURSES[0], walls: [], segments: [], bumpers: [], movers: [], portals: [], water: [], sand: [], ice: [], slopes: [] }
  const ball = { x: BORDER + BALL_R + 2, y: 240, vx: -8, vy: 0, lastX: 100, lastY: 240, strokes: 1, inHole: false, portalCooldown: 0 }
  const { events } = stepPhysics(ball, course, 0, 1)
  assert.ok(events.includes('wall'))
  assert.ok(ball.vx > 0)
})

test('stepPhysics teleports through portal and resets on water', () => {
  const portalCourse = COURSES[6]
  const p = portalCourse.portals[0]
  const b1 = { x: p.ax, y: p.ay, vx: 3, vy: 0, lastX: 110, lastY: 365, strokes: 1, inHole: false, portalCooldown: 0 }
  const r1 = stepPhysics(b1, portalCourse, 0, 1)
  assert.ok(r1.events.includes('portal'))
  assert.ok(Math.hypot(b1.x - p.bx, b1.y - p.by) < 10)

  const waterCourse = COURSES[3]
  const w = waterCourse.water[0]
  const b2 = { x: w.x + 20, y: w.y + 20, vx: 2, vy: 0, lastX: 100, lastY: 240, strokes: 1, inHole: false, portalCooldown: 0 }
  const r2 = stepPhysics(b2, waterCourse, 0, 1)
  assert.ok(r2.events.includes('water'))
  assert.equal(b2.x, 100)
  assert.equal(b2.y, 240)
  assert.equal(b2.strokes, 2)
})

test('stepPhysics captures ball in hole at low speed', () => {
  const course = COURSES[0]
  const ball = { x: course.hole.x - 4, y: course.hole.y, vx: 1.5, vy: 0, lastX: 110, lastY: 240, strokes: 1, inHole: false, portalCooldown: 0 }
  const { events } = stepPhysics(ball, course, 0, 1)
  assert.ok(events.includes('hole'))
  assert.equal(ball.inHole, true)
  assert.equal(ball.x, course.hole.x)
})

test('advanceTurn and nextHole complete a 3-hole match', () => {
  let state = newMatch({ mode: 'solo', holesCount: 3 })
  for (let h = 0; h < 3; h++) {
    state.balls[0].inHole = true
    state.balls[0].strokes = 2
    state = advanceTurn(state)
    if (h < 2) {
      assert.equal(state.status, 'hole-done')
      state = nextHole(state)
      assert.equal(state.status, 'aiming')
      assert.equal(state.holeIndex, h + 1)
    } else {
      assert.equal(state.status, 'match-done')
      assert.equal(state.players[0].total, 6)
    }
  }
})

test('chooseBotShot returns valid angle and power', () => {
  const ball = { x: 110, y: 240 }
  const shot = chooseBotShot(ball, COURSES[0], 'medium')
  assert.ok(Number.isFinite(shot.angle))
  assert.ok(shot.power > 0 && shot.power <= MAX_POWER)
})
