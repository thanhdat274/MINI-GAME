import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PIECE_IDS,
  PUZZLES,
  createScatteredPieces,
  isPuzzleSolved,
  countMatchedPieces,
  applyHint,
  snapCoord,
  normalizeRot,
} from './rules.mjs'

test('all 10 puzzles have 7 unique pieces and pass isPuzzleSolved with their solution', () => {
  assert.equal(PUZZLES.length, 10)
  for (const puzzle of PUZZLES) {
    assert.equal(puzzle.solution.length, 7, `Puzzle ${puzzle.id} should have 7 pieces`)
    const ids = new Set(puzzle.solution.map(p => p.id))
    assert.equal(ids.size, 7)
    for (const id of PIECE_IDS) assert.ok(ids.has(id))
    assert.equal(isPuzzleSolved(puzzle.solution, puzzle), true, `Puzzle ${puzzle.id} solution failed`)
  }
})

test('interchangeable triangles (lg1/lg2, sm1/sm2) and square rotations are accepted', () => {
  const puzzle = PUZZLES[0]
  const swapped = puzzle.solution.map(p => {
    if (p.id === 'lg1') {
      const other = puzzle.solution.find(x => x.id === 'lg2')
      return { ...other, id: 'lg1' }
    }
    if (p.id === 'lg2') {
      const other = puzzle.solution.find(x => x.id === 'lg1')
      return { ...other, id: 'lg2' }
    }
    if (p.id === 'sq') {
      return { ...p, rot: normalizeRot(p.rot + 2) } // 90 deg rotation
    }
    return { ...p }
  })
  assert.equal(isPuzzleSolved(swapped, puzzle), true)
})

test('scattered pieces are not solved and applyHint places one piece at a time until solved', () => {
  const puzzle = PUZZLES[1]
  let pieces = createScatteredPieces()
  assert.equal(isPuzzleSolved(pieces, puzzle), false)

  for (let step = 1; step <= 7; step++) {
    const res = applyHint(pieces, puzzle)
    assert.ok(res)
    pieces = res.pieces
    assert.ok(countMatchedPieces(pieces, puzzle) >= step)
  }
  assert.equal(isPuzzleSolved(pieces, puzzle), true)
  assert.equal(applyHint(pieces, puzzle), null)
})

test('snapCoord snaps to 0.5 grid increments', () => {
  assert.equal(snapCoord(1.24), 1)
  assert.equal(snapCoord(1.26), 1.5)
  assert.equal(snapCoord(-0.7), -0.5)
})
