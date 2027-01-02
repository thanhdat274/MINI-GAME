export const BASES = [
  { id: 'vanilla', name: 'Vani', color: '#fde68a', shade: '#f59e0b' },
  { id: 'chocolate', name: 'Socola', color: '#78350f', shade: '#451a03' },
  { id: 'strawberry', name: 'Dâu', color: '#fda4af', shade: '#f43f5e' },
  { id: 'matcha', name: 'Matcha', color: '#86efac', shade: '#16a34a' },
]

export const FROSTINGS = [
  { id: 'white', name: 'Kem trắng', color: '#f8fafc', shade: '#cbd5e1' },
  { id: 'pink', name: 'Kem hồng', color: '#f472b6', shade: '#db2777' },
  { id: 'chocolate', name: 'Kem socola', color: '#5c2d0c', shade: '#3b1b06' },
  { id: 'yellow', name: 'Kem vàng', color: '#fde047', shade: '#eab308' },
]

export const TOPPINGS = [
  { id: 'strawberry', name: 'Dâu tây', icon: '🍓' },
  { id: 'blueberry', name: 'Việt quất', icon: '🫐' },
  { id: 'macaron', name: 'Macaron', icon: '🧁' },
  { id: 'cookie', name: 'Bánh quy', icon: '🍪' },
]

export const TOPPERS = [
  { id: 'candle', name: 'Nến sinh nhật', icon: '🕯️' },
  { id: 'crown', name: 'Vương miện', icon: '👑' },
  { id: 'bow', name: 'Nơ đỏ', icon: '🎀' },
  { id: 'heart', name: 'Tim', icon: '💖' },
]

export const MODES = {
  shift: { id: 'shift', name: 'Ca làm 90 giây', note: 'Giao nhiều bánh nhất', duration: 90, lives: null },
  endless: { id: 'endless', name: 'Vô tận', note: '3 tim, sai hoặc trễ mất tim', duration: null, lives: 3 },
  free: { id: 'free', name: 'Tự do sáng tạo', note: 'Không giới hạn, tự thiết kế và lưu bánh', duration: null, lives: null },
}

export function bestKey(player, mode) {
  return `cakestudio:${player?.type || 'guest'}:${player?.name || 'anon'}:${mode}:best`
}

function pick(list, rand) {
  return list[Math.floor(rand() * list.length) % list.length].id
}

export function emptyDraft() {
  return { base: null, tier2: null, frosting: null, topping: null, topper: null }
}

export function createOrder(served = 0, rand = Math.random) {
  const vip = rand() >= 0.75
  const patienceMax = vip
    ? Math.max(12, 20 - served * 0.45)
    : Math.max(9.5, 17 - served * 0.45)
  return {
    vip,
    base: pick(BASES, rand),
    tier2: vip ? pick(BASES, rand) : null,
    frosting: pick(FROSTINGS, rand),
    topping: pick(TOPPINGS, rand),
    topper: pick(TOPPERS, rand),
    patienceMax,
  }
}

export function createState(mode = 'shift', rand = Math.random) {
  const cfg = MODES[mode] || MODES.shift
  const isFree = cfg.id === 'free'
  const order = isFree ? null : createOrder(0, rand)
  return {
    mode: cfg.id,
    score: 0,
    served: 0,
    streak: 0,
    timeLeft: cfg.duration,
    lives: cfg.lives,
    order,
    patience: order ? order.patienceMax : null,
    draft: emptyDraft(),
    over: false,
    feedback: null,
    lastEvent: null,
  }
}

export function setLayer(state, part, value) {
  if (state.over) return state
  return {
    ...state,
    draft: { ...state.draft, [part]: value },
    lastEvent: 'flip',
  }
}

export function clearDraft(state) {
  if (state.over) return state
  return { ...state, draft: emptyDraft(), lastEvent: null }
}

export function matchesOrder(draft, order) {
  if (!order) return false
  return (
    draft.base === order.base &&
    (!order.vip || draft.tier2 === order.tier2) &&
    draft.frosting === order.frosting &&
    draft.topping === order.topping &&
    draft.topper === order.topper
  )
}

export function serveCake(state, rand = Math.random) {
  if (state.over || state.mode === 'free' || !state.order) return state
  if (matchesOrder(state.draft, state.order)) {
    const served = state.served + 1
    const streak = state.streak + 1
    const speedBonus = Math.round((state.patience / state.order.patienceMax) * 50)
    const baseGain = 100 + (streak - 1) * 20 + speedBonus
    const gain = state.order.vip ? baseGain * 3 : baseGain
    const nextOrder = createOrder(served, rand)
    return {
      ...state,
      score: state.score + gain,
      served,
      streak,
      order: nextOrder,
      patience: nextOrder.patienceMax,
      draft: emptyDraft(),
      feedback: {
        ok: true,
        text: state.order.vip
          ? `👑 Đơn VIP hoàn hảo! +${gain} điểm (×3)`
          : `Đúng mẫu! +${gain} điểm`,
      },
      lastEvent: 'win',
    }
  }

  // Sai mẫu bánh
  if (state.mode === 'endless') {
    const lives = Math.max(0, state.lives - 1)
    return {
      ...state,
      streak: 0,
      lives,
      draft: emptyDraft(),
      over: lives <= 0,
      feedback: { ok: false, text: 'Sai mẫu bánh! Mất 1 tim' },
      lastEvent: 'miss',
    }
  }

  const timeLeft = Math.max(0, state.timeLeft - 3)
  return {
    ...state,
    streak: 0,
    timeLeft,
    draft: emptyDraft(),
    over: timeLeft <= 0,
    feedback: { ok: false, text: 'Sai mẫu bánh! -3 giây' },
    lastEvent: 'miss',
  }
}

export function tickGame(state, dt, rand = Math.random) {
  if (state.over || state.mode === 'free') return { ...state, lastEvent: null }
  const safeDt = Math.min(0.2, Math.max(0, dt))

  let timeLeft = state.timeLeft
  if (state.mode === 'shift') {
    timeLeft = Math.max(0, timeLeft - safeDt)
    if (timeLeft <= 0) {
      return {
        ...state,
        timeLeft: 0,
        over: true,
        feedback: { ok: true, text: 'Hết ca làm việc!' },
        lastEvent: 'match',
      }
    }
  }

  const patience = state.patience - safeDt
  if (patience <= 0) {
    const nextOrder = createOrder(state.served, rand)
    if (state.mode === 'endless') {
      const lives = Math.max(0, state.lives - 1)
      return {
        ...state,
        timeLeft,
        streak: 0,
        lives,
        order: nextOrder,
        patience: nextOrder.patienceMax,
        draft: emptyDraft(),
        over: lives <= 0,
        feedback: { ok: false, text: 'Khách đợi lâu quá bỏ đi! Mất 1 tim' },
        lastEvent: 'miss',
      }
    }
    return {
      ...state,
      timeLeft,
      streak: 0,
      order: nextOrder,
      patience: nextOrder.patienceMax,
      draft: emptyDraft(),
      feedback: { ok: false, text: 'Khách bỏ đi! Đơn mới đã tới' },
      lastEvent: 'miss',
    }
  }

  return { ...state, timeLeft, patience, lastEvent: null }
}
