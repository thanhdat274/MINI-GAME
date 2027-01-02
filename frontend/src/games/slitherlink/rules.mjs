// Luật chơi Vòng Khép Kín (Slitherlink) — thuần JS, không phụ thuộc React/DOM.

export const DIFFICULTIES = [
  ['easy', 'Dễ', 'Lưới 4×4 · 4 màn'],
  ['medium', 'Thường', 'Lưới 5×5 · 4 màn'],
  ['hard', 'Khó', 'Lưới 6×6 · 4 màn'],
]

// Khóa cạnh:
// - Cạnh ngang: 'h:r,c' nối chấm (r, c) với (r, c+1), với 0 <= r <= rows, 0 <= c < cols
// - Cạnh dọc:   'v:r,c' nối chấm (r, c) với (r+1, c), với 0 <= r < rows, 0 <= c <= cols
export const hKey = (r, c) => `h:${r},${c}`
export const vKey = (r, c) => `v:${r},${c}`

// Từ lưới nhị phân vùng bên trong vòng (1 = trong vòng, 0 = ngoài vòng),
// suy ra tập cạnh biên (lời giải) để đảm bảo tạo vòng khép kín chuẩn.
export function edgesFromRegion(region) {
  const rows = region.length
  const cols = region[0].length
  const edges = {}
  const inside = (r, c) => r >= 0 && r < rows && c >= 0 && c < cols && region[r][c] === 1

  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (inside(r - 1, c) !== inside(r, c)) edges[hKey(r, c)] = 1
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c <= cols; c++) {
      if (inside(r, c - 1) !== inside(r, c)) edges[vKey(r, c)] = 1
    }
  }
  return edges
}

// Đếm số cạnh đang vẽ (state === 1) xung quanh ô (r, c)
export function countCellEdges(edges, r, c) {
  let n = 0
  if (edges[hKey(r, c)] === 1) n++
  if (edges[hKey(r + 1, c)] === 1) n++
  if (edges[vKey(r, c)] === 1) n++
  if (edges[vKey(r, c + 1)] === 1) n++
  return n
}

// Tạo bảng gợi ý từ vùng + mặt nạ ('.' = ẩn, '#' = hiện số)
function makePuzzle(id, difficulty, name, region, mask) {
  const rows = region.length
  const cols = region[0].length
  const solution = edgesFromRegion(region)
  const clues = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => (mask[r][c] === '#' ? countCellEdges(solution, r, c) : null))
  )
  return { id, difficulty, name, rows, cols, clues, solution }
}

// 12 màn thiết kế sẵn (4 Dễ 4x4, 4 Thường 5x5, 4 Khó 6x6)
export const PUZZLES = [
  // === DỄ (4x4) ===
  makePuzzle('e1', 'easy', 'Dễ 1',
    [
      [1, 1, 0, 0],
      [1, 1, 1, 0],
      [0, 1, 1, 1],
      [0, 0, 1, 1],
    ],
    [
      '#.#.',
      '.#.#',
      '#.#.',
      '.#.#',
    ]
  ),
  makePuzzle('e2', 'easy', 'Dễ 2',
    [
      [0, 1, 1, 1],
      [0, 1, 0, 0],
      [1, 1, 0, 0],
      [1, 1, 1, 1],
    ],
    [
      '##.#',
      '.#.#',
      '#.##',
      '.#.#',
    ]
  ),
  makePuzzle('e3', 'easy', 'Dễ 3',
    [
      [1, 1, 1, 0],
      [0, 0, 1, 1],
      [0, 1, 1, 1],
      [1, 1, 0, 0],
    ],
    [
      '#.##',
      '##..',
      '.###',
      '#..#',
    ]
  ),
  makePuzzle('e4', 'easy', 'Dễ 4',
    [
      [0, 1, 1, 0],
      [1, 1, 1, 1],
      [1, 1, 0, 0],
      [0, 1, 1, 1],
    ],
    [
      '##.#',
      '#..#',
      '.###',
      '#.#.',
    ]
  ),

  // === THƯỜNG (5x5) ===
  makePuzzle('m1', 'medium', 'Thường 1',
    [
      [1, 1, 1, 0, 0],
      [0, 0, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [1, 0, 0, 1, 1],
      [1, 1, 0, 1, 0],
    ],
    [
      '#.#.#',
      '.###.',
      '#.#.#',
      '.###.',
      '#.#.#',
    ]
  ),
  makePuzzle('m2', 'medium', 'Thường 2',
    [
      [0, 1, 1, 1, 0],
      [0, 1, 0, 0, 0],
      [1, 1, 1, 1, 1],
      [1, 0, 0, 0, 1],
      [1, 1, 1, 0, 1],
    ],
    [
      '##.##',
      '.#.#.',
      '#..##',
      '##.#.',
      '.##.#',
    ]
  ),
  makePuzzle('m3', 'medium', 'Thường 3',
    [
      [1, 1, 0, 0, 0],
      [1, 1, 1, 1, 1],
      [0, 0, 1, 0, 1],
      [0, 0, 1, 0, 1],
      [0, 1, 1, 0, 0],
    ],
    [
      '#.##.',
      '.#..#',
      '##.##',
      '#.#..',
      '.###.',
    ]
  ),
  makePuzzle('m4', 'medium', 'Thường 4',
    [
      [0, 0, 1, 1, 1],
      [1, 1, 1, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 1, 1, 1, 0],
      [0, 0, 1, 1, 1],
    ],
    [
      '#.#.#',
      '##.##',
      '.#.#.',
      '##.##',
      '#.#.#',
    ]
  ),

  // === KHÓ (6x6) ===
  makePuzzle('h1', 'hard', 'Khó 1',
    [
      [1, 1, 1, 0, 0, 0],
      [0, 0, 1, 1, 1, 0],
      [1, 1, 1, 0, 1, 1],
      [1, 0, 0, 0, 1, 1],
      [1, 1, 1, 0, 0, 0],
      [0, 0, 1, 1, 1, 0],
    ],
    [
      '#.#.#.',
      '.#.#.#',
      '#.#.#.',
      '.#.#.#',
      '#.#.#.',
      '.#.#.#',
    ]
  ),
  makePuzzle('h2', 'hard', 'Khó 2',
    [
      [0, 1, 1, 1, 1, 0],
      [0, 1, 0, 0, 0, 0],
      [1, 1, 1, 1, 1, 1],
      [1, 0, 0, 1, 0, 1],
      [1, 1, 0, 1, 0, 0],
      [0, 1, 0, 1, 1, 1],
    ],
    [
      '##.#.#',
      '.#.##.',
      '#..#.#',
      '##.#..',
      '.#.##.',
      '#.#.##',
    ]
  ),
  makePuzzle('h3', 'hard', 'Khó 3',
    [
      [1, 1, 0, 0, 1, 1],
      [1, 1, 1, 1, 1, 1],
      [0, 0, 1, 0, 0, 1],
      [0, 1, 1, 0, 1, 1],
      [1, 1, 0, 0, 0, 0],
      [1, 1, 1, 1, 1, 0],
    ],
    [
      '#.##.#',
      '.#..#.',
      '##.##.',
      '.#.#.#',
      '#.##..',
      '.#.#.#',
    ]
  ),
  makePuzzle('h4', 'hard', 'Khó 4',
    [
      [0, 0, 1, 1, 1, 0],
      [1, 1, 1, 0, 1, 1],
      [1, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 0, 0],
      [0, 0, 0, 1, 0, 0],
      [0, 1, 1, 1, 1, 1],
    ],
    [
      '#.#.##',
      '.##.#.',
      '#.#..#',
      '.#.##.',
      '##.#.#',
      '.#..#.',
    ]
  ),
]

export function createGame(puzzleId = 'e1') {
  const puzzle = PUZZLES.find(p => p.id === puzzleId) || PUZZLES[0]
  return {
    puzzle,
    edges: {}, // key -> 1 (vẽ) | 2 (đánh dấu X)
    history: [],
    status: 'playing', // 'playing' | 'won'
  }
}

// Kiểm tra xem tập cạnh đang vẽ (value === 1) có tạo thành ĐÚNG 1 vòng khép kín duy nhất không rẽ nhánh không
export function isSingleLoop(edges) {
  const activeKeys = Object.keys(edges).filter(k => edges[k] === 1)
  if (activeKeys.length === 0) return false

  const adj = new Map()
  const addEdge = (u, v) => {
    if (!adj.has(u)) adj.set(u, [])
    if (!adj.has(v)) adj.set(v, [])
    adj.get(u).push(v)
    adj.get(v).push(u)
  }

  for (const k of activeKeys) {
    const [type, coords] = k.split(':')
    const [r, c] = coords.split(',').map(Number)
    if (type === 'h') {
      addEdge(`${r},${c}`, `${r},${c + 1}`)
    } else if (type === 'v') {
      addEdge(`${r},${c}`, `${r + 1},${c}`)
    }
  }

  // Mọi đỉnh tham gia phải có bậc đúng bằng 2 (không hở, không rẽ nhánh)
  for (const neighbors of adj.values()) {
    if (neighbors.length !== 2) return false
  }

  // Duyệt BFS từ 1 đỉnh bất kỳ để kiểm tra tính liên thông (đúng 1 vòng duy nhất)
  const start = adj.keys().next().value
  const visited = new Set([start])
  const queue = [start]
  while (queue.length > 0) {
    const u = queue.shift()
    for (const v of adj.get(u)) {
      if (!visited.has(v)) {
        visited.add(v)
        queue.push(v)
      }
    }
  }
  return visited.size === adj.size
}

export function checkWin(rows, cols, clues, edges) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (clues[r][c] !== null && countCellEdges(edges, r, c) !== clues[r][c]) {
        return false
      }
    }
  }
  return isSingleLoop(edges)
}

export function toggleEdge(state, key, markX = false) {
  if (state.status === 'won') return state
  const cur = state.edges[key] || 0
  let nextVal
  if (markX) {
    nextVal = cur === 2 ? 0 : 2
  } else {
    nextVal = cur === 1 ? 0 : 1
  }
  const nextEdges = { ...state.edges }
  if (nextVal === 0) delete nextEdges[key]
  else nextEdges[key] = nextVal

  const won = checkWin(state.puzzle.rows, state.puzzle.cols, state.puzzle.clues, nextEdges)
  return {
    ...state,
    edges: nextEdges,
    history: [...state.history, state.edges],
    status: won ? 'won' : 'playing',
  }
}

export function undo(state) {
  if (state.history.length === 0) return state
  const prevEdges = state.history[state.history.length - 1]
  return {
    ...state,
    edges: prevEdges,
    history: state.history.slice(0, -1),
    status: 'playing',
  }
}

export function applyHint(state) {
  if (state.status === 'won') return state
  const sol = state.puzzle.solution
  // Tìm 1 cạnh đúng trong lời giải chưa được vẽ
  const missing = Object.keys(sol).find(k => state.edges[k] !== 1)
  if (missing) return toggleEdge(state, missing, false)
  // Hoặc tìm 1 cạnh vẽ thừa không có trong lời giải để xóa
  const extra = Object.keys(state.edges).find(k => state.edges[k] === 1 && !sol[k])
  if (extra) return toggleEdge(state, extra, false)
  return state
}
