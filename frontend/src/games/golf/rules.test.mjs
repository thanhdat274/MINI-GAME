import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BALL_R,
  BORDER,
  COURSE_H,
  COURSE_W,
  COURSES,
  MAPS,
  MAX_POWER,
  advanceTurn,
  chooseBotShot,
  distanceToHole,
  formatRelativePar,
  insideOutline,
  isBallMoving,
  newMatch,
  nextHole,
  pickHoles,
  scoreLabel,
  stepPhysics
} from './rules.mjs'

test('every map has 9 holes with valid bounds, par, tee and hole', () => {
  assert.equal(MAPS.length, 8)
  for (const m of MAPS) assert.equal(m.holes.length, 9, m.name)
  assert.equal(new Set(COURSES.map(c => c.name)).size, COURSES.length)
  for (const c of COURSES) {
    assert.ok(c.par >= 2 && c.par <= 5, `course ${c.id} par valid`)
    assert.ok(c.tee.x > BORDER && c.tee.x < COURSE_W - BORDER)
    assert.ok(c.tee.y > BORDER && c.tee.y < COURSE_H - BORDER)
    assert.ok(c.hole.x > BORDER && c.hole.x < COURSE_W - BORDER)
    assert.ok(c.hole.y > BORDER && c.hole.y < COURSE_H - BORDER)
    assert.ok(insideOutline(c, c.tee.x, c.tee.y) && insideOutline(c, c.hole.x, c.hole.y), c.id)
    assert.ok(Number.isFinite(distanceToHole(c, c.tee.x, c.tee.y)), `${c.id} có đường tới lỗ`)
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

function rng(seed) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
}

test('mọi hố đều đánh vào lỗ được trong giới hạn gậy và bóng luôn dừng', () => {
  for (const c of COURSES) {
    const random = rng(11)
    let done = false
    for (let round = 0; round < 3 && !done; round++) {
      const b = { ...c.tee, vx: 0, vy: 0, strokes: 0, inHole: false, portalCooldown: 0 }
      let time = round
      while (!b.inHole && b.strokes < 10) {
        const { angle, power } = chooseBotShot(b, c, 'medium', time, random)
        Object.assign(b, { lastX: b.x, lastY: b.y, roll: 0, rest: 0, strokes: b.strokes + 1, vx: Math.cos(angle) * power, vy: Math.sin(angle) * power })
        let frames = 0
        while (isBallMoving(b)) {
          stepPhysics(b, c, time, 1)
          time += 1 / 60
          assert.ok(++frames < 1000, `${c.id} bóng lăn mãi`)
        }
        assert.ok(insideOutline(c, b.x, b.y), `${c.id} bóng ra ngoài sân`)
      }
      done = b.inHole
    }
    assert.ok(done, `${c.id} ${c.name}`)
  }
})

test('sân ngẫu nhiên không trùng hố, sân thường giữ đúng thứ tự', () => {
  assert.equal(new Set(pickHoles('mix', 9, rng(3))).size, 9)
  assert.deepEqual(pickHoles('space', 3), MAPS.find(m => m.id === 'space').holes.slice(0, 3))
  assert.equal(newMatch({ map: 'snow' }).holes[0].map, 'snow')
})

test('hố đen nuốt bóng, vùng đẩy hất bóng ra, băng tăng tốc đẩy bóng', () => {
  const bare = { ...COURSES[0], walls: [] }
  const make = (x, y, vx = 1) => ({ x, y, vx, vy: 0, lastX: 100, lastY: 240, strokes: 1, inHole: false, portalCooldown: 0 })
  const hole = make(400, 240)
  assert.ok(stepPhysics(hole, { ...bare, wells: [{ x: 402, y: 240, r: 100, pull: 0.1 }] }).events.includes('void'))
  assert.deepEqual([hole.x, hole.strokes], [100, 2])
  const pushed = make(400, 240)
  stepPhysics(pushed, { ...bare, wells: [{ x: 430, y: 240, r: 100, pull: -0.2 }] })
  assert.ok(pushed.vx < 0.9)
  const fast = make(400, 240)
  assert.ok(stepPhysics(fast, { ...bare, boosts: [{ x: 350, y: 200, w: 100, h: 80, ax: 0.2, ay: 0 }] }).events.includes('boost'))
  assert.ok(fast.vx > 1.1)
})

test('cánh quay hất bóng đứng cạnh nó', () => {
  const course = { ...COURSES[0], walls: [], spinners: [{ x: 400, y: 240, len: 100, speed: 3, arms: 1 }] }
  const b = { x: 470, y: 250, vx: 0, vy: 0.1, lastX: 470, lastY: 250, strokes: 1, inHole: false, portalCooldown: 0 }
  stepPhysics(b, course, 0, 1)
  assert.ok(b.vy > 1)
})
