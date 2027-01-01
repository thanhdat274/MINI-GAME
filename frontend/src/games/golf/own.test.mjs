import test from 'node:test'
import assert from 'node:assert/strict'
import { advanceTurn, chooseBotShot, currentCourse, isBallMoving, newMatch, stepPhysics } from './rules.mjs'
import { COLS, decode, empty, encode, problem, put, readDraft, sample, toCourse } from './own.mjs'

test('vẽ hố: một chỗ phát, một lỗ, phải có lối đi', () => {
  let d = put(put(empty(), 20, 't'), 21, 't')
  assert.equal(d.cells.indexOf('t'), 21); assert.match(problem(d), /lỗ/)
  d = put(d, 29, 'h'); assert.equal(problem(d), null)
  for (let y = 0; y < 10; y++) d = put(d, 25 % COLS + y * COLS, '#')
  assert.match(problem(d), /lối đi/)
  const course = toCourse(d)
  assert.equal(course.walls.length, 1)
})
test('mã link khứ hồi, mã hỏng bị từ chối', () => {
  const text = encode(sample(), 3)
  assert.deepEqual(decode(text), { draft: sample(), strokes: 3, code: text })
  assert.ok(text.length < 200)
  for (const bad of [null, '', text.slice(0, -3), '9' + text.slice(1), text + 'b999', encode(empty(), 2)]) assert.equal(decode(bad), null)
  assert.deepEqual(readDraft(JSON.stringify(sample())), sample())
})
test('máy đánh được vào lỗ trên hố mẫu', () => {
  let s = newMatch({ mode: 'solo', course: toCourse(sample()) }), seed = 5
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  assert.equal(s.holesCount, 1)
  while (s.status !== 'match-done') {
    const b = s.balls[0], { angle, power } = chooseBotShot(b, currentCourse(s), 'hard', s.time, random)
    Object.assign(b, { lastX: b.x, lastY: b.y, rest: 0, roll: 0, vx: Math.cos(angle) * power, vy: Math.sin(angle) * power, strokes: b.strokes + 1 })
    for (let i = 0; i < 6000 && isBallMoving(b); i++) { stepPhysics(b, currentCourse(s), s.time, 1); s.time += 1 / 60 }
    s = advanceTurn(s)
  }
  assert.ok(s.balls[0].inHole)
})
