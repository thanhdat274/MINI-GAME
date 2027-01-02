import test from 'node:test'
import assert from 'node:assert/strict'
import { createMatch, FIELD, stepMatch } from './rules.mjs'

test('false start during ready phase awards point to bot', () => {
  const s0 = createMatch('easy', 5, () => 0.5)
  assert.equal(s0.phase, 'ready')
  const s1 = stepMatch(s0, 0.02, { dx: 1, dy: 0 })
  assert.equal(s1.phase, 'round_end')
  assert.equal(s1.botScore, 1)
  assert.equal(s1.lastEvent, 'miss')
})

test('waiting through ready timer transitions to go phase', () => {
  let s = createMatch('easy', 5, () => 0)
  s.readyTimer = 0.03
  s = stepMatch(s, 0.05, { dx: 0, dy: 0 })
  assert.equal(s.phase, 'go')
  assert.equal(s.banner, 'CƯỚP!')
})

test('player picking up flag and reaching home line scores a point', () => {
  let s = createMatch('easy', 5, () => 0.5)
  s.phase = 'go'
  s.player = { x: FIELD.flagX - 5, y: FIELD.flagY }
  s.bot = { x: FIELD.botHomeX, y: FIELD.flagY }
  s = stepMatch(s, 0.02, { dx: 1, dy: 0 })
  assert.equal(s.flagHolder, 'player')

  s.player = { x: FIELD.playerHomeX + 1, y: FIELD.flagY }
  s = stepMatch(s, 0.02, { dx: -1, dy: 0 })
  assert.equal(s.playerScore, 1)
  assert.equal(s.phase, 'round_end')
})

test('tagging bot carrying flag awards point to player', () => {
  let s = createMatch('easy', 5, () => 0.5)
  s.phase = 'go'
  s.flagHolder = 'bot'
  s.bot = { x: 400, y: 190 }
  s.player = { x: 375, y: 190 }
  s = stepMatch(s, 0.02, { dx: 1, dy: 0 })
  assert.equal(s.playerScore, 1)
  assert.equal(s.lastEvent, 'win')
})
