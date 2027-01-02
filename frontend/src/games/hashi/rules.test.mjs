import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PUZZLES,
  edgeKey,
  canConnect,
  checkWin,
  isConnected,
  createGame,
  toggleBridge,
  islandDegree,
} from './rules.mjs'

test('all 12 puzzles have valid targets (1-8), non-crossing solutions, and 100% connectivity', () => {
  assert.equal(PUZZLES.length, 12)
  for (const puzzle of PUZZLES) {
    assert.ok(puzzle.rows >= 5 && puzzle.rows <= 7, `${puzzle.name} rows out of range`)
    assert.ok(puzzle.cols >= 5 && puzzle.cols <= 7, `${puzzle.name} cols out of range`)

    for (const isl of puzzle.islands) {
      assert.ok(isl.target >= 1 && isl.target <= 8, `${puzzle.name} island ${isl.id} invalid target ${isl.target}`)
    }

    const bridges = {}
    for (const [a, b, count] of puzzle.solution) {
      assert.ok(count === 1 || count === 2, `${puzzle.name} invalid bridge count`)
      const check = canConnect(puzzle, bridges, a, b)
      assert.equal(check.ok, true, `${puzzle.name} solution edge ${a}-${b} failed: ${check.reason}`)
      bridges[edgeKey(a, b)] = count
    }

    assert.equal(isConnected(puzzle, bridges), true, `${puzzle.name} solution not connected`)
    assert.equal(checkWin(puzzle, bridges), true, `${puzzle.name} solution does not win`)
  }
})

test('toggleBridge cycles 0 -> 1 -> 2 -> 0 and blocks crossing bridges', () => {
  let g = createGame(0)
  // Islands 0=(0,0), 1=(0,2), 3=(2,0), 4=(2,2)
  let r = toggleBridge(g, 0, 1)
  assert.equal(r.ok, true)
  assert.equal(r.count, 1)
  g = r.state
  assert.equal(islandDegree(g.bridges, 0), 1)

  r = toggleBridge(g, 0, 1)
  assert.equal(r.count, 2)
  g = r.state
  assert.equal(islandDegree(g.bridges, 0), 2)

  r = toggleBridge(g, 0, 1)
  assert.equal(r.count, 0)
  g = r.state
  assert.equal(islandDegree(g.bridges, 0), 0)

  // Non-aligned islands rejected
  const diag = toggleBridge(g, 0, 4)
  assert.equal(diag.ok, false)
  assert.equal(diag.reason, 'not-aligned')

  // Blocked by island in between: 0=(0,0) to 2=(0,4) has 1=(0,2) in between
  const blocked = toggleBridge(g, 0, 2)
  assert.equal(blocked.ok, false)
  assert.equal(blocked.reason, 'blocked')
})

test('crossing perpendicular bridges are rejected', () => {
  // Puzzle 1 (index 1): islands 0=(0,0), 1=(0,4), 2=(1,2), 3=(2,0), 4=(2,4), 5=(3,2)
  let g = createGame(1)
  // Connect 3=(2,0) to 4=(2,4) horizontally
  let r = toggleBridge(g, 3, 4)
  assert.equal(r.ok, true)
  g = r.state

  // Try connecting 2=(1,2) to 5=(3,2) vertically -> crosses (2,0)-(2,4) at (2,2)
  r = toggleBridge(g, 2, 5)
  assert.equal(r.ok, false)
  assert.equal(r.reason, 'crossing')
})
