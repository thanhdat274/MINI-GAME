import test from 'node:test'
import assert from 'node:assert/strict'
import {
  TABLE_W,
  TABLE_H,
  HALF_H,
  STYLES,
  freshMatch,
  stepMatch,
  isMatchWon,
  paddleBounds,
} from './rules.mjs'

function makePlayingState(overrides = {}) {
  const base = freshMatch(overrides)
  return {
    ...base,
    phase: 'play',
    serveTimer: 0,
    ...overrides,
  }
}

test('pingpong paddle collision reflects ball upward and increments rally', () => {
  const s0 = makePlayingState({ style: 'pingpong', mode: 'local' })
  const p0 = s0.paddles[0]
  s0.ball = {
    x: p0.x,
    y: p0.y - STYLES.pingpong.paddleH / 2 - STYLES.pingpong.ballRadius - 2,
    vx: 0,
    vy: 380,
    spin: 0,
    smashed: false,
    lastHitBy: 1,
  }

  const s1 = stepMatch(s0, 1 / 60, {})
  assert.ok(s1.ball.vy < 0, 'ball should bounce upward after hitting P1 paddle')
  assert.equal(s1.rally, 1)
  assert.equal(s1.totalHits[0], 1)
  assert.ok(s1.events.some(e => e.type === 'hit' && e.by === 0))
})

test('pingpong wall bounce reflects horizontal velocity inside table', () => {
  const s0 = makePlayingState({ style: 'pingpong', mode: 'local' })
  s0.ball = {
    x: STYLES.pingpong.ballRadius + 1,
    y: HALF_H,
    vx: -400,
    vy: -100,
    spin: 0,
    smashed: false,
    lastHitBy: 0,
  }

  const s1 = stepMatch(s0, 1 / 60, {})
  assert.ok(s1.ball.vx > 0, 'ball should bounce off left wall')
  assert.ok(s1.ball.x >= STYLES.pingpong.ballRadius)
  assert.ok(s1.events.some(e => e.type === 'wall'))
})

test('pingpong moving paddle imparts spin that curves ball trajectory', () => {
  const s0 = makePlayingState({ style: 'pingpong', mode: 'local' })
  const p0 = s0.paddles[0]
  s0.ball = {
    x: p0.x,
    y: p0.y - STYLES.pingpong.paddleH / 2 - STYLES.pingpong.ballRadius - 3,
    vx: 0,
    vy: 360,
    spin: 0,
    smashed: false,
    lastHitBy: 1,
  }

  // Move P1 paddle to the right during impact
  let s = stepMatch(s0, 1 / 60, { p1: { dirX: 1 } })
  assert.ok(s.ball.spin > 50, `expected positive spin from rightward paddle motion, got ${s.ball.spin}`)

  const vxAfterHit = s.ball.vx
  for (let i = 0; i < 15; i++) {
    s = stepMatch(s, 1 / 60, {})
  }
  assert.ok(s.ball.vx > vxAfterHit, 'positive spin should curve vx further right over time')
})

test('pingpong smash shot boosts speed and triggers smash event', () => {
  const s0 = makePlayingState({ style: 'pingpong', mode: 'local' })
  const p0 = s0.paddles[0]
  s0.ball = {
    x: p0.x,
    y: p0.y - STYLES.pingpong.paddleH / 2 - STYLES.pingpong.ballRadius - 2,
    vx: 0,
    vy: 360,
    spin: 0,
    smashed: false,
    lastHitBy: 1,
  }

  const normal = stepMatch(s0, 1 / 60, {})
  const smashed = stepMatch(s0, 1 / 60, { p1: { smash: true } })
  const normalSpeed = Math.hypot(normal.ball.vx, normal.ball.vy)
  const smashSpeed = Math.hypot(smashed.ball.vx, smashed.ball.vy)

  assert.ok(smashSpeed > normalSpeed * 1.2, `smash (${smashSpeed}) should be significantly faster than normal (${normalSpeed})`)
  assert.equal(smashed.ball.smashed, true)
  assert.ok(smashed.events.some(e => e.type === 'smash' && e.by === 0))
})

test('pingpong goal scoring awards point and enters serve phase', () => {
  let s = makePlayingState({ style: 'pingpong', mode: 'local', target: 7 })
  s.ball = {
    x: TABLE_W / 2,
    y: 4,
    vx: 0,
    vy: -500,
    spin: 0,
    smashed: false,
    lastHitBy: 0,
  }

  for (let i = 0; i < 4 && s.scores[0] === 0; i++) {
    s = stepMatch(s, 1 / 60, {})
  }
  assert.deepEqual(s.scores, [1, 0])
  assert.equal(s.phase, 'serve')
  assert.ok(s.events.some(e => e.type === 'score' && e.scorer === 0))
})

test('airhockey wall outside goal reflects puck, inside goal scores', () => {
  // Outside goal slot -> bounce
  const sWall = makePlayingState({ style: 'airhockey', mode: 'local' })
  sWall.ball = {
    x: 40,
    y: STYLES.airhockey.ballRadius + 1,
    vx: 0,
    vy: -420,
    spin: 0,
    smashed: false,
    lastHitBy: 0,
  }
  const afterWall = stepMatch(sWall, 1 / 60, {})
  assert.ok(afterWall.ball.vy > 0, 'puck should bounce off top wall outside goal slot')
  assert.deepEqual(afterWall.scores, [0, 0])

  // Inside goal slot -> score for P1
  let sGoal = makePlayingState({ style: 'airhockey', mode: 'local' })
  sGoal.ball = {
    x: TABLE_W / 2,
    y: 4,
    vx: 0,
    vy: -520,
    spin: 0,
    smashed: false,
    lastHitBy: 0,
  }
  for (let i = 0; i < 6; i++) {
    sGoal = stepMatch(sGoal, 1 / 60, {})
    if (sGoal.scores[0] > 0) break
  }
  assert.deepEqual(sGoal.scores, [1, 0], 'puck entering top goal slot should score for P1')
})

test('match win condition: pingpong always wins by 2, air hockey does not', () => {
  assert.equal(isMatchWon([6, 6], 7, false), null)
  assert.equal(isMatchWon([7, 6], 7, false), 0)
  assert.equal(isMatchWon([7, 6], 7, true), null)
  for (const target of [7, 11]) {
    assert.equal(freshMatch({ style: 'pingpong', target }).winByTwo, true)
    assert.equal(freshMatch({ style: 'airhockey', target }).winByTwo, false)
  }

  assert.equal(isMatchWon([10, 10], 11, true), null)
  assert.equal(isMatchWon([11, 10], 11, true), null)
  assert.equal(isMatchWon([12, 10], 11, true), 0)
  assert.equal(isMatchWon([11, 13], 11, true), 1)

  // Verify stepMatch transitions to phase 'over' on winning point
  let s = makePlayingState({ style: 'pingpong', mode: 'local', target: 7 })
  s.scores = [6, 5]
  s.ball = { x: TABLE_W / 2, y: 2, vx: 0, vy: -500, spin: 0, smashed: false, lastHitBy: 0 }
  for (let i = 0; i < 4 && s.phase !== 'over'; i++) {
    s = stepMatch(s, 1 / 60, {})
  }
  assert.equal(s.phase, 'over')
  assert.equal(s.winner, 0)
  assert.ok(s.events.some(e => e.type === 'win' && e.winner === 0))
})

test('airhockey striker collision launches puck away from striker', () => {
  const s0 = makePlayingState({ style: 'airhockey', mode: 'local' })
  const p0 = s0.paddles[0]
  s0.ball = {
    x: p0.x,
    y: p0.y - STYLES.airhockey.strikerRadius - STYLES.airhockey.ballRadius - 2,
    vx: 0,
    vy: 300,
    spin: 0,
    smashed: false,
    lastHitBy: 1,
  }

  const s1 = stepMatch(s0, 1 / 60, { p1: { dirY: -1 } })
  assert.ok(s1.ball.vy < 0, 'puck should rebound upward after colliding with P1 striker')
  assert.equal(s1.totalHits[0], 1)
})

test('bot movement stays strictly within valid table bounds across all difficulties and styles', () => {
  for (const style of ['pingpong', 'airhockey']) {
    const bounds = paddleBounds(style, 1)
    for (const difficulty of ['de', 'vua', 'kho']) {
      let s = freshMatch({ style, mode: 'bot', difficulty, target: 11, seed: 42 })
      for (let i = 0; i < 360; i++) {
        s = stepMatch(s, 1 / 60, { p1: { targetX: TABLE_W / 2 + Math.sin(i * 0.1) * 140, targetY: TABLE_H - 90 } })
        const bot = s.paddles[1]
        assert.ok(bot.x >= bounds.minX - 1e-6 && bot.x <= bounds.maxX + 1e-6,
          `${style}/${difficulty} bot.x=${bot.x} out of [${bounds.minX}, ${bounds.maxX}]`)
        assert.ok(bot.y >= bounds.minY - 1e-6 && bot.y <= bounds.maxY + 1e-6,
          `${style}/${difficulty} bot.y=${bot.y} out of [${bounds.minY}, ${bounds.maxY}]`)
        if (style === 'airhockey') {
          assert.ok(bot.y <= HALF_H - STYLES.airhockey.strikerRadius, 'airhockey bot must stay in top half')
        }
      }
    }
  }
})

function rally(ball, seconds = 2) {
  let s = makePlayingState({ style: 'pingpong', mode: 'local', table: 'chuan' })
  s.ball = { ...s.ball, spin: 0, smashed: false, ...ball }
  // Hai vợt né sang một bên để bóng bay tự do.
  s.paddles[0].x = s.paddles[1].x = ball.dodge ?? 60
  const events = []
  for (let i = 0; i < seconds * 60 && s.phase === 'play'; i++) {
    s = stepMatch(s, 1 / 60, {})
    events.push(...s.events.map(e => e.type))
  }
  return { s, events }
}

test('bàn chuẩn: bóng nảy trong bàn rồi lọt qua thì người đánh được điểm', () => {
  const { s, events } = rally({ x: 250, y: 560, vx: 0, vy: -400, lastHitBy: 0, fromY: 560, lands: [180] })
  assert.ok(events.includes('bounce'))
  assert.ok(!events.includes('wall'))
  assert.deepEqual(s.scores, [1, 0])
})

test('bàn chuẩn: bóng rơi ngoài bàn thì người đánh mất điểm', () => {
  const { s, events } = rally({ x: 340, y: 560, vx: 60, vy: -400, lastHitBy: 0, fromY: 560, lands: [180] })
  assert.ok(events.includes('out'))
  assert.deepEqual(s.scores, [0, 1])
})

test('bàn chuẩn: nảy trong bàn rồi văng ra bên hông vẫn là điểm của người đánh', () => {
  const { s, events } = rally({ x: 200, y: 560, vx: 150, vy: -400, lastHitBy: 0, fromY: 560, lands: [200] })
  assert.ok(events.includes('bounce'))
  assert.deepEqual(s.scores, [1, 0])
})

test('bàn chuẩn: giao bóng nảy hai bên bàn và luôn hợp lệ', () => {
  for (let seed = 1; seed <= 40; seed++) {
    let s = freshMatch({ style: 'pingpong', mode: 'local', table: 'chuan', seed })
    s.server = seed % 2
    const x = seed % 3 ? 60 : 340
    const ys = []
    for (let i = 0; i < 240 && ys.length < 2; i++) {
      s = stepMatch(s, 1 / 60, { p1: { targetX: x }, p2: { targetX: x } })
      assert.ok(!s.events.some(e => e.type === 'out' || e.type === 'score'))
      ys.push(...s.events.filter(e => e.type === 'bounce').map(e => e.y))
    }
    assert.equal(ys.length, 2)
    assert.ok((ys[0] > HALF_H) === (s.server === 0) && (ys[1] > HALF_H) === (s.server === 1))
  }
})

test('bàn chuẩn: máy đấu với người đỡ bóng trọn ván, có người thắng cách 2', () => {
  for (const difficulty of ['de', 'vua', 'kho']) {
    let s = freshMatch({ style: 'pingpong', mode: 'bot', difficulty, table: 'chuan', target: 7, seed: 9 })
    for (let i = 0; i < 60 * 900 && s.phase !== 'over'; i++) {
      s = stepMatch(s, 1 / 60, { p1: { targetX: s.ball.x + Math.sin(i * 0.05) * 30 } })
    }
    assert.equal(s.phase, 'over')
    assert.ok(Math.abs(s.scores[0] - s.scores[1]) >= 2)
  }
})
