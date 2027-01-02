export const TUBE_CAPACITY = 4

export const COLORS = [
  { id: 0, name: 'Đỏ', hex: '#ef4444', light: '#fca5a5', dark: '#b91c1c', symbol: '●' },
  { id: 1, name: 'Xanh dương', hex: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8', symbol: '▲' },
  { id: 2, name: 'Vàng', hex: '#facc15', light: '#fef08a', dark: '#ca8a04', symbol: '★' },
  { id: 3, name: 'Xanh lá', hex: '#22c55e', light: '#86efac', dark: '#15803d', symbol: '◆' },
  { id: 4, name: 'Tím', hex: '#a855f7', light: '#d8b4fe', dark: '#7e22ce', symbol: '■' },
  { id: 5, name: 'Cam', hex: '#f97316', light: '#fdba74', dark: '#c2410c', symbol: '✚' },
  { id: 6, name: 'Ngọc', hex: '#06b6d4', light: '#67e8f9', dark: '#0e7490', symbol: '▼' },
  { id: 7, name: 'Hồng', hex: '#ec4899', light: '#f9a8d4', dark: '#be185d', symbol: '♥' },
  { id: 8, name: 'Chanh', hex: '#84cc16', light: '#bef264', dark: '#4d7c0f', symbol: '✦' },
]

export const DIFFICULTIES = [
  { id: 'de', name: 'Dễ', note: '4 màu', colors: 4, empty: 2 },
  { id: 'vua', name: 'Vừa', note: '7 màu', colors: 7, empty: 2 },
  { id: 'kho', name: 'Khó', note: '9 màu', colors: 9, empty: 2 },
]

export const LEVELS_PER_DIFFICULTY = 24

export function getDifficulty(id) {
  return DIFFICULTIES.find(d => d.id === id) || DIFFICULTIES[0]
}

// Deterministic PRNG (Mulberry32)
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hashSeed(levelNum, difficultyId, salt = 0) {
  let h = 2166136261 >>> 0
  const str = `${difficultyId}:${levelNum}:${salt}`
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h
}

export function cloneTubes(tubes) {
  return tubes.map(t => t.slice())
}

export function isTubeComplete(tube) {
  if (tube.length !== TUBE_CAPACITY) return false
  const first = tube[0]
  for (let i = 1; i < TUBE_CAPACITY; i++) {
    if (tube[i] !== first) return false
  }
  return true
}

export function isUniform(tube) {
  if (tube.length === 0) return true
  const first = tube[0]
  for (let i = 1; i < tube.length; i++) {
    if (tube[i] !== first) return false
  }
  return true
}

export function isSolved(tubes) {
  let hasLiquid = false
  for (let i = 0; i < tubes.length; i++) {
    const t = tubes[i]
    if (t.length === 0) continue
    hasLiquid = true
    if (!isTubeComplete(t)) return false
  }
  return hasLiquid
}

export function canPour(tubes, from, to) {
  if (from === to) return false
  if (from < 0 || from >= tubes.length || to < 0 || to >= tubes.length) return false
  const source = tubes[from]
  const target = tubes[to]
  if (source.length === 0) return false
  if (target.length >= TUBE_CAPACITY) return false
  if (target.length === 0) return true
  return source[source.length - 1] === target[target.length - 1]
}

export function topRunLength(tube) {
  if (tube.length === 0) return 0
  const top = tube[tube.length - 1]
  let count = 1
  for (let i = tube.length - 2; i >= 0; i--) {
    if (tube[i] === top) count++
    else break
  }
  return count
}

export function applyPour(tubes, from, to) {
  if (!canPour(tubes, from, to)) return null
  const source = tubes[from]
  const target = tubes[to]
  const color = source[source.length - 1]
  const run = topRunLength(source)
  const space = TUBE_CAPACITY - target.length
  const amount = Math.min(run, space)
  const next = tubes.map((t, i) => {
    if (i === from) return t.slice(0, t.length - amount)
    if (i === to) {
      const filled = t.slice()
      for (let k = 0; k < amount; k++) filled.push(color)
      return filled
    }
    return t
  })
  return { tubes: next, color, amount }
}

export function hasValidMove(tubes) {
  for (let i = 0; i < tubes.length; i++) {
    if (tubes[i].length === 0) continue
    for (let j = 0; j < tubes.length; j++) {
      if (canPour(tubes, i, j)) return true
    }
  }
  return false
}

// Fast heuristic DFS solver to verify every generated level is 100% solvable.
function canonicalKey(tubes) {
  return tubes.map(t => t.join(',')).sort().join('|')
}

export function findSolution(startTubes, maxNodes = 6000) {
  if (isSolved(startTubes)) return []
  const visited = new Set([canonicalKey(startTubes)])
  let nodes = 0
  const path = []

  function dfs(tubes) {
    if (nodes++ >= maxNodes) return false
    if (isSolved(tubes)) return true

    const moves = []
    let usedEmptyTarget = false

    for (let i = 0; i < tubes.length; i++) {
      const src = tubes[i]
      if (src.length === 0 || isTubeComplete(src)) continue
      const srcUniform = isUniform(src)
      const run = topRunLength(src)
      const top = src[src.length - 1]

      for (let j = 0; j < tubes.length; j++) {
        if (i === j) continue
        const dst = tubes[j]
        if (dst.length >= TUBE_CAPACITY) continue

        if (dst.length === 0) {
          // Never pour a uniform tube into an empty tube (no-op symmetry)
          if (srcUniform) continue
          if (usedEmptyTarget) continue
          usedEmptyTarget = true
          moves.push({ i, j, score: 1 })
          continue
        }

        if (dst[dst.length - 1] !== top) continue
        const space = TUBE_CAPACITY - dst.length
        const amount = Math.min(run, space)
        // Avoid pointless partial pour if it doesn't complete dst and doesn't clear src's run
        const dstUniform = isUniform(dst)
        let score = 10
        if (dstUniform && dst.length + amount === TUBE_CAPACITY) score = 100
        else if (dstUniform) score = 50 + amount * 5
        else if (amount === run) score = 30 + amount * 4
        else score = 5
        moves.push({ i, j, score })
      }
    }

    moves.sort((a, b) => b.score - a.score)

    for (const m of moves) {
      const res = applyPour(tubes, m.i, m.j)
      if (!res) continue
      const key = canonicalKey(res.tubes)
      if (visited.has(key)) continue
      visited.add(key)
      path.push([m.i, m.j])
      if (dfs(res.tubes)) return true
      path.pop()
    }
    return false
  }

  return dfs(startTubes) ? path : null
}

function buildMixedTubes(colorCount, emptyCount, rng, mixFactor) {
  // Start from solved color blocks and shuffle thoroughly, then verify no tube is pre-solved
  const pool = []
  for (let c = 0; c < colorCount; c++) {
    for (let k = 0; k < TUBE_CAPACITY; k++) pool.push(c)
  }

  if (mixFactor < 1) {
    // Gentle mixing for early levels: keep some pairs together before shuffling
    const pairs = []
    for (let c = 0; c < colorCount; c++) {
      pairs.push([c, c], [c, c])
    }
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      const tmp = pairs[i]
      pairs[i] = pairs[j]
      pairs[j] = tmp
    }
    const flat = pairs.flat()
    // Perform extra random single-unit swaps proportional to mixFactor
    const swaps = Math.floor(flat.length * mixFactor * 2)
    for (let s = 0; s < swaps; s++) {
      const a = Math.floor(rng() * flat.length)
      const b = Math.floor(rng() * flat.length)
      const tmp = flat[a]
      flat[a] = flat[b]
      flat[b] = tmp
    }
    const tubes = []
    for (let t = 0; t < colorCount; t++) {
      tubes.push(flat.slice(t * TUBE_CAPACITY, (t + 1) * TUBE_CAPACITY))
    }
    for (let e = 0; e < emptyCount; e++) tubes.push([])
    return tubes
  }

  // Full Fisher-Yates shuffle for standard & harder levels
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = pool[i]
    pool[i] = pool[j]
    pool[j] = tmp
  }
  const tubes = []
  for (let t = 0; t < colorCount; t++) {
    tubes.push(pool.slice(t * TUBE_CAPACITY, (t + 1) * TUBE_CAPACITY))
  }
  for (let e = 0; e < emptyCount; e++) tubes.push([])
  return tubes
}

function hasPreSolvedTube(tubes) {
  return tubes.some(t => isTubeComplete(t))
}

export function generateLevel(levelNum = 1, difficulty = 'de') {
  const num = Math.max(1, Math.floor(Number(levelNum) || 1))
  const cfg = getDifficulty(difficulty)
  const colorCount = cfg.colors
  const emptyCount = cfg.empty
  // Early easy levels get gentler pair mixing; higher levels get full mixing
  const mixFactor = cfg.id === 'de' && num <= 3 ? 0.35 + (num - 1) * 0.25 : 1

  for (let attempt = 0; attempt < 60; attempt++) {
    const rng = mulberry32(hashSeed(num, cfg.id, attempt))
    const tubes = buildMixedTubes(colorCount, emptyCount, rng, mixFactor)
    if (hasPreSolvedTube(tubes)) continue
    if (findSolution(tubes, 6000) !== null) {
      return {
        levelNum: num,
        difficulty: cfg.id,
        colors: colorCount,
        tubes,
      }
    }
  }

  // Guaranteed fallback via deterministic cyclic shift (always solvable with 2 empty tubes)
  const tubes = []
  for (let t = 0; t < colorCount; t++) {
    const tube = []
    for (let k = 0; k < TUBE_CAPACITY; k++) {
      tube.push((t + k) % colorCount)
    }
    tubes.push(tube)
  }
  for (let e = 0; e < emptyCount; e++) tubes.push([])
  return {
    levelNum: num,
    difficulty: cfg.id,
    colors: colorCount,
    tubes,
  }
}

// Bàn chung mỗi ngày: 7 màu, chắc chắn giải được. rand do máy chủ đưa vào theo ngày.
export const DAILY_COLORS = 7
export const DAILY_MOST = 400 // Số bước tối đa nhận khi nộp bài.
export function dailyTubes(rand) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const tubes = buildMixedTubes(DAILY_COLORS, 2, rand, 1)
    if (!hasPreSolvedTube(tubes) && findSolution(tubes, 6000)) return tubes
  }
  return generateLevel(1 + Math.floor(rand() * LEVELS_PER_DIFFICULTY), 'vua').tubes
}

// Rót lại từng bước từ đầu. Trả về null nếu có bước sai luật.
export function replay(tubes, moves) {
  for (const [from, to] of moves) {
    const next = applyPour(tubes, from, to)
    if (!next) return null
    tubes = next.tubes
  }
  return tubes
}

// Ván bắt đầu từ một bàn cho sẵn, dùng cho bàn chung mỗi ngày.
export function gameFrom(tubes) {
  return { colors: DAILY_COLORS, tubes: cloneTubes(tubes), initialTubes: cloneTubes(tubes), history: [], moves: 0, extraTubeUsed: false, lastPour: null, won: isSolved(tubes) }
}

export function freshLevel(levelNum = 1, difficulty = 'de') {
  const level = generateLevel(levelNum, difficulty)
  return {
    levelNum: level.levelNum,
    difficulty: level.difficulty,
    colors: level.colors,
    tubes: cloneTubes(level.tubes),
    initialTubes: cloneTubes(level.tubes),
    history: [],
    moves: 0,
    extraTubeUsed: false,
    lastPour: null,
    won: false,
  }
}

export function pourTube(state, from, to) {
  if (state.won) return state
  const result = applyPour(state.tubes, from, to)
  if (!result) return state
  return {
    ...state,
    tubes: result.tubes,
    history: [...state.history, { from, to, amount: result.amount }],
    moves: state.moves + 1,
    lastPour: { from, to, color: result.color, amount: result.amount },
    won: isSolved(result.tubes),
  }
}

export function undoMove(state) {
  if (state.history.length === 0) return state
  const last = state.history[state.history.length - 1]
  const nextTubes = state.tubes.map((t, i) => {
    if (i === last.to) return t.slice(0, t.length - last.amount)
    if (i === last.from) {
      const moved = state.tubes[last.to].slice(state.tubes[last.to].length - last.amount)
      return t.concat(moved)
    }
    return t
  })
  return {
    ...state,
    tubes: nextTubes,
    history: state.history.slice(0, -1),
    moves: Math.max(0, state.moves - 1),
    lastPour: null,
    won: isSolved(nextTubes),
  }
}

export function addExtraTube(state) {
  if (state.extraTubeUsed || state.won) return state
  return {
    ...state,
    tubes: [...state.tubes, []],
    extraTubeUsed: true,
    lastPour: null,
  }
}

export function restartLevel(state) {
  return {
    ...state,
    tubes: cloneTubes(state.initialTubes),
    history: [],
    moves: 0,
    extraTubeUsed: false,
    lastPour: null,
    won: false,
  }
}

// Lời giải từ thế hiện tại: mỗi thế trên đường đi ứng với nước rót tiếp theo. Rỗng là không tìm thấy.
export function solutionSteps(startTubes) {
  const steps = new Map()
  let tubes = startTubes
  for (const [from, to] of findSolution(startTubes, 20000) || []) {
    steps.set(JSON.stringify(tubes), [from, to])
    tubes = applyPour(tubes, from, to).tubes
  }
  return steps
}
