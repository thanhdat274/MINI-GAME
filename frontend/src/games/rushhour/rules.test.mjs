import test from 'node:test'
import assert from 'node:assert/strict'
import { PUZZLES, TIERS, puzzlesByTier } from './puzzles.mjs'
import {
  BOARD_SIZE,
  EXIT_ROW,
  canSlide,
  freshPuzzle,
  getHint,
  getSlideRange,
  slideVehicle,
  solveBFS,
  starRating,
  undoMove,
  validateVehicles,
} from './rules.mjs'

test('puzzle catalog has 20 puzzles across de (1-7), vua (8-14), kho (15-20)', () => {
  assert.equal(PUZZLES.length, 20)
  assert.equal(TIERS.length, 3)
  assert.equal(puzzlesByTier('de').length, 7)
  assert.equal(puzzlesByTier('vua').length, 7)
  assert.equal(puzzlesByTier('kho').length, 6)

  for (let i = 0; i < PUZZLES.length; i++) {
    assert.equal(PUZZLES[i].id, i + 1)
    const target = PUZZLES[i].vehicles.find(v => v.target)
    assert.ok(target, `Puzzle ${PUZZLES[i].id} must have a target car`)
    assert.equal(target.row, EXIT_ROW)
    assert.equal(target.dir, 'h')
  }
})

test('all 20 puzzles have zero overlaps and are mathematically solvable by BFS', () => {
  for (const puzzle of PUZZLES) {
    const state = freshPuzzle(puzzle)
    assert.equal(state.status, 'playing', `Puzzle ${puzzle.id} should not start already won`)

    const sol = solveBFS(puzzle.vehicles)
    assert.equal(sol.solvable, true, `Puzzle ${puzzle.id} must be solvable`)
    assert.ok(sol.moves > 0, `Puzzle ${puzzle.id} must require at least 1 move`)
    assert.equal(
      sol.moves,
      puzzle.optimal,
      `Puzzle ${puzzle.id} optimal (${puzzle.optimal}) should match BFS (${sol.moves})`,
    )

    // Replay the full BFS solution via slideVehicle and confirm win detection
    let cur = state
    for (const step of sol.path) {
      assert.equal(
        canSlide(cur.vehicles, step.id, step.delta),
        true,
        `Step ${step.id} ${step.delta} in puzzle ${puzzle.id} must be legal`,
      )
      cur = slideVehicle(cur, step.id, step.delta)
    }
    assert.equal(cur.status, 'won', `Replaying BFS solution must win puzzle ${puzzle.id}`)
    assert.equal(cur.moves, sol.moves)
    const target = cur.vehicles.find(v => v.target)
    assert.equal(target.col + target.len, BOARD_SIZE)
  }
})

test('freshPuzzle rejects overlapping or out-of-bounds vehicles', () => {
  assert.throws(() =>
    validateVehicles([
      { id: 'X', row: 2, col: 1, len: 2, dir: 'h', target: true, color: '#e63946' },
      { id: 'A', row: 1, col: 2, len: 2, dir: 'v', color: '#3b82f6' },
    ]),
  )
  assert.throws(() =>
    validateVehicles([
      { id: 'X', row: 2, col: 5, len: 2, dir: 'h', target: true, color: '#e63946' },
    ]),
  )
})

test('canSlide and getSlideRange enforce bounds and collision blocking', () => {
  const vehicles = [
    { id: 'X', row: 2, col: 1, len: 2, dir: 'h', target: true, color: '#e63946' },
    { id: 'A', row: 1, col: 4, len: 3, dir: 'v', color: '#3b82f6' },
  ]
  assert.deepEqual(getSlideRange(vehicles, 'X'), { minDelta: -1, maxDelta: 1 })
  assert.equal(canSlide(vehicles, 'X', -1), true)
  assert.equal(canSlide(vehicles, 'X', 1), true)
  assert.equal(canSlide(vehicles, 'X', 2), false) // blocked by A at col 4
  assert.equal(canSlide(vehicles, 'X', 3), false) // cannot jump over A
  assert.equal(canSlide(vehicles, 'X', -2), false) // out of bounds
  assert.equal(canSlide(vehicles, 'X', 0), false)
  assert.equal(canSlide(vehicles, 'MISSING', 1), false)
})

test('slideVehicle, undoMove, hint, and win detection work end-to-end', () => {
  const mini = {
    id: 99,
    optimal: 2,
    vehicles: [
      { id: 'X', row: 2, col: 1, len: 2, dir: 'h', target: true, color: '#e63946' },
      { id: 'A', row: 2, col: 3, len: 2, dir: 'v', color: '#3b82f6' },
    ],
  }
  let s = freshPuzzle(mini)
  assert.equal(s.moves, 0)
  assert.equal(s.status, 'playing')

  // Blocked slide does nothing
  const blocked = slideVehicle(s, 'X', 2)
  assert.strictEqual(blocked, s)

  // Hint should suggest moving A out of row 2
  const hint = getHint(s.vehicles)
  assert.ok(hint)
  assert.equal(hint.id, 'A')

  // Apply hint
  s = slideVehicle(s, hint.id, hint.delta)
  assert.equal(s.moves, 1)
  assert.equal(s.status, 'playing')
  assert.equal(s.history.length, 1)

  // Undo restores exact starting state
  const undone = undoMove(s)
  assert.equal(undone.moves, 0)
  assert.equal(undone.history.length, 0)
  assert.deepEqual(undone.vehicles, mini.vehicles)
  assert.strictEqual(undoMove(undone), undone)

  // Slide target car to exit -> win
  s = slideVehicle(s, 'X', 3)
  assert.equal(s.status, 'won')
  assert.equal(s.moves, 2)

  // Further slides after win are ignored
  assert.strictEqual(slideVehicle(s, 'X', -1), s)
})

test('starRating awards 3, 2, or 1 stars based on optimal moves', () => {
  assert.equal(starRating(10, 10), 3)
  assert.equal(starRating(11, 10), 3)
  assert.equal(starRating(14, 10), 2)
  assert.equal(starRating(25, 10), 1)
})
