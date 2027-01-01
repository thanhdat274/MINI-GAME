import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BALL_R,
  POCKETS,
  HEAD_X,
  createRack,
  newMatch,
  spotBall,
  clampCueBall,
  evaluateShot,
  chooseAfterBreak,
  needsCall,
  chooseBotShot,
  simulateShot,
  launchShot,
  createShotEvents,
  stepPhysics,
  isMoving,
  BREAK_POWER
} from './rules.mjs'

test('createRack creates 16 non-overlapping balls with 8-ball in center and mixed back corners', () => {
  const balls = createRack()
  assert.equal(balls.length, 16)
  const ids = new Set(balls.map(b => b.id))
  assert.equal(ids.size, 16)
  const eight = balls.find(b => b.id === 8)
  assert.ok(eight)
  assert.equal(eight.y, 250)

  // Check no overlaps
  for (let i = 0; i < balls.length; i++) {
    for (let j = i + 1; j < balls.length; j++) {
      const d = Math.hypot(balls[i].x - balls[j].x, balls[i].y - balls[j].y)
      assert.ok(d >= BALL_R * 2 - 0.5, `Balls ${balls[i].id} and ${balls[j].id} overlap: ${d}`)
    }
  }
})

test('legal break keeps table open and keeps turn when potting an object ball', () => {
  const state = newMatch({ mode: 'local' })
  const next = evaluateShot(state, {
    firstHit: 1,
    pocketed: [3],
    pocketedAt: { 3: 2 },
    railsAfterContact: new Set([1, 2, 4, 5]),
    breakRails: new Set([1, 2, 4, 5])
  })
  assert.equal(next.isBreak, false)
  assert.deepEqual(next.groups, [null, null])
  assert.equal(next.turn, 0)
  assert.equal(next.foul, null)
})

test('8-ball pocketed on break is re-spotted, not instant win/loss', () => {
  const state = newMatch({ mode: 'local' })
  const next = evaluateShot(state, {
    firstHit: 1,
    pocketed: [8],
    pocketedAt: { 8: 1 },
    railsAfterContact: new Set([1, 2, 3, 4]),
    breakRails: new Set([1, 2, 3, 4])
  })
  assert.equal(next.winner, null)
  const eight = next.balls.find(b => b.id === 8)
  assert.equal(eight.pocketed, false)
})

test('scratch on break is a foul giving opponent ball in hand behind head string', () => {
  const state = newMatch({ mode: 'local' })
  const next = evaluateShot(state, {
    firstHit: 1,
    pocketed: [0],
    pocketedAt: { 0: 0 },
    railsAfterContact: new Set([1, 2, 3, 4]),
    breakRails: new Set([1, 2, 3, 4])
  })
  assert.equal(next.turn, 1)
  assert.equal(next.ballInHand, 'kitchen')
  assert.ok(next.foul)
  const cue = next.balls.find(b => b.id === 0)
  assert.equal(cue.pocketed, false)
})

test('group is assigned on first legal post-break pot', () => {
  const state = { ...newMatch({ mode: 'local' }), isBreak: false, ballInHand: null }
  const next = evaluateShot(state, {
    firstHit: 10,
    pocketed: [10],
    pocketedAt: { 10: 5 },
    railsAfterContact: new Set([10])
  })
  assert.deepEqual(next.groups, ['stripe', 'solid'])
  assert.equal(next.turn, 0)
  assert.equal(next.foul, null)
})

test('normal shot fouls give opponent ball in hand anywhere', () => {
  const base = {
    ...newMatch({ mode: 'local' }),
    isBreak: false,
    ballInHand: null,
    groups: ['solid', 'stripe']
  }

  // No hit
  const noHit = evaluateShot(base, { firstHit: null, pocketed: [], railsAfterContact: new Set() })
  assert.equal(noHit.turn, 1)
  assert.equal(noHit.ballInHand, 'anywhere')

  // Wrong group first
  const wrongGroup = evaluateShot(base, { firstHit: 12, pocketed: [], railsAfterContact: new Set([12]) })
  assert.equal(wrongGroup.turn, 1)
  assert.equal(wrongGroup.ballInHand, 'anywhere')

  // No rail after contact
  const noRail = evaluateShot(base, { firstHit: 2, pocketed: [], railsAfterContact: new Set() })
  assert.equal(noRail.turn, 1)
  assert.equal(noRail.ballInHand, 'anywhere')
})

test('8-ball win, early loss, foul-8 loss, and wrong pocket loss', () => {
  const early = { ...newMatch({ mode: 'local' }), isBreak: false, groups: ['solid', 'stripe'] }
  const earlyRes = evaluateShot(early, { firstHit: 8, pocketed: [8], pocketedAt: { 8: 0 }, railsAfterContact: new Set() })
  assert.equal(earlyRes.winner, 1)
  assert.equal(earlyRes.winReason, 'early-8')

  // Clear all solids so player 0 is on 8-ball
  const onEightBalls = early.balls.map(b => (b.id >= 1 && b.id <= 7 ? { ...b, pocketed: true } : b))
  const onEightState = { ...early, balls: onEightBalls, calledPocket: 2 }

  const foul8 = evaluateShot(onEightState, { firstHit: 8, pocketed: [8, 0], pocketedAt: { 8: 2, 0: 3 }, railsAfterContact: new Set() })
  assert.equal(foul8.winner, 1)
  assert.equal(foul8.winReason, 'foul-8')

  const wrongPocket = evaluateShot(onEightState, { firstHit: 8, pocketed: [8], pocketedAt: { 8: 5 }, railsAfterContact: new Set() })
  assert.equal(wrongPocket.winner, 1)
  assert.equal(wrongPocket.winReason, 'wrong-pocket-8')

  const win = evaluateShot(onEightState, { firstHit: 8, pocketed: [8], pocketedAt: { 8: 2 }, railsAfterContact: new Set() })
  assert.equal(win.winner, 0)
  assert.equal(win.winReason, 'win-8')
})

test('clampCueBall respects kitchen zone', () => {
  const balls = createRack()
  const pos = clampCueBall(balls, 600, 250, 'kitchen')
  assert.ok(pos.x <= HEAD_X)
})

test('chooseBotShot returns valid shot parameters', () => {
  const state = newMatch({ mode: 'bot', level: 'medium' })
  const shot = chooseBotShot(state, 'medium')
  assert.equal(typeof shot.angle, 'number')
  assert.ok(shot.power > 0)
})

test('nút Đánh phá bi hợp lệ, kéo quá nhẹ thì vẫn lỗi', () => {
  let legal = 0
  for (let i = 0; i < 40; i++) {
    const angle = (i - 20) / 2000
    if (!simulateShot(newMatch(), { angle, power: BREAK_POWER }).foul) legal++
    assert.ok(simulateShot(newMatch(), { angle, power: 5 }).foul)
  }
  assert.ok(legal >= 36, 'chỉ hợp lệ ' + legal + '/40')
})

test('chiếu lại từ launchShot ra đúng kết quả máy chủ', () => {
  const state = newMatch()
  const events = createShotEvents()
  const shot = { angle: 0.01, power: 20, spinX: 0.3, placeCue: { x: 180, y: 220 } }
  const balls = JSON.parse(JSON.stringify(launchShot(state, shot)))
  for (let i = 0; i < 1500; i++) {
    stepPhysics(balls, 1, events)
    if (!isMoving(balls)) break
  }
  const after = simulateShot(state, shot)
  for (const b of balls) if (b.id && b.id !== 8 && !b.pocketed) {
    const same = after.balls.find(o => o.id === b.id)
    assert.deepEqual([b.x, b.y], [same.x, same.y])
  }
})

test('simulateShot runs deterministic shot and increments shot count', () => {
  const state = newMatch({ mode: 'local' })
  const next = simulateShot(state, { angle: 0, power: 20 })
  assert.equal(next.shots, 1)
  assert.equal(next.isBreak, false)
  assert.equal(Array.isArray(next.balls), true)
  assert.equal(next.balls.length, 16)
})

test('simulateShot returns foul when cue ball misses everything', () => {
  const state = {
    ...newMatch({ mode: 'local' }),
    isBreak: false,
    ballInHand: null,
    groups: ['solid', 'stripe']
  }
  const next = simulateShot(state, { angle: Math.PI, power: 4 })
  assert.equal(next.turn, 1)
  assert.equal(next.ballInHand, 'anywhere')
  assert.ok(next.foul)
})

test('phá bi hỏng: đối thủ được chọn, không tự đặt bi cái', () => {
  const next = evaluateShot(newMatch({ mode: 'local', callPocket: 'all' }), { firstHit: 1, pocketed: [], railsAfterContact: new Set(), breakRails: new Set([1]) })
  assert.equal(next.turn, 1)
  assert.equal(next.ballInHand, null)
  assert.deepEqual(next.choice, ['play', 'self', 'back'])
  assert.equal(chooseAfterBreak(next, 'play').choice, null)
  assert.equal(chooseAfterBreak(next, 'self').turn, 1)
  const back = chooseAfterBreak(next, 'back')
  assert.deepEqual([back.turn, back.isBreak, back.callPocket], [0, true, 'all'])
  assert.equal(chooseAfterBreak(back, 'play'), null)
})

test('đặt bi trong vạch: chạm bi sau vạch khi chưa qua vạch là lỗi', () => {
  const set = (id, x) => {
    const s = { ...newMatch({ mode: 'local' }), isBreak: false, ballInHand: 'kitchen' }
    return { ...s, balls: s.balls.map(b => b.id === id ? { ...b, x, y: 250 } : b.id && b.id !== 8 ? { ...b, pocketed: b.id > 3 } : b) }
  }
  const shot = { angle: 0, power: 14, placeCue: { x: 100, y: 250 } }
  assert.equal(simulateShot(set(1, 180), shot).foul, 'Bi cái chưa qua vạch đầu bàn')
  assert.notEqual(simulateShot(set(1, 400), shot).foul, 'Bi cái chưa qua vạch đầu bàn')
})

test('chọn lỗ mọi cú: sai lỗ thì mất lượt và bàn vẫn mở', () => {
  const s = { ...newMatch({ mode: 'local', callPocket: 'all' }), isBreak: false, ballInHand: null, calledPocket: 2 }
  assert.ok(needsCall(s))
  const shot = p => evaluateShot(s, { firstHit: 3, pocketed: [3], pocketedAt: { 3: p }, railsAfterContact: new Set() })
  assert.deepEqual(shot(5).groups, [null, null])
  assert.equal(shot(5).turn, 1)
  assert.deepEqual(shot(2).groups, ['solid', 'stripe'])
  assert.equal(shot(2).turn, 0)
})

test('9 bóng: xếp bi, chạm bi nhỏ nhất, thắng bằng bi 9', () => {
  const start = newMatch({ mode: 'local', kind: '9' })
  assert.equal(start.balls.length, 10)
  assert.equal(needsCall(start), false)
  const rail = new Set([1]), shot = (over, events) => evaluateShot({ ...start, isBreak: false, ...over }, { railsAfterContact: rail, pocketed: [], ...events })
  assert.equal(shot({}, { firstHit: 2 }).foul, 'Phải chạm bi 1 trước')
  assert.equal(shot({}, { firstHit: 2 }).ballInHand, 'anywhere')
  assert.equal(shot({}, { firstHit: 1 }).turn, 1)
  assert.equal(shot({}, { firstHit: 1, pocketed: [5] }).turn, 0)
  assert.equal(shot({}, { firstHit: 1, pocketed: [9] }).winner, 0)
  // Vào chính bi nhỏ nhất vẫn là chạm đúng bi.
  const potted = { balls: start.balls.map(b => b.id === 1 ? { ...b, pocketed: true } : b) }
  assert.equal(shot(potted, { firstHit: 1, pocketed: [1] }).foul, null)
  const foul9 = shot({ balls: start.balls.map(b => b.id === 9 ? { ...b, pocketed: true } : b) }, { firstHit: 3, pocketed: [9] })
  assert.equal(foul9.winner, null)
  assert.equal(foul9.balls.find(b => b.id === 9).pocketed, false)
  assert.equal(shot({ fouls: [2, 0] }, { firstHit: null }).winner, 1)
  assert.deepEqual(shot({ fouls: [2, 1] }, { firstHit: 1 }).fouls, [0, 1])
})
test('9 bóng: đẩy bi chỉ được ngay sau cú phá, đối thủ chọn đánh hoặc nhường lại', () => {
  const start = newMatch({ mode: 'local', kind: '9' })
  const broke = evaluateShot(start, { firstHit: 1, pocketed: [], breakRails: new Set([1, 2, 3, 4]) })
  assert.deepEqual([broke.turn, broke.canPush, broke.foul], [1, true, null])
  const pushed = evaluateShot({ ...broke, pushing: true }, { firstHit: null, pocketed: [] })
  assert.deepEqual([pushed.turn, pushed.foul, pushed.choice], [0, null, ['play', 'pass']])
  assert.equal(chooseAfterBreak(pushed, 'pass').turn, 1)
  assert.equal(chooseAfterBreak(pushed, 'play').turn, 0)
  assert.equal(chooseAfterBreak(pushed, 'self'), null)
  assert.ok(evaluateShot({ ...chooseAfterBreak(pushed, 'play'), pushing: true }, { firstHit: null, pocketed: [] }).foul)
})
test('9 bóng: hai máy đánh với nhau xong ván', () => {
  let state = newMatch({ mode: 'bot', kind: '9' })
  for (let i = 0; i < 300 && state.winner === null; i++) state = state.choice ? chooseAfterBreak(state, 'play') : simulateShot(state, chooseBotShot(state, 'hard'))
  assert.notEqual(state.winner, null)
})

test('đánh bi cuối của nhóm vào lỗ là hợp lệ, kèm bi 8 thì thua', () => {
  const pocket = POCKETS.find(p => p.x > 900 && p.y > 400)
  const state = { ...newMatch({ mode: 'bot' }), isBreak: false, ballInHand: null, groups: ['solid', 'stripe'] }
  state.balls = state.balls.map(b => b.id === 0 ? { ...b, x: pocket.x - 300, y: pocket.y - 300 } : b.id === 1 ? { ...b, x: pocket.x - 90, y: pocket.y - 90 }
    : b.id < 8 ? { ...b, pocketed: true } : b.id === 8 ? { ...b, x: 200, y: 100 } : { ...b, x: 100 + b.id * 45, y: 60 })
  const shot = simulateShot(state, { angle: Math.PI / 4, power: 10 })
  assert.equal(shot.balls.find(b => b.id === 1).pocketed, true)
  assert.equal(shot.foul, null)
  assert.equal(shot.turn, 0)
  const balls = shot.balls.map(b => b.id === 8 ? { ...b, pocketed: true } : b)
  const both = evaluateShot({ ...state, balls }, { firstHit: 1, pocketed: [1, 8], pocketedAt: { 1: 5, 8: 5 }, railsAfterContact: new Set() })
  assert.equal(both.winReason, 'early-8')
})
