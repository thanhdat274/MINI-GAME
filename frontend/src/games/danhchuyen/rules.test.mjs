import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_HEARTS,
  MAX_STAGE,
  RHYMES,
  TOTAL_STICKS,
  catchBall,
  freshGame,
  inCatchWindow,
  pickStick,
  remainingSticks,
  stepGame,
  tossBall
} from './rules.mjs'

function clearCurrentStage(state) {
  let g = state
  const startStage = g.stage
  while (g.phase === 'ready' && g.stage === startStage) {
    g = tossBall(g)
    const need = g.need
    const available = g.sticks.filter(s => !s.picked).slice(0, need)
    for (const st of available) {
      g = pickStick(g, st.id)
    }
    const targetT = (g.catchStart + g.catchEnd) / 2
    g = stepGame(g, g.airDuration * targetT)
    assert.equal(inCatchWindow(g), true)
    g = catchBall(g)
  }
  return g
}

test('freshGame initializes Bàn 1 with 10 sticks and 3 hearts', () => {
  const g = freshGame({ mode: 'classic', difficulty: 'vua' })
  assert.equal(g.stage, 1)
  assert.equal(g.need, 1)
  assert.equal(g.hearts, MAX_HEARTS)
  assert.equal(g.sticks.length, TOTAL_STICKS)
  assert.equal(remainingSticks(g), TOTAL_STICKS)
  assert.equal(g.phase, 'ready')
  assert.equal(g.rhyme, RHYMES[0])
  assert.equal(RHYMES.length, 10)
})

test('tossBall launches ball into air, stepGame computes arc, pickStick and catchBall work in window', () => {
  let g = freshGame({ difficulty: 'de' })
  g = tossBall(g)
  assert.equal(g.phase, 'air')
  assert.equal(g.need, 1)

  // Peak at t = 0.5
  g = stepGame(g, g.airDuration * 0.5)
  assert.ok(Math.abs(g.ballHeight - 1) < 1e-6)
  assert.equal(inCatchWindow(g), false)

  // Pick 1 stick while ball is in air
  g = pickStick(g, 0)
  assert.equal(g.pickedThisToss, 1)
  assert.equal(g.sticks[0].picked, true)

  // Advance into catch window and catch
  const mid = (g.catchStart + g.catchEnd) / 2
  g = stepGame(g, g.airDuration * (mid - 0.5))
  assert.equal(inCatchWindow(g), true)

  g = catchBall(g)
  assert.equal(g.phase, 'ready')
  assert.equal(g.hearts, MAX_HEARTS)
  assert.equal(remainingSticks(g), 9)
  assert.equal(g.combo, 1)
  assert.ok(g.score > 0)
  assert.equal(g.lastEvent.type, 'catch')
})

test('dropping ball costs 1 heart and returns sticks picked during that toss', () => {
  let g = freshGame({ difficulty: 'vua' })
  g = tossBall(g)
  g = pickStick(g, 2)
  assert.equal(remainingSticks(g), 9)

  // Let ball hit the ground
  g = stepGame(g, g.airDuration + 0.1)
  assert.equal(g.phase, 'ready')
  assert.equal(g.hearts, MAX_HEARTS - 1)
  assert.equal(g.lastEvent.type, 'miss')
  assert.equal(g.lastEvent.reason, 'dropped')
  assert.equal(remainingSticks(g), 10)
})

test('over-picking sticks costs 1 heart and returns sticks from that toss', () => {
  let g = freshGame({ difficulty: 'vua' })
  g = tossBall(g)
  g = pickStick(g, 0)
  // Bàn 1 only needs 1 stick; picking a second is over-picking
  g = pickStick(g, 1)
  assert.equal(g.phase, 'ready')
  assert.equal(g.hearts, MAX_HEARTS - 1)
  assert.equal(g.lastEvent.reason, 'over_pick')
  assert.equal(remainingSticks(g), 10)
})

test('catching too early or without enough sticks costs 1 heart', () => {
  let g = freshGame({ difficulty: 'kho' })
  g = tossBall(g)
  // Catch before picking
  g = stepGame(g, g.airDuration * ((g.catchStart + g.catchEnd) / 2))
  g = catchBall(g)
  assert.equal(g.hearts, MAX_HEARTS - 1)
  assert.equal(g.lastEvent.reason, 'under_pick')

  // Catch before catch window even after picking
  g = tossBall(g)
  g = pickStick(g, 0)
  g = stepGame(g, g.airDuration * 0.2)
  g = catchBall(g)
  assert.equal(g.hearts, MAX_HEARTS - 2)
  assert.equal(g.lastEvent.reason, 'early_catch')
})

test('losing all 3 hearts ends the game in lost phase', () => {
  let g = freshGame({ difficulty: 'vua' })
  for (let i = 0; i < MAX_HEARTS; i++) {
    g = tossBall(g)
    g = stepGame(g, g.airDuration + 0.5)
  }
  assert.equal(g.hearts, 0)
  assert.equal(g.phase, 'lost')
  // Further actions are ignored
  assert.equal(tossBall(g), g)
})

test('Bàn 3 picks in groups of 3, 3, 3, 1 and advances to Bàn 4', () => {
  let g = freshGame({ mode: 'classic', difficulty: 'de' })
  g = clearCurrentStage(g) // clear 1 -> 2
  assert.equal(g.stage, 2)
  g = clearCurrentStage(g) // clear 2 -> 3
  assert.equal(g.stage, 3)

  const expectedNeeds = [3, 3, 3, 1]
  for (const exp of expectedNeeds) {
    g = tossBall(g)
    assert.equal(g.need, exp)
    const picks = g.sticks.filter(s => !s.picked).slice(0, exp)
    for (const st of picks) g = pickStick(g, st.id)
    g = stepGame(g, g.airDuration * ((g.catchStart + g.catchEnd) / 2))
    g = catchBall(g)
  }
  assert.equal(g.stage, 4)
  assert.equal(g.rhyme, RHYMES[3])
  assert.equal(remainingSticks(g), 10)
})

test('classic mode progresses from Bàn 1 through Bàn 10 and wins', () => {
  let g = freshGame({ mode: 'classic', difficulty: 'vua' })
  for (let stage = 1; stage <= MAX_STAGE; stage++) {
    assert.equal(g.stage, stage)
    assert.equal(g.rhyme, RHYMES[stage - 1])
    g = clearCurrentStage(g)
  }
  assert.equal(g.phase, 'won')
  assert.equal(g.stage, MAX_STAGE)
  assert.equal(g.lastEvent.type, 'win')
  assert.ok(g.score > 1000)
})

test('endless mode continues past Bàn 10 with wrapping pick targets and rhymes', () => {
  let g = freshGame({ mode: 'endless', difficulty: 'de' })
  for (let stage = 1; stage <= MAX_STAGE; stage++) {
    g = clearCurrentStage(g)
  }
  assert.equal(g.phase, 'ready')
  assert.equal(g.stage, 11)
  assert.equal(g.pickTarget, 1)
  assert.equal(g.rhyme, RHYMES[0])
})
