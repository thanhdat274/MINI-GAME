// Luật chơi thuần cho game Ném vòng hội chợ (không phụ thuộc React/DOM).

export const WORLD_W = 860
export const WORLD_H = 460
export const THROW_X = 430
export const THROW_Y = 415
export const RING_CATCH_RADIUS = 26

export const MODES = [
  ['classic', 'Cổ điển', '10 vòng ghi điểm'],
  ['endless', 'Vô tận', 'Trúng cộng thêm vòng'],
]

export function createPegs() {
  const pegs = []
  // Hàng gần: 5 chai x 10 điểm
  const nearX = [210, 320, 430, 540, 650]
  nearX.forEach((x, i) => {
    pegs.push({ id: `n-${i}`, row: 'near', x, y: 310, points: 10, kind: 'normal', color: '#22c55e', caught: false })
  })
  // Hàng trung: 4 chai x 25 điểm
  const midX = [265, 375, 485, 595]
  midX.forEach((x, i) => {
    pegs.push({ id: `m-${i}`, row: 'mid', x, y: 235, points: 25, kind: 'mid', color: '#3b82f6', caught: false })
  })
  // Hàng xa: 2 chai 50 điểm + 1 chai Vàng 100 điểm ở giữa
  const farDefs = [
    { x: 310, points: 50, kind: 'far', color: '#a855f7' },
    { x: 430, points: 100, kind: 'gold', color: '#f59e0b' },
    { x: 550, points: 50, kind: 'far', color: '#a855f7' },
  ]
  farDefs.forEach((d, i) => {
    pegs.push({ id: `f-${i}`, row: 'far', x: d.x, y: 165, points: d.points, kind: d.kind, color: d.color, caught: false })
  })
  return pegs
}

export function createInitialState(mode = 'classic') {
  return {
    mode,
    phase: 'aiming', // 'aiming' | 'flying' | 'over'
    ringsLeft: mode === 'classic' ? 10 : 5,
    score: 0,
    hits: 0,
    throws: 0,
    streak: 0,
    round: 1,
    pegs: createPegs(),
    activeRing: null, // { x, y, startX, startY, targetX, targetY, t, duration, color }
    landedRings: [], // các vòng đã ném xong để vẽ lại
    message: 'Kéo thả trên sân hoặc chỉnh hướng & lực rồi bấm Ném vòng!',
  }
}

// Tính điểm rơi mục tiêu từ góc (-1..1) và lực (0.2..1)
export function computeTargetFromAim(angleNorm, powerNorm) {
  const a = Math.max(-1, Math.min(1, angleNorm))
  const p = Math.max(0.15, Math.min(1, powerNorm))
  const targetX = THROW_X + a * 260
  // Lực càng lớn ném càng xa (y càng nhỏ: từ 340 xuống 140)
  const targetY = 345 - (p - 0.15) * (205 / 0.85)
  return {
    targetX: Math.round(targetX),
    targetY: Math.round(targetY),
  }
}

// Khởi tạo 1 vòng đang bay
export function launchRing(state, targetX, targetY) {
  if (state.phase !== 'aiming' || state.ringsLeft <= 0) return state
  const colors = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#ec4899']
  const color = colors[state.throws % colors.length]
  const tx = Math.max(120, Math.min(WORLD_W - 120, targetX))
  const ty = Math.max(130, Math.min(355, targetY))

  return {
    ...state,
    phase: 'flying',
    ringsLeft: state.ringsLeft - 1,
    throws: state.throws + 1,
    activeRing: {
      startX: THROW_X,
      startY: THROW_Y,
      targetX: tx,
      targetY: ty,
      x: THROW_X,
      y: THROW_Y,
      z: 0,
      t: 0,
      duration: 0.68,
      color,
    },
    message: 'Vòng đang bay...',
  }
}

// Cập nhật vị trí vòng đang bay theo quỹ đạo parabol
export function stepRing(ring, dt) {
  const nextT = Math.min(1, ring.t + dt / ring.duration)
  const x = ring.startX + (ring.targetX - ring.startX) * nextT
  const y = ring.startY + (ring.targetY - ring.startY) * nextT
  // Độ cao parabol z đạt đỉnh ở t = 0.5
  const z = 4 * nextT * (1 - nextT) * 130
  return {
    ring: { ...ring, x, y, z, t: nextT },
    done: nextT >= 1,
  }
}

// Kiểm tra kết quả khi vòng chạm bàn
export function resolveRingLanding(state) {
  const ring = state.activeRing
  if (!ring) return state

  // Tìm cổ chai chưa bị tròng gần nhất trong bán kính RING_CATCH_RADIUS
  let hitPeg = null
  let bestDist = Infinity
  for (const peg of state.pegs) {
    if (peg.caught) continue
    const dx = ring.targetX - peg.x
    const dy = ring.targetY - peg.y
    const dist = Math.hypot(dx, dy)
    if (dist <= RING_CATCH_RADIUS && dist < bestDist) {
      bestDist = dist
      hitPeg = peg
    }
  }

  let pegs = state.pegs
  let score = state.score
  let hits = state.hits
  let streak = state.streak
  let ringsLeft = state.ringsLeft
  let round = state.round
  let landedRings = state.landedRings
  let message = ''

  if (hitPeg) {
    pegs = state.pegs.map(p => (p.id === hitPeg.id ? { ...p, caught: true } : p))
    hits += 1
    streak += 1
    const comboBonus = streak >= 2 ? (streak - 1) * 5 : 0
    const gained = hitPeg.points + comboBonus
    score += gained
    landedRings = [...landedRings, { x: hitPeg.x, y: hitPeg.y, color: ring.color, caught: true }]

    if (state.mode === 'endless') {
      const extra = hitPeg.kind === 'gold' ? 2 : 1
      ringsLeft += extra
      message = `Tròng trúng ${hitPeg.kind === 'gold' ? 'chai Vàng' : 'cổ chai'}! +${gained}đ (+${extra} vòng).`
    } else {
      message = `Tròng trúng ${hitPeg.kind === 'gold' ? 'chai Vàng' : 'cổ chai'}! +${gained}đ${comboBonus ? ` (chuỗi ×${streak})` : ''}.`
    }

    // Nếu đã tròng hết sạch tất cả chai trên bàn -> dọn bàn mới
    if (pegs.every(p => p.caught)) {
      score += 50
      round += 1
      pegs = createPegs()
      landedRings = []
      message = `Quá đỉnh! Dọn sạch bàn (+50đ thưởng). Bắt đầu bàn ${round}!`
    }
  } else {
    streak = 0
    landedRings = [...landedRings, { x: ring.targetX, y: ring.targetY, color: ring.color, caught: false }]
    message = 'Trượt mất rồi! Chỉnh lại lực và hướng nhé.'
  }

  const isOver = ringsLeft <= 0
  if (isOver) {
    message = `Hết vòng! Bạn đạt ${score} điểm (${hits}/${state.throws} vòng trúng).`
  }

  return {
    ...state,
    phase: isOver ? 'over' : 'aiming',
    ringsLeft,
    score,
    hits,
    streak,
    round,
    pegs,
    activeRing: null,
    landedRings,
    message,
  }
}
