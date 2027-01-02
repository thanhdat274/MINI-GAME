import test from 'node:test'
import assert from 'node:assert/strict'
import { PICKS, addPick, botGuess, botPicks, clearPicks, countDice, emptyPicks, freshGame, isOver, nextRound, rollDice, scorePicks, settleRound, totalPicks } from './rules.mjs'

test('xúc xắc luôn ra ba linh vật hợp lệ, kể cả ở biên của số ngẫu nhiên', () => {
  assert.deepEqual(rollDice(() => 0), ['bau', 'bau', 'bau'])
  assert.deepEqual(rollDice(() => 0.999999), ['nai', 'nai', 'nai'])
  assert.deepEqual(rollDice(() => 1), ['nai', 'nai', 'nai'])
})

test('mỗi lần đoán được một điểm cho mỗi mặt trùng, đoán sai không bị trừ', () => {
  const picks = { ...emptyPicks(), bau: 2, ca: 1 }
  assert.equal(scorePicks(picks, countDice(['bau', 'bau', 'cua'])), 4)
  assert.equal(scorePicks(picks, countDice(['nai', 'nai', 'nai'])), 0)
})

test('chỉ được đoán đủ số lượt, xóa để đoán lại', () => {
  let g = freshGame()
  for (let n = 0; n < PICKS + 2; n++) g = addPick(g, 'bau')
  assert.equal(totalPicks(g.picks), PICKS)
  assert.equal(addPick(g, 'rong'), g)
  assert.equal(totalPicks(clearPicks(g).picks), 0)
})

test('bạn máy đoán đủ số lượt', () => {
  for (let n = 0; n < 100; n++) assert.equal(totalPicks(botPicks()), PICKS)
})

test('cộng dồn điểm qua các ván và dừng ở ván cuối', () => {
  let g = freshGame({ rounds: 6 })
  for (let round = 1; round <= 6; round++) {
    g = botGuess(addPick(g, 'cua'), () => 0)
    g = settleRound(g, ['cua', 'cua', 'bau'])
    assert.deepEqual([g.net, g.score, g.bots[0].score], [2, 2 * round, 3 * round])
    assert.equal(settleRound(g, ['cua', 'cua', 'bau']), g)
    if (round < 6) {
      assert.equal(isOver(g), false)
      g = nextRound(g)
    }
  }
  assert.equal(isOver(g), true)
  assert.equal(nextRound(g), g)
  assert.equal(g.history.length, 6)
})
