export const MODES = [
  ['classic', 'Cổ điển', 'Nhịp tăng dần · 3 tim'],
  ['turbo', 'Siêu tốc', 'Quay cực nhanh · 1 tim'],
]

export const MAX_JUMPERS = 4
export const JUMPS_PER_FRIEND = 10

export function getJumperCount(totalJumps) {
  return Math.min(MAX_JUMPERS, 1 + Math.floor(Math.max(0, totalJumps) / JUMPS_PER_FRIEND))
}

// Tốc độ quay dây (radian/giây) có biến thiên theo nhịp để tạo cảm giác bất ngờ.
export function getRopeSpeed(totalJumps, mode = 'classic') {
  const base = mode === 'turbo' ? 4.6 : 3.2
  const ramp = Math.min(2.6, totalJumps * (mode === 'turbo' ? 0.065 : 0.045))
  // Cứ sau mỗi 7 nhịp có đoạn nhanh/chậm nhẹ tạo kịch tính
  const cycle = totalJumps % 12
  let twist = 0
  if (totalJumps >= 6 && (cycle === 8 || cycle === 9)) twist = 0.75
  else if (totalJumps >= 10 && cycle === 11) twist = -0.45
  return Number((base + ramp + twist).toFixed(2))
}

// Đánh giá độ chuẩn của cú nhảy khi dây đi qua điểm thấp nhất (phase gần PI/2).
// jumpProgress: 0..1 (0.5 là đỉnh cao nhất của cú nhảy).
export function evaluateJumpClearance(jumpProgress) {
  if (jumpProgress <= 0 || jumpProgress >= 1) {
    return { cleared: false, grade: 'miss' }
  }
  const distFromPeak = Math.abs(jumpProgress - 0.5)
  if (distFromPeak <= 0.16) return { cleared: true, grade: 'perfect' }
  if (distFromPeak <= 0.36) return { cleared: true, grade: 'good' }
  return { cleared: false, grade: 'miss' }
}

export function calculateJumpPoints({ grade, combo, jumpers, mode = 'classic' }) {
  if (grade === 'miss') return 0
  const base = grade === 'perfect' ? 30 : 15
  const comboMult = 1 + Math.min(combo, 20) * 0.1
  const teamBonus = (jumpers - 1) * 10
  const modeMult = mode === 'turbo' ? 1.5 : 1
  return Math.round((base * comboMult + teamBonus) * modeMult)
}

export function createInitialState(mode = 'classic') {
  return {
    mode,
    score: 0,
    jumps: 0,
    combo: 0,
    maxCombo: 0,
    jumpers: 1,
    lives: mode === 'turbo' ? 1 : 3,
    status: 'playing', // 'playing' | 'over'
    feedback: 'Bấm Space hoặc chạm màn hình khi dây quét xuống!',
    lastGrade: null,
  }
}
