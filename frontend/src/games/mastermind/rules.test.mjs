import test from 'node:test'
import assert from 'node:assert/strict'
import {
  COLORS,
  MODES,
  createGame,
  generateSecret,
  evaluateGuess,
  pickColor,
  selectSlot,
  backspace,
  submitGuess,
} from './rules.mjs'

test('generateSecret respects slot count, color pool, and duplicate rules', () => {
  const easy = MODES.find(m => m.id === 'easy')
  const secretEasy = generateSecret(easy)
  assert.equal(secretEasy.length, 4)
  assert.equal(new Set(secretEasy).size, 4)
  const easyPool = new Set(COLORS.slice(0, 6).map(c => c.id))
  for (const c of secretEasy) assert.ok(easyPool.has(c))

  const hard = MODES.find(m => m.id === 'hard')
  const secretHard = generateSecret(hard)
  assert.equal(secretHard.length, 5)
  const hardPool = new Set(COLORS.slice(0, 8).map(c => c.id))
  for (const c of secretHard) assert.ok(hardPool.has(c))
})

test('evaluateGuess computes exact black and white pegs including duplicates', () => {
  assert.deepEqual(
    evaluateGuess(['red', 'blue', 'green', 'yellow'], ['red', 'blue', 'green', 'yellow']),
    { black: 4, white: 0 }
  )
  assert.deepEqual(
    evaluateGuess(['red', 'blue', 'green', 'yellow'], ['yellow', 'green', 'blue', 'red']),
    { black: 0, white: 4 }
  )
  assert.deepEqual(
    evaluateGuess(['red', 'red', 'blue', 'green'], ['red', 'yellow', 'red', 'red']),
    { black: 1, white: 1 }
  )
  assert.deepEqual(
    evaluateGuess(['red', 'blue', 'green', 'yellow'], ['purple', 'orange', 'pink', 'teal']),
    { black: 0, white: 0 }
  )
})

test('pickColor, selectSlot, backspace and submitGuess flow', () => {
  let g = createGame('normal', () => 0) // all 'red'
  assert.deepEqual(g.secret, ['red', 'red', 'red', 'red'])

  g = pickColor(g, 'blue')
  g = pickColor(g, 'green')
  assert.deepEqual(g.current, ['blue', 'green', null, null])

  // Incomplete submit rejected
  const bad = submitGuess(g)
  assert.equal(bad.ok, false)
  assert.equal(bad.reason, 'incomplete')

  g = backspace(g)
  assert.deepEqual(g.current, ['blue', null, null, null])

  g = selectSlot(g, 0)
  assert.equal(g.cursor, 0)
  g = selectSlot(g, 0) // clicking selected filled slot clears it
  assert.equal(g.current[0], null)

  g = pickColor(g, 'red')
  g = pickColor(g, 'red')
  g = pickColor(g, 'red')
  g = pickColor(g, 'red')
  const res = submitGuess(g)
  assert.equal(res.ok, true)
  assert.equal(res.black, 4)
  assert.equal(res.state.status, 'won')
  assert.equal(res.state.rows.length, 1)
})

test('easy mode rejects duplicate colors in guess', () => {
  let g = createGame('easy')
  g = pickColor(g, 'red')
  g = pickColor(g, 'red')
  g = pickColor(g, 'blue')
  g = pickColor(g, 'green')
  const res = submitGuess(g)
  assert.equal(res.ok, false)
  assert.equal(res.reason, 'duplicate')
})

test('loses after 10 wrong turns', () => {
  let g = createGame('normal', () => 0) // all 'red'
  for (let t = 0; t < 10; t++) {
    for (let i = 0; i < 4; i++) g = pickColor(g, 'blue')
    const res = submitGuess(g)
    assert.equal(res.ok, true)
    g = res.state
  }
  assert.equal(g.status, 'lost')
  assert.equal(g.rows.length, 10)
})
