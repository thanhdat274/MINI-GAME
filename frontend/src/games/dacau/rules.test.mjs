import test from 'node:test'
import assert from 'node:assert/strict'
import {
  COURT_W,
  GROUND_Y,
  NET_X,
  NET_TOP_Y,
  SHUTTLE_R,
  WIN_SCORE,
  duelWinner,
  comboMultiplier,
  freshMatch,
  playerBounds,
  stepMatch,
  triggerKick,
} from './rules.mjs'

test('shuttlecock drag physics: decelerates strongly and drops nose-down', () => {
  let state = freshMatch({ mode: 'juggle', seed: 42 })
  // Launch shuttlecock fast forward & upward
  state = {
    ...state,
    wind: 0,
    windTimer: 99,
    shuttle: {
      ...state.shuttle,
      x: 150,
      y: 260,
      vx: 720,
      vy: -580,
      angle: Math.atan2(-580, 720),
    },
  }

  const initialVx = state.shuttle.vx
  // Step 0.35s
  for (let i = 0; i < 21; i++) {
    state = stepMatch(state, 1 / 60)
  }
  // Authentic shuttlecock drag should slow horizontal velocity dramatically
  assert.ok(
    state.shuttle.vx < initialVx * 0.55,
    `expected strong drag deceleration, got vx=${state.shuttle.vx} from ${initialVx}`
  )

  // Step further until falling cleanly
  for (let i = 0; i < 40 && !state.done; i++) {
    state = stepMatch(state, 1 / 60)
  }
  if (!state.done) {
    assert.ok(state.shuttle.vy > 0, 'shuttle should be falling')
    // Nose-down orientation: angle should be positive (pointing downward, near PI/2)
    assert.ok(
      state.shuttle.angle > 0.4 && state.shuttle.angle < Math.PI - 0.2,
      `expected nose-down angle, got ${state.shuttle.angle}`
    )
  }
})

test('kick types & combo multipliers in juggle mode (foot, knee, overhead 2x)', () => {
  let state = freshMatch({ mode: 'juggle', seed: 7 })
  // Position shuttle right at player foot reach
  state = {
    ...state,
    shuttle: {
      ...state.shuttle,
      x: state.players[0].x + 12,
      y: GROUND_Y - 34,
      vx: 180,
      vy: 140,
    },
  }

  // 1) Foot kick
  const afterFoot = triggerKick(state, 0, 'foot')
  // Pure check: original state unchanged
  assert.equal(state.score, 0)
  assert.equal(state.combo, 0)

  assert.equal(afterFoot.combo, 1)
  assert.equal(afterFoot.score, 1)
  assert.ok(afterFoot.shuttle.vy < -500, 'foot kick launches upward')

  // 2) Knee kick (high control: dampens horizontal velocity)
  const readyKnee = {
    ...afterFoot,
    players: [{ ...afterFoot.players[0], kickCooldown: 0 }],
    shuttle: {
      ...afterFoot.shuttle,
      x: afterFoot.players[0].x + 4,
      y: GROUND_Y - 48,
      vx: 260,
      vy: 160,
    },
  }
  const afterKnee = triggerKick(readyKnee, 0, 'knee')
  assert.equal(afterKnee.combo, 2)
  assert.equal(afterKnee.score, 2)
  assert.ok(
    Math.abs(afterKnee.shuttle.vx) < 120,
    `knee kick should stabilize horizontal speed, got vx=${afterKnee.shuttle.vx}`
  )

  // 3) Overhead kick at combo 4 -> becomes combo 5 -> multiplier 2x * overhead base 2 = +4 points!
  const readyOverhead = {
    ...afterKnee,
    combo: 4,
    score: 4,
    players: [{ ...afterKnee.players[0], kickCooldown: 0 }],
    shuttle: {
      ...afterKnee.shuttle,
      x: afterKnee.players[0].x,
      y: GROUND_Y - 74,
      vx: 40,
      vy: 100,
    },
  }
  const afterOverhead = triggerKick(readyOverhead, 0, 'overhead')
  assert.equal(afterOverhead.combo, 5)
  assert.equal(comboMultiplier(5), 2)
  assert.equal(afterOverhead.score, 4 + 2 * 2)
  assert.equal(afterOverhead.overheadCount, 1)
  assert.ok(afterOverhead.shuttle.vy < -680, 'overhead kick launches high')
})

test('golden ring bonus awards points and respawns ring in juggle mode', () => {
  let state = freshMatch({ mode: 'juggle', seed: 99 })
  const oldRing = { ...state.ring }
  state = {
    ...state,
    combo: 5, // multiplier 2
    shuttle: {
      ...state.shuttle,
      x: oldRing.x - 5,
      y: oldRing.y,
      vx: 100,
      vy: 0,
    },
  }
  const next = stepMatch(state, 1 / 60)
  assert.equal(next.ringsCollected, 1)
  assert.equal(next.score, 20)
  assert.ok(next.events.some(e => e.type === 'ring'))
  assert.ok(
    next.ring.x !== oldRing.x || next.ring.y !== oldRing.y,
    'ring should respawn at a new position'
  )
})

test('ground drop causes game-over in juggle mode', () => {
  let state = freshMatch({ mode: 'juggle', seed: 11 })
  state = {
    ...state,
    shuttle: {
      ...state.shuttle,
      x: 400,
      y: GROUND_Y - 25,
      vx: 0,
      vy: 300,
    },
  }
  for (let i = 0; i < 20 && !state.done; i++) {
    state = stepMatch(state, 1 / 60)
  }
  assert.equal(state.done, true)
  assert.equal(state.phase, 'over')
  assert.ok(state.events.some(e => e.type === 'drop'))
})

test('duel mode: net collision bounces shuttle back', () => {
  let state = freshMatch({ mode: 'duel', opponent: 'local', seed: 5 })
  // Place shuttle just left of the net heading right into the net body
  state = {
    ...state,
    shuttle: {
      ...state.shuttle,
      x: NET_X - 24,
      y: NET_TOP_Y + 40,
      vx: 500,
      vy: 20,
    },
  }
  let hitNet = false
  for (let i = 0; i < 8; i++) {
    state = stepMatch(state, 1 / 60)
    if (state.events.some(e => e.type === 'net')) {
      hitNet = true
      break
    }
  }
  assert.equal(hitNet, true, 'shuttle should collide with the net')
  assert.ok(state.shuttle.vx < 0, 'shuttle hitting left side of net should bounce left')
})

test('duel mode: point scoring and winning at 11 points', () => {
  let state = freshMatch({ mode: 'duel', opponent: 'local', winScore: WIN_SCORE })
  assert.equal(state.winScore, 11)

  // Drop on right side -> Player 0 scores
  state = {
    ...state,
    shuttle: {
      ...state.shuttle,
      x: NET_X + 180,
      y: GROUND_Y - SHUTTLE_R - 2,
      vx: 0,
      vy: 320,
    },
  }
  state = stepMatch(state, 1 / 60)
  assert.deepEqual(state.scores, [1, 0])
  assert.equal(state.phase, 'serve')
  assert.equal(state.done, false)

  // Advance past serve pause
  for (let i = 0; i < 80 && state.phase === 'serve'; i++) {
    state = stepMatch(state, 1 / 60)
  }
  assert.equal(state.phase, 'play')

  // Drop on left side when P1 is at 10 points -> P1 wins 11-1
  state = {
    ...state,
    scores: [1, 10],
    shuttle: {
      ...state.shuttle,
      x: NET_X - 180,
      y: GROUND_Y - SHUTTLE_R - 2,
      vx: 0,
      vy: 320,
    },
  }
  state = stepMatch(state, 1 / 60)
  assert.deepEqual(state.scores, [1, 11])
  assert.equal(state.done, true)
  assert.equal(state.phase, 'over')
  assert.equal(state.winner, 1)
})

test('đối kháng: phải hơn 2 điểm, giằng co tối đa thêm 4 điểm', () => {
  assert.equal(duelWinner([11, 9], 11), 0)
  assert.equal(duelWinner([11, 10], 11), null)
  assert.equal(duelWinner([14, 15], 11), 1)
  assert.equal(duelWinner([20, 19], 21), null)
  assert.equal(duelWinner([21, 20], 21), null)
  assert.equal(duelWinner([22, 24], 21), 1)
  assert.equal(duelWinner([25, 24], 21), 0)
})

test('duel mode: AI stays strictly within right-side court bounds across difficulties', () => {
  const bounds = playerBounds('duel', 1)
  for (const difficulty of ['de', 'vua', 'kho']) {
    let state = freshMatch({ mode: 'duel', opponent: 'bot', difficulty, seed: 123 })
    // Send shuttle flying aggressively toward right wall and near net
    state = {
      ...state,
      shuttle: {
        ...state.shuttle,
        x: NET_X + 10,
        y: 160,
        vx: 620,
        vy: -240,
      },
    }
    for (let i = 0; i < 180; i++) {
      state = stepMatch(state, 1 / 60, { p0: { move: 1, kick: null } })
      const ai = state.players[1]
      const p0 = state.players[0]
      assert.ok(
        ai.x >= bounds.minX && ai.x <= bounds.maxX,
        `AI (${difficulty}) out of bounds: ${ai.x} not in [${bounds.minX}, ${bounds.maxX}]`
      )
      const p0Bounds = playerBounds('duel', 0)
      assert.ok(
        p0.x >= p0Bounds.minX && p0.x <= p0Bounds.maxX,
        `P0 out of bounds: ${p0.x}`
      )
    }
  }
})

test('đánh đầu chỉ trúng khi cầu ở ngay trên đầu và được hai điểm', () => {
  const at = (x, y) => {
    const s = freshMatch({ mode: 'juggle', seed: 3 })
    s.shuttle.x = x
    s.shuttle.y = y
    return triggerKick(s, 0, 'head')
  }
  const x = freshMatch({ mode: 'juggle' }).players[0].x
  const hit = at(x + 10, GROUND_Y - 110)
  assert.equal(hit.score, 2)
  assert.ok(hit.shuttle.vy < 0)
  assert.equal(at(x, GROUND_Y - 30).score, 0)
  assert.equal(at(x + 90, GROUND_Y - 110).score, 0)
})

test('đánh đầu trong trận đối kháng đưa được cầu qua lưới', () => {
  let s = freshMatch({ mode: 'duel', opponent: 'local', seed: 3 })
  s.shuttle.x = s.players[0].x
  s.shuttle.y = GROUND_Y - 110
  s = triggerKick(s, 0, 'head')
  while (s.phase === 'play') s = stepMatch(s, 1 / 60, { p0: { move: 0 }, p1: { move: 0 } })
  assert.deepEqual(s.scores, [1, 0])
})
