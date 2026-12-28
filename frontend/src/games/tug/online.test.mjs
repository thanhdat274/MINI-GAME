import test from 'node:test'
import assert from 'node:assert/strict'
import { beatTime } from './rules.mjs'
import { WAIT, accept, fill, replay, streakOf, tap } from './online.mjs'

const solo = { seed: 1, round: 1, size: 1, level: 'easy', roster: [{ pid: 'a', team: 0, gone: null }, { pid: 'b', team: 1, gone: null }] }

test('bấm nút: đếm ngược không phạt, mỗi nhịp một lần, bỏ lỡ được điền', () => {
  assert.equal(tap('', 100), '')
  assert.equal(tap('', beatTime(0) + 20), 'p')
  assert.equal(tap('p', beatTime(0) + 150), 'p')
  assert.equal(tap('p', beatTime(1) - 300), 'ps')
  assert.equal(tap('', beatTime(2) + 100), 'mmg')
  assert.equal(fill('', beatTime(1) + 199), 'm')
  assert.equal(streakOf('pmpgp'), 2)
})

test('chưa đủ kết quả thì chờ, quá hạn thì tính lỡ', () => {
  const at = beatTime(0) + 300
  assert.equal(replay(solo, { a: 'p', b: '' }, at).beat, 0)
  assert.equal(replay(solo, { a: 'p', b: 'm' }, at).beat, 1)
  const late = replay(solo, { a: 'p' }, beatTime(0) + WAIT)
  assert.deepEqual([late.beat, late.rope], [1, -12])
})

test('cùng dữ liệu thì ra cùng ván, kể cả nhịp của máy', () => {
  const room = { ...solo, size: 2, roster: [...solo.roster, { pid: null, team: 0, gone: null }, { pid: null, team: 1, gone: null }] }
  const hits = { a: 'pgpgpgpg', b: 'ppppgggg' }
  assert.deepEqual(replay(room, hits, 9000), replay(room, hits, 9000))
  assert.notDeepEqual(replay(room, hits, 9000).last, replay({ ...room, seed: 2 }, hits, 9000).last)
})

test('lực của máy đúng tỉ lệ mức khó', () => {
  const room = { ...solo, level: 'medium', roster: [{ pid: null, team: 0, gone: null }, { pid: 'b', team: 1, gone: null }] }
  let perfect = 0, all = 0
  for (let seed = 0; seed < 800; seed++) for (let n = 1; n < 6; n++) {
    const game = replay({ ...room, seed }, { b: 'ppppp' }, beatTime(n - 1) + 200)
    all++; perfect += game.last[0][0] === 'perfect'
  }
  assert.ok(Math.abs(perfect / all - .66) < .04, String(perfect / all))
})

test('máy chủ bỏ ký tự lạ', () => assert.equal(accept('', 'xp', beatTime(1)), 'mp'))
