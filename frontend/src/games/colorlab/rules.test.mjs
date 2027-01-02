import test from 'node:test'
import assert from 'node:assert/strict'
import {
  mixDrops,
  colorSimilarity,
  createTarget,
  createSession,
  advanceRound,
  roundScore,
  rgbToHex,
  PASS_THRESHOLD,
} from './rules.mjs'

test('mixDrops trộn màu trực quan: Vàng + Xanh dương ra Xanh lá, Đỏ + Vàng ra Cam', () => {
  const green = mixDrops(['yellow', 'blue'])
  assert.ok(green[1] > green[0] && green[1] > green[2], `Kỳ vọng xanh lá, nhận ${green}`)

  const orange = mixDrops(['red', 'yellow'])
  assert.ok(orange[0] > 200 && orange[1] > 90 && orange[2] < 80, `Kỳ vọng cam, nhận ${orange}`)

  const lighter = mixDrops(['red', 'white'])
  const pureRed = mixDrops(['red'])
  assert.ok(lighter[1] > pureRed[1] && lighter[2] > pureRed[2])
})

test('createTarget luôn pha lại được 100% độ khớp từ recipe', () => {
  const t = createTarget(123, 4)
  const mixed = mixDrops(t.recipe)
  assert.equal(colorSimilarity(t.rgb, mixed), 100)
  assert.match(rgbToHex(t.rgb), /^#[0-9a-f]{6}$/)
})

test('roundScore chỉ tính điểm khi đạt từ 90% trở lên', () => {
  assert.equal(roundScore(89.9, 3), 0)
  assert.ok(roundScore(PASS_THRESHOLD, 3) > 0)
  assert.ok(roundScore(100, 3) > roundScore(92, 3))
})

test('advanceRound qua 10 câu ở Cổ điển sẽ thắng', () => {
  let session = createSession('classic', 9)
  assert.equal(session.totalRounds, 10)
  for (let i = 0; i < 10; i++) {
    const res = advanceRound(session, 96, 4)
    assert.ok(res.gain > 0)
    session = res.state
  }
  assert.equal(session.status, 'won')
  assert.equal(session.solved, 10)
})
