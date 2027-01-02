export const DIRS = {
  U: { dr: -1, dc: 0 },
  R: { dr: 0, dc: 1 },
  D: { dr: 1, dc: 0 },
  L: { dr: 0, dc: -1 },
}

export const REFLECT = {
  '/': { R: 'U', U: 'R', L: 'D', D: 'L' },
  '\\': { R: 'D', D: 'R', L: 'U', U: 'L' },
}

export const DIFFICULTIES = {
  easy: { id: 'easy', name: 'Dễ', note: 'Màn 1–5 · Bàn 6×6' },
  normal: { id: 'normal', name: 'Thường', note: 'Màn 6–10 · Bàn 6×6' },
  hard: { id: 'hard', name: 'Khó', note: 'Màn 11–15 · Bàn 7×7' },
}

// 15 màn thiết kế sẵn từ Dễ đến Khó (đều được kiểm chứng giải được trong rules.test.mjs)
export const LEVELS = [
  // --- DỄ (6x6) ---
  {
    id: 1, name: 'Màn 1', difficulty: 'easy', size: 6,
    source: { r: 1, c: 0, dir: 'R' }, target: { r: 4, c: 4 },
    walls: [[1, 5], [3, 2]],
    mirrors: [{ r: 1, c: 4, type: '/' }],
    solution: ['\\'],
  },
  {
    id: 2, name: 'Màn 2', difficulty: 'easy', size: 6,
    source: { r: 0, c: 1, dir: 'D' }, target: { r: 4, c: 5 },
    walls: [[2, 3], [5, 1]],
    mirrors: [{ r: 4, c: 1, type: '/' }],
    solution: ['\\'],
  },
  {
    id: 3, name: 'Màn 3', difficulty: 'easy', size: 6,
    source: { r: 0, c: 0, dir: 'R' }, target: { r: 5, c: 0 },
    walls: [[2, 2], [2, 3]],
    mirrors: [
      { r: 0, c: 4, type: '/' },
      { r: 5, c: 4, type: '\\' },
    ],
    solution: ['\\', '/'],
  },
  {
    id: 4, name: 'Màn 4', difficulty: 'easy', size: 6,
    source: { r: 5, c: 1, dir: 'U' }, target: { r: 1, c: 5 },
    walls: [[3, 3], [4, 3]],
    mirrors: [
      { r: 1, c: 1, type: '\\' },
    ],
    solution: ['/'],
  },
  {
    id: 5, name: 'Màn 5', difficulty: 'easy', size: 6,
    source: { r: 2, c: 0, dir: 'R' }, target: { r: 5, c: 5 },
    walls: [[2, 4], [4, 2]],
    mirrors: [
      { r: 2, c: 3, type: '/' },
      { r: 0, c: 3, type: '\\' },
      { r: 0, c: 5, type: '/' },
    ],
    solution: ['/', '/', '\\'],
  },

  // --- THƯỜNG (6x6) ---
  {
    id: 6, name: 'Màn 6', difficulty: 'normal', size: 6,
    source: { r: 0, c: 0, dir: 'D' }, target: { r: 0, c: 5 },
    walls: [[0, 2], [1, 2], [2, 2], [4, 3]],
    mirrors: [
      { r: 4, c: 0, type: '/' },
      { r: 4, c: 2, type: '\\' },
      { r: 3, c: 2, type: '\\' },
      { r: 3, c: 5, type: '\\' },
    ],
    solution: ['\\', '/', '/', '/'],
  },
  {
    id: 7, name: 'Màn 7', difficulty: 'normal', size: 6,
    source: { r: 5, c: 0, dir: 'R' }, target: { r: 0, c: 0 },
    walls: [[3, 1], [3, 2], [3, 3], [1, 4]],
    mirrors: [
      { r: 5, c: 4, type: '\\' },
      { r: 2, c: 4, type: '/' },
      { r: 2, c: 1, type: '\\' },
      { r: 0, c: 1, type: '/' },
    ],
    solution: ['/', '\\', '\\', '\\'],
  },
  {
    id: 8, name: 'Màn 8', difficulty: 'normal', size: 6,
    source: { r: 1, c: 5, dir: 'L' }, target: { r: 5, c: 5 },
    walls: [[3, 2], [3, 3], [3, 4], [1, 0]],
    mirrors: [
      { r: 1, c: 1, type: '\\' },
      { r: 4, c: 1, type: '/' },
      { r: 4, c: 4, type: '/' },
      { r: 5, c: 4, type: '/' },
    ],
    solution: ['/', '\\', '\\', '\\'],
  },
  {
    id: 9, name: 'Màn 9', difficulty: 'normal', size: 6,
    source: { r: 0, c: 2, dir: 'D' }, target: { r: 5, c: 2 },
    walls: [[2, 2], [3, 2], [4, 2]],
    mirrors: [
      { r: 1, c: 2, type: '/' },
      { r: 1, c: 5, type: '/' },
      { r: 5, c: 5, type: '\\' },
    ],
    solution: ['\\', '\\', '/'],
  },
  {
    id: 10, name: 'Màn 10', difficulty: 'normal', size: 6,
    source: { r: 4, c: 0, dir: 'R' }, target: { r: 2, c: 2 },
    walls: [[2, 1], [3, 2], [1, 3]],
    mirrors: [
      { r: 4, c: 5, type: '\\' },
      { r: 0, c: 5, type: '/' },
      { r: 0, c: 2, type: '\\' },
    ],
    solution: ['/', '\\', '/'],
  },

  // --- KHÓ (7x7) ---
  {
    id: 11, name: 'Màn 11', difficulty: 'hard', size: 7,
    source: { r: 0, c: 0, dir: 'R' }, target: { r: 6, c: 6 },
    walls: [[0, 4], [2, 2], [2, 3], [4, 4], [4, 5]],
    mirrors: [
      { r: 0, c: 3, type: '/' },
      { r: 1, c: 3, type: '/' },
      { r: 1, c: 6, type: '/' },
      { r: 3, c: 6, type: '\\' },
      { r: 3, c: 1, type: '\\' },
      { r: 6, c: 1, type: '/' },
    ],
    solution: ['\\', '\\', '\\', '/', '/', '\\'],
  },
  {
    id: 12, name: 'Màn 12', difficulty: 'hard', size: 7,
    source: { r: 6, c: 0, dir: 'U' }, target: { r: 0, c: 6 },
    walls: [[3, 0], [3, 1], [3, 2], [2, 4], [4, 4]],
    mirrors: [
      { r: 4, c: 0, type: '\\' },
      { r: 4, c: 3, type: '\\' },
      { r: 1, c: 3, type: '\\' },
      { r: 1, c: 5, type: '/' },
      { r: 0, c: 5, type: '\\' },
    ],
    solution: ['/', '/', '/', '/', '/'],
  },
  {
    id: 13, name: 'Màn 13', difficulty: 'hard', size: 7,
    source: { r: 3, c: 0, dir: 'R' }, target: { r: 3, c: 6 },
    walls: [[3, 3], [2, 3], [4, 3], [1, 5], [5, 1]],
    mirrors: [
      { r: 3, c: 2, type: '\\' },
      { r: 0, c: 2, type: '\\' },
      { r: 0, c: 6, type: '/' },
    ],
    solution: ['/', '/', '\\'],
  },
  {
    id: 14, name: 'Màn 14', difficulty: 'hard', size: 7,
    source: { r: 0, c: 6, dir: 'L' }, target: { r: 6, c: 0 },
    walls: [[1, 2], [2, 2], [3, 2], [4, 4], [5, 4]],
    mirrors: [
      { r: 0, c: 1, type: '\\' },
      { r: 5, c: 1, type: '/' },
      { r: 5, c: 3, type: '\\' },
      { r: 2, c: 3, type: '\\' },
      { r: 2, c: 5, type: '/' },
      { r: 6, c: 5, type: '\\' },
    ],
    solution: ['/', '\\', '/', '/', '\\', '/'],
  },
  {
    id: 15, name: 'Màn 15', difficulty: 'hard', size: 7,
    source: { r: 6, c: 3, dir: 'U' }, target: { r: 3, c: 3 },
    walls: [[4, 3], [3, 2], [3, 4], [1, 1], [5, 5]],
    mirrors: [
      { r: 5, c: 3, type: '/' },
      { r: 5, c: 0, type: '/' },
      { r: 0, c: 0, type: '\\' },
      { r: 0, c: 6, type: '/' },
      { r: 3, c: 6, type: '\\' },
      { r: 3, c: 5, type: '/' },
      { r: 1, c: 5, type: '\\' },
      { r: 1, c: 3, type: '\\' },
    ],
    solution: ['\\', '\\', '/', '\\', '/', '\\', '\\', '/'],
  },
]

export function traceLaser(level, mirrors) {
  const { size, source, target, walls } = level
  const wallSet = new Set(walls.map(([r, c]) => `${r},${c}`))
  const mirrorMap = new Map(mirrors.map(m => [`${m.r},${m.c}`, m.type]))

  const path = [{ r: source.r, c: source.c }]
  let r = source.r
  let c = source.c
  let dir = source.dir
  const visited = new Set()

  for (let step = 0; step < size * size * 4 + 4; step++) {
    const { dr, dc } = DIRS[dir]
    r += dr
    c += dc

    if (r < 0 || r >= size || c < 0 || c >= size) {
      // Extend half a cell to board edge for nice visual
      path.push({ r: r - dr * 0.5, c: c - dc * 0.5 })
      return { path, hitTarget: false, reason: 'edge' }
    }

    const key = `${r},${c}`
    if (wallSet.has(key)) {
      path.push({ r: r - dr * 0.5, c: c - dc * 0.5 })
      return { path, hitTarget: false, reason: 'wall' }
    }

    path.push({ r, c })

    if (r === target.r && c === target.c) {
      return { path, hitTarget: true, reason: 'target' }
    }

    const stateKey = `${r},${c},${dir}`
    if (visited.has(stateKey)) {
      return { path, hitTarget: false, reason: 'loop' }
    }
    visited.add(stateKey)

    const mType = mirrorMap.get(key)
    if (mType) {
      dir = REFLECT[mType][dir]
    }
  }

  return { path, hitTarget: false, reason: 'limit' }
}

export function createLevelState(levelId = 1) {
  const level = LEVELS.find(l => l.id === levelId) || LEVELS[0]
  const mirrors = level.mirrors.map(m => ({ ...m }))
  const trace = traceLaser(level, mirrors)
  return {
    level,
    mirrors,
    trace,
    moves: 0,
    status: trace.hitTarget ? 'won' : 'playing',
  }
}

export function rotateMirror(state, r, c) {
  if (state.status === 'won') return state
  const idx = state.mirrors.findIndex(m => m.r === r && m.c === c)
  if (idx === -1) return state
  const mirrors = state.mirrors.map((m, i) =>
    i === idx ? { ...m, type: m.type === '/' ? '\\' : '/' } : m
  )
  const trace = traceLaser(state.level, mirrors)
  return {
    ...state,
    mirrors,
    trace,
    moves: state.moves + 1,
    status: trace.hitTarget ? 'won' : 'playing',
  }
}
