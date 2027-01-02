// Luật chơi Mê Cung Băng Trượt (Ice Slide) — thuần JS, không phụ thuộc React/DOM.

export const DIRS = {
  up: [-1, 0],
  down: [1, 0],
  left: [0, -1],
  right: [0, 1],
}

// 15 màn từ Dễ đến Khó (8x8 và 9x9).
// Ký hiệu: '#' = đá/tường, '.' = băng, 'S' = xuất phát, 'E' = cửa thoát (phải dừng đúng ô E)
export const LEVELS = [
  {
    id: 1,
    name: 'Màn 1 · Làm quen',
    difficulty: 'Dễ',
    grid: [
      '..#..#..',
      'S.#....#',
      '...#...E',
      '........',
      '.....##.',
      '....#...',
      '..#.#...',
      '........',
    ],
  },
  {
    id: 2,
    name: 'Màn 2 · Rẽ góc',
    difficulty: 'Dễ',
    grid: [
      '..#.....',
      '..E#.#..',
      '........',
      '...#....',
      '.....##.',
      '#..S....',
      '........',
      '...#.#..',
    ],
  },
  {
    id: 3,
    name: 'Màn 3 · Bốn bức tường',
    difficulty: 'Dễ',
    grid: [
      '......#.',
      '..#.#.#.',
      '..#.S...',
      '...#.E#.',
      '.#...#..',
      '...#...#',
      '......#.',
      '........',
    ],
  },
  {
    id: 4,
    name: 'Màn 4 · Vòng quanh',
    difficulty: 'Dễ',
    grid: [
      '..#.#...',
      'E....#..',
      '..#...#.',
      'S.......',
      '.#.#.##.',
      '........',
      '........',
      '...#....',
    ],
  },
  {
    id: 5,
    name: 'Màn 5 · Chữ chi',
    difficulty: 'Dễ',
    grid: [
      '.#......',
      '#.#.#..#',
      '.......#',
      '..#E....',
      '.#.S.#..',
      '#.......',
      '..#....#',
      '........',
    ],
  },
  {
    id: 6,
    name: 'Màn 6 · Góc khuất',
    difficulty: 'Trung bình',
    grid: [
      '........',
      '......##',
      '........',
      '#.#.##E.',
      '.S....##',
      '...#...#',
      '........',
      '.#.....#',
    ],
  },
  {
    id: 7,
    name: 'Màn 7 · Đảo băng',
    difficulty: 'Trung bình',
    grid: [
      '........',
      '#.#.#..E',
      '...#..##',
      '..S.....',
      '...#..#.',
      '......##',
      '.#.....#',
      '.....#..',
    ],
  },
  {
    id: 8,
    name: 'Màn 8 · Điểm tựa',
    difficulty: 'Trung bình',
    grid: [
      '#...E...',
      '#.......',
      '.......#',
      '.#.#....',
      '#.......',
      '....#...',
      '.#...###',
      'S..#..#.',
    ],
  },
  {
    id: 9,
    name: 'Màn 9 · Đường vòng',
    difficulty: 'Trung bình',
    grid: [
      '#..#..#.',
      '##.....#',
      'E.......',
      '..#...#.',
      '..#...#.',
      '##......',
      'S#.#....',
      '.....#..',
    ],
  },
  {
    id: 10,
    name: 'Màn 10 · Cửa hẹp',
    difficulty: 'Trung bình',
    grid: [
      '.#.#..##',
      'S..#....',
      '#.......',
      '..#.....',
      '.......#',
      '...#....',
      '.......E',
      '#....##.',
    ],
  },
  {
    id: 11,
    name: 'Màn 11 · Sân băng rộng',
    difficulty: 'Khó',
    grid: [
      '.#..#.#..',
      '.#..S....',
      '..#..#.##',
      '....E#...',
      '#....#...',
      '...#.....',
      '.#..#...#',
      '.#.......',
      '.........',
    ],
  },
  {
    id: 12,
    name: 'Màn 12 · Mê cung đá',
    difficulty: 'Khó',
    grid: [
      '..#......',
      '......#.#',
      '..###...#',
      '........#',
      '.S#......',
      '.........',
      '#...#...E',
      '.###.#...',
      '...#..#..',
    ],
  },
  {
    id: 13,
    name: 'Màn 13 · Lối thoát ẩn',
    difficulty: 'Khó',
    grid: [
      '.......#.',
      '.#..#....',
      '#......#.',
      '........#',
      '.....#E..',
      '.#.#.#...',
      '.....#.#.',
      '#........',
      '.###..S##',
    ],
  },
  {
    id: 14,
    name: 'Màn 14 · Tuyết phủ',
    difficulty: 'Khó',
    grid: [
      '........#',
      '...#.S.#.',
      '....#..#.',
      '.....#...',
      '.....##.#',
      '#.#....#.',
      '..#E....#',
      '..#.....#',
      '.#....#..',
    ],
  },
  {
    id: 15,
    name: 'Màn 15 · Đỉnh băng giá',
    difficulty: 'Khó',
    grid: [
      '##...S...',
      '#....#...',
      '......##.',
      '...#.....',
      '###......',
      '#.E#..#..',
      '....#.#.#',
      '..#.....#',
      '#..#.....',
    ],
  },
]

export function parseLevel(level) {
  const rows = level.grid.length
  const cols = level.grid[0].length
  let start = null
  let exit = null
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = level.grid[r][c]
      if (ch === 'S') start = { r, c }
      if (ch === 'E') exit = { r, c }
    }
  }
  return { ...level, rows, cols, start, exit }
}

export function slideFrom(grid, pos, dirName) {
  const delta = DIRS[dirName]
  if (!delta) return pos
  const rows = grid.length
  const cols = grid[0].length
  let { r, c } = pos
  while (true) {
    const nr = r + delta[0]
    const nc = c + delta[1]
    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) break
    if (grid[nr][nc] === '#') break
    r = nr
    c = nc
  }
  return { r, c }
}

export function createGame(levelIndex = 0) {
  const parsed = parseLevel(LEVELS[levelIndex] || LEVELS[0])
  return {
    levelIndex,
    level: parsed,
    pos: { ...parsed.start },
    history: [],
    moves: 0,
    status: 'playing', // 'playing' | 'won'
  }
}

export function move(state, dirName) {
  if (state.status !== 'playing') return state
  const nextPos = slideFrom(state.level.grid, state.pos, dirName)
  if (nextPos.r === state.pos.r && nextPos.c === state.pos.c) return state
  const won = nextPos.r === state.level.exit.r && nextPos.c === state.level.exit.c
  return {
    ...state,
    pos: nextPos,
    history: [...state.history, state.pos],
    moves: state.moves + 1,
    status: won ? 'won' : 'playing',
  }
}

export function undo(state) {
  if (state.history.length === 0) return state
  const prev = state.history[state.history.length - 1]
  return {
    ...state,
    pos: prev,
    history: state.history.slice(0, -1),
    moves: Math.max(0, state.moves - 1),
    status: 'playing',
  }
}

// Tìm đường ngắn nhất bằng BFS để kiểm chứng màn chơi giải được
export function solveLevel(level) {
  const parsed = parseLevel(level)
  const { grid, start, exit } = parsed
  if (!start || !exit) return null
  const queue = [{ r: start.r, c: start.c, path: [] }]
  const visited = new Set([`${start.r},${start.c}`])

  while (queue.length > 0) {
    const cur = queue.shift()
    if (cur.r === exit.r && cur.c === exit.c) return cur.path
    for (const dirName of Object.keys(DIRS)) {
      const nxt = slideFrom(grid, cur, dirName)
      const k = `${nxt.r},${nxt.c}`
      if (!visited.has(k)) {
        visited.add(k)
        queue.push({ r: nxt.r, c: nxt.c, path: [...cur.path, dirName] })
      }
    }
  }
  return null
}
