import test from 'node:test'
import assert from 'node:assert/strict'
import { chooseBotShot, createShotEvents, evaluateShot, getBall, isMoving, launchShot, newMatch, simulateShot, stepPhysics } from './rules.mjs'
import { caromColor, caromShot, trial } from './carom.mjs'

const game = (more = {}) => newMatch({ kind: 'carom', rails: 3, target: 3, ...more })
const events = (hits, cueRails) => ({ ...createShotEvents(), hits, firstHit: hits[0] ?? null, cueRails })

test('bàn carom có ba bi, không có lỗ', () => {
  const s = game()
  assert.equal(s.balls.length, 3)
  assert.equal(s.ballInHand, null)
  // Đánh thẳng vào góc: bi bật ra chứ không rơi.
  const balls = launchShot({ ...s, balls: s.balls.map(b => b.id ? b : { ...b, x: 100, y: 100 }) }, { angle: Math.atan2(-100, -100), power: 20 })
  const e = createShotEvents()
  for (let i = 0; i < 1500 && isMoving(balls); i++) stepPhysics(balls, 1, e)
  assert.ok(balls.every(b => !b.pocketed && b.x >= 14 && b.x <= 986 && b.y >= 14 && b.y <= 486))
  assert.ok(e.cueRails >= 2)
})

test('đủ hai bi và đủ băng mới được điểm và đánh tiếp', () => {
  const s = { ...game(), isBreak: false }
  const ok = evaluateShot(s, events([1, 2], 3))
  assert.deepEqual([ok.points, ok.turn, ok.run], [[1, 0], 0, 1])
  for (const e of [events([1, 2], 2), events([1], 5), events([], 1)]) {
    const miss = evaluateShot(s, e)
    assert.deepEqual([miss.points, miss.turn, miss.run], [[0, 0], 1, 0])
  }
  assert.equal(evaluateShot({ ...s, rails: 0 }, events([2, 1], 0)).points[0], 1)
})

test('chuyển lượt thì đổi bi cái, màu bi trên bàn giữ nguyên', () => {
  const s = { ...game(), isBreak: false }, next = evaluateShot(s, events([], 0))
  assert.deepEqual([getBall(next.balls, 0).y, getBall(next.balls, 1).y], [250, 318])
  const colorAt = (g, y) => caromColor(g.balls.find(b => b.y === y && b.x === 250).id, g.turn)
  assert.equal(colorAt(s, 318), colorAt(next, 318))
  assert.equal(colorAt(s, 250), colorAt(next, 250))
})

test('cú mở màn phải chạm bi đỏ trước, đủ điểm thì thắng', () => {
  assert.equal(evaluateShot(game(), events([1, 2], 4)).points[0], 0)
  assert.equal(evaluateShot(game(), events([2, 1], 4)).points[0], 1)
  const end = evaluateShot({ ...game(), isBreak: false, points: [2, 2] }, events([2, 1], 3))
  assert.equal(end.winner, 0)
  const solo = evaluateShot({ ...game({ mode: 'practice' }), isBreak: false, points: [9, 0] }, events([2, 1], 3))
  assert.equal(solo.winner, null)
  assert.equal(evaluateShot(solo, events([], 0)).turn, 0)
})

test('máy tìm được cú ba băng và các mức khác nhau', () => {
  let seed = 7
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const rate = level => {
    let s = game({ rails: 1, target: 10 }), made = 0
    for (let i = 0; i < 40; i++) {
      const next = simulateShot(s, caromShot(s, level, random))
      made += next.points[s.turn] - s.points[s.turn]
      s = { ...next, points: [0, 0], winner: null }
    }
    return made
  }
  const easy = rate('easy'), hard = rate('hard')
  assert.ok(hard > easy, `${hard} > ${easy}`)
  const s = game(), t = performance.now()
  let found = 0
  for (let i = 0; i < 5; i++) found += trial(s, caromShot(s, 'hard', random))
  assert.ok(found >= 1)
  console.log('1 băng', easy, hard, '/40; 3 băng khó', found, '/5,', Math.round((performance.now() - t) / 5), 'ms mỗi cú')
  assert.ok(Number.isFinite(chooseBotShot(s, 'easy').angle))
})
