import test from 'node:test'
import assert from 'node:assert/strict'
import { blank, decode, encode, isEdge, problem, put, readDraft, sample, sizes, toLevel } from './draft.mjs'
import { create, isWon, replay } from './rules.mjs'

test('Vẽ, chồng món, chỉ một người và không sửa được viền', () => {
  let d = blank(7, 7)
  assert.equal(put(d, 0, 'floor'), d)
  assert.equal(put(d, 99, 'wall'), d)
  d = put(put(put(d, 8, 'goal'), 8, 'man'), 10, 'man')
  assert.equal(d.cells[8], '.'); assert.equal(d.cells[10], '@')
  d = put(d, 8, 'box'); assert.equal(d.cells[8], '*')
  d = put(d, 8, 'goal', false); assert.equal(d.cells[8], '$')
  d = put(d, 8, 'box', false); assert.equal(d.cells[8], ' ')
  assert.equal(put(d, 10, 'box').cells[10], '$')
})
test('Nhắc đúng chỗ sai của bản vẽ', () => {
  let d = blank(7, 7)
  assert.match(problem(d), /người/)
  d = put(d, 24, 'man'); assert.match(problem(d), /thùng/)
  d = put(d, 23, 'box'); assert.match(problem(d), /bằng nhau/)
  d = put(d, 22, 'goal'); assert.equal(problem(d), null)
  assert.match(problem(put(d, 23, 'goal') && put(put(d, 22, 'goal', false), 23, 'goal')), /sẵn/)
  assert.match(problem(put(put(d, 23, 'floor'), 8, 'box')), /không thể đẩy/)
  let shut = put(put(d, 22, 'floor'), 8, 'goal')
  shut = put(put(shut, 9, 'wall'), 15, 'wall')
  assert.match(problem(shut), /bít kín/)
})
test('Link giữ nguyên màn ở mọi cỡ và từ chối link hỏng', () => {
  for (const [cols, rows] of sizes) {
    let d = blank(cols, rows)
    d = put(put(put(put(d, cols + 2, 'box'), cols + 3, 'goal'), cols + 1, 'man'), cols * 3 + 3, 'wall')
    const code = encode(d, 1), got = decode(code)
    assert.deepEqual(got.draft, d); assert.equal(got.level.par, 1)
    assert.ok(isWon(replay(got.level, false, 'r')))
    assert.ok(code.length < 50 && /^[\w-]+$/.test(code))
    assert.equal(decode(code.slice(0, -1)), null); assert.equal(decode(code + 'A'), null)
    assert.equal(decode('0' + '000' + code.slice(4)), null)
  }
  assert.equal(decode(encode(blank(7, 7), 5)), null)
  for (const bad of [null, '', 'x', '3aaa', '0001' + '_'.repeat(25)]) assert.equal(decode(bad), null)
  assert.ok(isEdge({ cols: 7, rows: 7 }, 13))
})
test('Bản mẫu chơi được, bản nháp hỏng bị bỏ qua', () => {
  const d = sample()
  assert.equal(problem(d), null)
  const game = replay(toLevel(d), false, 'udd')
  assert.ok(isWon(game)); assert.ok(create(toLevel(d)).boxes.length === 2)
  assert.deepEqual(readDraft(JSON.stringify(d)), d)
  for (const bad of ['', '{', 'null', '{"cols":7,"rows":7,"cells":"#"}', JSON.stringify({ ...d, cells: ' ' + d.cells.slice(1) })]) assert.equal(readDraft(bad), null)
})
