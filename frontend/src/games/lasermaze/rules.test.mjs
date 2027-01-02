import test from 'node:test'
import assert from 'node:assert/strict'
import { LEVELS, createLevelState, rotateMirror, traceLaser } from './rules.mjs'

test('has at least 15 levels', () => {
  assert.ok(LEVELS.length >= 15)
})

test('every level is unsolved initially and 100% solvable with its solution', () => {
  for (const level of LEVELS) {
    const initial = traceLaser(level, level.mirrors)
    assert.equal(
      initial.hitTarget,
      false,
      `Level ${level.id} should not be already solved initially`
    )

    assert.equal(
      level.solution.length,
      level.mirrors.length,
      `Level ${level.id} solution length must match mirrors length`
    )

    const solvedMirrors = level.mirrors.map((m, i) => ({
      ...m,
      type: level.solution[i],
    }))
    const solved = traceLaser(level, solvedMirrors)
    assert.equal(
      solved.hitTarget,
      true,
      `Level ${level.id} must hit target with its solution (stopped: ${solved.reason})`
    )
  }
})

test('rotateMirror toggles mirror orientation and detects win on level 1', () => {
  const s0 = createLevelState(1)
  assert.equal(s0.status, 'playing')
  const m = s0.mirrors[0]
  const s1 = rotateMirror(s0, m.r, m.c)
  assert.equal(s1.moves, 1)
  assert.equal(s1.status, 'won')
  assert.equal(s1.trace.hitTarget, true)
})
