import test from 'node:test'
import assert from 'node:assert/strict'
import {
  bankerInspect,
  botPlayHand,
  clearBet,
  compareHands,
  computeSeatSettlement,
  createDeck,
  dealRound,
  evalHand,
  freshTable,
  hitCard,
  isBankrupt,
  nextRound,
  placeBet,
  refillCoins,
  settleRound,
  standHand,
} from './rules.mjs'

const c = (rank, suit = 'S') => ({ id: `${rank}${suit}`, rank, suit })

test('createDeck returns 52 unique cards', () => {
  const deck = createDeck()
  assert.equal(deck.length, 52)
  assert.equal(new Set(deck.map(card => card.id)).size, 52)
})

test('evalHand recognizes Xì bàng and Xì dách with 2x multiplier', () => {
  const xiBang = evalHand([c('A', 'S'), c('A', 'H')])
  assert.equal(xiBang.rank, 'xi_bang')
  assert.equal(xiBang.multiplier, 2)
  assert.equal(xiBang.isInstant, true)

  const xiDach10 = evalHand([c('A', 'S'), c('10', 'D')])
  assert.equal(xiDach10.rank, 'xi_dach')
  assert.equal(xiDach10.multiplier, 2)
  assert.equal(xiDach10.isInstant, true)

  const xiDachK = evalHand([c('K', 'C'), c('A', 'H')])
  assert.equal(xiDachK.rank, 'xi_dach')
  assert.equal(xiDachK.multiplier, 2)
})

test('evalHand Ace flexibility on 2-3 cards and Ace=1 on 4-5 cards', () => {
  // 2 lá: A + 6 = 17 (A=11)
  assert.equal(evalHand([c('A'), c('6')]).score, 17)
  // 3 lá: A + 5 + 6 = 21 (A=10)
  assert.equal(evalHand([c('A'), c('5'), c('6')]).score, 21)
  // 3 lá: A + 7 + 8 = 16 (A=1)
  assert.equal(evalHand([c('A'), c('7'), c('8')]).score, 16)
  // 3 lá: A + A + 9 = 21 (11 + 1 + 9)
  assert.equal(evalHand([c('A', 'S'), c('A', 'H'), c('9')]).score, 21)
  // 4 lá: A + 2 + 3 + 4 = 10 (từ 4 lá trở lên A luôn = 1 -> Non)
  const four = evalHand([c('A'), c('2'), c('3'), c('4')])
  assert.equal(four.score, 10)
  assert.equal(four.rank, 'non')
  assert.equal(four.canStand, false)
})

test('evalHand recognizes Ngũ linh, Non, and Quắc', () => {
  const nguLinh = evalHand([c('2'), c('3'), c('4'), c('5'), c('A')])
  assert.equal(nguLinh.rank, 'ngu_linh')
  assert.equal(nguLinh.score, 15)
  assert.equal(nguLinh.canHit, false)
  assert.equal(nguLinh.canStand, true)

  const non = evalHand([c('7'), c('8')])
  assert.equal(non.rank, 'non')
  assert.equal(non.score, 15)
  assert.equal(non.canStand, false)
  assert.equal(non.canHit, true)

  const quac = evalHand([c('K'), c('Q'), c('5')])
  assert.equal(quac.rank, 'quac')
  assert.equal(quac.score, 25)
  assert.equal(quac.isBust, true)
  assert.equal(quac.canHit, false)
})

test('compareHands ranking: Xì bàng > Xì dách > Ngũ linh > 21..16 > Non > Quắc', () => {
  const xiBang = [c('A', 'S'), c('A', 'H')]
  const xiDach = [c('A', 'S'), c('K', 'H')]
  const nguLinh15 = [c('2'), c('3'), c('4'), c('5'), c('A')]
  const nguLinh20 = [c('2'), c('3'), c('5'), c('5'), c('5')]
  const normal21 = [c('7'), c('7'), c('7')]
  const normal18 = [c('10'), c('8')]
  const non14 = [c('6'), c('8')]
  const quac24 = [c('10'), c('8'), c('6')]
  const quac26 = [c('10'), c('9'), c('7')]

  assert.equal(compareHands(xiBang, xiDach), 1)
  assert.equal(compareHands(xiDach, nguLinh15), 1)
  assert.equal(compareHands(nguLinh15, normal21), 1)
  assert.equal(compareHands(normal21, normal18), 1)
  assert.equal(compareHands(normal18, non14), 1)
  assert.equal(compareHands(non14, quac24), 1)

  // Hai tay cùng Ngũ linh: tổng nhỏ hơn thắng!
  assert.equal(compareHands(nguLinh15, nguLinh20), 1)
  assert.equal(compareHands(nguLinh20, nguLinh15), -1)

  // Hai tay cùng Quắc: hòa!
  assert.equal(compareHands(quac24, quac26), 0)

  // Hai tay cùng Xì bàng hoặc cùng Xì dách: hòa!
  assert.equal(compareHands(xiBang, [c('A', 'D'), c('A', 'C')]), 0)
  assert.equal(compareHands(xiDach, [c('A', 'D'), c('Q', 'C')]), 0)
})

test('payout math for normal win, 2x Xì bàng / Xì dách, and draw', () => {
  const xiBang = [c('A', 'S'), c('A', 'H')]
  const normal20 = [c('10'), c('Q')]
  const normal18 = [c('10'), c('8')]

  // Tay con thắng Xì bàng -> +2x bet
  const r1 = computeSeatSettlement(xiBang, normal20, 50)
  assert.equal(r1.outcome, 'win')
  assert.equal(r1.multiplier, 2)
  assert.equal(r1.net, 100)

  // Nhà cái thắng Xì bàng -> tay con thua -2x bet
  const r2 = computeSeatSettlement(normal20, xiBang, 50)
  assert.equal(r2.outcome, 'lose')
  assert.equal(r2.multiplier, 2)
  assert.equal(r2.net, -100)

  // Thắng thường -> +1x bet
  const r3 = computeSeatSettlement(normal20, normal18, 50)
  assert.equal(r3.outcome, 'win')
  assert.equal(r3.net, 50)

  // Hòa -> 0
  const r4 = computeSeatSettlement(normal20, [c('K'), c('J')], 50)
  assert.equal(r4.outcome, 'draw')
  assert.equal(r4.net, 0)
})

test('player mode flow: placeBet, clearBet, stand guard when Non, hitCard, settleRound, nextRound', () => {
  let state = freshTable({ mode: 'player', table: 'thuong' })
  assert.equal(state.coins, 500)

  state = placeBet(state, 50)
  assert.equal(state.coins, 450)
  assert.equal(state.seats[0].bet, 50)

  state = clearBet(state)
  assert.equal(state.coins, 500)
  assert.equal(state.seats[0].bet, 0)

  state = placeBet(state, 100)
  assert.equal(state.coins, 400)

  // Xây state xác định để kiểm tra không được dằn khi Non (<16)
  state = {
    ...state,
    phase: 'player_turn',
    deck: [c('5', 'H'), c('4', 'D'), c('10', 'C'), c('9', 'S')],
    banker: { ...state.banker, cards: [c('10', 'S'), c('7', 'H')], stood: true },
    seats: state.seats.map((s, idx) =>
      idx === 0
        ? { ...s, cards: [c('6', 'S'), c('8', 'H')], stood: false } // 14 điểm (Non)
        : { ...s, cards: [c('10', 'D'), c('8', 'C')], stood: true }
    ),
  }

  // Không được dằn khi 14 điểm
  const blocked = standHand(state, 'human')
  assert.equal(blocked.seats[0].stood, false)

  // Rút 1 lá (5♥) -> 19 điểm -> dằn được!
  state = hitCard(state, 'human')
  assert.equal(evalHand(state.seats[0].cards).score, 19)
  state = standHand(state, 'human')
  assert.equal(state.seats[0].stood, true)

  // Chốt ván: 19 thắng 17 -> nhận lại 100 cược + 100 thắng = 600 xu
  state = settleRound(state)
  assert.equal(state.phase, 'settled')
  assert.equal(state.coins, 600)
  assert.equal(state.bestCoins, 600)
  assert.equal(state.lastResult.playerNet, 100)

  // Sang ván mới
  state = nextRound(state)
  assert.equal(state.phase, 'betting')
  assert.equal(state.round, 2)
  assert.equal(state.seats[0].bet, 0)
})

test('banker mode flow: banker inspects each seat individually and settles coins accurately', () => {
  let state = freshTable({ mode: 'banker', table: 'vip' })
  assert.equal(state.coins, 2000)
  assert.equal(state.banker.isHuman, true)
  assert.equal(state.seats.length, 3)

  // Dựng ván xác định ở banker_turn
  state = {
    ...state,
    phase: 'banker_turn',
    deck: [c('6', 'S')],
    banker: { ...state.banker, cards: [c('7', 'S'), c('7', 'H')], stood: false }, // 14 (Non)
    seats: [
      { ...state.seats[0], bet: 100, cards: [c('10', 'S'), c('8', 'H')], stood: true }, // 18 -> thua 20
      { ...state.seats[1], bet: 100, cards: [c('A', 'S'), c('A', 'H')], stood: true }, // Xì bàng -> ăn 2x (-200 cho cái)
      { ...state.seats[2], bet: 100, cards: [c('10', 'D'), c('Q', 'C')], stood: true }, // 20 -> hòa 20
    ],
  }

  // Nhà cái đang Non (14) -> không được xét bài
  const blockedInspect = bankerInspect(state, state.seats[0].id)
  assert.equal(blockedInspect.seats[0].inspected, false)

  // Nhà cái rút 6♠ -> 20 điểm!
  state = hitCard(state, 'banker')
  assert.equal(evalHand(state.banker.cards).score, 20)

  // Xét tụ 1 (18 vs 20 -> nhà cái ăn +100 -> 2100)
  state = bankerInspect(state, state.seats[0].id)
  assert.equal(state.seats[0].inspected, true)
  assert.equal(state.coins, 2100)
  assert.equal(state.phase, 'banker_turn')

  // Xét tụ 2 (Xì bàng vs 20 -> nhà cái thua -200 -> 1900)
  state = bankerInspect(state, state.seats[1].id)
  assert.equal(state.seats[1].inspected, true)
  assert.equal(state.coins, 1900)
  assert.equal(state.phase, 'banker_turn')

  // Xét tụ 3 (20 vs 20 -> hòa 0 -> 1900, kết thúc ván)
  state = bankerInspect(state, state.seats[2].id)
  assert.equal(state.seats[2].inspected, true)
  assert.equal(state.coins, 1900)
  assert.equal(state.phase, 'settled')
  assert.equal(state.lastResult.playerNet, -100)
})

test('botPlayHand never stands when Non and dealRound + refillCoins work cleanly', () => {
  let state = freshTable({ mode: 'player', table: 'thuong' })
  state = placeBet(state, 50)
  state = dealRound(state, () => 0.42)
  assert.ok(state.phase === 'player_turn' || state.phase === 'settled')

  // Test botPlayHand trực tiếp trên tay bài Non
  const botState = {
    ...freshTable({ mode: 'player', table: 'thuong' }),
    phase: 'player_turn',
    deck: [c('5', 'S'), c('4', 'H'), c('9', 'D')],
    seats: [
      { id: 'human', isHuman: true, bet: 50, cards: [c('10'), c('8')], stood: true },
      { id: 'bot-1', isHuman: false, bet: 20, cards: [c('5', 'C'), c('6', 'D')], stood: false },
    ],
  }
  const played = botPlayHand(botState, 'bot-1', () => 0.99)
  assert.equal(played.seats[1].stood, true)
  assert.ok(evalHand(played.seats[1].cards).score >= 16)

  // Test phá sản & lì xì
  const broke = { ...freshTable({ mode: 'player', table: 'thuong' }), coins: 0 }
  assert.equal(isBankrupt(broke), true)
  const refilled = refillCoins(broke)
  assert.equal(refilled.coins, 500)
  assert.equal(refilled.refills, 1)
})
