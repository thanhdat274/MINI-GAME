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

test('cuộc đua 2 người chỉ kết thúc khi cả hai về đích', () => {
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
  assert.equal(state.status, 'play')
  assert.equal(state.winner, 1)
  const first = state.boats[1].finishTime
  assert.equal(hitDrum(state, 1), state)
  assert.equal(steerLane(state, 1, 1), state)

  for (let i = 0; i < 200 && state.status === 'play'; i++) state = stepRace(state, 0.05)
  assert.equal(state.status, 'over')
  assert.equal(state.winner, 1)
  assert.equal(state.boats[1].finishTime, first)
  assert.ok(state.boats[0].finishTime > first)
  assert.ok(state.boats[1].finishTime > 0)

  const standings = getStandings(state)
  assert.equal(standings[0].id, 1)
  assert.equal(standings[1].id, 0)
})

test('đấu máy: bạn về đích là có ngay đủ hạng 1–4 với thời gian riêng', () => {
  for (let seed = 1; seed <= 12; seed++) {
    let state = freshRace('solo', ['de', 'vua', 'kho'][seed % 3], seed)
    let steps = 0
    while (state.status === 'play' && steps++ < 5000) {
      // Một nửa số ván không gõ trống lần nào để bạn về sau các thuyền máy
      if (seed % 2 && state.beatPhase < 0.05) state = hitDrum(state, 0)
      state = stepRace(state, 0.05)
    }
    assert.equal(state.status, 'over')
    const ranks = getStandings(state)
    assert.equal(ranks.length, 4)
    assert.equal(ranks[0].id, state.winner)
    for (let i = 0; i < 4; i++) {
      assert.ok(ranks[i].finishTime > 0)
      if (i) assert.ok(ranks[i].finishTime >= ranks[i - 1].finishTime)
    }
    assert.ok(Math.abs(state.time - state.boats[0].finishTime) <= 0.05 + 1e-9)
  }
})

test('thuyền máy về trước thì bạn vẫn đua tiếp', () => {
  let state = freshRace('solo', 'kho', 3)
  state = { ...state, features: [], boats: state.boats.map(b => (b.id === 2 ? { ...b, distance: COURSE_LENGTH - 1 } : b)) }
  for (let i = 0; i < 20; i++) state = stepRace(state, 0.05)
  assert.equal(state.status, 'play')
  assert.equal(state.winner, 2)
  assert.equal(getStandings(state)[0].id, 2)
  assert.ok(hitDrum(state, 0) !== state)
})
