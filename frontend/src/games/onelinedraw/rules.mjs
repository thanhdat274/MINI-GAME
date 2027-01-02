// Luật chơi Vẽ một nét (Eulerian Path / Circuit) — hàm thuần

export const LEVELS = [
  // ===== DỄ (1 - 6) =====
  {
    id: 1,
    name: 'Ngôi nhà nhỏ',
    difficulty: 'easy',
    nodes: [
      { id: 0, x: 200, y: 55 },
      { id: 1, x: 105, y: 145 },
      { id: 2, x: 295, y: 145 },
      { id: 3, x: 105, y: 280 },
      { id: 4, x: 295, y: 280 },
    ],
    edges: [
      [0, 1], [0, 2], [1, 2],
      [1, 3], [2, 4], [3, 4],
    ],
  },
  {
    id: 2,
    name: 'Phong bì',
    difficulty: 'easy',
    nodes: [
      { id: 0, x: 200, y: 48 },
      { id: 1, x: 95, y: 130 },
      { id: 2, x: 305, y: 130 },
      { id: 3, x: 95, y: 285 },
      { id: 4, x: 305, y: 285 },
    ],
    edges: [
      [0, 1], [0, 2], [1, 2],
      [1, 3], [2, 4], [3, 4],
      [1, 4], [2, 3],
    ],
  },
  {
    id: 3,
    name: 'Cánh bướm',
    difficulty: 'easy',
    nodes: [
      { id: 0, x: 200, y: 170 },
      { id: 1, x: 90, y: 75 },
      { id: 2, x: 90, y: 265 },
      { id: 3, x: 310, y: 75 },
      { id: 4, x: 310, y: 265 },
    ],
    edges: [
      [0, 1], [1, 2], [2, 0],
      [0, 3], [3, 4], [4, 0],
    ],
  },
  {
    id: 4,
    name: 'Viên kim cương',
    difficulty: 'easy',
    nodes: [
      { id: 0, x: 200, y: 45 },
      { id: 1, x: 95, y: 145 },
      { id: 2, x: 200, y: 145 },
      { id: 3, x: 305, y: 145 },
      { id: 4, x: 200, y: 295 },
    ],
    edges: [
      [0, 1], [0, 3],
      [1, 2], [2, 3],
      [1, 4], [3, 4],
    ],
  },
  {
    id: 5,
    name: 'Ngôi sao 5 cánh',
    difficulty: 'easy',
    nodes: [
      { id: 0, x: 200, y: 42 },
      { id: 1, x: 322, y: 132 },
      { id: 2, x: 275, y: 280 },
      { id: 3, x: 125, y: 280 },
      { id: 4, x: 78, y: 132 },
    ],
    edges: [
      [0, 2], [2, 4], [4, 1], [1, 3], [3, 0],
    ],
  },
  {
    id: 6,
    name: 'Đồng hồ cát',
    difficulty: 'easy',
    nodes: [
      { id: 0, x: 95, y: 65 },
      { id: 1, x: 305, y: 65 },
      { id: 2, x: 200, y: 170 },
      { id: 3, x: 95, y: 275 },
      { id: 4, x: 305, y: 275 },
      { id: 5, x: 200, y: 65 },
      { id: 6, x: 200, y: 275 },
    ],
    edges: [
      [0, 5], [5, 1], [0, 2], [1, 2],
      [2, 3], [2, 4], [3, 6], [6, 4],
      [5, 2], [2, 6],
    ],
  },

  // ===== TRUNG BÌNH (7 - 12) =====
  {
    id: 7,
    name: 'Ngôi sao kép',
    difficulty: 'medium',
    nodes: [
      { id: 0, x: 200, y: 40 },
      { id: 1, x: 322, y: 130 },
      { id: 2, x: 275, y: 282 },
      { id: 3, x: 125, y: 282 },
      { id: 4, x: 78, y: 130 },
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 0],
      [0, 2], [2, 4], [4, 1], [1, 3], [3, 0],
    ],
  },
  {
    id: 8,
    name: 'Lục giác cánh quạt',
    difficulty: 'medium',
    nodes: [
      { id: 0, x: 200, y: 170 },
      { id: 1, x: 200, y: 50 },
      { id: 2, x: 304, y: 110 },
      { id: 3, x: 304, y: 230 },
      { id: 4, x: 200, y: 290 },
      { id: 5, x: 96, y: 230 },
      { id: 6, x: 96, y: 110 },
    ],
    edges: [
      [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1],
      [0, 1], [0, 4],
    ],
  },
  {
    id: 9,
    name: 'Cây cầu đôi',
    difficulty: 'medium',
    nodes: [
      { id: 0, x: 80, y: 90 },
      { id: 1, x: 200, y: 90 },
      { id: 2, x: 320, y: 90 },
      { id: 3, x: 80, y: 250 },
      { id: 4, x: 200, y: 250 },
      { id: 5, x: 320, y: 250 },
    ],
    edges: [
      [0, 1], [1, 2], [3, 4], [4, 5],
      [1, 4],
      [0, 4], [1, 5], [1, 3], [2, 4],
    ],
  },
  {
    id: 10,
    name: 'Vương miện',
    difficulty: 'medium',
    nodes: [
      { id: 0, x: 75, y: 95 },
      { id: 1, x: 200, y: 55 },
      { id: 2, x: 325, y: 95 },
      { id: 3, x: 135, y: 180 },
      { id: 4, x: 265, y: 180 },
      { id: 5, x: 95, y: 275 },
      { id: 6, x: 305, y: 275 },
    ],
    edges: [
      [0, 3], [3, 1], [1, 4], [4, 2],
      [0, 5], [5, 6], [6, 2],
      [3, 5], [4, 6], [3, 4],
    ],
  },
  {
    id: 11,
    name: 'Con diều',
    difficulty: 'medium',
    nodes: [
      { id: 0, x: 200, y: 40 },
      { id: 1, x: 95, y: 135 },
      { id: 2, x: 200, y: 135 },
      { id: 3, x: 305, y: 135 },
      { id: 4, x: 135, y: 235 },
      { id: 5, x: 265, y: 235 },
      { id: 6, x: 200, y: 305 },
    ],
    edges: [
      [0, 1], [0, 3],
      [1, 2], [2, 3],
      [1, 4], [2, 4], [2, 5], [3, 5],
      [4, 5], [4, 6], [5, 6],
    ],
  },
  {
    id: 12,
    name: 'Bát diện phẳng',
    difficulty: 'medium',
    nodes: [
      { id: 0, x: 200, y: 45 },
      { id: 1, x: 315, y: 170 },
      { id: 2, x: 200, y: 295 },
      { id: 3, x: 85, y: 170 },
      { id: 4, x: 200, y: 120 },
      { id: 5, x: 200, y: 220 },
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [0, 4], [1, 4], [3, 4],
      [2, 5], [1, 5], [3, 5],
      [4, 5],
    ],
  },

  // ===== KHÓ (13 - 18) =====
  {
    id: 13,
    name: 'Mạng nhện',
    difficulty: 'hard',
    nodes: [
      { id: 0, x: 200, y: 170 },
      { id: 1, x: 200, y: 48 },
      { id: 2, x: 312, y: 112 },
      { id: 3, x: 312, y: 228 },
      { id: 4, x: 200, y: 292 },
      { id: 5, x: 88, y: 228 },
      { id: 6, x: 88, y: 112 },
    ],
    edges: [
      [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1],
      [0, 3], [0, 5],
      [1, 3], [3, 5], [5, 1],
    ],
  },
  {
    id: 14,
    name: 'Lâu đài',
    difficulty: 'hard',
    nodes: [
      { id: 0, x: 90, y: 70 },
      { id: 1, x: 200, y: 45 },
      { id: 2, x: 310, y: 70 },
      { id: 3, x: 90, y: 170 },
      { id: 4, x: 200, y: 170 },
      { id: 5, x: 310, y: 170 },
      { id: 6, x: 90, y: 280 },
      { id: 7, x: 200, y: 280 },
      { id: 8, x: 310, y: 280 },
    ],
    edges: [
      [0, 1], [1, 2], [0, 3], [2, 5],
      [3, 4], [4, 5], [3, 6], [5, 8],
      [6, 7], [7, 8],
      [0, 4], [2, 4], [3, 7], [5, 7],
    ],
  },
  {
    id: 15,
    name: 'Hoa 8 cánh',
    difficulty: 'hard',
    nodes: [
      { id: 0, x: 200, y: 170 },
      { id: 1, x: 200, y: 45 },
      { id: 2, x: 288, y: 82 },
      { id: 3, x: 325, y: 170 },
      { id: 4, x: 288, y: 258 },
      { id: 5, x: 200, y: 295 },
      { id: 6, x: 112, y: 258 },
      { id: 7, x: 75, y: 170 },
      { id: 8, x: 112, y: 82 },
    ],
    edges: [
      [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 1],
      [0, 3], [0, 7],
      [1, 3], [3, 5], [5, 7], [7, 1],
    ],
  },
  {
    id: 16,
    name: 'Khối lập phương',
    difficulty: 'hard',
    nodes: [
      { id: 0, x: 85, y: 75 },
      { id: 1, x: 315, y: 75 },
      { id: 2, x: 315, y: 265 },
      { id: 3, x: 85, y: 265 },
      { id: 4, x: 150, y: 125 },
      { id: 5, x: 250, y: 125 },
      { id: 6, x: 250, y: 215 },
      { id: 7, x: 150, y: 215 },
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
      [0, 5], [1, 6], [2, 7], [3, 4],
    ],
  },
  {
    id: 17,
    name: 'Tháp pha lê',
    difficulty: 'hard',
    nodes: [
      { id: 0, x: 200, y: 38 },
      { id: 1, x: 115, y: 112 },
      { id: 2, x: 285, y: 112 },
      { id: 3, x: 75, y: 205 },
      { id: 4, x: 200, y: 175 },
      { id: 5, x: 325, y: 205 },
      { id: 6, x: 135, y: 295 },
      { id: 7, x: 265, y: 295 },
    ],
    edges: [
      [0, 1], [0, 2], [1, 2],
      [1, 3], [1, 4], [2, 4], [2, 5],
      [3, 4], [4, 5],
      [3, 6], [4, 6], [4, 7], [5, 7],
    ],
  },
  {
    id: 18,
    name: 'Mê cung ánh sao',
    difficulty: 'hard',
    nodes: [
      { id: 0, x: 200, y: 40 },
      { id: 1, x: 315, y: 105 },
      { id: 2, x: 315, y: 235 },
      { id: 3, x: 200, y: 300 },
      { id: 4, x: 85, y: 235 },
      { id: 5, x: 85, y: 105 },
      { id: 6, x: 200, y: 120 },
      { id: 7, x: 255, y: 205 },
      { id: 8, x: 145, y: 205 },
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0],
      [6, 7], [7, 8], [8, 6],
      [1, 6], [5, 6],
      [1, 7], [3, 7],
      [3, 8], [5, 8],
    ],
  },
]

export function getLevel(id) {
  return LEVELS.find(l => l.id === id) || LEVELS[0]
}

export function getLevelsByDifficulty(difficulty) {
  if (!difficulty || difficulty === 'all') return LEVELS
  return LEVELS.filter(l => l.difficulty === difficulty)
}

// Kiểm tra đồ thị có đường đi Euler hợp lệ không (liên thông + 0 hoặc 2 đỉnh bậc lẻ)
export function validateEulerian(level) {
  const degree = new Map()
  const adj = new Map()
  for (const n of level.nodes) {
    degree.set(n.id, 0)
    adj.set(n.id, [])
  }
  const seenEdges = new Set()
  for (const [u, v] of level.edges) {
    if (u === v) return { valid: false, reason: 'self-loop', oddNodes: [] }
    const key = u < v ? `${u}-${v}` : `${v}-${u}`
    if (seenEdges.has(key)) return { valid: false, reason: 'duplicate-edge', oddNodes: [] }
    seenEdges.add(key)
    degree.set(u, (degree.get(u) || 0) + 1)
    degree.set(v, (degree.get(v) || 0) + 1)
    adj.get(u)?.push(v)
    adj.get(v)?.push(u)
  }

  const activeNodes = [...degree.entries()].filter(([, d]) => d > 0).map(([id]) => id)
  if (activeNodes.length === 0) return { valid: false, reason: 'no-edges', oddNodes: [] }

  // BFS kiểm tra liên thông
  const visited = new Set([activeNodes[0]])
  const queue = [activeNodes[0]]
  while (queue.length > 0) {
    const cur = queue.shift()
    for (const nxt of adj.get(cur) || []) {
      if (!visited.has(nxt)) {
        visited.add(nxt)
        queue.push(nxt)
      }
    }
  }
  if (visited.size !== activeNodes.length) {
    return { valid: false, reason: 'disconnected', oddNodes: [] }
  }

  const oddNodes = activeNodes.filter(id => degree.get(id) % 2 === 1)
  const valid = oddNodes.length === 0 || oddNodes.length === 2
  return { valid, reason: valid ? 'ok' : `odd-count-${oddNodes.length}`, oddNodes }
}

export function getStartHints(level) {
  const { oddNodes } = validateEulerian(level)
  if (oddNodes.length === 2) return oddNodes
  return level.nodes.map(n => n.id)
}

export function createState(levelId = 1) {
  const level = getLevel(levelId)
  return {
    levelId: level.id,
    path: [],
    usedEdges: [],
    status: 'playing', // 'playing' | 'won'
  }
}

export function findUnusedEdge(level, usedEdges, u, v) {
  const used = new Set(usedEdges)
  for (let i = 0; i < level.edges.length; i++) {
    if (used.has(i)) continue
    const [a, b] = level.edges[i]
    if ((a === u && b === v) || (a === v && b === u)) return i
  }
  return -1
}

export function stepNode(state, nodeId) {
  if (state.status === 'won') return state
  const level = getLevel(state.levelId)
  if (!level.nodes.some(n => n.id === nodeId)) return state

  if (state.path.length === 0) {
    return { ...state, path: [nodeId] }
  }

  const cur = state.path[state.path.length - 1]
  if (cur === nodeId) return state

  // Bấm lại đỉnh ngay trước đó -> hoàn tác 1 bước
  if (state.path.length >= 2 && state.path[state.path.length - 2] === nodeId) {
    return undoStep(state)
  }

  const edgeIdx = findUnusedEdge(level, state.usedEdges, cur, nodeId)
  if (edgeIdx === -1) return state

  const nextUsed = [...state.usedEdges, edgeIdx]
  const nextPath = [...state.path, nodeId]
  const won = nextUsed.length === level.edges.length
  return {
    ...state,
    path: nextPath,
    usedEdges: nextUsed,
    status: won ? 'won' : 'playing',
  }
}

export function undoStep(state) {
  if (state.path.length === 0) return state
  if (state.path.length === 1) {
    return { ...state, path: [], usedEdges: [], status: 'playing' }
  }
  return {
    ...state,
    path: state.path.slice(0, -1),
    usedEdges: state.usedEdges.slice(0, -1),
    status: 'playing',
  }
}

export function resetState(state) {
  return createState(state.levelId)
}

export function isStuck(state) {
  if (state.status === 'won' || state.path.length === 0) return false
  const level = getLevel(state.levelId)
  const cur = state.path[state.path.length - 1]
  const used = new Set(state.usedEdges)
  for (let i = 0; i < level.edges.length; i++) {
    if (used.has(i)) continue
    const [a, b] = level.edges[i]
    if (a === cur || b === cur) return false
  }
  return true
}
