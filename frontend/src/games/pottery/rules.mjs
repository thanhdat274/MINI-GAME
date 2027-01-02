// Luật thuần cho game Xưởng Gốm Bát Tràng — không đụng React hay DOM.

export const LAYERS = [
  { id: 'co', name: 'Cổ bình' },
  { id: 'vai', name: 'Vai bình' },
  { id: 'bungTren', name: 'Bụng trên' },
  { id: 'bungDuoi', name: 'Bụng dưới' },
  { id: 'day', name: 'Đáy bình' },
]

export const MIN_WIDTH = 16
export const MAX_WIDTH = 84
export const DEFAULT_SHAPE = [34, 48, 60, 52, 38]

export const GLAZES = [
  { id: 'lam', name: 'Men lam', fill: '#eff6ff', stroke: '#1d4ed8', pattern: '#1e40af' },
  { id: 'ngoc', name: 'Men ngọc', fill: '#ecfdf5', stroke: '#047857', pattern: '#065f46' },
  { id: 'ran', name: 'Men rạn', fill: '#fefce8', stroke: '#a16207', pattern: '#854d0e' },
  { id: 'moc', name: 'Gốm mộc', fill: '#e7d5c3', stroke: '#7c2d12', pattern: '#9a3412' },
]

export const PATTERNS = [
  { id: 'sen', name: 'Hoa sen' },
  { id: 'rong', name: 'Rồng mây' },
  { id: 'song', name: 'Sóng nước' },
  { id: 'tron', name: 'Trơn' },
]

export const MODES = [
  { id: 'orders', name: 'Đơn hàng (5 bình)', note: 'Nặn đúng mẫu ≥ 85%, đúng men và hoa văn' },
  { id: 'free', name: 'Tự do sáng tạo', note: 'Thỏa sức nặn bình, phối men và hoa văn' },
]

export const PRESET_SHAPES = [
  { name: 'Bình tỳ bà', shape: [24, 34, 68, 56, 36] },
  { name: 'Lọ lục bình', shape: [42, 28, 72, 58, 44] },
  { name: 'Bình hồ lô', shape: [22, 52, 30, 72, 40] },
  { name: 'Chum cổ', shape: [44, 64, 74, 56, 40] },
  { name: 'Bình cổ cao', shape: [20, 26, 56, 62, 34] },
]

export function clampWidth(v) {
  return Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Math.round(v)))
}

/**
 * Tính % khớp hình dáng giữa 2 mảng 5 tầng độ rộng (0..100).
 */
export function calcShapeMatch(current, target) {
  const span = MAX_WIDTH - MIN_WIDTH
  let totalDiff = 0
  for (let i = 0; i < 5; i++) {
    totalDiff += Math.abs((current[i] ?? 50) - (target[i] ?? 50))
  }
  const avgError = totalDiff / (5 * span)
  return Math.max(0, Math.min(100, Math.round((1 - avgError) * 100)))
}

/**
 * Sinh đơn đặt bình gốm ngẫu nhiên.
 */
export function generatePotteryOrder(index = 0, rng = Math.random) {
  const pick = arr => arr[Math.floor(rng() * arr.length)]
  const preset = PRESET_SHAPES[index % PRESET_SHAPES.length]
  // Biến tấu nhẹ +-4 để đa dạng nhưng vẫn đẹp dáng
  const shape = preset.shape.map(w => clampWidth(w + Math.round((rng() - 0.5) * 8)))
  return {
    title: preset.name,
    shape,
    glaze: pick(GLAZES).id,
    pattern: pick(PATTERNS).id,
  }
}

/**
 * Chấm bình gốm khi Nung & Giao.
 * Đạt chuẩn khi khớp dáng >= 85%, đúng men và đúng hoa văn.
 */
export function evaluatePottery(order, current) {
  const match = calcShapeMatch(current.shape, order.shape)
  const glazeOk = current.glaze === order.glaze
  const patternOk = current.pattern === order.pattern
  const passed = match >= 85 && glazeOk && patternOk
  const score = passed ? 100 + (match - 85) * 5 : Math.round(match * 0.4)
  return {
    match,
    glazeOk,
    patternOk,
    passed,
    score,
  }
}

/**
 * Tạo đường dẫn SVG (path d) cho thân bình đối xứng từ 5 tầng độ rộng.
 */
export function buildVasePath(shape, cx = 100, topY = 26, bottomY = 174) {
  const ys = [0, 0.25, 0.52, 0.78, 1].map(t => topY + t * (bottomY - topY))
  const right = shape.map((w, i) => [cx + w, ys[i]])
  const left = shape.map((w, i) => [cx - w, ys[i]]).reverse()

  let d = `M ${cx - shape[0]} ${ys[0]} L ${right[0][0]} ${right[0][1]}`
  for (let i = 0; i < right.length - 1; i++) {
    const [x1, y1] = right[i]
    const [x2, y2] = right[i + 1]
    const midY = (y1 + y2) / 2
    d += ` C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`
  }
  d += ` L ${left[0][0]} ${left[0][1]}`
  for (let i = 0; i < left.length - 1; i++) {
    const [x1, y1] = left[i]
    const [x2, y2] = left[i + 1]
    const midY = (y1 + y2) / 2
    d += ` C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`
  }
  d += ' Z'
  return d
}
