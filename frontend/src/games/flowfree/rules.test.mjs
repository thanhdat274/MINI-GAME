import test from 'node:test'
import assert from 'node:assert/strict'
import { PUZZLES, COLORS, puzzlesBySize } from './puzzles.mjs'
import {
  freshGame,
  startPath,
  extendPath,
  endPath,
  isColorConnected,
  connectedCount,
  coveragePercent,
  isSolved,
  useHint,
} from './rules.mjs'

test('puzzle bank has 30 puzzles (10 per size: 5x5, 6x6, 7x7)', () => {
  assert.equal(PUZZLES.length, 30)
  assert.equal(puzzlesBySize(5).length, 10)
  assert.equal(puzzlesBySize(6).length, 10)
  assert.equal(puzzlesBySize(7).length, 10)
})

test('every puzzle solution is orthogonally contiguous, 100% coverage, zero overlaps', () => {
  const ids = new Set()
  for (const puzzle of PUZZLES) {
    assert.ok(!ids.has(puzzle.id), `duplicate puzzle id ${puzzle.id}`)
    ids.add(puzzle.id)

    const colorKeys = Object.keys(puzzle.solution)
    if (puzzle.size === 5) assert.ok(colorKeys.length >= 4 && colorKeys.length <= 5, `${puzzle.id} color count`)
    if (puzzle.size === 6) assert.ok(colorKeys.length >= 5 && colorKeys.length <= 6, `${puzzle.id} color count`)
    if (puzzle.size === 7) assert.ok(colorKeys.length >= 6 && colorKeys.length <= 7, `${puzzle.id} color count`)

    const visited = new Set()
    for (const color of colorKeys) {
      assert.ok(COLORS[color], `${puzzle.id} unknown color ${color}`)
      const path = puzzle.solution[color]
      assert.ok(path.length >= 3, `${puzzle.id}:${color} path too short (${path.length})`)

      // Endpoints should not be trivially adjacent
      const start = path[0]
      const end = path[path.length - 1]
      const epDist = Math.abs(start[0] - end[0]) + Math.abs(start[1] - end[1])
      assert.ok(epDist >= 2, `${puzzle.id}:${color} endpoints are adjacent`)

      for (let i = 0; i < path.length; i++) {
        const [r, c] = path[i]
        assert.ok(r >= 0 && r < puzzle.size && c >= 0 && c < puzzle.size, `${puzzle.id}:${color} out of bounds`)
        const key = `${r},${c}`
        assert.ok(!visited.has(key), `${puzzle.id} overlap at (${key})`)
        visited.add(key)

        if (i > 0) {
          const [pr, pc] = path[i - 1]
          const dist = Math.abs(r - pr) + Math.abs(c - pc)
          assert.equal(dist, 1, `${puzzle.id}:${color} non-orthogonal jump at index ${i}`)
        }
      }
    }

    assert.equal(
      visited.size,
      puzzle.size * puzzle.size,
      `${puzzle.id} covers ${visited.size}/${puzzle.size * puzzle.size} cells`
    )
  }
})

test('drawing, backtracking, and endpoint protection work properly', () => {
  const puzzle = PUZZLES[0] // 5-1
  let state = freshGame(puzzle)

  assert.equal(connectedCount(state), 0)
  assert.equal(coveragePercent(state), 0)
  assert.equal(isSolved(state), false)

  // Start red from (0,0) and draw along its path
  state = startPath(state, 0, 0)
  assert.equal(state.activeColor, 'red')
  state = extendPath(state, 0, 1)
  state = extendPath(state, 0, 2)
  assert.equal(state.paths.red.length, 3)

  // Non-orthogonal step is ignored
  const beforeJump = state
  state = extendPath(state, 1, 3)
  assert.equal(state, beforeJump)

  // Backtrack to (0,1)
  state = extendPath(state, 0, 1)
  assert.equal(state.paths.red.length, 2)
  assert.deepEqual(state.paths.red[1], [0, 1])

  // Cannot enter another color's endpoint: green starts at (1,0), yellow starts at (1,1)
  const beforeBlock = state
  state = extendPath(state, 1, 1) // yellow endpoint
  assert.equal(state, beforeBlock)

  // Finish red: (0,0)->(0,1)->(0,2)->(0,3)->(1,3)
  state = extendPath(state, 0, 2)
  state = extendPath(state, 0, 3)
  state = extendPath(state, 1, 3)
  assert.equal(isColorConnected(state, 'red'), true)
  assert.equal(connectedCount(state), 1)

  // Cannot extend past target endpoint
  const afterComplete = state
  state = extendPath(state, 1, 2)
  assert.equal(state, afterComplete)
})

test('crossing another color path cuts it cleanly', () => {
  const puzzle = PUZZLES[0] // 5-1
  let state = freshGame(puzzle)

  // Draw red all the way: (0,0)->(0,1)->(0,2)->(0,3)->(1,3)
  for (const [r, c] of puzzle.solution.red) {
    state = state.activeColor ? extendPath(state, r, c) : startPath(state, r, c)
  }
  state = endPath(state)
  assert.equal(isColorConnected(state, 'red'), true)

  // Now draw yellow from (1,1) -> (1,2) -> (0,2) cutting across red at index 2
  state = startPath(state, 1, 1)
  state = extendPath(state, 1, 2)
  state = extendPath(state, 0, 2)

  assert.equal(isColorConnected(state, 'red'), false)
  assert.deepEqual(state.paths.red, [[0, 0], [0, 1]])
  assert.deepEqual(state.paths.yellow, [[1, 1], [1, 2], [0, 2]])
})

test('truncating existing path by clicking mid-pipe works', () => {
  const puzzle = PUZZLES[0]
  let state = freshGame(puzzle)

  state = startPath(state, 0, 0)
  state = extendPath(state, 0, 1)
  state = extendPath(state, 0, 2)
  state = extendPath(state, 0, 3)
  state = endPath(state)

  // Click mid-pipe at (0,1)
  state = startPath(state, 0, 1)
  assert.equal(state.activeColor, 'red')
  assert.deepEqual(state.paths.red, [[0, 0], [0, 1]])
})

test('100% coverage is required to win (connecting all colors with empty cells is not solved)', () => {
  // Custom simple 3x3 test puzzle to verify <100% connected is not a win
  const miniPuzzle = {
    id: 'mini',
    size: 3,
    name: 'Mini',
    solution: {
      red: [[0, 0], [0, 1], [0, 2], [1, 2]],
      blue: [[1, 0], [1, 1], [2, 1], [2, 2]],
      green: [[2, 0]], // not used; let's make a valid 2-color 3x3
    },
  }
  miniPuzzle.solution = {
    red: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]],
    blue: [[1, 0], [2, 0], [2, 1], [1, 1]],
  }

  let state = freshGame(miniPuzzle)
  // Connect red directly via middle: (0,0)->(0,1)->(1,1)? No, (1,1) is blue endpoint!
  // Connect blue directly: (1,0)->(1,1) (leaving (2,0) & (2,1) empty!)
  state = startPath(state, 1, 0)
  state = extendPath(state, 1, 1)
  state = endPath(state)

  // Connect red fully: (0,0)->(0,1)->(0,2)->(1,2)->(2,2)
  for (const [r, c] of miniPuzzle.solution.red) {
    state = state.activeColor ? extendPath(state, r, c) : startPath(state, r, c)
  }
  state = endPath(state)

  assert.equal(connectedCount(state), 2)
  assert.ok(coveragePercent(state) < 100)
  assert.equal(isSolved(state), false)
  assert.equal(state.status, 'playing')

  // Using hint now fixes blue so coverage reaches 100% and wins!
  state = useHint(state)
  assert.equal(coveragePercent(state), 100)
  assert.equal(isSolved(state), true)
  assert.equal(state.status, 'won')
})

test('useHint completes unfinished colors one by one and solves the puzzle', () => {
  const puzzle = PUZZLES[6] // 6-1
  let state = freshGame(puzzle)
  const totalColors = Object.keys(puzzle.solution).length

  for (let i = 0; i < totalColors; i++) {
    state = useHint(state)
    assert.equal(state.hints, i + 1)
  }

  assert.equal(connectedCount(state), totalColors)
  assert.equal(coveragePercent(state), 100)
  assert.equal(isSolved(state), true)
  assert.equal(state.status, 'won')
})
