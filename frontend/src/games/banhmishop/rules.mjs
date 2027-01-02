export const MODES = {
  shift: { id: 'shift', name: 'Ca sáng 90 giây', note: 'Bán càng nhiều càng tốt', duration: 90, lives: Infinity },
  endless: { id: 'endless', name: 'Vô tận', note: '3 tim · khách đông dần', duration: Infinity, lives: 3 },
}

export const SAUCES = [
  { id: 'pate-bo', name: 'Pate + Bơ' },
  { id: 'bo', name: 'Chỉ bơ' },
  { id: 'tuong', name: 'Nước tương' },
]

export const FILLINGS = [
  { id: 'thit-nguoi', name: 'Thịt nguội' },
  { id: 'xiu-mai', name: 'Xíu mại' },
  { id: 'cha-lua', name: 'Chả lụa' },
  { id: 'op-la', name: 'Ốp la' },
]

export const VEGGIES = [
  { id: 'du', name: 'Đủ đồ chua ngò' },
  { id: 'khong-ngo', name: 'Không ngò' },
]

export const CHILI = [
  { id: 'cay', name: 'Cay' },
  { id: 'khong-cay', name: 'Không cay' },
]

export const CUSTOMERS = [
  { name: 'Anh Ba', emoji: '🧑🏽‍🔧' },
  { name: 'Chị Tư', emoji: '👩🏻‍💼' },
  { name: 'Bé Na', emoji: '👧🏻' },
  { name: 'Chú Sáu', emoji: '👴🏽' },
  { name: 'Cô Lan', emoji: '👩🏽‍🏫' },
  { name: 'Bạn Minh', emoji: '🧑🏻‍🎓' },
]

function nextRand(seed) {
  const s = (Math.imul(seed | 0, 1664525) + 1013904223) >>> 0
  return [s, s / 4294967296]
}

export function emptyBread() {
  return { sauce: null, filling: null, veggie: null, chili: null }
}

export function isBreadComplete(bread) {
  return Boolean(bread && bread.sauce && bread.filling && bread.veggie && bread.chili)
}

export function createOrder(seed = 1, servedCount = 0) {
  let s = (Number(seed) || 1) >>> 0
  const pick = (arr) => {
    const [ns, r] = nextRand(s)
    s = ns
    return arr[Math.floor(r * arr.length)]
  }
  const customer = pick(CUSTOMERS)
  const sauce = pick(SAUCES).id
  const filling = pick(FILLINGS).id
  const veggie = pick(VEGGIES).id
  const chili = pick(CHILI).id
  const patienceMax = Math.max(9, 16 - Math.min(7, Math.floor(servedCount / 3)))
  return {
    seed: s,
    order: {
      id: servedCount + 1,
      customer,
      sauce,
      filling,
      veggie,
      chili,
      patienceMax,
      patience: patienceMax,
    },
  }
}

export function checkOrder(order, bread) {
  const mismatches = []
  if (bread.sauce !== order.sauce) mismatches.push('sauce')
  if (bread.filling !== order.filling) mismatches.push('filling')
  if (bread.veggie !== order.veggie) mismatches.push('veggie')
  if (bread.chili !== order.chili) mismatches.push('chili')
  return { ok: mismatches.length === 0, mismatches }
}

export function orderReward(patienceRatio, streak) {
  const speedBonus = Math.round(Math.max(0, Math.min(1, patienceRatio)) * 50)
  const comboBonus = Math.min(10, Math.max(0, streak - 1)) * 20
  return 100 + speedBonus + comboBonus
}

export function createShift(mode = 'shift', seed = 1) {
  const cfg = MODES[mode] || MODES.shift
  const first = createOrder(seed, 0)
  return {
    mode: cfg.id,
    timeLeft: cfg.duration,
    lives: cfg.lives,
    score: 0,
    served: 0,
    missed: 0,
    streak: 0,
    bestStreak: 0,
    seed: first.seed,
    order: first.order,
    status: 'playing',
    feedback: '',
  }
}

export function tickShift(state, dt) {
  if (state.status !== 'playing') return state
  const step = Math.max(0, Math.min(0.25, dt))
  if (step === 0) return state

  const timeLeft = state.timeLeft === Infinity ? Infinity : Math.max(0, state.timeLeft - step)
  if (timeLeft === 0) {
    return { ...state, timeLeft: 0, status: 'over', feedback: 'Hết giờ ca sáng!' }
  }

  const patience = Math.max(0, state.order.patience - step)
  if (patience > 0) {
    return {
      ...state,
      timeLeft,
      order: { ...state.order, patience },
    }
  }

  // Khách chờ quá lâu bỏ đi
  const lives = state.lives === Infinity ? Infinity : state.lives - 1
  const missed = state.missed + 1
  if (lives <= 0) {
    return {
      ...state,
      timeLeft,
      lives: 0,
      missed,
      streak: 0,
      status: 'over',
      feedback: `${state.order.customer.name} chờ lâu quá nên đi mất rồi!`,
    }
  }

  const next = createOrder(state.seed + 17, state.served)
  return {
    ...state,
    timeLeft,
    lives,
    missed,
    streak: 0,
    seed: next.seed,
    order: next.order,
    feedback: `${state.order.customer.name} chờ lâu quá bỏ đi!`,
  }
}

export function serveBread(state, bread) {
  if (state.status !== 'playing') return { state, ok: false, gain: 0 }
  const { ok } = checkOrder(state.order, bread)
  if (ok) {
    const streak = state.streak + 1
    const ratio = state.order.patience / state.order.patienceMax
    const gain = orderReward(ratio, streak)
    const served = state.served + 1
    const next = createOrder(state.seed + 31, served)
    return {
      ok: true,
      gain,
      state: {
        ...state,
        score: state.score + gain,
        served,
        streak,
        bestStreak: Math.max(state.bestStreak, streak),
        seed: next.seed,
        order: next.order,
        feedback: `Đúng ý ${state.order.customer.name}! +${gain} điểm`,
      },
    }
  }

  const lives = state.lives === Infinity ? Infinity : state.lives - 1
  const timeLeft = state.timeLeft === Infinity ? Infinity : Math.max(0, state.timeLeft - 3)
  const over = lives <= 0 || timeLeft === 0
  return {
    ok: false,
    gain: 0,
    state: {
      ...state,
      lives,
      timeLeft,
      missed: state.missed + 1,
      streak: 0,
      status: over ? 'over' : 'playing',
      feedback: over ? 'Sai đơn rồi! Hết lượt phục vụ.' : 'Chưa đúng đơn khách gọi, kiểm tra lại nhé!',
    },
  }
}
