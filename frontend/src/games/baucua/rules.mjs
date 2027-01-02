// Luật chơi Bầu cua tôm cá 3D (thuần JS, không phụ thuộc React/DOM).

export const MASCOTS = [
  { id: 'bau', name: 'Bầu', emoji: '🍐', color: '#22a06b' },
  { id: 'cua', name: 'Cua', emoji: '🦀', color: '#e5484d' },
  { id: 'tom', name: 'Tôm', emoji: '🦐', color: '#f76b15' },
  { id: 'ca', name: 'Cá', emoji: '🐟', color: '#2e86de' },
  { id: 'ga', name: 'Gà', emoji: '🐓', color: '#e5a000' },
  { id: 'nai', name: 'Nai', emoji: '🦌', color: '#8e5a3c' },
]

export const MASCOT_IDS = MASCOTS.map(m => m.id)

export const MASCOT_MAP = Object.fromEntries(MASCOTS.map(m => [m.id, m]))

export const MODES = {
  solo: { id: 'solo', name: 'Đặt cược', note: 'Cược cùng 3 bot' },
  banker: { id: 'banker', name: 'Làm cái', note: 'Xóc & trả thưởng 3 bot' },
}

export const TABLES = {
  thuong: {
    id: 'thuong',
    name: 'Bàn Thường',
    note: 'Vốn 500 · Cược 10–100',
    startingCoins: 500,
    chips: [10, 25, 50, 100],
  },
  vip: {
    id: 'vip',
    name: 'Bàn VIP',
    note: 'Vốn 2000 · Cược 50–500',
    startingCoins: 2000,
    chips: [50, 100, 250, 500],
  },
}

const BOT_PROFILES = [
  { id: 'bot-1', name: 'Cô Ba', color: '#e63e64' },
  { id: 'bot-2', name: 'Chú Tư', color: '#2e86de' },
  { id: 'bot-3', name: 'Anh Hai', color: '#16a34a' },
]

export function emptyBets() {
  return { bau: 0, cua: 0, tom: 0, ca: 0, ga: 0, nai: 0 }
}

export function totalBet(bets) {
  let sum = 0
  for (const id of MASCOT_IDS) sum += bets?.[id] || 0
  return sum
}

export function countDice(dice) {
  const counts = emptyBets()
  for (const id of dice) {
    if (id in counts) counts[id]++
  }
  return counts
}

export function rollDice(rng = Math.random) {
  return [0, 1, 2].map(() => {
    const raw = rng()
    const idx = Math.min(MASCOT_IDS.length - 1, Math.max(0, Math.floor(raw * MASCOT_IDS.length)))
    return MASCOT_IDS[idx]
  })
}

export function freshGame({ mode = 'solo', table = 'thuong', rng = Math.random } = {}) {
  const safeMode = mode in MODES ? mode : 'solo'
  const safeTable = table in TABLES ? table : 'thuong'
  const cfg = TABLES[safeTable]

  const base = {
    mode: safeMode,
    table: safeTable,
    startingCoins: cfg.startingCoins,
    chips: [...cfg.chips],
    selectedChip: cfg.chips[0],
    coins: cfg.startingCoins,
    bestCoins: cfg.startingCoins,
    round: 1,
    phase: 'betting', // 'betting' | 'settled'
    bets: emptyBets(),
    bots: BOT_PROFILES.map(profile => ({
      ...profile,
      coins: cfg.startingCoins,
      bets: emptyBets(),
      lastNet: 0,
    })),
    dice: ['bau', 'cua', 'tom'],
    lastResult: null,
    streak: 0,
    bestStreak: 0,
    history: [],
    refills: 0,
  }

  return safeMode === 'banker' ? botPlaceBets(base, rng) : base
}

export function placeBet(state, mascotId, amount) {
  if (!state || state.mode !== 'solo' || state.phase !== 'betting') return state
  if (!(mascotId in MASCOT_MAP)) return state
  const value = Math.floor(Number(amount))
  if (!Number.isFinite(value) || value <= 0 || value > state.coins) return state

  return {
    ...state,
    coins: state.coins - value,
    bets: {
      ...state.bets,
      [mascotId]: (state.bets[mascotId] || 0) + value,
    },
  }
}

export function clearBets(state) {
  if (!state || state.mode !== 'solo' || state.phase !== 'betting') return state
  const refund = totalBet(state.bets)
  if (refund === 0) return state
  return {
    ...state,
    coins: state.coins + refund,
    bets: emptyBets(),
  }
}

export function botPlaceBets(state, rng = Math.random) {
  if (!state || state.phase !== 'betting') return state
  const minChip = state.chips[0]

  const bots = state.bots.map(bot => {
    // Nếu bot đã đặt cược trong ván này rồi thì giữ nguyên.
    if (totalBet(bot.bets) > 0) return bot

    let coins = bot.coins < minChip ? state.startingCoins : bot.coins
    const bets = emptyBets()
    const picks = 1 + Math.floor(rng() * 3) // 1 đến 3 lượt đặt

    for (let i = 0; i < picks; i++) {
      const affordable = state.chips.filter(c => c <= coins)
      if (!affordable.length) break
      const chipIdx = Math.min(affordable.length - 1, Math.floor(rng() * affordable.length))
      const chip = affordable[chipIdx]
      const mascotIdx = Math.min(MASCOT_IDS.length - 1, Math.floor(rng() * MASCOT_IDS.length))
      const mascotId = MASCOT_IDS[mascotIdx]
      coins -= chip
      bets[mascotId] += chip
    }

    return { ...bot, coins, bets, lastNet: 0 }
  })

  return { ...state, bots }
}

export function evaluateBets(bets, counts) {
  let stake = 0
  let returned = 0
  let net = 0

  for (const id of MASCOT_IDS) {
    const bet = bets[id] || 0
    if (bet <= 0) continue
    stake += bet
    const k = counts[id] || 0
    if (k > 0) {
      returned += bet * (k + 1)
      net += bet * k
    } else {
      net -= bet
    }
  }

  return { stake, returned, net }
}

export function settleRound(state, dice) {
  if (!state || state.phase !== 'betting') return state
  if (!Array.isArray(dice) || dice.length !== 3 || dice.some(id => !(id in MASCOT_MAP))) {
    return state
  }

  const counts = countDice(dice)

  let totalBotStake = 0
  let totalBotNet = 0
  const botResults = []
  const bots = state.bots.map(bot => {
    const res = evaluateBets(bot.bets, counts)
    totalBotStake += res.stake
    totalBotNet += res.net
    const nextCoins = bot.coins + res.returned
    botResults.push({
      id: bot.id,
      name: bot.name,
      stake: res.stake,
      returned: res.returned,
      net: res.net,
    })
    return {
      ...bot,
      coins: nextCoins,
      lastNet: res.net,
    }
  })

  let playerStake = 0
  let playerReturn = 0
  let playerNet = 0
  let nextCoins = state.coins
  let bankerNet = 0

  if (state.mode === 'solo') {
    const res = evaluateBets(state.bets, counts)
    playerStake = res.stake
    playerReturn = res.returned
    playerNet = res.net
    nextCoins = state.coins + playerReturn
  } else {
    // Làm cái: thu tiền cửa thua, trả thưởng cửa thắng -> đối dấu tổng lãi/lỗ của bot.
    bankerNet = -totalBotNet
    playerNet = bankerNet
    playerStake = totalBotStake
    nextCoins = Math.max(0, state.coins + bankerNet)
  }

  let streak = state.streak
  if (playerNet > 0) streak = state.streak > 0 ? state.streak + 1 : 1
  else if (playerNet < 0) streak = state.streak < 0 ? state.streak - 1 : -1
  else if (playerStake > 0) streak = 0

  const bestStreak = Math.max(state.bestStreak, streak)
  const bestCoins = Math.max(state.bestCoins, nextCoins)
  const history = [
    { round: state.round, dice: [...dice], net: playerNet },
    ...state.history,
  ].slice(0, 20)

  return {
    ...state,
    phase: 'settled',
    coins: nextCoins,
    bestCoins,
    bots,
    dice: [...dice],
    streak,
    bestStreak,
    history,
    lastResult: {
      dice: [...dice],
      counts,
      playerStake,
      playerReturn,
      playerNet,
      bankerNet,
      totalBotStake,
      botResults,
    },
  }
}

export function nextRound(state, rng = Math.random) {
  if (!state) return state
  const minChip = state.chips[0]
  const reset = {
    ...state,
    round: state.round + 1,
    phase: 'betting',
    bets: emptyBets(),
    lastResult: null,
    bots: state.bots.map(bot => ({
      ...bot,
      coins: bot.coins < minChip ? state.startingCoins : bot.coins,
      bets: emptyBets(),
      lastNet: 0,
    })),
  }

  return reset.mode === 'banker' ? botPlaceBets(reset, rng) : reset
}

export function isBankrupt(state) {
  if (!state) return false
  if (state.mode === 'banker') return state.coins === 0
  return state.coins < state.chips[0] && totalBet(state.bets) === 0
}

export function refillCoins(state) {
  if (!state || !isBankrupt(state)) return state
  const nextCoins = state.coins + state.startingCoins
  return {
    ...state,
    coins: nextCoins,
    bestCoins: Math.max(state.bestCoins, nextCoins),
    refills: state.refills + 1,
  }
}
