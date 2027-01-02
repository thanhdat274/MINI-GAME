import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BASE_HOOP_X,
  BASE_HOOP_Y,
  GRAVITY,
  ARC,
  ZONES,
  setZone,
  START_X,
  START_Y,
  comboMultiplier,
  swishMultiplier,
  freshGame,
  resetBall,
  shootBall,
  stepGame,
} from './rules.mjs'

function sim(state, seconds, dt = 1 / 60, rng = () => 0.5) {
  const allEvents = []
  let s = state
  const frames = Math.round(seconds / dt)
  for (let i = 0; i < frames; i++) {
    s = stepGame(s, dt, rng)
    if (s.events.length) allEvents.push(...s.events)
    if (s.over) break
  }
  return { state: s, events: allEvents }
}

test('parabolic gravity arc follows kinematics', () => {
  let g = freshGame({ mode: 'arcade' })
  const vx = 120
  const vy = -900
  g = shootBall(g, vx, vy)
  assert.equal(g.ball.state, 'flying')
  assert.equal(g.shots, 1)

  const t = 0.25
  const { state: after } = sim(g, t, 1 / 120)

  const expectedX = START_X + vx * t
  const expectedY = START_Y + vy * t + 0.5 * GRAVITY * t * t
  const expectedVy = vy + GRAVITY * t

  assert.ok(Math.abs(after.ball.x - expectedX) < 1.5, `x=${after.ball.x} vs ${expectedX}`)
  assert.ok(Math.abs(after.ball.y - expectedY) < 4, `y=${after.ball.y} vs ${expectedY}`)
  assert.ok(Math.abs(after.ball.vy - expectedVy) < 2, `vy=${after.ball.vy} vs ${expectedVy}`)
})

test('backboard bounce deflects high overshoot shot downward', () => {
  let g = freshGame({ mode: 'arcade' })
  // Shoot hard upward so the ball hits the upper backboard glass
  g = shootBall(g, 0, -1220)
  const { events } = sim(g, 1.5)

  const bbEvent = events.find(e => e.type === 'backboard')
  assert.ok(bbEvent, 'expected a backboard bounce event')
})

test('clean swish scoring, +2 swish bonus, fire streak & combo multiplier', () => {
  assert.equal(comboMultiplier(1), 1)
  assert.equal(comboMultiplier(2), 1)
  assert.equal(comboMultiplier(3), 2)
  assert.equal(comboMultiplier(5), 3)

  let g = freshGame({ mode: 'streak' })

  // Shot 1: clean swish straight up (apex ~125, well below backboard top 102 and above rim 188)
  g = shootBall(g, 0, -945)
  let res = sim(g, 1.8)
  g = res.state
  let swish = res.events.find(e => e.type === 'swish')
  assert.ok(swish, 'shot 1 should be a clean swish')
  assert.equal(swish.points, 4) // (2 base + 2 swish) * 1
  assert.equal(g.score, 4)
  assert.equal(g.streak, 1)
  assert.equal(g.onFire, false)

  // Shot 2 & Shot 3: drop ball cleanly from directly above current hoop center to verify streak >= 3 fire & 2x multiplier
  for (let shotIdx = 2; shotIdx <= 3; shotIdx++) {
    g = resetBall(g, g.hoop.x, g.hoop.y - 50)
    // Simulate a descending clean drop directly through the hoop
    g = {
      ...g,
      ball: {
        ...g.ball,
        x: g.hoop.x,
        y: g.hoop.y - 45,
        vx: g.hoop.vx,
        vy: 120,
        state: 'flying',
        wasAboveRim: true,
        canCollide: true,
      },
    }
    res = sim(g, 0.8)
    g = res.state
    swish = res.events.find(e => e.type === 'swish')
    assert.ok(swish, `shot ${shotIdx} should be a clean swish`)
  }

  assert.equal(g.streak, 3)
  assert.equal(g.onFire, true)
  // Cú 1: 4. Cú 2: 4 × 2 (hai swish liền) = 8. Cú 3: 4 × 2 (rực lửa) × 3 (ba swish liền) = 24.
  assert.equal(g.score, 36)
  assert.equal(g.swishStreak, 3)
  assert.equal(g.bestSwishStreak, 3)

  // Ném trượt thì mất cả hai chuỗi, kỷ lục chuỗi vẫn giữ.
  g = sim(shootBall(resetBall(g), 600, -500), 4.5).state
  assert.equal(g.streak, 0)
  assert.equal(g.swishStreak, 0)
  assert.equal(g.bestSwishStreak, 3)
  assert.deepEqual([0, 1, 2, 3, 9].map(swishMultiplier), [1, 1, 2, 3, 3])
})

test('rim circle collision bounces ball and prevents swish bonus', () => {
  let g = freshGame({ mode: 'arcade' })
  // Drop ball directly onto the left rim edge so it collides with the rim circle
  g = {
    ...g,
    ball: {
      ...g.ball,
      x: BASE_HOOP_X - 44 + 8,
      y: BASE_HOOP_Y - 40,
      vx: 0,
      vy: 150,
      state: 'flying',
      wasAboveRim: true,
      canCollide: true,
    },
  }
  const { events } = sim(g, 1.2)
  assert.ok(events.some(e => e.type === 'rim'), 'expected a rim collision event')
  assert.equal(events.some(e => e.type === 'swish'), false, 'rim touch should not be a swish')
})

test('miss deducts life in streak mode and ends game after 3 misses', () => {
  let g = freshGame({ mode: 'streak' })
  assert.equal(g.lives, 3)

  for (let i = 1; i <= 3; i++) {
    // Shoot far off to the left so it misses completely
    g = shootBall(g, -420, -520)
    const { state, events } = sim(g, 2.5)
    g = state
    assert.ok(events.some(e => e.type === 'miss'), `miss ${i} event expected`)
    assert.equal(g.lives, 3 - i)
  }

  assert.equal(g.over, true)
  assert.equal(g.endReason, 'out-of-lives')
})

test('moving hoop oscillates horizontally and vertically after scoring streak', () => {
  let g = freshGame({ mode: 'arcade' })
  assert.equal(g.hoop.moving, false)
  assert.equal(g.hoop.x, BASE_HOOP_X)
  assert.equal(g.hoop.y, BASE_HOOP_Y)

  // With made = 6, hoop should oscillate both horizontally and vertically
  g = { ...g, made: 6, streak: 4 }
  const xs = []
  const ys = []
  for (let i = 0; i < 120; i++) {
    g = stepGame(g, 1 / 30)
    xs.push(g.hoop.x)
    ys.push(g.hoop.y)
  }

  assert.equal(g.hoop.moving, true)
  const xRange = Math.max(...xs) - Math.min(...xs)
  const yRange = Math.max(...ys) - Math.min(...ys)
  assert.ok(xRange > 40, `expected horizontal oscillation, got range ${xRange}`)
  assert.ok(yRange > 15, `expected vertical oscillation, got range ${yRange}`)
})

test('arcade and duel timers end at 0 and determine duel winner', () => {
  let arcade = freshGame({ mode: 'arcade' })
  const resA = sim(arcade, 60.5, 1 / 20)
  assert.equal(resA.state.over, true)
  assert.equal(resA.state.timeLeft, 0)
  assert.equal(resA.state.endReason, 'time-up')

  // Duel mode with deterministic rng where bot scores regularly
  let duel = freshGame({ mode: 'duel', difficulty: 'kho', rng: () => 0.1 })
  duel = { ...duel, score: 500 }
  const resD = sim(duel, 60.5, 1 / 20, () => 0.1)
  assert.equal(resD.state.over, true)
  assert.equal(resD.state.endReason, 'time-up')
  assert.ok(resD.state.bot.score > 0, 'bot should score during duel')
  assert.equal(resD.state.winner, 'player')
})

// Thả bóng thẳng vào rổ, giữ nguyên thông tin cú ném.
function drop(g, extra = {}) {
  return sim({ ...g, ball: { ...g.ball, x: g.hoop.x, y: g.hoop.y - 45, vx: 0, vy: 120, state: 'flying', wasAboveRim: true, canCollide: true, ...extra } }, 0.8)
}

test('luật thật: trong vạch 2 điểm, ngoài vạch 3 điểm, không nhân chuỗi, rổ đứng yên', () => {
  let g = freshGame({ mode: 'streak', scoring: 'that' })
  for (let i = 0; i < 4; i++) g = drop(g).state
  assert.equal(g.score, 8)
  g = setZone(g, 3)
  assert.equal(g.zone, 3)
  g = drop(g).state
  assert.equal(g.score, 11)
  assert.equal(g.threes, 1)
  assert.equal(g.hoop.moving, false)
  assert.equal(g.hoop.x, BASE_HOOP_X)
})

test('chỗ đứng luôn đúng phía của vạch 3 điểm', () => {
  const inside = (x, y) => ((x - ARC.x) / ARC.rx) ** 2 + ((y - ARC.y) / ARC.ry) ** 2 < 1
  for (const x of [ZONES[2].from, 200, ZONES[2].to]) assert.ok(inside(x, ZONES[2].y))
  for (const x of [ZONES[3].from, 200, ZONES[3].to]) assert.ok(!inside(x, ZONES[3].y))
})

test('ném phạt: trượt khi bị phạm lỗi được 2 quả, mỗi quả 1 điểm, đồng hồ dừng', () => {
  let g = freshGame({ mode: 'arcade', scoring: 'that' })
  const res = sim(shootBall(g, 600, -500, () => 0), 4.5)
  g = res.state
  assert.ok(res.events.some(e => e.type === 'foul' && e.throws === 2))
  assert.equal(g.misses, 0)
  assert.equal(g.freeThrows, 2)
  assert.equal(setZone(g, 3), g)
  const clock = g.timeLeft
  g = drop(g, { free: true }).state
  assert.equal(g.score, 1)
  assert.equal(g.freeThrows, 1)
  g = sim(shootBall(g, 600, -500), 2, 1 / 60).state
  assert.equal(g.freeThrows, 0)
  assert.equal(g.score, 1)
  assert.equal(g.misses, 0)
  assert.ok(clock - g.timeLeft < 2)
})

test('ném phạt: vào rổ khi bị phạm lỗi được thêm 1 quả, ngoài vạch trượt được 3 quả', () => {
  const g = freshGame({ mode: 'streak', scoring: 'that' })
  const plus = drop(g, { fouled: true }).state
  assert.equal(plus.score, 2)
  assert.equal(plus.freeThrows, 1)
  const three = sim(shootBall(setZone(g, 3), 600, -500, () => 0), 4.5).state
  assert.equal(three.freeThrows, 3)
  assert.equal(three.lives, 3)
})

test('luật thật: bóng rời tay trước còi vẫn được tính', () => {
  const g = { ...freshGame({ mode: 'arcade', scoring: 'that' }), timeLeft: 0.05 }
  const { state } = drop(g)
  assert.equal(state.over, true)
  assert.equal(state.score, 2)
})

test('luật thật: từ mọi chỗ đứng đều có cú ném vào rổ', () => {
  for (const zone of [2, 3]) {
    for (const r of [0, 0.5, 1]) {
      const g = freshGame({ mode: 'streak', scoring: 'that' })
      const start = setZone({ ...g, zone: zone === 2 ? 3 : 2 }, zone, () => r)
      let ok = false
      for (let vy = -900; vy >= -1150 && !ok; vy -= 10) {
        for (let vx = -250; vx <= 250 && !ok; vx += 10) ok = sim(shootBall(start, vx, vy), 2).state.score === zone
      }
      assert.ok(ok, `vùng ${zone}, chỗ ${r}`)
    }
  }
})
