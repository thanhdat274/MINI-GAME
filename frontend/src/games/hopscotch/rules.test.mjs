import test from 'node:test'
import assert from 'node:assert/strict'
import {
  COURT_ROWS,
  getThrowZone,
  evaluateThrow,
  buildHopPath,
  checkHopAction,
  scoreForLevel,
  createInitialState,
} from './rules.mjs'

test('court has 10 squares across 8 rows', () => {
  const all = COURT_ROWS.flatMap(r => r.squares)
  assert.deepEqual(all, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
})

test('evaluateThrow hits inside target zone and detects perfect', () => {
  const zone = getThrowZone(4, 'classic')
  const perfect = evaluateThrow(zone.center, 4, 'classic')
  assert.equal(perfect.hit, true)
  assert.equal(perfect.perfect, true)

  const miss = evaluateThrow(zone.max + 15, 4, 'classic')
  assert.equal(miss.hit, false)
  assert.equal(miss.perfect, false)
})

test('buildHopPath skips single marker square and requires single foot on double row with marker', () => {
  // Marker on single square 2
  const path2 = buildHopPath(2)
  assert.ok(path2.every(s => !s.squares.includes(2)))
  assert.ok(path2.some(s => s.pickup))

  // Marker on double square 4 -> must land on 5 with single foot
  const path4 = buildHopPath(4)
  const row3Steps = path4.filter(s => s.row === 3)
  assert.equal(row3Steps.length, 2) // once up, once down
  assert.deepEqual(row3Steps[0].squares, [5])
  assert.equal(row3Steps[0].requiredFoot, 'single')
  assert.equal(row3Steps[1].pickup, true)

  // Marker on square 10
  const path10 = buildHopPath(10)
  assert.ok(path10.every(s => !s.squares.includes(10)))
  assert.ok(path10.some(s => s.pickup))
})

test('checkHopAction validates foot choice and pickup', () => {
  assert.equal(checkHopAction({ requiredFoot: 'single', pickup: false }, 'single'), true)
  assert.equal(checkHopAction({ requiredFoot: 'single', pickup: false }, 'double'), false)
  assert.equal(checkHopAction({ requiredFoot: 'double', pickup: true }, 'pickup'), true)
})

test('scoreForLevel and createInitialState work for both modes', () => {
  const s1 = scoreForLevel(1, { perfectThrow: true, streak: 2, mode: 'classic' })
  const s2 = scoreForLevel(1, { perfectThrow: true, streak: 2, mode: 'speed' })
  assert.ok(s2 > s1)

  const classic = createInitialState('classic')
  assert.equal(classic.lives, 3)
  assert.equal(classic.timeLeft, null)

  const speed = createInitialState('speed')
  assert.equal(speed.timeLeft, 90)
})
