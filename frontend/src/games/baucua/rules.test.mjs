import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MASCOTS,
  MASCOT_IDS,
  TABLES,
  botPlaceBets,
  clearBets,
  countDice,
  freshGame,
  isBankrupt,
  nextRound,
  placeBet,
  refillCoins,
  rollDice,
  settleRound,
  totalBet,
} from './rules.mjs'

function makeRng(seq) {
  let i = 0
  return () => seq[i++ % seq.length]
}

test('freshGame initializes solo and banker modes with correct stakes', () => {
  const soloThuong = freshGame({ mode: 'solo', table: 'thuong' })
  assert.equal(soloThuong.mode, 'solo')
  assert.equal(soloThuong.coins, 500)
  assert.deepEqual(soloThuong.chips, [10, 25, 50, 100])
  assert.equal(soloThuong.phase, 'betting')
  assert.equal(soloThuong.bots.length, 3)
  assert.equal(totalBet(soloThuong.bets), 0)

  const vipBanker = freshGame({ mode: 'banker', table: 'vip', rng: makeRng([0.1, 0.2, 0.3, 0.4]) })
  assert.equal(vipBanker.mode, 'banker')
  assert.equal(vipBanker.coins, 2000)
  assert.deepEqual(vipBanker.chips, [50, 100, 250, 500])
  // In banker mode, bots automatically place bets at start of round
  assert.ok(vipBanker.bots.every(b => totalBet(b.bets) > 0))
  assert.equal(MASCOTS.length, 6)
  assert.deepEqual(MASCOT_IDS, ['bau', 'cua', 'tom', 'ca', 'ga', 'nai'])
})

test('placeBet and clearBets enforce coin limits, mascot validity, and mode', () => {
  let g = freshGame({ mode: 'solo', table: 'thuong' })
  g = placeBet(g, 'bau', 100)
  assert.equal(g.coins, 400)
  assert.equal(g.bets.bau, 100)

  g = placeBet(g, 'bau', 50)
  assert.equal(g.coins, 350)
  assert.equal(g.bets.bau, 150)

  // Over balance -> ignored
  const over = placeBet(g, 'cua', 400)
  assert.equal(over, g)

  // Invalid mascot or non-positive amount -> ignored
  assert.equal(placeBet(g, 'rong', 10), g)
  assert.equal(placeBet(g, 'cua', 0), g)
  assert.equal(placeBet(g, 'cua', -25), g)

  // Clear bets refunds everything
  const cleared = clearBets(g)
  assert.equal(cleared.coins, 500)
  assert.equal(totalBet(cleared.bets), 0)

  // Banker mode cannot place player bets
  const banker = freshGame({ mode: 'banker', table: 'thuong', rng: makeRng([0.2]) })
  assert.equal(placeBet(banker, 'bau', 10), banker)
})

test('rollDice returns 3 valid mascot IDs deterministically', () => {
  const dice = rollDice(makeRng([0.0, 0.5, 0.999]))
  assert.deepEqual(dice, ['bau', 'ca', 'nai'])
  assert.deepEqual(countDice(dice), { bau: 1, cua: 0, tom: 0, ca: 1, ga: 0, nai: 1 })
})

test('settleRound solo payout math for 0, 1, 2, and 3 matches', () => {
  // 0 matches: lose bet
  let g0 = placeBet(freshGame({ mode: 'solo', table: 'thuong' }), 'bau', 100)
  g0 = settleRound(g0, ['cua', 'tom', 'ca'])
  assert.equal(g0.phase, 'settled')
  assert.equal(g0.coins, 400)
  assert.equal(g0.lastResult.playerNet, -100)
  assert.equal(g0.lastResult.playerReturn, 0)
  assert.equal(g0.streak, -1)

  // 1 match: win 1x + keep original bet
  let g1 = placeBet(freshGame({ mode: 'solo', table: 'thuong' }), 'bau', 100)
  g1 = settleRound(g1, ['bau', 'tom', 'ca'])
  assert.equal(g1.coins, 600)
  assert.equal(g1.lastResult.playerNet, 100)
  assert.equal(g1.lastResult.playerReturn, 200)
  assert.equal(g1.streak, 1)

  // 2 matches: win 2x + keep original bet
  let g2 = placeBet(freshGame({ mode: 'solo', table: 'thuong' }), 'cua', 100)
  g2 = settleRound(g2, ['cua', 'cua', 'ga'])
  assert.equal(g2.coins, 700)
  assert.equal(g2.lastResult.playerNet, 200)
  assert.equal(g2.lastResult.playerReturn, 300)

  // 3 matches: win 3x + keep original bet
  let g3 = placeBet(freshGame({ mode: 'solo', table: 'thuong' }), 'tom', 100)
  g3 = settleRound(g3, ['tom', 'tom', 'tom'])
  assert.equal(g3.coins, 800)
  assert.equal(g3.lastResult.playerNet, 300)
  assert.equal(g3.lastResult.playerReturn, 400)
  assert.equal(g3.bestCoins, 800)
})

test('settleRound handles simultaneous winning and losing bets', () => {
  let g = freshGame({ mode: 'solo', table: 'thuong' })
  g = placeBet(g, 'bau', 50)  // appears 2x -> +100 net, 150 returned
  g = placeBet(g, 'nai', 100) // appears 0x -> -100 net, 0 returned
  g = placeBet(g, 'ga', 25)   // appears 1x -> +25 net, 50 returned
  // Total staked: 175, coins before settle: 325
  g = settleRound(g, ['bau', 'bau', 'ga'])
  assert.equal(g.lastResult.playerStake, 175)
  assert.equal(g.lastResult.playerReturn, 200)
  assert.equal(g.lastResult.playerNet, 25)
  assert.equal(g.coins, 525)
})

test('settleRound in banker mode collects losing bets and pays winning bets (zero-sum)', () => {
  const base = freshGame({ mode: 'banker', table: 'thuong', rng: makeRng([0.1]) })
  // Override bot bets deterministically to verify exact math
  const g = {
    ...base,
    coins: 500,
    bots: [
      { ...base.bots[0], coins: 400, bets: { bau: 100, cua: 0, tom: 0, ca: 0, ga: 0, nai: 0 } }, // 2x -> bot +200, banker -200
      { ...base.bots[1], coins: 400, bets: { bau: 0, cua: 100, tom: 0, ca: 0, ga: 0, nai: 0 } }, // 0x -> bot -100, banker +100
      { ...base.bots[2], coins: 450, bets: { bau: 0, cua: 0, tom: 50, ca: 0, ga: 0, nai: 0 } },  // 1x -> bot +50, banker -50
    ],
  }

  const settled = settleRound(g, ['bau', 'bau', 'tom'])
  assert.equal(settled.bots[0].lastNet, 200)
  assert.equal(settled.bots[0].coins, 700)
  assert.equal(settled.bots[1].lastNet, -100)
  assert.equal(settled.bots[1].coins, 400)
  assert.equal(settled.bots[2].lastNet, 50)
  assert.equal(settled.bots[2].coins, 550)

  const sumBotNet = settled.bots.reduce((s, b) => s + b.lastNet, 0)
  assert.equal(sumBotNet, 150)
  assert.equal(settled.lastResult.bankerNet, -150)
  assert.equal(settled.lastResult.playerNet, -150)
  assert.equal(settled.coins, 350)

  // Banker floors at 0 if payout exceeds remaining coins
  const lowBanker = { ...g, coins: 100 }
  const bust = settleRound(lowBanker, ['bau', 'bau', 'bau'])
  assert.equal(bust.coins, 0)
  assert.equal(isBankrupt(bust), true)
})

test('botPlaceBets, nextRound, streak, history, and bankrupt refill', () => {
  let g = freshGame({ mode: 'solo', table: 'thuong' })
  g = botPlaceBets(g, makeRng([0.5, 0.2, 0.8, 0.1, 0.4, 0.7]))
  assert.ok(g.bots.every(b => totalBet(b.bets) > 0))
  assert.ok(g.bots.every(b => b.coins >= 0))

  // Bet everything and lose -> bankrupt
  g = placeBet(g, 'nai', 500)
  g = settleRound(g, ['bau', 'cua', 'tom'])
  assert.equal(g.coins, 0)
  assert.equal(g.streak, -1)
  assert.equal(g.history.length, 1)

  // Transition to nextRound clears bets and increments round
  g = nextRound(g)
  assert.equal(g.round, 2)
  assert.equal(g.phase, 'betting')
  assert.equal(totalBet(g.bets), 0)
  assert.equal(g.lastResult, null)
  assert.equal(isBankrupt(g), true)

  // Refill restores startingCoins
  g = refillCoins(g)
  assert.equal(g.coins, TABLES.thuong.startingCoins)
  assert.equal(g.refills, 1)
  assert.equal(isBankrupt(g), false)

  // Win two rounds in a row -> streak = 2
  g = placeBet(g, 'bau', 50)
  g = settleRound(g, ['bau', 'cua', 'tom'])
  assert.equal(g.streak, 1)
  g = nextRound(g)
  g = placeBet(g, 'cua', 50)
  g = settleRound(g, ['cua', 'ga', 'nai'])
  assert.equal(g.streak, 2)
  assert.equal(g.bestStreak, 2)
  assert.equal(g.history.length, 3)
  assert.equal(g.history[0].round, 3)
})
