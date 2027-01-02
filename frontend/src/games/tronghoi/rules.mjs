// Luật thuần cho game nhịp điệu Trống Hội Làng — không đụng React hay DOM.

export const LANES = [
  { id: 0, key: 'mat', name: 'Mặt trống', hint: 'F / ←', color: '#dc2626', accent: '#fca5a5' },
  { id: 1, key: 'vien', name: 'Viền trống', hint: 'J / →', color: '#2563eb', accent: '#93c5fd' },
  { id: 2, key: 'doi', name: 'Dùi đôi', hint: 'Space / ↓', color: '#d97706', accent: '#fde68a' },
]

export const SONGS = [
  {
    id: 'hoi-lang',
    name: 'Hội Làng',
    level: 'Dễ',
    bpm: 96,
    speed: 310, // px/giây
    duration: 38, // giây
    note: 'Nhịp rước cờ khoan thai',
  },
  {
    id: 'mua-lan',
    name: 'Múa Lân',
    level: 'Thường',
    bpm: 118,
    speed: 390,
    duration: 42,
    note: 'Nhịp trống lân rộn ràng',
  },
  {
    id: 'trong-tran',
    name: 'Trống Trận',
    level: 'Khó',
    bpm: 138,
    speed: 470,
    duration: 45,
    note: 'Nhịp thúc quân dồn dập',
  },
]

// Cửa sổ chấm điểm (ms)
export const WINDOWS = {
  perfect: 75,
  good: 150,
  miss: 210,
}

export const POINTS = {
  perfect: 100,
  good: 60,
  miss: 0,
}

// Mẫu nhịp dân gian cho từng bài (mỗi phần tử: [offsetBeat, lane])
const PATTERNS = {
  'hoi-lang': [
    // Khai hội: Tùng - cắc - tùng - cắc
    [0, 0], [1, 1], [2, 0], [3, 1],
    [4, 0], [5, 0], [6, 2],
    [8, 0], [9, 1], [10, 0], [11, 1],
    [12, 1], [13, 0], [14, 2],
  ],
  'mua-lan': [
    // Trống lân: Tùng cắc tùng tùng cắc - dùi đôi
    [0, 0], [0.5, 1], [1, 0], [1.5, 0], [2, 1], [3, 2],
    [4, 0], [4.5, 1], [5, 1], [5.5, 0], [6, 2], [7, 0],
    [8, 1], [8.5, 0], [9, 1], [9.5, 0], [10, 2], [11, 1],
    [12, 0], [12.5, 0], [13, 1], [14, 2], [15, 2],
  ],
  'trong-tran': [
    // Trống trận: Dồn dập 16 phách
    [0, 0], [0.5, 0], [1, 1], [1.5, 0], [2, 2], [2.5, 1], [3, 0], [3.5, 1],
    [4, 0], [4.5, 1], [5, 0], [5.5, 0], [6, 2], [6.5, 2], [7, 1],
    [8, 0], [8.5, 1], [9, 0], [9.5, 1], [10, 0], [10.5, 2], [11, 1], [11.5, 0],
    [12, 2], [12.5, 0], [13, 1], [13.5, 0], [14, 2], [14.5, 2], [15, 2],
  ],
}

export function getSong(songId) {
  return SONGS.find(s => s.id === songId) || SONGS[0]
}

/**
 * Sinh danh sách nốt nhạc cố định (deterministic) cho một bài.
 * Mỗi nốt: { id, time (ms), lane (0|1|2), judged: null | 'perfect' | 'good' | 'miss' }
 */
export function generateChart(songId) {
  const song = getSong(songId)
  const beatMs = 60000 / song.bpm
  const pattern = PATTERNS[song.id] || PATTERNS['hoi-lang']
  const phraseBeats = 16
  const leadInMs = 1800 // 1.8s chuẩn bị để nốt đầu tiên chạy vào vòng đánh
  const endMs = song.duration * 1000 - 1200

  const notes = []
  let phrase = 0
  let id = 1

  while (true) {
    const baseMs = leadInMs + phrase * phraseBeats * beatMs
    if (baseMs > endMs) break
    for (const [beatOffset, baseLane] of pattern) {
      const time = Math.round(baseMs + beatOffset * beatMs)
      if (time > endMs) continue
      // Biến tấu nhẹ ở các điệp khúc chẵn/lẻ nhưng vẫn giữ tính xác định
      let lane = baseLane
      if (phrase % 2 === 1 && beatOffset % 4 === 3 && baseLane !== 2) {
        lane = baseLane === 0 ? 1 : 0
      }
      notes.push({ id: id++, time, lane, judged: null })
    }
    phrase++
  }

  return notes.sort((a, b) => a.time - b.time)
}

/**
 * Chấm độ lệch thời gian (ms) khi gõ trống.
 * Trả về 'perfect' | 'good' | 'miss' | null (quá xa, bỏ qua không tính).
 */
export function judgeDelta(absDeltaMs) {
  if (absDeltaMs <= WINDOWS.perfect) return 'perfect'
  if (absDeltaMs <= WINDOWS.good) return 'good'
  if (absDeltaMs <= WINDOWS.miss) return 'miss'
  return null
}

/**
 * Tìm nốt gần nhất chưa chấm trên làn `lane` tại thời điểm `nowMs`.
 */
export function findHitNote(notes, lane, nowMs) {
  let best = null
  let bestDelta = Infinity
  for (const n of notes) {
    if (n.judged || n.lane !== lane) continue
    const delta = Math.abs(n.time - nowMs)
    if (delta <= WINDOWS.miss && delta < bestDelta) {
      best = n
      bestDelta = delta
    }
  }
  if (!best) return null
  return { note: best, judgement: judgeDelta(bestDelta), delta: bestDelta }
}

/**
 * Đánh dấu các nốt đã trôi qua quá cửa sổ miss.
 * Trả về số nốt mới bị miss.
 */
export function sweepMissedNotes(notes, nowMs) {
  let missed = 0
  for (const n of notes) {
    if (!n.judged && nowMs - n.time > WINDOWS.good) {
      n.judged = 'miss'
      missed++
    }
  }
  return missed
}

/**
 * Tính điểm cộng thêm theo đánh giá và combo hiện tại.
 */
export function scoreForHit(judgement, combo) {
  const base = POINTS[judgement] || 0
  if (base === 0) return 0
  const mult = 1 + Math.min(2, Math.floor(combo / 10) * 0.25)
  return Math.round(base * mult)
}

/**
 * Tính độ chính xác (%) từ số lần perfect, good, miss.
 */
export function calcAccuracy(perfect, good, miss) {
  const total = perfect + good + miss
  if (total === 0) return 100
  return Math.round(((perfect + good * 0.6) / total) * 100)
}

/**
 * Xếp hạng sau khi hoàn thành bài.
 */
export function calcRank(accuracy) {
  if (accuracy >= 95) return { grade: 'S', title: 'Nghệ nhân trống hội' }
  if (accuracy >= 85) return { grade: 'A', title: 'Tay trống cừ khôi' }
  if (accuracy >= 70) return { grade: 'B', title: 'Nhịp phách vững vàng' }
  if (accuracy >= 50) return { grade: 'C', title: 'Cần luyện thêm nhịp' }
  return { grade: 'D', title: 'Thử lại nhé!' }
}

export function createInitialStats() {
  return {
    score: 0,
    combo: 0,
    maxCombo: 0,
    perfect: 0,
    good: 0,
    miss: 0,
  }
}

export function applyJudgement(stats, judgement) {
  const next = { ...stats }
  if (judgement === 'perfect' || judgement === 'good') {
    next.combo += 1
    if (next.combo > next.maxCombo) next.maxCombo = next.combo
    next.score += scoreForHit(judgement, next.combo)
    next[judgement] += 1
  } else if (judgement === 'miss') {
    next.combo = 0
    next.miss += 1
  }
  return next
}
