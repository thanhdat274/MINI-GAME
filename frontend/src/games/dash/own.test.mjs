import test from 'node:test'
import assert from 'node:assert/strict'
import { OWN, advance, courseOf, courses, input, length, obstacles, setOwn, startOwn } from './rules.mjs'
import { decode, empty, encode, has, problem, put, readDraft, sample, toCourse } from './own.mjs'

test('vẽ, kiểm tra và đóng gói đường vượt chướng ngại', () => {
  let d = empty()
  assert.ok(problem(d))
  for (const [i, k] of [[0, 1], [2, 2], [4, 3], [5, 4]]) d = put(d, i, k)
  assert.equal(problem(d), null); assert.ok(has(d, 2, 2))
  assert.equal(put(d, 2, 2, false).cells, '1000340000')
  const text = encode(d, 31.5)
  assert.deepEqual(decode(text), { draft: d, time: 31.5, code: text })
  for (const bad of [null, '', text.slice(1), '8' + text.slice(1), text.replace('1', '7'), encode(empty(), 20), encode(d, 99)]) assert.equal(decode(bad), null)
  assert.deepEqual(readDraft(JSON.stringify(sample())), sample()); assert.equal(readDraft('{'), null)
})
test('đua một vòng trên đường tự vẽ, ghi được thời gian', () => {
  setOwn(toCourse(sample()))
  assert.equal(courses.length, OWN)
  assert.deepEqual(obstacles[OWN].map(o => o.kind), ['hammer', 'tiles', 'ball', 'bridge', 'hammer', 'tiles', 'ball'])
  const g = startOwn(8, 0, [1, 2, 3, 4, 5, 6, 7])
  assert.equal(g.round, 2); assert.equal(courseOf(g), OWN); assert.equal(g.limit, 8)
  g.bots.push(0)
  for (let now = 0; now < 60000 && g.phase === 'race'; now += 50) { input(g, 0, 0, 0); advance(g, now) }
  assert.equal(g.phase, 'end')
  const me = g.runners[0]
  assert.ok(me.time > length(OWN) / 9 && me.time < 48)
})
