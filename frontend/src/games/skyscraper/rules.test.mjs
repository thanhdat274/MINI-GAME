import test from 'node:test'
import assert from 'node:assert/strict'
import { seen, generate, solve, solved } from './rules.mjs'

const seeded = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
test('đếm số tòa nhìn thấy', () => {
  assert.equal(seen([1, 2, 3, 4]), 4)
  assert.equal(seen([4, 1, 2, 3]), 1)
  assert.equal(seen([2, 1, 4, 3]), 2)
})
for (const level of ['easy', 'hard']) test('đề ' + level + ' có một đáp án', () => {
  const puzzle = generate(level, seeded(level.length * 77))
  assert.equal(solve(puzzle.n, puzzle.clues, puzzle.given), 1)
  assert.equal(solved(puzzle, puzzle.given.map(() => 1)), false)
})
