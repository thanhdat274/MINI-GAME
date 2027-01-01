import test from 'node:test'
import assert from 'node:assert/strict'
import { OWN, advance, lapOf, lapsOf, race, setOwn, spots, trackOf, tracks, trial } from './rules.mjs'
import { closed, decode, empty, encode, mark, problem, readDraft, road, sample, toMap } from './own.mjs'

test('kéo tay vẽ đường: nối ô, lùi, cắt và khép kín', () => {
  let d = road(empty(), 9, true)
  d = road(d, 12); assert.deepEqual(d.path, [9, 10, 11, 12])
  assert.equal(road(d, 30), d)
  d = road(d, 11); assert.deepEqual(d.path, [9, 10, 11])
  d = road(d, 14); d = road(d, 30); assert.ok(problem(d))
  d = road(d, 25); assert.ok(closed(road(d, 17)))
  d = road(d, 17); assert.equal(problem(d), null)
  assert.equal(road(d, 9), d)
  assert.equal(mark(d, 9, 1), d)
  d = mark(d, 30, 2); assert.equal(d.marks[30], 2)
  assert.deepEqual(road(d, 12, true).marks, {})
})
test('mã link khứ hồi, mã hỏng bị từ chối', () => {
  const text = encode(sample(), 61.27), got = decode(text)
  assert.deepEqual(got.draft, sample()); assert.equal(got.time, 61.27)
  for (const bad of [null, '', 'abc', text.slice(0, 8), '9' + text.slice(1), text.replace('J', 'A'), text + '!']) assert.equal(decode(bad), null)
  assert.deepEqual(readDraft(JSON.stringify(sample())), sample())
  assert.equal(readDraft('{"theme":0,"path":[1,9,40],"marks":{}}'), null)
})
test('đường tự vẽ đua được tới đích, không đổi danh sách đường gốc', () => {
  setOwn(toMap(sample()))
  assert.equal(tracks.length, OWN)
  assert.equal(trackOf(OWN)[0], 'Đường tự vẽ')
  assert.equal(spots(OWN).length, 4)
  assert.ok(lapOf(OWN) * lapsOf(OWN) > 900)
  const g = race(OWN, 0, 2)
  g.drivers[0].bot = true
  for (let i = 0; i < 3000 && !g.end; i++) advance(g, [], .1)
  assert.ok(g.drivers.every(p => p.done))
  assert.ok(trial(OWN, 0).trial)
  const short = { theme: 2, path: [0, 1, 2, 3, 11, 10, 9, 8], marks: {} }
  assert.ok(problem(short))
})
