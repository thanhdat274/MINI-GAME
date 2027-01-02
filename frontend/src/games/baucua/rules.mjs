// Luật chơi Bầu cua tôm cá 3D: đoán mặt xúc xắc, cộng điểm. Thuần JS, không phụ thuộc React/DOM.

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

// Mỗi ván mỗi người được đoán từng này lần, có thể dồn nhiều lần vào một linh vật.
export const PICKS = 3
export const ROUNDS = [6, 10, 15]

const BOT_PROFILES = [
  { id: 'bot-1', name: 'Cô Ba', color: '#e63e64' },
  { id: 'bot-2', name: 'Chú Tư', color: '#2e86de' },
  { id: 'bot-3', name: 'Anh Hai', color: '#16a34a' },
]

export function emptyPicks() {
  return { bau: 0, cua: 0, tom: 0, ca: 0, ga: 0, nai: 0 }
}

export function totalPicks(picks) {
  let sum = 0
  for (const id of MASCOT_IDS) sum += picks?.[id] || 0
  return sum
}

export function countDice(dice) {
  const counts = emptyPicks()
  for (const id of dice) {
    if (id in counts) counts[id]++
  }
  return counts
}

const pickId = rng => MASCOT_IDS[Math.min(MASCOT_IDS.length - 1, Math.max(0, Math.floor(rng() * MASCOT_IDS.length)))]

export function rollDice(rng = Math.random) {
  return [0, 1, 2].map(() => pickId(rng))
}

export function botPicks(rng = Math.random) {
  const picks = emptyPicks()
  for (let n = 0; n < PICKS; n++) picks[pickId(rng)]++
  return picks
}

// Mỗi lần đoán được 1 điểm cho mỗi mặt xúc xắc trùng. Đoán sai không bị trừ.
export function scorePicks(picks, counts) {
  let points = 0
  for (const id of MASCOT_IDS) points += (picks[id] || 0) * (counts[id] || 0)
  return points
}

export function freshGame({ rounds = ROUNDS[0] } = {}) {
  return {
    rounds: ROUNDS.includes(rounds) ? rounds : ROUNDS[0],
    round: 1,
    phase: 'picking', // 'picking' | 'settled'
    picks: emptyPicks(),
    score: 0,
    net: 0,
    bots: BOT_PROFILES.map(profile => ({ ...profile, score: 0, net: 0, picks: emptyPicks() })),
    dice: ['bau', 'cua', 'tom'],
    history: [],
  }
}

export function addPick(state, mascotId) {
  if (state?.phase !== 'picking' || !(mascotId in MASCOT_MAP) || totalPicks(state.picks) >= PICKS) return state
  return { ...state, picks: { ...state.picks, [mascotId]: state.picks[mascotId] + 1 } }
}

export function clearPicks(state) {
  if (state?.phase !== 'picking' || totalPicks(state.picks) === 0) return state
  return { ...state, picks: emptyPicks() }
}

// Bạn máy đoán ngay trước khi xóc, để bàn hiện được lựa chọn của họ.
export function botGuess(state, rng = Math.random) {
  if (state?.phase !== 'picking') return state
  return { ...state, bots: state.bots.map(bot => ({ ...bot, net: 0, picks: botPicks(rng) })) }
}

export function settleRound(state, dice) {
  if (state?.phase !== 'picking') return state
  if (!Array.isArray(dice) || dice.length !== 3 || dice.some(id => !(id in MASCOT_MAP))) return state

  const counts = countDice(dice)
  const add = p => {
    const net = scorePicks(p.picks, counts)
    return { ...p, net, score: p.score + net }
  }
  const me = add(state)
  return {
    ...me,
    phase: 'settled',
    bots: state.bots.map(add),
    dice: [...dice],
    history: [{ round: state.round, dice: [...dice], net: me.net }, ...state.history].slice(0, 20),
  }
}

export function isOver(state) {
  return state?.phase === 'settled' && state.round >= state.rounds
}

export function nextRound(state) {
  if (state?.phase !== 'settled' || isOver(state)) return state
  return {
    ...state,
    round: state.round + 1,
    phase: 'picking',
    picks: emptyPicks(),
    net: 0,
    bots: state.bots.map(bot => ({ ...bot, net: 0, picks: emptyPicks() })),
  }
}
