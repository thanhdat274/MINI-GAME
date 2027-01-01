import test from 'node:test'
import assert from 'node:assert/strict'
import { start, choices, slots, safety, play, tick } from './rules.mjs'

test('Khởi tạo tháp gỗ đúng số tầng theo số người, rút thanh an toàn và đặt lên đỉnh', () => {
  const g = start(2, 0, 1000)
  assert.equal(g.rows.length, 15)
  const safeId = choices(g).find(id => safety(g, id, 0.1) > 0)
  assert.ok(safeId !== undefined)
  assert.equal(play(g, 0, { id: safeId, force: 0.1, rev: g.rev, match: g.match }, 1100), true)
  assert.equal(g.held, safeId)
  assert.equal(g.phase, 'play')
  const slot = slots(g)[0]
  assert.equal(play(g, 0, { slot, rev: g.rev, match: g.match }, 1200), true)
  assert.equal(g.held, null)
  assert.equal(g.rows.length, 16)
  assert.equal(g.turn, 1)
})

test('Chế độ đếm ngược: hết giờ sẽ bị loại', () => {
  const g = start(2, 4, 1000, 15)
  assert.equal(tick(g, 15000), false)
  assert.equal(tick(g, 16000), true)
  assert.equal(g.phase, 'end')
  assert.equal(g.reason, 'Hết giờ')
})
