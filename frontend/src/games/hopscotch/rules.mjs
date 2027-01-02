export const COURT_ROWS = [
  { row: 0, squares: [1], type: 'single' },
  { row: 1, squares: [2], type: 'single' },
  { row: 2, squares: [3], type: 'single' },
  { row: 3, squares: [4, 5], type: 'double' },
  { row: 4, squares: [6], type: 'single' },
  { row: 5, squares: [7, 8], type: 'double' },
  { row: 6, squares: [9], type: 'single' },
  { row: 7, squares: [10], type: 'single' },
]

export const TOTAL_LEVELS = 10

export const MODES = [
  ['classic', 'Cổ điển', '10 bàn · 3 lượt thử'],
  ['speed', 'Tốc độ', 'Đua 90 giây · thanh nhanh'],
]

export function getRowForSquare(square) {
  return COURT_ROWS.find(r => r.squares.includes(square)) || null
}

// Vùng lực trúng cho từng ô (0..100). Ô càng xa thì mục tiêu càng cao.
export function getThrowZone(targetSquare, mode = 'classic') {
  const sq = Math.max(1, Math.min(TOTAL_LEVELS, targetSquare))
  const rowObj = getRowForSquare(sq)
  const center = 14 + rowObj.row * 10.5
  const baseHalf = mode === 'speed' ? 6.5 : 8.5
  const half = Math.max(4.5, baseHalf - (sq - 1) * 0.25)
  return {
    min: Math.max(2, Number((center - half).toFixed(1))),
    max: Math.min(98, Number((center + half).toFixed(1))),
    center: Number(center.toFixed(1)),
  }
}

export function evaluateThrow(power, targetSquare, mode = 'classic') {
  const zone = getThrowZone(targetSquare, mode)
  const hit = power >= zone.min && power <= zone.max
  const dist = Math.abs(power - zone.center)
  const perfect = hit && dist <= (zone.max - zone.min) * 0.22
  return {
    hit,
    perfect,
    zone,
    accuracy: hit ? Math.max(0, Math.round(100 - (dist / ((zone.max - zone.min) / 2)) * 40)) : 0,
  }
}

// Tạo chuỗi bước nhảy đi (lên ô 10) và quay về (xuống ô 1), bỏ qua ô có miếng sành.
export function buildHopPath(markerSquare) {
  const markerRowObj = getRowForSquare(markerSquare)
  if (!markerRowObj) return []

  const upSteps = []
  for (let i = 0; i < COURT_ROWS.length; i++) {
    const r = COURT_ROWS[i]
    if (r.squares.includes(markerSquare)) {
      if (r.type === 'double') {
        const other = r.squares.find(s => s !== markerSquare)
        upSteps.push({
          row: r.row,
          squares: [other],
          requiredFoot: 'single',
          direction: 'up',
          pickup: false,
        })
      }
      // Nếu là ô đơn có miếng sành thì nhảy qua luôn
    } else {
      upSteps.push({
        row: r.row,
        squares: [...r.squares],
        requiredFoot: r.type,
        direction: 'up',
        pickup: false,
      })
    }
  }

  // Quay đầu đi xuống (bỏ qua bước cuối cùng vừa đứng ở chiều lên)
  const downSteps = []
  let pickedUp = false
  for (let i = COURT_ROWS.length - 2; i >= 0; i--) {
    const r = COURT_ROWS[i]
    // Nếu bước kế tiếp (hoặc chính hàng này) là hàng chứa miếng sành và chưa nhặt
    if (r.squares.includes(markerSquare)) {
      if (r.type === 'double') {
        const other = r.squares.find(s => s !== markerSquare)
        downSteps.push({
          row: r.row,
          squares: [other],
          requiredFoot: 'single',
          direction: 'down',
          pickup: true,
        })
        pickedUp = true
      }
      // Nếu là ô đơn có sành, đánh dấu bước trước đó là nhặt sành
      if (r.type === 'single' && !pickedUp && downSteps.length > 0) {
        downSteps[downSteps.length - 1].pickup = true
        pickedUp = true
      }
      continue
    }
    downSteps.push({
      row: r.row,
      squares: [...r.squares],
      requiredFoot: r.type,
      direction: 'down',
      pickup: false,
    })
  }

  // Trường hợp đặc biệt: miếng sành ở ô 10 (hàng 7), nhặt ở bước đầu tiên khi quay về (hàng 6)
  if (!pickedUp && downSteps.length > 0) {
    downSteps[0].pickup = true
  }

  return [...upSteps, ...downSteps]
}

export function checkHopAction(step, action) {
  if (!step) return false
  if (action === 'pickup') return Boolean(step.pickup)
  return step.requiredFoot === action
}

export function scoreForLevel(level, { perfectThrow = false, streak = 0, mode = 'classic' } = {}) {
  const base = 100 + level * 20
  const perfectBonus = perfectThrow ? 50 : 0
  const streakBonus = Math.min(streak, 10) * 15
  const modeMult = mode === 'speed' ? 1.25 : 1
  return Math.round((base + perfectBonus + streakBonus) * modeMult)
}

export function createInitialState(mode = 'classic') {
  return {
    mode,
    level: 1,
    score: 0,
    streak: 0,
    lives: mode === 'classic' ? 3 : 5,
    timeLeft: mode === 'speed' ? 90 : null,
    phase: 'throw', // 'throw' | 'hop' | 'win' | 'lose'
    path: [],
    stepIndex: 0,
    pickedUp: false,
    perfectThrow: false,
    message: 'Canh thanh lực và ném miếng sành vào ô 1!',
  }
}
