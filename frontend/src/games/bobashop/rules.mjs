export const MODES = [
  ['shift', 'Ca làm 90 giây', 'Phục vụ càng nhiều càng tốt'],
  ['endless', 'Vô tận', '3 tim · tốc độ tăng dần'],
]

export const TEAS = [
  { id: 'black', name: 'Hồng trà', color: '#c47a44' },
  { id: 'green', name: 'Lục trà', color: '#a3c977' },
  { id: 'matcha', name: 'Matcha', color: '#4f9a5b' },
  { id: 'taro', name: 'Khoai môn', color: '#a989d6' },
]

export const LEVELS = [0, 50, 100]

export const TOPPINGS = [
  { id: 'boba', name: 'Trân châu đen', icon: '⚫' },
  { id: 'coconut', name: 'Thạch dừa', icon: '⬜' },
  { id: 'pudding', name: 'Pudding', icon: '🍮' },
  { id: 'cheese', name: 'Kem cheese', icon: '🧀' },
]

export const CUSTOMERS = ['🧑‍🎓 Minh', '👧 Linh', '🧑‍💻 Khoa', '👩 Thảo', '🧒 Nam', '👩‍🎨 Vy']
export const VIP_CUSTOMERS = ['👑 Quý cô Lan', '👑 Thiếu gia Huy', '👑 Chủ tịch Mai']

function pick(list, rng = Math.random) {
  return list[Math.floor(rng() * list.length)]
}

export function isRushHour({ mode, timeLeft, served }) {
  if (mode === 'shift') return timeLeft !== null && timeLeft <= 30
  if (mode === 'endless') return served >= 6 && served % 6 < 3
  return false
}

export function generateOrder(servedCount = 0, rng = Math.random, { forceVip = false } = {}) {
  const vip = forceVip || (servedCount >= 2 && rng() < 0.25)
  const tea = pick(TEAS, rng).id
  const sugar = pick(LEVELS, rng)
  const ice = pick(LEVELS, rng)
  const toppingCount = vip ? 2 : servedCount >= 4 && rng() > 0.45 ? 2 : 1
  const pool = [...TOPPINGS]
  const toppings = []
  for (let i = 0; i < toppingCount; i++) {
    const idx = Math.floor(rng() * pool.length)
    toppings.push(pool.splice(idx, 1)[0].id)
  }
  toppings.sort()
  const maxPatience = Math.max(10, 22 - Math.floor(servedCount / 3))
  return {
    customer: vip ? pick(VIP_CUSTOMERS, rng) : pick(CUSTOMERS, rng),
    vip,
    tea,
    sugar,
    ice,
    toppings,
    maxPatience,
  }
}

export function createEmptyCup() {
  return {
    tea: null,
    sugar: 50,
    ice: 50,
    toppings: [],
  }
}

export function evaluateDrink(order, cup) {
  const teaOk = order.tea === cup.tea
  const sugarOk = order.sugar === cup.sugar
  const iceOk = order.ice === cup.ice
  const expectedTop = [...order.toppings].sort()
  const actualTop = [...cup.toppings].sort()
  const toppingsOk =
    expectedTop.length === actualTop.length &&
    expectedTop.every((t, i) => t === actualTop[i])

  const exact = teaOk && sugarOk && iceOk && toppingsOk
  const missing = []
  if (!teaOk) missing.push('cốt trà')
  if (!sugarOk) missing.push('mức đường')
  if (!iceOk) missing.push('mức đá')
  if (!toppingsOk) missing.push('topping')

  return { exact, missing }
}

export function calculateOrderReward({ patienceRatio, combo, vip = false, rushHour = false }) {
  const base = 100
  const rawTip = Math.round(Math.max(0, Math.min(1, patienceRatio)) * 50)
  const tip = vip ? rawTip * 3 : rawTip
  const comboBonus = Math.min(combo, 10) * 20
  const subtotal = base + tip + comboBonus
  const total = rushHour ? Math.round(subtotal * 1.5) : subtotal
  return {
    total,
    base,
    tip,
    comboBonus,
  }
}

export function createInitialState(mode = 'shift', rng = Math.random) {
  const order = generateOrder(0, rng)
  return {
    mode,
    score: 0,
    served: 0,
    combo: 0,
    lives: mode === 'endless' ? 3 : null,
    timeLeft: mode === 'shift' ? 90 : null,
    order,
    patience: order.maxPatience,
    cup: createEmptyCup(),
    status: 'playing', // 'playing' | 'over'
    message: `${order.customer} vừa ghé quán! Pha đúng ly trà sữa nhé.`,
  }
}
