// Luật chơi Đá Phạt Đền 11m (Penalty Shootout) — thuần logic, không phụ thuộc DOM/React.

export const MAX_ROUNDS = 5
export const P1 = 1
export const P2 = 2

export const ZONES = [
  { id: 0, label: 'Cao trái', col: 0, row: 0 },
  { id: 1, label: 'Cao giữa', col: 1, row: 0 },
  { id: 2, label: 'Cao phải', col: 2, row: 0 },
  { id: 3, label: 'Thấp trái', col: 0, row: 1 },
  { id: 4, label: 'Thấp giữa', col: 1, row: 1 },
  { id: 5, label: 'Thấp phải', col: 2, row: 1 },
]

export function createState() {
  return {
    kicker: P1, // Người đang sút (P1 hoặc P2)
    scores: { [P1]: 0, [P2]: 0 },
    kicks: { [P1]: [], [P2]: [] }, // Mảng 'goal' | 'saved' | 'miss'
    winner: null, // null | P1 | P2
    suddenDeath: false,
    lastResult: null, // { kicker, shotZone, keeperZone, power, outcome, reason }
  }
}

// Xác định kết quả 1 cú sút dựa trên vùng sút (0..5), vùng thủ môn đổ người (0..5) và lực (0..100).
export function resolveKick(shotZone, keeperZone, power = 65) {
  if (power > 92) {
    return { outcome: 'miss', reason: 'Bóng vọt xà ngang!' }
  }
  if (shotZone === keeperZone) {
    return { outcome: 'saved', reason: 'Thủ môn cản phá xuất sắc!' }
  }
  if (power < 18) {
    const sCol = ZONES[shotZone]?.col ?? 1
    const kCol = ZONES[keeperZone]?.col ?? 1
    if (sCol === kCol) {
      return { outcome: 'saved', reason: 'Cú sút quá nhẹ, thủ môn bắt gọn!' }
    }
  }
  return { outcome: 'goal', reason: 'VÀO! Cú sút hiểm hóc!' }
}

// Kiểm tra xem trận đấu đã phân thắng bại chưa (kể cả thắng sớm trong 5 lượt hoặc Sudden Death).
export function checkMatchWinner(scores, kicks) {
  const n1 = kicks[P1].length
  const n2 = kicks[P2].length
  const s1 = scores[P1]
  const s2 = scores[P2]

  if (n1 <= MAX_ROUNDS && n2 <= MAX_ROUNDS) {
    const rem1 = MAX_ROUNDS - n1
    const rem2 = MAX_ROUNDS - n2
    if (s1 > s2 + rem2) return P1
    if (s2 > s1 + rem1) return P2
    if (n1 === MAX_ROUNDS && n2 === MAX_ROUNDS && s1 !== s2) {
      return s1 > s2 ? P1 : P2
    }
    return null
  }

  // Sudden Death: chỉ kết thúc khi cả 2 đã sút đủ cùng số lượt
  if (n1 === n2 && s1 !== s2) {
    return s1 > s2 ? P1 : P2
  }
  return null
}

// Áp dụng 1 cú sút vào trạng thái trận đấu.
export function applyKick(state, shotZone, keeperZone, power = 65) {
  if (state.winner !== null) return state
  const { outcome, reason } = resolveKick(shotZone, keeperZone, power)
  const kicker = state.kicker
  const kicks = {
    [P1]: state.kicks[P1].slice(),
    [P2]: state.kicks[P2].slice(),
  }
  kicks[kicker].push(outcome)

  const scores = { ...state.scores }
  if (outcome === 'goal') scores[kicker] += 1

  const winner = checkMatchWinner(scores, kicks)
  const suddenDeath = winner === null && kicks[P1].length >= MAX_ROUNDS && kicks[P2].length >= MAX_ROUNDS

  return {
    kicker: winner !== null ? kicker : (kicker === P1 ? P2 : P1),
    scores,
    kicks,
    winner,
    suddenDeath,
    lastResult: { kicker, shotZone, keeperZone, power, outcome, reason },
  }
}

// AI chọn hướng sút và lực sút.
export function chooseAIShot(level = 'hard', rng = Math.random) {
  if (level === 'easy') {
    const zone = Math.floor(rng() * 6)
    const power = 20 + Math.floor(rng() * 76) // 20..95 (đôi khi sút vọt xà hoặc nhẹ)
    return { zone, power }
  }
  const corners = [0, 2, 3, 5]
  const zone = rng() < 0.78 ? corners[Math.floor(rng() * corners.length)] : Math.floor(rng() * 6)
  const power = 55 + Math.floor(rng() * 30) // 55..84 (lực chuẩn)
  return { zone, power }
}

// AI thủ môn chọn hướng đổ người.
export function chooseAIKeeper(shotZone, level = 'hard', rng = Math.random) {
  if (level === 'easy') {
    return Math.floor(rng() * 6)
  }
  // Khó: đọc vị tốt hơn một chút (28% đoán đúng góc)
  if (rng() < 0.28) return shotZone
  return Math.floor(rng() * 6)
}
