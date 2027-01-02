// Luật chơi Ném phi tiêu (Darts 301/501) — hàm thuần, không phụ thuộc DOM/React.

export const SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]

export const RINGS = {
  INNER_BULL: 0.065,
  OUTER_BULL: 0.145,
  TRIPLE_IN: 0.54,
  TRIPLE_OUT: 0.63,
  DOUBLE_IN: 0.91,
  DOUBLE_OUT: 1.0,
}

/**
 * Tính điểm dựa trên tọa độ chuẩn hóa (nx, ny) so với tâm bảng (bán kính bảng = 1).
 * Trục Y hướng xuống (như Canvas 2D), nên 12 giờ là góc -PI/2.
 */
export function scoreHit(nx, ny) {
  const r = Math.hypot(nx, ny)
  if (r <= RINGS.INNER_BULL) {
    return { points: 50, label: 'Tâm đỏ (50)', ring: 'bull50', sector: 25, multiplier: 2 }
  }
  if (r <= RINGS.OUTER_BULL) {
    return { points: 25, label: 'Vòng tâm (25)', ring: 'bull25', sector: 25, multiplier: 1 }
  }
  if (r > RINGS.DOUBLE_OUT) {
    return { points: 0, label: 'Ra ngoài (0)', ring: 'miss', sector: 0, multiplier: 0 }
  }

  // Góc tính theo chiều kim đồng hồ từ đỉnh 12 giờ (-PI/2)
  let deg = (Math.atan2(ny, nx) * 180) / Math.PI + 90
  if (deg < 0) deg += 360
  const idx = Math.floor(((deg + 9) % 360) / 18)
  const sector = SECTORS[idx]

  if (r >= RINGS.TRIPLE_IN && r <= RINGS.TRIPLE_OUT) {
    return { points: sector * 3, label: `T${sector} (${sector * 3})`, ring: 'triple', sector, multiplier: 3 }
  }
  if (r >= RINGS.DOUBLE_IN && r <= RINGS.DOUBLE_OUT) {
    return { points: sector * 2, label: `D${sector} (${sector * 2})`, ring: 'double', sector, multiplier: 2 }
  }
  return { points: sector, label: `${sector}`, ring: 'single', sector, multiplier: 1 }
}

export function createMatch(targetScore = 301, opponent = 'bot', names = ['Người chơi 1', 'Máy']) {
  const p1 = names[0] || 'Người chơi 1'
  const p2 = opponent === 'bot' ? 'Máy' : names[1] || 'Người chơi 2'
  return {
    targetScore,
    opponent,
    players: [
      { name: p1, score: targetScore, darts: 0 },
      { name: p2, score: targetScore, darts: 0 },
    ],
    turn: 0,
    dartsLeft: 3,
    turnStartScore: targetScore,
    turnHits: [],
    winner: -1,
    busted: false,
    lastEvent: `Lượt của ${p1} · Cần về đúng 0 điểm`,
  }
}

/**
 * Áp dụng 1 cú ném vào trạng thái trận đấu.
 */
export function applyThrow(state, hit, nx = 0, ny = 0) {
  if (state.winner !== -1) return state
  const players = state.players.map(p => ({ ...p }))
  const cur = players[state.turn]
  cur.darts += 1

  const nextScore = cur.score - hit.points
  const hitRecord = { ...hit, nx, ny }

  // Vượt quá 0 -> Bust, hoàn lại điểm đầu lượt và đổi lượt ngay
  if (nextScore < 0) {
    cur.score = state.turnStartScore
    const nextTurn = 1 - state.turn
    return {
      ...state,
      players,
      turn: nextTurn,
      dartsLeft: 3,
      turnStartScore: players[nextTurn].score,
      turnHits: [],
      busted: true,
      lastEvent: `${cur.name} ném ${hit.label} — Quá điểm (Bust)! Hoàn về ${cur.score}.`,
    }
  }

  cur.score = nextScore

  // Đúng 0 -> Thắng trận
  if (nextScore === 0) {
    return {
      ...state,
      players,
      dartsLeft: state.dartsLeft - 1,
      turnHits: [...state.turnHits, hitRecord],
      winner: state.turn,
      busted: false,
      lastEvent: `🏆 ${cur.name} ném ${hit.label} và về đích 0 điểm!`,
    }
  }

  const left = state.dartsLeft - 1
  if (left <= 0) {
    const nextTurn = 1 - state.turn
    return {
      ...state,
      players,
      turn: nextTurn,
      dartsLeft: 3,
      turnStartScore: players[nextTurn].score,
      turnHits: [],
      busted: false,
      lastEvent: `${cur.name} ghi ${hit.label} (còn ${cur.score}). Đến lượt ${players[nextTurn].name}.`,
    }
  }

  return {
    ...state,
    players,
    dartsLeft: left,
    turnHits: [...state.turnHits, hitRecord],
    busted: false,
    lastEvent: `${cur.name} ghi ${hit.label} · Còn ${left} phi tiêu.`,
  }
}

/**
 * Máy chọn mục tiêu và có độ lệch tự nhiên.
 */
export function botChooseAim(remainingScore, rng = Math.random) {
  let targetX = 0
  let targetY = -0.585 // Mặc định nhắm Triple 20 (trên cùng)

  if (remainingScore === 50) {
    targetX = 0
    targetY = 0
  } else if (remainingScore <= 20) {
    const idx = SECTORS.indexOf(remainingScore)
    if (idx >= 0) {
      const ang = ((idx * 18 - 90) * Math.PI) / 180
      targetX = Math.cos(ang) * 0.36
      targetY = Math.sin(ang) * 0.36
    }
  } else if (remainingScore === 25) {
    targetX = 0.1
    targetY = 0
  }

  // Độ lệch tự nhiên
  const spread = 0.16
  const nx = targetX + (rng() * 2 - 1) * spread
  const ny = targetY + (rng() * 2 - 1) * spread
  return { nx, ny }
}
