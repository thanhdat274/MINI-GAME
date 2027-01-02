import test from 'node:test'
import assert from 'node:assert/strict'
import { createMatch, step, bot, keep, W, H, WIN } from './rules.mjs'

test('tay cầm không vượt giữa sân', () => {
  assert.ok(keep(0, 0, 0).y > H / 2)
  assert.ok(keep(1, 999, 999).y < H / 2)
})
test('đĩa vào khung thành thì ghi bàn, đủ 7 bàn thắng trận', () => {
  let match = { ...createMatch(), puck: { x: W / 2, y: 5, vx: 0, vy: -600 }, mallets: [{ x: 50, y: 400 }, { x: 40, y: 100 }], score: [WIN - 1, 0] }
  match = step(match, [null, null], 0.05)
  assert.equal(match.winner, 0)
})
test('đánh trúng đĩa thì đĩa bay đi và máy đỡ được', () => {
  let match = createMatch()
  match = step(match, [{ x: W / 2, y: match.puck.y + 20 }, null], 0.05)
  assert.ok(match.puck.vy < 0)
  for (let i = 0; i < 60; i++) match = step(match, [null, bot(match, 'hard', 1 / 60)], 1 / 60)
  assert.ok(match.score[0] === 0)
})
