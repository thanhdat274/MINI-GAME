// Luật chơi Xì dách (Vietnamese Blackjack / 21) — pure JS, không phụ thuộc DOM/React.

export const SUITS = ['S', 'H', 'D', 'C'] // ♠ ♥ ♦ ♣
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

export const SUIT_SYMBOL = { S: '♠', H: '♥', D: '♦', C: '♣' }
export const SUIT_COLOR = { S: 'black', H: 'red', D: 'red', C: 'black' }

export const MODES = {
  player: {
    id: 'player',
    name: 'Tay con',
    note: 'Đấu Nhà cái máy + 2 bot cùng bàn',
  },
  banker: {
    id: 'banker',
    name: 'Làm Nhà cái',
    note: 'Rút bài & xét bài 3 tay con bot',
  },
}

export const TABLES = {
  thuong: {
    id: 'thuong',
    name: 'Bàn thường',
    note: 'Vốn 500 xu',
    startCoins: 500,
    minBet: 10,
    maxBet: 200,
    chips: [10, 25, 50, 100],
  },
  vip: {
    id: 'vip',
    name: 'Bàn VIP',
    note: 'Vốn 2.000 xu',
    startCoins: 2000,
    minBet: 50,
    maxBet: 1000,
    chips: [50, 100, 250, 500],
  },
}

const BOT_PROFILES = [
  { id: 'bot-1', name: 'Tư Bầu', avatar: '🤠' },
  { id: 'bot-2', name: 'Cô Ba', avatar: '🦊' },
  { id: 'bot-3', name: 'Chú Năm', avatar: '🐯' },
]

export const RANK_TIER = {
  quac: 0,
  non: 1,
  normal: 2,
  ngu_linh: 3,
  xi_dach: 4,
  xi_bang: 5,
}

export function createDeck() {
  const deck = []
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${rank}${suit}`, rank, suit })
    }
  }
  return deck
}

export function shuffleDeck(deck, rng = Math.random) {
  const arr = deck.slice()
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function isTenCard(card) {
  return card.rank === '10' || card.rank === 'J' || card.rank === 'Q' || card.rank === 'K'
}

function nonAceValue(card) {
  if (card.rank === 'A') return 0
  if (isTenCard(card)) return 10
  return Number(card.rank)
}

/**
 * Tính điểm tối ưu cho tay bài theo luật Xì dách Việt Nam:
 * - 2 hoặc 3 lá: mỗi lá Át (A) có thể tính 11, 10 hoặc 1 điểm; chọn tổng lớn nhất <= 21 (nếu mọi cách đều > 21 thì lấy tổng nhỏ nhất).
 * - Từ 4 lá trở lên: mỗi lá Át tính 1 điểm.
 */
function computeBestScore(cards) {
  let base = 0
  let aces = 0
  for (const c of cards) {
    if (c.rank === 'A') aces++
    else base += nonAceValue(c)
  }

  if (aces === 0) return base
  if (cards.length >= 4) return base + aces

  // 2 hoặc 3 lá: sinh mọi tổ hợp giá trị {11, 10, 1} cho từng lá A
  let totals = [base]
  for (let i = 0; i < aces; i++) {
    const next = new Set()
    for (const t of totals) {
      next.add(t + 11)
      next.add(t + 10)
      next.add(t + 1)
    }
    totals = [...next]
  }

  const valid = totals.filter(t => t <= 21)
  if (valid.length > 0) return Math.max(...valid)
  return Math.min(...totals)
}

/**
 * Đánh giá tay bài Xì dách Việt Nam.
 */
export function evalHand(cards) {
  if (!Array.isArray(cards) || cards.length === 0) {
    return {
      rank: 'non',
      tier: RANK_TIER.non,
      score: 0,
      label: 'Chưa chia',
      multiplier: 1,
      canHit: false,
      canStand: false,
      isInstant: false,
      isBust: false,
      cardCount: 0,
    }
  }

  const count = cards.length

  // 1. Xì bàng: 2 lá đầu đều là Át (A + A) — mạnh nhất, ăn 2×
  if (count === 2 && cards[0].rank === 'A' && cards[1].rank === 'A') {
    return {
      rank: 'xi_bang',
      tier: RANK_TIER.xi_bang,
      score: 21,
      label: 'Xì bàng',
      multiplier: 2,
      canHit: false,
      canStand: true,
      isInstant: true,
      isBust: false,
      cardCount: count,
    }
  }

  // 2. Xì dách: 2 lá đầu gồm 1 Át + 1 lá 10/J/Q/K — mạnh nhì, ăn 2×
  if (
    count === 2 &&
    ((cards[0].rank === 'A' && isTenCard(cards[1])) ||
      (cards[1].rank === 'A' && isTenCard(cards[0])))
  ) {
    return {
      rank: 'xi_dach',
      tier: RANK_TIER.xi_dach,
      score: 21,
      label: 'Xì dách',
      multiplier: 2,
      canHit: false,
      canStand: true,
      isInstant: true,
      isBust: false,
      cardCount: count,
    }
  }

  const score = computeBestScore(cards)

  // 3. Quắc (> 21)
  if (score > 21) {
    return {
      rank: 'quac',
      tier: RANK_TIER.quac,
      score,
      label: `Quắc (${score})`,
      multiplier: 1,
      canHit: false,
      canStand: true,
      isInstant: false,
      isBust: true,
      cardCount: count,
    }
  }

  // 4. Ngũ linh: đủ 5 lá mà tổng <= 21
  if (count === 5) {
    return {
      rank: 'ngu_linh',
      tier: RANK_TIER.ngu_linh,
      score,
      label: `Ngũ linh (${score})`,
      multiplier: 1,
      canHit: false,
      canStand: true,
      isInstant: false,
      isBust: false,
      cardCount: count,
    }
  }

  // 5. Non (< 16 điểm): chưa đủ tuổi dằn bài
  if (score < 16) {
    return {
      rank: 'non',
      tier: RANK_TIER.non,
      score,
      label: `Non (${score})`,
      multiplier: 1,
      canHit: count < 5,
      canStand: false,
      isInstant: false,
      isBust: false,
      cardCount: count,
    }
  }

  // 6. Đủ tuổi / Thường (16..21)
  return {
    rank: 'normal',
    tier: RANK_TIER.normal,
    score,
    label: `${score} điểm`,
    multiplier: 1,
    canHit: count < 5 && score < 21,
    canStand: true,
    isInstant: false,
    isBust: false,
    cardCount: count,
  }
}

/**
 * So sánh 2 tay bài A và B.
 * Trả về: 1 nếu A thắng, -1 nếu B thắng, 0 nếu hòa.
 * Luật:
 * - Xì bàng > Xì dách > Ngũ linh > 21..16 > Non > Quắc.
 * - Cả 2 đều Ngũ linh: tổng điểm THẤP HƠN thắng!
 * - Cả 2 đều Quắc: hòa (0).
 * - Cả 2 đều Xì bàng hoặc đều Xì dách: hòa (0).
 */
export function compareHands(a, b) {
  const ea = Array.isArray(a) ? evalHand(a) : a
  const eb = Array.isArray(b) ? evalHand(b) : b

  if (ea.tier !== eb.tier) return ea.tier > eb.tier ? 1 : -1

  if (ea.rank === 'xi_bang' || ea.rank === 'xi_dach' || ea.rank === 'quac') {
    return 0
  }

  if (ea.rank === 'ngu_linh') {
    if (ea.score < eb.score) return 1
    if (ea.score > eb.score) return -1
    return 0
  }

  if (ea.score > eb.score) return 1
  if (ea.score < eb.score) return -1
  return 0
}

/**
 * Tính kết quả cược của tay con so với nhà cái.
 * Trả về { outcome: 'win'|'lose'|'draw', multiplier, net } theo góc nhìn tay con.
 */
export function computeSeatSettlement(seatCards, bankerCards, bet) {
  const seatEval = evalHand(seatCards)
  const bankerEval = evalHand(bankerCards)
  const cmp = compareHands(seatEval, bankerEval)

  if (cmp === 0) {
    return { outcome: 'draw', multiplier: 1, net: 0, seatEval, bankerEval }
  }
  if (cmp > 0) {
    const mult = seatEval.multiplier
    return { outcome: 'win', multiplier: mult, net: bet * mult, seatEval, bankerEval }
  }
  const mult = bankerEval.multiplier
  return { outcome: 'lose', multiplier: mult, net: -bet * mult, seatEval, bankerEval }
}

function randomBotBet(tableCfg, rng = Math.random) {
  const chips = tableCfg.chips
  const idx = Math.floor(rng() * Math.min(chips.length, 3))
  const mult = 1 + Math.floor(rng() * 2)
  return Math.min(tableCfg.maxBet, chips[idx] * mult)
}

function makeSeats(mode, tableCfg, rng = Math.random) {
  if (mode === 'banker') {
    return BOT_PROFILES.map(bot => ({
      id: bot.id,
      name: bot.name,
      avatar: bot.avatar,
      isHuman: false,
      bet: randomBotBet(tableCfg, rng),
      cards: [],
      stood: false,
      inspected: false,
      outcome: null,
      net: 0,
      multiplier: 1,
    }))
  }

  return [
    {
      id: 'human',
      name: 'Bạn',
      avatar: '🃏',
      isHuman: true,
      bet: 0,
      cards: [],
      stood: false,
      inspected: false,
      outcome: null,
      net: 0,
      multiplier: 1,
    },
    ...BOT_PROFILES.slice(0, 2).map(bot => ({
      id: bot.id,
      name: bot.name,
      avatar: bot.avatar,
      isHuman: false,
      bet: randomBotBet(tableCfg, rng),
      cards: [],
      stood: false,
      inspected: false,
      outcome: null,
      net: 0,
      multiplier: 1,
    })),
  ]
}

export function freshTable({ mode = 'player', table = 'thuong', rng = Math.random } = {}) {
  const m = MODES[mode] ? mode : 'player'
  const t = TABLES[table] ? table : 'thuong'
  const cfg = TABLES[t]

  return {
    mode: m,
    table: t,
    phase: 'betting', // 'betting' | 'player_turn' | 'banker_turn' | 'settled'
    round: 1,
    coins: cfg.startCoins,
    bestCoins: cfg.startCoins,
    minBet: cfg.minBet,
    maxBet: cfg.maxBet,
    chips: cfg.chips,
    refills: 0,
    deck: [],
    banker: {
      id: 'banker',
      name: m === 'banker' ? 'Bạn (Nhà cái)' : 'Nhà cái',
      avatar: m === 'banker' ? '👑' : '🎩',
      isHuman: m === 'banker',
      cards: [],
      stood: false,
    },
    seats: makeSeats(m, cfg, rng),
    lastResult: null,
    history: [],
  }
}

export function isBankrupt(state) {
  if (!state) return false
  if (state.phase === 'player_turn' || state.phase === 'banker_turn') return false
  if (state.mode === 'player') {
    const human = state.seats.find(s => s.isHuman)
    const activeBet = state.phase === 'betting' ? (human?.bet || 0) : 0
    return state.coins + activeBet < state.minBet
  }
  return state.coins < state.minBet
}

export function placeBet(state, amount) {
  if (!state || state.mode !== 'player' || state.phase !== 'betting') return state
  const amt = Math.floor(Number(amount))
  if (!Number.isFinite(amt) || amt <= 0) return state

  const human = state.seats.find(s => s.isHuman)
  if (!human) return state

  const room = state.maxBet - human.bet
  const add = Math.min(amt, state.coins, room)
  if (add <= 0) return state

  return {
    ...state,
    coins: state.coins - add,
    seats: state.seats.map(s => (s.isHuman ? { ...s, bet: s.bet + add } : s)),
  }
}

export function clearBet(state) {
  if (!state || state.mode !== 'player' || state.phase !== 'betting') return state
  const human = state.seats.find(s => s.isHuman)
  if (!human || human.bet <= 0) return state

  return {
    ...state,
    coins: state.coins + human.bet,
    seats: state.seats.map(s => (s.isHuman ? { ...s, bet: 0 } : s)),
  }
}

function drawFromDeck(deck) {
  if (deck.length === 0) return { card: null, deck }
  return { card: deck[0], deck: deck.slice(1) }
}

/**
 * Chia bài đầu ván: mỗi tụ 2 lá + nhà cái 2 lá.
 */
export function dealRound(state, rng = Math.random) {
  if (!state || state.phase !== 'betting') return state

  const cfg = TABLES[state.table]
  if (state.mode === 'player') {
    const human = state.seats.find(s => s.isHuman)
    if (!human || human.bet < state.minBet) return state
  } else {
    if (state.coins < state.minBet) return state
  }

  let deck = shuffleDeck(createDeck(), rng)
  const seats = state.seats.map(s => ({
    ...s,
    bet: s.isHuman ? s.bet : (s.bet > 0 ? s.bet : randomBotBet(cfg, rng)),
    cards: [],
    stood: false,
    inspected: false,
    outcome: null,
    net: 0,
    multiplier: 1,
  }))
  const banker = {
    ...state.banker,
    cards: [],
    stood: false,
  }

  // Chia 2 vòng, mỗi tụ 1 lá rồi tới nhà cái
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < seats.length; i++) {
      const drawn = drawFromDeck(deck)
      deck = drawn.deck
      seats[i] = { ...seats[i], cards: [...seats[i].cards, drawn.card] }
    }
    const bDrawn = drawFromDeck(deck)
    deck = bDrawn.deck
    banker.cards = [...banker.cards, bDrawn.card]
  }

  // Đánh dấu tự dằn cho các tay có Xì bàng / Xì dách
  const bankerEval = evalHand(banker.cards)
  if (bankerEval.isInstant) banker.stood = true

  const markedSeats = seats.map(s => {
    const ev = evalHand(s.cards)
    return ev.isInstant ? { ...s, stood: true } : s
  })

  let next = {
    ...state,
    deck,
    banker,
    seats: markedSeats,
    lastResult: null,
    phase: state.mode === 'player' ? 'player_turn' : 'banker_turn',
  }

  // Nếu Nhà cái có Xì bàng hoặc Xì dách: lật bài xét ngay toàn bàn!
  if (bankerEval.isInstant) {
    return settleRound(next, rng)
  }

  if (state.mode === 'player') {
    const human = next.seats.find(s => s.isHuman)
    // Nếu người chơi có Xì bàng / Xì dách thì tự dằn -> xét luôn sau khi bot và cái rút
    if (human && human.stood) {
      return settleRound(next, rng)
    }
    return next
  }

  // Chế độ Nhà cái: 3 tay con bot tự rút bài trước (úp bài chờ nhà cái xét)
  for (const s of next.seats) {
    if (!s.stood) {
      next = botPlayHand(next, s.id, rng)
    }
  }
  return next
}

/**
 * Rút thêm 1 lá bài cho `targetId` ('banker' hoặc seat.id).
 */
export function hitCard(state, targetId) {
  if (!state) return state
  if (state.phase !== 'player_turn' && state.phase !== 'banker_turn') return state
  if (state.deck.length === 0) return state

  if (targetId === 'banker') {
    const ev = evalHand(state.banker.cards)
    if (state.banker.stood || !ev.canHit) return state
    const { card, deck } = drawFromDeck(state.deck)
    const cards = [...state.banker.cards, card]
    const nextEval = evalHand(cards)
    const autoStand = nextEval.isBust || cards.length >= 5 || nextEval.score === 21
    return {
      ...state,
      deck,
      banker: {
        ...state.banker,
        cards,
        stood: autoStand,
      },
    }
  }

  const idx = state.seats.findIndex(s => s.id === targetId)
  if (idx === -1) return state
  const seat = state.seats[idx]
  const ev = evalHand(seat.cards)
  if (seat.stood || !ev.canHit) return state

  const { card, deck } = drawFromDeck(state.deck)
  const cards = [...seat.cards, card]
  const nextEval = evalHand(cards)
  const autoStand = nextEval.isBust || cards.length >= 5 || nextEval.score === 21

  const seats = state.seats.slice()
  seats[idx] = { ...seat, cards, stood: autoStand }
  return { ...state, deck, seats }
}

/**
 * Dằn bài (Stand) cho `targetId`. Không được dằn khi đang Non (< 16 điểm).
 */
export function standHand(state, targetId) {
  if (!state) return state
  if (state.phase !== 'player_turn' && state.phase !== 'banker_turn') return state

  if (targetId === 'banker') {
    const ev = evalHand(state.banker.cards)
    if (!ev.canStand) return state
    return {
      ...state,
      banker: { ...state.banker, stood: true },
    }
  }

  const idx = state.seats.findIndex(s => s.id === targetId)
  if (idx === -1) return state
  const seat = state.seats[idx]
  const ev = evalHand(seat.cards)
  if (!ev.canStand) return state

  const seats = state.seats.slice()
  seats[idx] = { ...seat, stood: true }
  return { ...state, seats }
}

/**
 * Máy tự rút bài theo chiến thuật Xì dách hợp lý.
 */
export function botPlayHand(state, targetId, rng = Math.random) {
  let cur = state
  const isBanker = targetId === 'banker'

  for (let safety = 0; safety < 5; safety++) {
    const hand = isBanker ? cur.banker : cur.seats.find(s => s.id === targetId)
    if (!hand || hand.stood) break

    const ev = evalHand(hand.cards)
    if (!ev.canHit) {
      cur = standHand(cur, targetId)
      break
    }

    let shouldHit = false
    if (ev.score < 16) {
      // Non -> bắt buộc rút
      shouldHit = true
    } else if (ev.score === 16) {
      shouldHit = hand.cards.length === 4 ? rng() < 0.72 : rng() < (isBanker ? 0.55 : 0.65)
    } else if (ev.score === 17) {
      shouldHit = hand.cards.length === 4 ? rng() < 0.5 : rng() < (isBanker ? 0.2 : 0.28)
    } else {
      shouldHit = false
    }

    if (shouldHit) {
      cur = hitCard(cur, targetId)
    } else {
      cur = standHand(cur, targetId)
      break
    }
  }

  return cur
}

/**
 * Chế độ Làm Nhà cái: xét bài 1 tụ cụ thể (`seatId`).
 * Nhà cái phải đủ tuổi (>= 16, Ngũ linh, Xì dách, Xì bàng hoặc đã Quắc) mới được xét bài.
 */
export function bankerInspect(state, seatId) {
  if (!state || state.mode !== 'banker' || state.phase !== 'banker_turn') return state
  const bankerEval = evalHand(state.banker.cards)
  if (!bankerEval.canStand) return state

  const idx = state.seats.findIndex(s => s.id === seatId)
  if (idx === -1) return state
  const seat = state.seats[idx]
  if (seat.inspected) return state

  const res = computeSeatSettlement(seat.cards, state.banker.cards, seat.bet)
  // Ở chế độ Nhà cái: bankerDelta = -res.net (tay con thua -> nhà cái ăn)
  const bankerDelta = -res.net
  const nextCoins = Math.max(0, state.coins + bankerDelta)

  const seats = state.seats.slice()
  seats[idx] = {
    ...seat,
    inspected: true,
    outcome: res.outcome,
    net: res.net,
    multiplier: res.multiplier,
  }

  const allInspected = seats.every(s => s.inspected)
  const bestCoins = Math.max(state.bestCoins, nextCoins)

  if (!allInspected) {
    return {
      ...state,
      coins: nextCoins,
      bestCoins,
      seats,
    }
  }

  const totalBankerNet = seats.reduce((sum, s) => sum - s.net, 0)
  const totalStake = seats.reduce((sum, s) => sum + s.bet, 0)
  const summary = {
    round: state.round,
    playerNet: totalBankerNet,
    totalStake,
    bankerEval,
    seats: seats.map(s => ({
      id: s.id,
      name: s.name,
      bet: s.bet,
      outcome: s.outcome,
      net: s.net,
      multiplier: s.multiplier,
      eval: evalHand(s.cards),
    })),
  }

  return {
    ...state,
    phase: 'settled',
    coins: nextCoins,
    bestCoins,
    banker: { ...state.banker, stood: true },
    seats,
    lastResult: summary,
    history: [summary, ...state.history].slice(0, 8),
  }
}

/**
 * Chốt ván: hoàn tất các tay bot & nhà cái chưa xong, so bài toàn bàn và trả thưởng.
 */
export function settleRound(state, rng = Math.random) {
  if (!state || state.phase === 'betting' || state.phase === 'settled') return state

  let cur = state

  if (cur.mode === 'player') {
    const bankerInstant = evalHand(cur.banker.cards).isInstant

    // Các bot tay con rút bài (trừ khi nhà cái đã Xì bàng/Xì dách xét ngay)
    if (!bankerInstant) {
      for (const s of cur.seats) {
        if (!s.isHuman && !s.stood) {
          cur = botPlayHand(cur, s.id, rng)
        }
      }
      if (!cur.banker.stood) {
        cur = botPlayHand(cur, 'banker', rng)
      }
    }

    const bankerEval = evalHand(cur.banker.cards)
    let playerNet = 0
    let playerBet = 0

    const settledSeats = cur.seats.map(s => {
      const res = computeSeatSettlement(s.cards, cur.banker.cards, s.bet)
      if (s.isHuman) {
        playerNet = res.net
        playerBet = s.bet
      }
      return {
        ...s,
        stood: true,
        inspected: true,
        outcome: res.outcome,
        net: res.net,
        multiplier: res.multiplier,
      }
    })

    // Tiền cược `playerBet` đã trừ lúc placeBet, nên trả về `playerBet + playerNet` (không để âm xu)
    const nextCoins = Math.max(0, cur.coins + playerBet + playerNet)
    const bestCoins = Math.max(cur.bestCoins, nextCoins)

    const summary = {
      round: cur.round,
      playerNet,
      totalStake: playerBet,
      bankerEval,
      seats: settledSeats.map(s => ({
        id: s.id,
        name: s.name,
        isHuman: s.isHuman,
        bet: s.bet,
        outcome: s.outcome,
        net: s.net,
        multiplier: s.multiplier,
        eval: evalHand(s.cards),
      })),
    }

    return {
      ...cur,
      phase: 'settled',
      coins: nextCoins,
      bestCoins,
      banker: { ...cur.banker, stood: true },
      seats: settledSeats,
      lastResult: summary,
      history: [summary, ...cur.history].slice(0, 8),
    }
  }

  // Chế độ Làm Nhà cái: nếu nhà cái chưa đủ tuổi (Non) mà gọi settleRound, tự giữ nguyên
  const bankerEval = evalHand(cur.banker.cards)
  if (!bankerEval.canStand) return cur

  let next = cur
  for (const s of cur.seats) {
    if (!s.inspected) {
      next = bankerInspect(next, s.id)
    }
  }
  return next
}

/**
 * Sang ván mới.
 */
export function nextRound(state, rng = Math.random) {
  if (!state || state.phase !== 'settled') return state
  const cfg = TABLES[state.table]
  return {
    ...state,
    phase: 'betting',
    round: state.round + 1,
    deck: [],
    banker: {
      ...state.banker,
      cards: [],
      stood: false,
    },
    seats: makeSeats(state.mode, cfg, rng),
    lastResult: null,
  }
}

/**
 * Cấp lại vốn (lì xì) khi hết xu.
 */
export function refillCoins(state) {
  if (!state || !isBankrupt(state)) return state
  const cfg = TABLES[state.table]
  return {
    ...state,
    phase: 'betting',
    coins: cfg.startCoins,
    bestCoins: Math.max(state.bestCoins, cfg.startCoins),
    refills: state.refills + 1,
    deck: [],
    banker: { ...state.banker, cards: [], stood: false },
    seats: makeSeats(state.mode, cfg),
    lastResult: null,
  }
}
