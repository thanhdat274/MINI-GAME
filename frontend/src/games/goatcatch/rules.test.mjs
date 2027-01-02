import test from 'node:test'
import assert from 'node:assert/strict'
import { createHunt, go, distance, hearing, LEVELS } from './rules.mjs'

test('đi ra ngoài sân không mất lượt', () => {
  const s = createHunt('easy')
  assert.equal(go(s, 'left'), s)
})
test('bước vào ô có dê thì bắt được', () => {
  const s = { ...createHunt('easy'), you: { x: 1, y: 0 }, goat: { x: 2, y: 0 } }
  assert.equal(go(s, 'right').status, 'won')
})
test('dê chỉ chạy ra xa và hết bước thì thua', () => {
  const s = createHunt('hard'), next = go(s, 'up', () => 0)
  assert.ok(distance(next.you, next.goat) >= distance(next.you, s.goat))
  assert.equal(go({ ...s, left: 1 }, 'up', () => 0.9).status, 'lost')
  assert.match(hearing(s), /xa lắm · phía trên/)
})
test('dồn theo tiếng kêu thì bắt được dê', () => {
  for (const level of Object.keys(LEVELS)) {
    let won = 0, seed = 7
    const rng = () => (seed = seed * 16807 % 2147483647) / 2147483647
    for (let game = 0; game < 50; game++) {
      let s = createHunt(level)
      while (s.status === 'playing') {
        const dx = s.goat.x - s.you.x, dy = s.goat.y - s.you.y
        s = go(s, Math.abs(dx) >= Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up', rng)
      }
      if (s.status === 'won') won++
    }
    assert.ok(won >= 35, level + ' ' + won)
  }
})
