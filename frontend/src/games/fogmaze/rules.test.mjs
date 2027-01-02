import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MODES,
  generateMaze,
  hasPath,
  createGame,
  visibilityOf,
  movePlayer,
} from './rules.mjs'

test('generateMaze guarantees path from start -> key -> exit for all modes', () => {
  for (const mode of MODES) {
    for (let trial = 0; trial < 5; trial++) {
      const m = generateMaze(mode.size)
      assert.equal(m.size, mode.size)
      assert.equal(m.grid[m.start.r][m.start.c], 0)
      assert.equal(m.grid[m.keyPos.r][m.keyPos.c], 0)
      assert.equal(m.grid[m.exitPos.r][m.exitPos.c], 0)
      assert.ok(hasPath(m.grid, m.start, m.keyPos), `${mode.id} missing path start->key`)
      assert.ok(hasPath(m.grid, m.keyPos, m.exitPos), `${mode.id} missing path key->exit`)
    }
  }
})

test('visibilityOf lights cells within flashlight radius and dims visited cells', () => {
  const g = createGame('easy')
  assert.equal(visibilityOf(g, g.pos.r, g.pos.c), 'lit')
  assert.equal(visibilityOf(g, g.size - 1, g.size - 1), 'fog')
})

test('movePlayer blocks walls, picks up key, and wins at exit only with key', () => {
  // Deterministic tiny 5x5 corridor maze for unit testing mechanics
  const grid = [
    [1, 1, 1, 1, 1],
    [1, 0, 0, 0, 1],
    [1, 1, 1, 0, 1],
    [1, 0, 0, 0, 1],
    [1, 1, 1, 1, 1],
  ]
  let g = {
    modeId: 'easy',
    mode: MODES[0],
    grid,
    size: 5,
    start: { r: 1, c: 1 },
    keyPos: { r: 3, c: 1 },
    exitPos: { r: 1, c: 2 },
    pos: { r: 1, c: 1 },
    hasKey: false,
    visited: { '1,1': true },
    steps: 0,
    status: 'playing',
  }

  // Hit wall upward
  let r = movePlayer(g, -1, 0)
  assert.equal(r.moved, false)
  assert.equal(r.event, 'wall')

  // Step onto exit without key -> locked
  r = movePlayer(g, 0, 1)
  assert.equal(r.moved, true)
  assert.equal(r.event, 'locked')
  assert.equal(r.state.status, 'playing')
  g = r.state

  // Walk to key: (1,2)->(1,3)->(2,3)->(3,3)->(3,2)->(3,1)
  for (const [dr, dc] of [[0,1],[1,0],[1,0],[0,-1],[0,-1]]) {
    r = movePlayer(g, dr, dc)
    assert.equal(r.moved, true)
    g = r.state
  }
  assert.equal(r.event, 'key')
  assert.equal(g.hasKey, true)

  // Walk back to exit: (3,1)->(3,2)->(3,3)->(2,3)->(1,3)->(1,2)
  for (const [dr, dc] of [[0,1],[0,1],[-1,0],[-1,0],[0,-1]]) {
    r = movePlayer(g, dr, dc)
    assert.equal(r.moved, true)
    g = r.state
  }
  assert.equal(r.event, 'win')
  assert.equal(g.status, 'won')
})
