import test from 'node:test'
import assert from 'node:assert/strict'
import { LEVELS, createClimb, step } from './rules.mjs'

// Người chơi biết giữ sức: leo tới khi gần cạn thì nghỉ, không nghỉ giữa đoạn mỡ.
function play(level, policy) {
  let s = createClimb(), hold = true
  while (s.status === 'playing') { hold = policy(s, hold); s = step(s, hold, 0.05, level) }
  return s
}
const careful = (s, hold) => hold ? s.stamina > 3 : s.stamina > 95
for (const level of Object.keys(LEVELS)) {
  test('mức ' + level + ': giữ sức thì lên tới đỉnh', () => assert.equal(play(level, careful).status, 'won'))
  test('mức ' + level + ': giữ lì một mạch thì không lên được', () => assert.equal(play(level, () => true).status, 'lost'))
}
test('kiệt sức thì không leo được ngay', () => {
  const s = step({ ...createClimb(), height: 5, stamina: 0, tired: true }, true, 1, 'easy')
  assert.ok(s.height < 5)
})
