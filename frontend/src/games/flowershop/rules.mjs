// Luật chơi thuần cho game Tiệm hoa tươi (không phụ thuộc React/DOM).

export const MODES = [
  ['shift', 'Ca làm 90 giây', 'Gói nhanh ghi điểm'],
  ['endless', 'Vô tận (3 tim)', 'Sai hoặc trễ mất tim'],
]

export const WRAPS = [
  { id: 'kraft', name: 'Kraft', color: '#d4a373', border: '#a47148' },
  { id: 'pink', name: 'Hồng pastel', color: '#fbcfe8', border: '#f472b6' },
  { id: 'mint', name: 'Xanh mint', color: '#bbf7d0', border: '#34d399' },
  { id: 'lavender', name: 'Tím oải hương', color: '#ddd6fe', border: '#a78bfa' },
]

export const FLOWERS = [
  { id: 'rose', name: 'Hoa hồng', color: '#e11d48', accent: '#fda4af' },
  { id: 'sunflower', name: 'Hướng dương', color: '#f59e0b', accent: '#78350f' },
  { id: 'tulip', name: 'Tulip', color: '#ec4899', accent: '#fbcfe8' },
  { id: 'daisy', name: 'Cúc họa mi', color: '#ffffff', accent: '#facc15' },
]

export const GREENS = [
  { id: 'eucalyptus', name: 'Lá bạch đàn', color: '#2f855a' },
  { id: 'baby', name: 'Baby trắng', color: '#f8fafc' },
  { id: 'none', name: 'Không lá', color: 'transparent' },
]

export const RIBBONS = [
  { id: 'red', name: 'Đỏ', color: '#dc2626' },
  { id: 'yellow', name: 'Vàng', color: '#eab308' },
  { id: 'pink', name: 'Hồng', color: '#f472b6' },
]

const CUSTOMERS = ['Chị Lan', 'Anh Minh', 'Bạn Mai', 'Cô Hoa', 'Chú Nam', 'Bạn Vy', 'Anh Khoa', 'Chị Thảo']

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)]

export function createEmptyBouquet() {
  return {
    wrap: null,
    flower: null,
    green: 'none',
    ribbon: null,
  }
}

export function generateOrder(served = 0, rng = Math.random) {
  // Kiên nhẫn giảm dần khi đã phục vụ nhiều khách (tối thiểu 11 giây)
  const maxPatience = Math.max(11, 22 - Math.floor(served / 4) * 1.2)
  return {
    customer: pick(CUSTOMERS, rng),
    wrap: pick(WRAPS, rng).id,
    flower: pick(FLOWERS, rng).id,
    green: pick(GREENS, rng).id,
    ribbon: pick(RIBBONS, rng).id,
    maxPatience,
  }
}

export function createInitialState(mode = 'shift', rng = Math.random) {
  const order = generateOrder(0, rng)
  return {
    mode,
    status: 'playing', // 'playing' | 'over'
    timeLeft: mode === 'shift' ? 90 : null,
    lives: mode === 'endless' ? 3 : null,
    score: 0,
    served: 0,
    combo: 0,
    order,
    patience: order.maxPatience,
    bouquet: createEmptyBouquet(),
    message: `${order.customer} vừa ghé tiệm! Hãy gói đúng bó hoa theo mẫu.`,
  }
}

export function isBouquetComplete(bouquet) {
  return Boolean(bouquet.wrap && bouquet.flower && bouquet.ribbon)
}

export function evaluateBouquet(bouquet, order) {
  const wrong = []
  if (bouquet.wrap !== order.wrap) wrong.push('giấy gói')
  if (bouquet.flower !== order.flower) wrong.push('loài hoa')
  if (bouquet.green !== order.green) wrong.push('lá điểm')
  if (bouquet.ribbon !== order.ribbon) wrong.push('nơ ruy băng')
  return {
    ok: wrong.length === 0,
    wrong,
  }
}

export function calculateReward(patience, maxPatience, nextCombo) {
  const base = 20
  const speedBonus = Math.round((Math.max(0, patience) / maxPatience) * 10)
  const comboBonus = nextCombo >= 2 ? Math.min(20, (nextCombo - 1) * 5) : 0
  return base + speedBonus + comboBonus
}

export function deliverBouquet(state, rng = Math.random) {
  if (state.status !== 'playing') return state
  if (!isBouquetComplete(state.bouquet)) {
    return {
      ...state,
      message: 'Bó hoa chưa đủ giấy gói, hoa chính và nơ ruy băng!',
    }
  }

  const check = evaluateBouquet(state.bouquet, state.order)
  if (check.ok) {
    const nextCombo = state.combo + 1
    const gained = calculateReward(state.patience, state.order.maxPatience, nextCombo)
    const served = state.served + 1
    const nextOrder = generateOrder(served, rng)
    return {
      ...state,
      score: state.score + gained,
      served,
      combo: nextCombo,
      order: nextOrder,
      patience: nextOrder.maxPatience,
      bouquet: createEmptyBouquet(),
      message: `${state.order.customer} rất ưng ý! +${gained}đ${nextCombo >= 2 ? ` (chuỗi ×${nextCombo})` : ''}. Khách tiếp: ${nextOrder.customer}.`,
    }
  }

  // Giao sai mẫu
  if (state.mode === 'endless') {
    const lives = state.lives - 1
    if (lives <= 0) {
      return {
        ...state,
        lives: 0,
        combo: 0,
        status: 'over',
        message: `Giao nhầm ${check.wrong.join(', ')}! Hết tim sau ${state.served} bó hoa.`,
      }
    }
    return {
      ...state,
      lives,
      combo: 0,
      bouquet: createEmptyBouquet(),
      message: `Sai ${check.wrong.join(', ')} (-1 tim)! Hãy gói lại cho ${state.order.customer}.`,
    }
  }

  return {
    ...state,
    combo: 0,
    bouquet: createEmptyBouquet(),
    message: `Sai ${check.wrong.join(', ')}! Mất chuỗi combo, hãy gói lại nhé.`,
  }
}
