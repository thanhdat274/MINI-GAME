import test from 'node:test'
import assert from 'node:assert/strict'
import {
  P1, P2, MAX_ROUNDS,
  createState, resolveKick, applyKick, chooseAIShot, chooseAIKeeper,
} from './rules.mjs'

test('resolveKick handles goal, save, and over-the-bar miss', () => {
  assert.equal(resolveKick(0, 2, 70).outcome, 'goal')
  assert.equal(resolveKick(2, 2, 70).outcome, 'saved')
  assert.equal(resolveKick(0, 5, 96).outcome, 'miss')
  assert.equal(resolveKick(0, 3, 12).outcome, 'saved')
})

test('applyKick alternates kickers and detects early clinch in 5 rounds', () => {
  let s = createState()
  // P1 ghi 3 bàn, P2 sút hỏng 3 quả -> sau 3 lượt mỗi bên (3-0, còn 2 lượt), P1 thắng sớm
  for (let i = 0; i < 3; i++) {
    s = applyKick(s, 0, 5, 70) // P1 goal
    s = applyKick(s, 0, 0, 70) // P2 saved
  }
  assert.equal(s.scores[P1], 3)
  assert.equal(s.scores[P2], 0)
  assert.equal(s.winner, P1)
})

test('enters sudden death when tied after 5 rounds and finishes when unequal after pair', () => {
  let s = createState()
  for (let i = 0; i < MAX_ROUNDS; i++) {
    s = applyKick(s, 0, 5, 70) // P1 goal
    s = applyKick(s, 2, 3, 70) // P2 goal
  }
  assert.equal(s.winner, null)
  assert.equal(s.suddenDeath, true)

  // Lượt Sudden Death 1: P1 ghi bàn, P2 chưa sút -> chưa kết thúc
  s = applyKick(s, 0, 5, 70)
  assert.equal(s.winner, null)
  // P2 sút hỏng -> P1 thắng
  s = applyKick(s, 0, 0, 70)
  assert.equal(s.winner, P1)
})

test('AI shot and keeper return valid zone indices 0..5', () => {
  const shot = chooseAIShot('hard', () => 0.5)
  assert.ok(shot.zone >= 0 && shot.zone <= 5)
  assert.ok(shot.power >= 0 && shot.power <= 100)

  const keep = chooseAIKeeper(2, 'hard', () => 0.1)
  assert.equal(keep, 2)
})
