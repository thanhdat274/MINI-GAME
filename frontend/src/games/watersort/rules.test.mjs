import test from 'node:test'
import assert from 'node:assert/strict'
import {
  TUBE_CAPACITY,
  COLORS,
  DIFFICULTIES,
  LEVELS_PER_DIFFICULTY,
  canPour,
  pourTube,
  undoMove,
  addExtraTube,
  restartLevel,
  isSolved,
  isTubeComplete,
  hasValidMove,
  generateLevel,
  freshLevel,
  findSolution,
} from './rules.mjs'

test('canPour validates source, target, color matching, and capacity', () => {
  const tubes = [
    [0, 1, 2, 2], // 0: full, top=2
    [2, 2],       // 1: 2 units of 2
    [1, 1, 1, 1], // 2: full, top=1
    [],           // 3: empty
  ]
  assert.equal(canPour(tubes, 0, 1), true)
  assert.equal(canPour(tubes, 0, 3), true)
  assert.equal(canPour(tubes, 1, 3), true)
  assert.equal(canPour(tubes, 0, 0), false) // same tube
  assert.equal(canPour(tubes, 3, 1), false) // empty source
  assert.equal(canPour(tubes, 0, 2), false) // full target + mismatch
  assert.equal(canPour(tubes, 1, 0), false) // full target
  assert.equal(canPour(tubes, -1, 3), false) // out of bounds
  assert.equal(canPour(tubes, 0, 9), false)  // out of bounds
})

test('pourTube pours contiguous matching top segments up to target remaining space', () => {
  const state = {
    levelNum: 1,
    difficulty: 'de',
    colors: 2,
    tubes: [
      [0, 1, 1, 1], // 3 contiguous 1s on top
      [0, 0, 1],    // space = 1, top = 1
      [],           // space = 4
    ],
    initialTubes: [[0, 1, 1, 1], [0, 0, 1], []],
    history: [],
    moves: 0,
    extraTubeUsed: false,
    lastPour: null,
    won: false,
  }

  // Pouring into tube 1 can only transfer 1 unit (limited by remaining space)
  const s1 = pourTube(state, 0, 1)
  assert.deepEqual(s1.tubes[0], [0, 1, 1])
  assert.deepEqual(s1.tubes[1], [0, 0, 1, 1])
  assert.equal(s1.moves, 1)
  assert.deepEqual(s1.lastPour, { from: 0, to: 1, color: 1, amount: 1 })
  // Original state remains immutable
  assert.deepEqual(state.tubes[0], [0, 1, 1, 1])

  // Pouring remaining 2 contiguous 1s into empty tube 2 transfers both
  const s2 = pourTube(s1, 0, 2)
  assert.deepEqual(s2.tubes[0], [0])
  assert.deepEqual(s2.tubes[2], [1, 1])
  assert.equal(s2.moves, 2)
  assert.deepEqual(s2.lastPour, { from: 0, to: 2, color: 1, amount: 2 })

  // Invalid pour returns same state reference
  const sInvalid = pourTube(s2, 2, 1)
  assert.equal(sInvalid, s2)
})

test('undoMove restores previous tube state and move count, even after addExtraTube', () => {
  let state = {
    levelNum: 1,
    difficulty: 'de',
    colors: 2,
    tubes: [[0, 1, 1], [1, 0], []],
    initialTubes: [[0, 1, 1], [1, 0], []],
    history: [],
    moves: 0,
    extraTubeUsed: false,
    lastPour: null,
    won: false,
  }

  // Undo on empty history is a no-op
  assert.equal(undoMove(state), state)

  state = pourTube(state, 0, 2) // moves [1, 1] to tube 2
  assert.deepEqual(state.tubes, [[0], [1, 0], [1, 1]])
  assert.equal(state.moves, 1)

  state = addExtraTube(state)
  assert.equal(state.tubes.length, 4)
  assert.equal(state.extraTubeUsed, true)

  state = pourTube(state, 1, 3) // moves [0] to extra tube 3
  assert.deepEqual(state.tubes, [[0], [1], [1, 1], [0]])
  assert.equal(state.moves, 2)

  // Undo second pour
  state = undoMove(state)
  assert.deepEqual(state.tubes, [[0], [1, 0], [1, 1], []])
  assert.equal(state.moves, 1)
  assert.equal(state.extraTubeUsed, true)

  // Undo first pour; extra tube remains available
  state = undoMove(state)
  assert.deepEqual(state.tubes, [[0, 1, 1], [1, 0], [], []])
  assert.equal(state.moves, 0)
  assert.equal(state.history.length, 0)
})

test('addExtraTube enforces 1 extra tube per level and respects won state', () => {
  const s0 = freshLevel(1, 'de')
  const baseCount = s0.tubes.length

  const s1 = addExtraTube(s0)
  assert.equal(s1.tubes.length, baseCount + 1)
  assert.deepEqual(s1.tubes[s1.tubes.length - 1], [])
  assert.equal(s1.extraTubeUsed, true)

  // Second call is ignored
  const s2 = addExtraTube(s1)
  assert.equal(s2, s1)
  assert.equal(s2.tubes.length, baseCount + 1)

  // Restart resets extraTubeUsed and tube count
  const sRestart = restartLevel(s1)
  assert.equal(sRestart.tubes.length, baseCount)
  assert.equal(sRestart.extraTubeUsed, false)
  assert.equal(sRestart.moves, 0)

  // Won state cannot add extra tube
  const wonState = { ...s0, won: true }
  assert.equal(addExtraTube(wonState), wonState)
})

test('isSolved and isTubeComplete detect solved and unsolved states accurately', () => {
  assert.equal(isTubeComplete([0, 0, 0, 0]), true)
  assert.equal(isTubeComplete([0, 0, 0]), false)
  assert.equal(isTubeComplete([0, 0, 0, 1]), false)
  assert.equal(isTubeComplete([]), false)

  assert.equal(isSolved([[0, 0, 0, 0], [1, 1, 1, 1], [], []]), true)
  assert.equal(isSolved([[0, 0, 0, 0], [1, 1, 1], [1], []]), false)
  assert.equal(isSolved([[0, 0, 0, 1], [1, 1, 1, 0], [], []]), false)
  assert.equal(isSolved([[], []]), false) // all empty is not solved

  // Winning move sets won = true
  const nearWin = {
    levelNum: 1,
    difficulty: 'de',
    colors: 2,
    tubes: [[0, 0, 0], [0], [1, 1, 1, 1], []],
    initialTubes: [[0, 0, 0], [0], [1, 1, 1, 1], []],
    history: [],
    moves: 3,
    extraTubeUsed: false,
    lastPour: null,
    won: false,
  }
  const afterWin = pourTube(nearWin, 1, 0)
  assert.equal(afterWin.won, true)
  assert.equal(isSolved(afterWin.tubes), true)
})

test('generated levels are deterministic, valid, and provably solvable across 72 levels and all difficulties', () => {
  assert.ok(COLORS.length >= 9)
  assert.ok(DIFFICULTIES.length * LEVELS_PER_DIFFICULTY >= 30)

  for (const diff of DIFFICULTIES) {
    for (let lvl = 1; lvl <= LEVELS_PER_DIFFICULTY; lvl++) {
      const a = generateLevel(lvl, diff.id)
      const b = generateLevel(lvl, diff.id)

      // Deterministic
      assert.deepEqual(a.tubes, b.tubes, `${diff.id} level ${lvl} should be deterministic`)

      // Exact tube count: colors + 2 empty
      assert.equal(a.tubes.length, diff.colors + diff.empty)
      const emptyCount = a.tubes.filter(t => t.length === 0).length
      assert.equal(emptyCount, diff.empty)

      // Exact color distribution: 4 units per color
      const counts = new Map()
      for (const tube of a.tubes) {
        assert.ok(tube.length === 0 || tube.length === TUBE_CAPACITY)
        assert.equal(isTubeComplete(tube), false, `${diff.id} level ${lvl} must not have pre-solved tube`)
        for (const c of tube) {
          assert.ok(c >= 0 && c < diff.colors)
          counts.set(c, (counts.get(c) || 0) + 1)
        }
      }
      assert.equal(counts.size, diff.colors)
      for (let c = 0; c < diff.colors; c++) {
        assert.equal(counts.get(c), TUBE_CAPACITY)
      }

      // Not already solved and has valid moves
      assert.equal(isSolved(a.tubes), false)
      assert.equal(hasValidMove(a.tubes), true)

      // Provably solvable by executing the returned solution through pourTube
      const solution = findSolution(a.tubes, 8000)
      assert.ok(solution !== null, `${diff.id} level ${lvl} must be solvable`)
      let st = freshLevel(lvl, diff.id)
      for (const [from, to] of solution) {
        assert.equal(canPour(st.tubes, from, to), true)
        st = pourTube(st, from, to)
      }
      assert.equal(st.won, true, `${diff.id} level ${lvl} solution must reach solved state`)
    }
  }
})

test('đi theo gợi ý thì giải xong màn', async () => {
  const { solutionSteps, freshLevel, pourTube } = await import('./rules.mjs')
  for (const difficulty of ['de', 'vua', 'kho']) {
    let state = freshLevel(5, difficulty)
    const steps = solutionSteps(state.tubes)
    for (let i = 0; i < 300 && !state.won; i++) {
      const [from, to] = steps.get(JSON.stringify(state.tubes))
      state = pourTube(state, from, to)
    }
    assert.ok(state.won, difficulty)
  }
})
