export const MODES = {
  classic: { id: 'classic', name: 'Cổ điển', note: '10 câu thử thách', rounds: 10 },
  endless: { id: 'endless', name: 'Vô tận', note: 'Pha màu không giới hạn', rounds: Infinity },
}

export const PASS_THRESHOLD = 90

export const PIGMENTS = [
  { id: 'red', name: 'Đỏ', hex: '#e63946' },
  { id: 'yellow', name: 'Vàng', hex: '#facc15' },
  { id: 'blue', name: 'Xanh dương', hex: '#2563eb' },
  { id: 'white', name: 'Trắng', hex: '#f8fafc' },
  { id: 'black', name: 'Đen', hex: '#1e293b' },
]

// 8 đỉnh không gian màu họa sĩ (RYB -> RGB) để Vàng + Xanh dương ra Xanh lá tươi
const RYB_CORNERS = {
  c000: [255, 255, 255],
  c100: [230, 50, 56], // Đỏ
  c010: [252, 218, 42], // Vàng
  c001: [36, 98, 214], // Xanh dương
  c110: [248, 126, 32], // Cam
  c011: [34, 174, 88], // Xanh lá
  c101: [132, 54, 184], // Tím
  c111: [112, 74, 54], // Nâu
}

function lerp(a, b, t) {
  return a + (b - a) * t
}

function rybToRgb(r, y, b) {
  const out = [0, 0, 0]
  for (let i = 0; i < 3; i++) {
    const x00 = lerp(RYB_CORNERS.c000[i], RYB_CORNERS.c100[i], r)
    const x10 = lerp(RYB_CORNERS.c010[i], RYB_CORNERS.c110[i], r)
    const x01 = lerp(RYB_CORNERS.c001[i], RYB_CORNERS.c101[i], r)
    const x11 = lerp(RYB_CORNERS.c011[i], RYB_CORNERS.c111[i], r)
    const y0 = lerp(x00, x10, y)
    const y1 = lerp(x01, x11, y)
    out[i] = Math.round(lerp(y0, y1, b))
  }
  return out
}

export function mixDrops(drops = []) {
  if (!drops.length) return [240, 244, 248]
  const counts = { red: 0, yellow: 0, blue: 0, white: 0, black: 0 }
  for (const d of drops) {
    if (d in counts) counts[d] += 1
  }
  const total = counts.red + counts.yellow + counts.blue + counts.white + counts.black
  if (total === 0) return [240, 244, 248]

  const colorTotal = counts.red + counts.yellow + counts.blue
  let base = [245, 245, 245]
  if (colorTotal > 0) {
    const maxC = Math.max(counts.red, counts.yellow, counts.blue)
    base = rybToRgb(counts.red / maxC, counts.yellow / maxC, counts.blue / maxC)
  } else if (counts.black > 0 && counts.white === 0) {
    base = [28, 30, 38]
  }

  // Pha trắng (làm sáng pastel) và đen (làm trầm)
  const wRatio = counts.white / total
  const kRatio = counts.black / total
  const rgb = base.map((c) => {
    let v = c
    if (wRatio > 0) v = lerp(v, 252, wRatio * 0.85)
    if (kRatio > 0) v = lerp(v, 22, kRatio * 0.88)
    return Math.max(0, Math.min(255, Math.round(v)))
  })
  return rgb
}

export function rgbToHex([r, g, b]) {
  return (
    '#' +
    [r, g, b]
      .map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0'))
      .join('')
  )
}

export function colorSimilarity(a, b) {
  const rMean = (a[0] + b[0]) / 2
  const dr = a[0] - b[0]
  const dg = a[1] - b[1]
  const db = a[2] - b[2]
  const dist = Math.sqrt((2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db)
  const maxDist = 764.83
  const pct = Math.max(0, Math.min(100, (1 - dist / maxDist) * 100))
  return Math.round(pct * 10) / 10
}

export function roundScore(matchPct, dropCount = 1) {
  if (matchPct < PASS_THRESHOLD) return 0
  const accuracy = Math.round(60 + (matchPct - PASS_THRESHOLD) * 14)
  const efficiency = dropCount <= 6 ? 20 : dropCount <= 10 ? 10 : 0
  return accuracy + efficiency
}

function nextRand(seed) {
  const s = (Math.imul(seed | 0, 1664525) + 1013904223) >>> 0
  return [s, s / 4294967296]
}

export function createTarget(seed = 1, round = 1) {
  let s = (Number(seed) || 1) >>> 0
  const pick = (arr) => {
    const [ns, r] = nextRand(s)
    s = ns
    return arr[Math.floor(r * arr.length)]
  }
  const primaries = ['red', 'yellow', 'blue']
  const extras = ['red', 'yellow', 'blue', 'white', 'black']
  const dropCount = Math.min(5, 2 + Math.floor((round - 1) / 2))
  const recipe = [pick(primaries)]
  for (let i = 1; i < dropCount; i++) {
    recipe.push(pick(round <= 2 ? primaries : extras))
  }
  return {
    seed: s,
    recipe,
    rgb: mixDrops(recipe),
  }
}

export function createSession(mode = 'classic', seed = 1) {
  const cfg = MODES[mode] || MODES.classic
  const target = createTarget(seed, 1)
  return {
    mode: cfg.id,
    totalRounds: cfg.rounds,
    round: 1,
    score: 0,
    solved: 0,
    seed: target.seed,
    targetRgb: target.rgb,
    targetRecipe: target.recipe,
    status: 'playing',
  }
}

export function advanceRound(state, matchPct, dropCount) {
  if (state.status !== 'playing' || matchPct < PASS_THRESHOLD) return { state, gain: 0 }
  const gain = roundScore(matchPct, dropCount)
  const solved = state.solved + 1
  const score = state.score + gain
  if (state.mode === 'classic' && solved >= state.totalRounds) {
    return {
      gain,
      state: { ...state, solved, score, status: 'won' },
    }
  }
  const nextRound = state.round + 1
  const target = createTarget(state.seed + 29, nextRound)
  return {
    gain,
    state: {
      ...state,
      round: nextRound,
      solved,
      score,
      seed: target.seed,
      targetRgb: target.rgb,
      targetRecipe: target.recipe,
    },
  }
}
