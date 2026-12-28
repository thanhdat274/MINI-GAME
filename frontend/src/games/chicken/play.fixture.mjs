import test from 'node:test'
import assert from 'node:assert/strict'
import { isOver, minTime, outcomeOf, scoreCap } from './rules.mjs'
import { play } from './pilot.mjs'

// Mỗi độ khó một tệp kiểm thử để chạy song song.
export const check = level => { for (const players of [1, 2]) test(`${level}, ${players} người: ván kết thúc, điểm và thời gian trong giới hạn của máy chủ`, () => {
  const s = play({ level, players, seed: 3 })
  assert.ok(isOver(s), 'kẹt ở đợt ' + (s.wave + 1))
  assert.ok(s.score <= scoreCap(s.cleared, level)); assert.ok(s.t >= minTime(s.cleared))
  assert.equal(outcomeOf('campaign', s.cleared), s.phase === 'won' ? 1 : -1)
}) }
