import test from 'node:test'
import assert from 'node:assert/strict'
import { generate, solve, check } from './rules.mjs'

const seeded = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
for (const level of ['easy', 'hard']) test('đề ' + level + ' có đúng một đáp án và đáp án đó thắng', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const { n, clues } = generate(level, seeded(seed * 91))
    const { count, first } = solve(n, clues)
    assert.equal(count, 1)
    assert.equal(check(n, clues, first).solved, true)
    assert.equal(check(n, clues, new Set()).solved, false)
  }
})
test('hai đèn cùng hàng thì báo chiếu nhau', () => {
  assert.equal(check(3, Array(9).fill(null), new Set([0, 2])).clash.size, 2)
})
