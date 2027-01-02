// Luật chơi thuần cho game Đánh khăng tuổi thơ (không phụ thuộc React/DOM).

export const WORLD_W = 860
export const WORLD_H = 440
export const GROUND_Y = 355
export const HOLE_X = 118
export const SWEET_Y_MIN = 210
export const SWEET_Y_MAX = 290
export const SWEET_Y_CENTER = 250
export const TOTAL_TURNS = 5
export const PIXELS_PER_METER = 8.5

export const MODES = [
  ['solo', '5 lượt ghi điểm', 'Tổng khoảng cách'],
  ['bot', 'Đấu máy 1v1', '5 lượt so kè'],
]

export const DIFFICULTIES = [
  ['easy', 'Dễ', 'Máy đánh vừa'],
  ['normal', 'Vừa', 'Cân sức'],
  ['hard', 'Khó', 'Máy rất chuẩn'],
]

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v)

export function randomWind(rng = Math.random) {
  // Gió từ -3.5 đến +3.5 m/s, làm tròn 1 chữ số thập phân
  const raw = (rng() * 7 - 3.5)
  return Math.round(raw * 10) / 10
}

export function createInitialState(mode = 'solo', difficulty = 'normal', rng = Math.random) {
  return {
    mode,
    difficulty,
    turn: 1,
    totalTurns: TOTAL_TURNS,
    phase: 'tap_power', // 'tap_power' | 'swing_timing' | 'flying' | 'turn_result' | 'over'
    wind: randomWind(rng),
    powerMeter: 0.1,
    powerDir: 1,
    tapQuality: 0,
    stick: {
      x: HOLE_X,
      y: GROUND_Y - 6,
      vx: 0,
      vy: 0,
      angle: -0.18,
      vAngle: 0,
      bounces: 0,
    },
    cameraX: 0,
    lastHit: null, // { distance, label, quality, botDistance? }
    playerScores: [],
    botScores: [],
    playerTotal: 0,
    botTotal: 0,
    bestTurn: 0,
    message: 'Nhịp 1: Chạm hoặc nhấn Space khi thanh lực vào vùng xanh để hất khăng lên!',
  }
}

// Đánh giá cú gõ nhịp 1 (power trong [0, 1]).
// Vùng đẹp: 0.65..0.95 (tâm 0.82).
export function evaluateTap(power) {
  const p = clamp(power, 0, 1)
  if (p < 0.12) {
    return { ok: false, quality: 0, launchVy: 0, label: 'Gõ quá nhẹ!' }
  }
  const dist = Math.abs(p - 0.82)
  const quality = clamp(1 - dist / 0.72, 0.25, 1)
  // Vận tốc hất lên (âm là hướng lên trên)
  const launchVy = -(360 + quality * 210)
  const label = quality >= 0.85 ? 'Hất rất đẹp!' : quality >= 0.55 ? 'Hất tốt!' : 'Hất hơi thấp!'
  return { ok: true, quality, launchVy, label }
}

// Đánh giá cú vung gậy nhịp 2 dựa trên độ cao y của thanh khăng con.
export function evaluateSwing(stickY, tapQuality = 0.8, wind = 0) {
  const dist = Math.abs(stickY - SWEET_Y_CENTER)
  const halfSweet = (SWEET_Y_MAX - SWEET_Y_MIN) / 2 // 40px

  if (dist > halfSweet + 55) {
    return {
      hit: false,
      quality: 0,
      label: stickY < SWEET_Y_CENTER ? 'Vung quá sớm!' : 'Vung quá muộn!',
      vx: 0,
      vy: 0,
    }
  }

  let timingQuality
  let label
  if (dist <= 12) {
    timingQuality = 1
    label = 'Tuyệt đỉnh!'
  } else if (dist <= halfSweet) {
    timingQuality = 0.75 + 0.25 * (1 - (dist - 12) / (halfSweet - 12))
    label = 'Đánh chuẩn!'
  } else {
    timingQuality = 0.35 + 0.35 * (1 - (dist - halfSweet) / 55)
    label = 'Hơi lệch!'
  }

  const combined = clamp(timingQuality * 0.75 + tapQuality * 0.25, 0.25, 1)
  // Vận tốc bay ngang & lên trên (gió ảnh hưởng nhẹ lên vx)
  const vx = 250 + combined * 460 + wind * 24
  const vy = -(210 + combined * 260)

  return {
    hit: true,
    quality: Math.round(combined * 100) / 100,
    label,
    vx,
    vy,
  }
}

// Mô phỏng 1 lượt của máy trong chế độ 1v1
export function simulateBotTurn(difficulty = 'normal', wind = 0, rng = Math.random) {
  const ranges = {
    easy: [16, 44],
    normal: [28, 62],
    hard: [44, 78],
  }
  const [lo, hi] = ranges[difficulty] || ranges.normal
  const base = lo + rng() * (hi - lo)
  const windBonus = wind * 1.4
  const distance = Math.max(0, Math.round((base + windBonus) * 10) / 10)
  return {
    distance,
    label: distance >= 62 ? 'Máy đánh quá xa!' : distance >= 35 ? 'Máy đánh khá tốt' : 'Máy đánh nhẹ',
  }
}

// Tính khoảng cách mét từ tọa độ x dừng lại
export function computeDistanceMeters(x) {
  const px = Math.max(0, x - HOLE_X)
  return Math.round((px / PIXELS_PER_METER) * 10) / 10
}

// Cập nhật vật lý cho thanh khăng con khi đang bay (dt tính theo giây)
export function stepStickPhysics(stick, wind, dt) {
  const gravity = 860
  let { x, y, vx, vy, angle, vAngle, bounces } = stick

  vx += wind * 18 * dt
  vy += gravity * dt
  x += vx * dt
  y += vy * dt
  angle += vAngle * dt

  let landed = false
  if (y >= GROUND_Y - 5) {
    y = GROUND_Y - 5
    if (Math.abs(vy) > 90 && bounces < 2) {
      vy = -vy * 0.42
      vx = vx * 0.68
      vAngle = vAngle * 0.6
      bounces += 1
    } else {
      vy = 0
      vx = vx * Math.max(0, 1 - 6.5 * dt)
      vAngle = 0
      angle = 0
      if (Math.abs(vx) < 12) {
        vx = 0
        landed = true
      }
    }
  }

  return {
    stick: { x, y, vx, vy, angle, vAngle, bounces },
    landed,
  }
}

// Hoàn tất 1 lượt và tính điểm (kể cả lượt máy nếu mode === 'bot')
export function finishTurn(state, distance, label, quality, rng = Math.random) {
  const rounded = Math.max(0, Math.round(distance * 10) / 10)
  const playerScores = [...state.playerScores, rounded]
  const playerTotal = Math.round(playerScores.reduce((a, b) => a + b, 0) * 10) / 10
  const bestTurn = Math.max(state.bestTurn, rounded)

  let botScores = state.botScores
  let botTotal = state.botTotal
  let botTurn = null

  if (state.mode === 'bot') {
    botTurn = simulateBotTurn(state.difficulty, state.wind, rng)
    botScores = [...state.botScores, botTurn.distance]
    botTotal = Math.round(botScores.reduce((a, b) => a + b, 0) * 10) / 10
  }

  const isLast = state.turn >= state.totalTurns
  const phase = isLast ? 'over' : 'turn_result'

  let message = `${label} Bay được ${rounded.toFixed(1)}m.`
  if (botTurn) {
    message += ` Máy đánh được ${botTurn.distance.toFixed(1)}m.`
  }
  if (isLast) {
    if (state.mode === 'bot') {
      if (playerTotal > botTotal) message = `Bạn thắng! Tổng ${playerTotal.toFixed(1)}m so với máy ${botTotal.toFixed(1)}m.`
      else if (playerTotal < botTotal) message = `Máy thắng! Tổng ${botTotal.toFixed(1)}m so với bạn ${playerTotal.toFixed(1)}m.`
      else message = `Hòa nhau! Cùng đạt ${playerTotal.toFixed(1)}m.`
    } else {
      message = `Hoàn thành 5 lượt! Tổng khoảng cách: ${playerTotal.toFixed(1)}m (xa nhất ${bestTurn.toFixed(1)}m).`
    }
  }

  return {
    ...state,
    phase,
    playerScores,
    botScores,
    playerTotal,
    botTotal,
    bestTurn,
    lastHit: {
      distance: rounded,
      label,
      quality,
      botDistance: botTurn ? botTurn.distance : null,
    },
    message,
  }
}

// Chuyển sang lượt tiếp theo
export function nextTurn(state, rng = Math.random) {
  if (state.turn >= state.totalTurns) return state
  return {
    ...state,
    turn: state.turn + 1,
    phase: 'tap_power',
    wind: randomWind(rng),
    powerMeter: 0.1,
    powerDir: 1,
    tapQuality: 0,
    stick: {
      x: HOLE_X,
      y: GROUND_Y - 6,
      vx: 0,
      vy: 0,
      angle: -0.18,
      vAngle: 0,
      bounces: 0,
    },
    cameraX: 0,
    lastHit: null,
    message: 'Nhịp 1: Canh thanh lực vào vùng xanh để hất khăng lên!',
  }
}
