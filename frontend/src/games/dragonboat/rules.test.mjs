import test from 'node:test'
import assert from 'node:assert/strict'
import {
  COURSE_LENGTH,
  LANES,
  freshRace,
  getStandings,
  hitDrum,
  judgeBeat,
  steerLane,
  stepRace,
} from './rules.mjs'

test('judgeBeat classifies perfect, good, and miss around beat wraparound', () => {
  assert.equal(judgeBeat(0), 'perfect')
  assert.equal(judgeBeat(0.05), 'perfect')
  assert.equal(judgeBeat(0.95), 'perfect')
  assert.equal(judgeBeat(0.2), 'good')
  assert.equal(judgeBeat(0.8), 'good')
  assert.equal(judgeBeat(0.5), 'miss')
  assert.equal(judgeBeat(0.4), 'miss')
})

test('freshRace initializes solo (4 boats) and duo (2 boats) with course features', () => {
  const solo = freshRace('solo', 'vua', 42)
  assert.equal(solo.mode, 'solo')
  assert.equal(solo.courseLength, COURSE_LENGTH)
  assert.equal(solo.lanes, LANES)
  assert.equal(solo.boats.length, 4)
  assert.equal(solo.boats[0].isBot, false)
  assert.equal(solo.boats.filter(b => b.isBot).length, 3)
  assert.ok(solo.features.some(f => f.kind === 'whirlpool'))
  assert.ok(solo.features.some(f => f.kind === 'lotus'))

  const duo = freshRace('duo', 'kho', 7)
  assert.equal(duo.mode, 'duo')
  assert.equal(duo.boats.length, 2)
  assert.ok(duo.boats.every(b => !b.isBot))
})

test('hitDrum boosts speed and combo on perfect/good, resets combo on miss, and blocks double-hit', () => {
  let state = freshRace('solo', 'vua', 10)
  const initialSpeed = state.boats[0].speed

  // Perfect hit at beatPhase = 0
  state = hitDrum(state, 0)
  assert.equal(state.boats[0].lastJudgment, 'perfect')
  assert.equal(state.boats[0].combo, 1)
  assert.ok(state.boats[0].speed > initialSpeed)

  // Double-hitting on the same beat counts as miss and resets combo
  const speedAfterPerfect = state.boats[0].speed
  state = hitDrum(state, 0)
  assert.equal(state.boats[0].lastJudgment, 'miss')
  assert.equal(state.boats[0].combo, 0)
  assert.ok(state.boats[0].speed < speedAfterPerfect)

  // Advance to a good window on the next beat
  const nextBeatState = { ...state, beatCount: 1.2, beatPhase: 0.2 }
  const afterGood = hitDrum(nextBeatState, 0)
  assert.equal(afterGood.boats[0].lastJudgment, 'good')
  assert.equal(afterGood.boats[0].combo, 1)
})

test('steerLane moves boat across 3 lanes and clamps at edges', () => {
  let state = freshRace('solo', 'de', 1)
  assert.equal(state.boats[0].lane, 1)

  state = steerLane(state, 0, -1)
  assert.equal(state.boats[0].lane, 0)

  // Clamping at left boundary
  const clampedLeft = steerLane(state, 0, -1)
  assert.equal(clampedLeft.boats[0].lane, 0)

  state = steerLane(state, 0, 1)
  state = steerLane(state, 0, 1)
  assert.equal(state.boats[0].lane, 2)

  // Clamping at right boundary
  const clampedRight = steerLane(state, 0, 1)
  assert.equal(clampedRight.boats[0].lane, 2)
})

test('whirlpool slows down boat and resets combo', () => {
  let state = freshRace('duo', 'vua', 5)
  state = {
    ...state,
    features: [{ id: 99, kind: 'whirlpool', distance: 20, lane: 0, radius: 16 }],
    boats: state.boats.map((b, i) =>
      i === 0 ? { ...b, lane: 0, distance: 10, speed: 40, combo: 4 } : b
    ),
  }

  // Step forward so boat 0 crosses the whirlpool at 20m
  for (let i = 0; i < 6; i++) state = stepRace(state, 0.05)

  assert.ok(state.boats[0].slowTimer > 0)
  assert.equal(state.boats[0].combo, 0)
  assert.equal(state.boats[0].lastJudgment, 'whirlpool')
  assert.ok(state.boats[0].speed < 30)
})

test('lotus boost gate increases speed and sets boostTimer', () => {
  let state = freshRace('duo', 'vua', 5)
  state = {
    ...state,
    features: [{ id: 100, kind: 'lotus', distance: 20, lane: 0, radius: 18 }],
    boats: state.boats.map((b, i) =>
      i === 0 ? { ...b, lane: 0, distance: 10, speed: 20 } : b
    ),
  }

  for (let i = 0; i < 6; i++) state = stepRace(state, 0.05)

  assert.ok(state.boats[0].boostTimer > 0)
  assert.equal(state.boats[0].lastJudgment, 'lotus')
  assert.ok(state.boats[0].speed > 28)
})

test('crossing 1000m finish line ends race and detects winner', () => {
  let state = freshRace('duo', 'vua', 12)
  state = {
    ...state,
    features: [],
    boats: state.boats.map((b, i) =>
      i === 1
        ? { ...b, distance: COURSE_LENGTH - 3, speed: 45 }
        : { ...b, distance: COURSE_LENGTH - 40, speed: 20 }
    ),
  }

  state = stepRace(state, 0.1)
  assert.equal(state.status, 'over')
  assert.equal(state.winner, 1)
  assert.ok(state.boats[1].finishTime > 0)

  const standings = getStandings(state)
  assert.equal(standings[0].id, 1)
  assert.equal(standings[1].id, 0)
})
