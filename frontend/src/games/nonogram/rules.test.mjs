import test from 'node:test'
import assert from 'node:assert/strict'
import { PUZZLES, SIZES, puzzlesBySize, generatePuzzle, isLogical } from './puzzles.mjs'
import {
  computeClues,
  isLineSatisfied,
  freshGame,
  applyCell,
  useHint,
  isSolved,
  countProgress,
} from './rules.mjs'

test('30 handcrafted puzzles have valid dimensions, metadata, and non-empty grids', () => {
  assert.ok(PUZZLES.length >= 30, `expected at least 30 puzzles, got ${PUZZLES.length}`)
  const ids = new Set()

  for (const size of SIZES) {
    const list = puzzlesBySize(size)
    assert.equal(list.length, 10, `expected 10 puzzles for size ${size}x${size}`)
  }

  for (const p of PUZZLES) {
    assert.ok(p.id && !ids.has(p.id), `duplicate or missing id: ${p.id}`)
    ids.add(p.id)
    assert.ok(p.name && p.name.length > 0, `missing name on ${p.id}`)
    assert.ok(p.emoji && p.emoji.length > 0, `missing emoji on ${p.id}`)
    assert.equal(p.grid.length, p.size, `row count mismatch on ${p.id}`)

    let filled = 0
    for (let r = 0; r < p.size; r++) {
      assert.equal(p.grid[r].length, p.size, `col count mismatch on ${p.id} row ${r}`)
      for (let c = 0; c < p.size; c++) {
        const v = p.grid[r][c]
        assert.ok(v === 0 || v === 1, `invalid cell value ${v} on ${p.id} (${r},${c})`)
        if (v === 1) filled++
      }
    }
    assert.ok(filled > 0, `puzzle ${p.id} must have at least one filled cell`)
    assert.ok(filled < p.size * p.size, `puzzle ${p.id} must have at least one empty cell`)
  }
})

test('generatePuzzle produces valid non-empty puzzles for 5, 8, and 10', () => {
  for (const size of SIZES) {
    const p = generatePuzzle(size)
    assert.equal(p.size, size)
    assert.equal(p.grid.length, size)
    assert.equal(p.random, true)
    let filled = 0
    for (const row of p.grid) {
      assert.equal(row.length, size)
      for (const v of row) {
        assert.ok(v === 0 || v === 1)
        filled += v
      }
    }
    assert.ok(filled > 0 && filled < size * size)
  }
})

test('computeClues calculates row and column clues accurately', () => {
  const grid = [
    [1, 1, 0, 1],
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 1, 0, 1],
  ]
  const clues = computeClues(grid)
  assert.deepEqual(clues.rows, [[2, 1], [0], [4], [1, 1]])
  assert.deepEqual(clues.cols, [[1, 1], [1, 2], [1], [1, 2]])
})

test('isLineSatisfied matches clues and ignores X marks (2)', () => {
  assert.equal(isLineSatisfied([1, 1, 2, 1, 0], [2, 1]), true)
  assert.equal(isLineSatisfied([2, 0, 2, 0], [0]), true)
  assert.equal(isLineSatisfied([1, 0, 1, 0], [2]), false)
  assert.equal(isLineSatisfied([1, 1, 1, 0], [2]), false)
})

test('applyCell handles correct fills, auto-cross on completed lines, and win state', () => {
  const mini = {
    id: 'mini',
    size: 2,
    name: 'Mini',
    emoji: '✨',
    grid: [
      [1, 0],
      [0, 1],
    ],
  }
  let s = freshGame(mini, 3)
  assert.equal(s.status, 'playing')
  assert.equal(s.lives, 3)

  // Fill (0, 0) -> completes row 0 and col 0, so (0, 1) and (1, 0) auto-cross to 2
  s = applyCell(s, 0, 0, 'fill')
  assert.equal(s.board[0][0], 1)
  assert.equal(s.board[0][1], 2)
  assert.equal(s.board[1][0], 2)
  assert.equal(s.status, 'playing')
  assert.deepEqual(countProgress(s), { filled: 1, total: 2 })

  // Fill (1, 1) -> wins the game
  s = applyCell(s, 1, 1, 'fill')
  assert.equal(s.board[1][1], 1)
  assert.equal(isSolved(s), true)
  assert.equal(s.status, 'won')
})

test('applyCell handles wrong fills, life deduction, and loss state', () => {
  const mini = {
    id: 'mini-loss',
    size: 3,
    name: 'MiniLoss',
    emoji: '🔥',
    grid: [
      [1, 0, 0],
      [0, 0, 0],
      [0, 0, 1],
    ],
  }
  let s = freshGame(mini, 2)

  // Wrong fill at (0, 1)
  s = applyCell(s, 0, 1, 'fill')
  assert.equal(s.board[0][1], 2)
  assert.equal(s.lives, 1)
  assert.equal(s.mistakes, 1)
  assert.equal(s.status, 'playing')
  assert.deepEqual(s.lastMistake, { r: 0, c: 1 })

  // Re-clicking same X cell with fill does nothing
  const same = applyCell(s, 0, 1, 'fill')
  assert.equal(same, s)

  // Second wrong fill at (1, 1) -> loses
  s = applyCell(s, 1, 1, 'fill')
  assert.equal(s.lives, 0)
  assert.equal(s.mistakes, 2)
  assert.equal(s.status, 'lost')

  // Further moves after loss are ignored
  const afterLoss = applyCell(s, 0, 0, 'fill')
  assert.equal(afterLoss, s)
})

test('applyCell cross tool toggles 0 <-> 2 without overwriting filled cells', () => {
  const mini = {
    id: 'mini-cross',
    size: 2,
    name: 'Cross',
    emoji: '❌',
    grid: [
      [1, 1],
      [0, 0],
    ],
  }
  let s = freshGame(mini, 3)
  s = applyCell(s, 1, 0, 'cross')
  assert.equal(s.board[1][0], 2)

  s = applyCell(s, 1, 0, 'cross')
  assert.equal(s.board[1][0], 0)

  s = applyCell(s, 0, 0, 'fill')
  assert.equal(s.board[0][0], 1)

  // Crossing a filled cell does not overwrite it
  const same = applyCell(s, 0, 0, 'cross')
  assert.equal(same, s)
})

test('useHint reveals an unrevealed filled cell and can complete the puzzle', () => {
  const mini = {
    id: 'mini-hint',
    size: 2,
    name: 'Hint',
    emoji: '💡',
    grid: [
      [1, 0],
      [1, 0],
    ],
  }
  let s = freshGame(mini, 3)
  // Even if player wrongly crossed (0, 0), hint can fix it
  s = applyCell(s, 0, 0, 'cross')
  assert.equal(s.board[0][0], 2)

  s = useHint(s, () => 0)
  assert.equal(s.board[0][0], 1)
  assert.equal(s.hints, 1)
  assert.equal(s.status, 'playing')

  s = useHint(s, () => 0)
  assert.equal(s.board[1][0], 1)
  assert.equal(s.hints, 2)
  assert.equal(s.status, 'won')
})

test('random puzzles always have a single answer reachable by logic', () => {
  // Hai ô chéo nhau: tô chéo bên nào cũng đúng bảng số.
  assert.equal(isLogical([[1, 0], [0, 1]]), false)
  for (const p of PUZZLES) assert.equal(typeof isLogical(p.grid), 'boolean')
  for (const size of SIZES) for (let i = 0; i < 25; i++) assert.ok(isLogical(generatePuzzle(size).grid))
})
