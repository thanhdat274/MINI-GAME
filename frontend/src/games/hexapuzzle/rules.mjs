// Luật chơi Ghép Khối Lục Giác (Hexa Puzzle) — thuần JS, không phụ thuộc React/DOM.

export const RADIUS = 4

export const MODES = [
  ['classic', 'Cổ điển', 'Mảnh cân bằng, dễ làm quen'],
  ['hard', 'Khó', 'Nhiều mảnh lớn & cụm phức tạp'],
]

export const PALETTE = [
  '#f59e0b', // hổ phách
  '#ef4444', // đỏ san hô
  '#10b981', // ngọc lục bảo
  '#3b82f6', // xanh dương
  '#8b5cf6', // tím
  '#ec4899', // hồng
  '#06b6d4', // xanh ngọc
]

export const keyOf = (q, r) => `${q},${r}`

// Tạo danh sách 61 ô của bàn lục giác bán kính R
export function createBoardCells(radius = RADIUS) {
  const cells = []
  for (let r = -radius; r <= radius; r++) {
    const q1 = Math.max(-radius, -r - radius)
    const q2 = Math.min(radius, -r + radius)
    for (let q = q1; q <= q2; q++) {
      cells.push({ q, r, key: keyOf(q, r) })
    }
  }
  return cells
}

export const BOARD_CELLS = createBoardCells(RADIUS)

// Tạo sẵn danh sách các hàng theo 3 trục (ngang r=const, chéo q=const, chéo q+r=const)
function buildLines(radius = RADIUS) {
  const lines = []
  for (let r = -radius; r <= radius; r++) {
    lines.push(BOARD_CELLS.filter(c => c.r === r).map(c => c.key))
  }
  for (let q = -radius; q <= radius; q++) {
    lines.push(BOARD_CELLS.filter(c => c.q === q).map(c => c.key))
  }
  for (let s = -radius; s <= radius; s++) {
    lines.push(BOARD_CELLS.filter(c => c.q + c.r === s).map(c => c.key))
  }
  return lines
}

export const ALL_LINES = buildLines(RADIUS)

// Danh sách các hình dạng mảnh khối (tọa độ tương đối [dq, dr])
const CLASSIC_SHAPES = [
  // 1 ô
  [[0, 0]],
  // Thanh 2 ô theo 3 trục
  [[0, 0], [1, 0]],
  [[0, 0], [0, 1]],
  [[0, 0], [1, -1]],
  // Thanh 3 ô theo 3 trục
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, -1], [2, -2]],
  // Thanh 4 ô theo 3 trục
  [[0, 0], [1, 0], [2, 0], [3, 0]],
  [[0, 0], [0, 1], [0, 2], [0, 3]],
  [[0, 0], [1, -1], [2, -2], [3, -3]],
  // Cụm tam giác 3 ô
  [[0, 0], [1, 0], [0, 1]],
  [[0, 0], [1, 0], [1, -1]],
  // Góc V 3 ô
  [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [0, 1], [-1, 1]],
  // Cụm 4 ô (hình thoi, chữ C, chữ Y)
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [1, -1], [0, 1]],
  [[0, 0], [1, 0], [2, 0], [0, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 0]],
]

const HARD_SHAPES = [
  // Thanh 3 ô
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, -1], [2, -2]],
  // Thanh 4 ô
  [[0, 0], [1, 0], [2, 0], [3, 0]],
  [[0, 0], [0, 1], [0, 2], [0, 3]],
  [[0, 0], [1, -1], [2, -2], [3, -3]],
  // Cụm 4 ô đa dạng
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [1, -1], [0, 1]],
  [[0, 0], [1, 0], [2, 0], [0, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 0]],
  [[0, 0], [1, 0], [2, -1], [1, -1]],
  [[0, 0], [1, 0], [0, 1], [-1, 1]],
  [[0, 0], [1, -1], [0, 1], [-1, 0]],
  [[0, 0], [1, 0], [1, 1], [2, 1]],
]

let nextPieceId = 1

export function randomPiece(mode = 'classic', rng = Math.random) {
  const pool = mode === 'hard' ? HARD_SHAPES : CLASSIC_SHAPES
  const cells = pool[Math.floor(rng() * pool.length)]
  const color = PALETTE[Math.floor(rng() * PALETTE.length)]
  return { id: nextPieceId++, cells, color }
}

export function generateTray(mode = 'classic', rng = Math.random) {
  return [randomPiece(mode, rng), randomPiece(mode, rng), randomPiece(mode, rng)]
}

export function createEmptyGrid() {
  const grid = {}
  for (const c of BOARD_CELLS) grid[c.key] = null
  return grid
}

export function createGame(mode = 'classic', rng = Math.random) {
  return {
    mode,
    grid: createEmptyGrid(),
    tray: generateTray(mode, rng),
    score: 0,
    combo: 0,
    linesCleared: 0,
    moves: 0,
    status: 'playing', // 'playing' | 'over'
    lastCleared: [],
    lastEvent: null,
  }
}

export function canPlace(grid, piece, q, r) {
  if (!piece) return false
  for (const [dq, dr] of piece.cells) {
    const k = keyOf(q + dq, r + dr)
    if (!(k in grid) || grid[k] !== null) return false
  }
  return true
}

export function hasAnyValidMove(grid, tray) {
  for (const piece of tray) {
    if (!piece) continue
    for (const c of BOARD_CELLS) {
      if (canPlace(grid, piece, c.q, c.r)) return true
    }
  }
  return false
}

export function placePiece(state, trayIndex, q, r, rng = Math.random) {
  if (state.status !== 'playing') return state
  const piece = state.tray[trayIndex]
  if (!piece || !canPlace(state.grid, piece, q, r)) return state

  const nextGrid = { ...state.grid }
  for (const [dq, dr] of piece.cells) {
    nextGrid[keyOf(q + dq, r + dr)] = piece.color
  }

  // Kiểm tra các hàng phủ kín theo cả 3 trục
  const fullLines = ALL_LINES.filter(line => line.every(k => nextGrid[k] !== null))
  const clearedSet = new Set()
  for (const line of fullLines) {
    for (const k of line) clearedSet.add(k)
  }
  for (const k of clearedSet) {
    nextGrid[k] = null
  }

  const linesCount = fullLines.length
  const nextCombo = linesCount > 0 ? state.combo + 1 : 0
  const placePoints = piece.cells.length * 10
  const clearPoints = linesCount > 0
    ? (linesCount * 100 + (linesCount > 1 ? linesCount * 50 : 0)) * nextCombo
    : 0

  let nextTray = state.tray.map((p, idx) => (idx === trayIndex ? null : p))
  if (nextTray.every(p => p === null)) {
    nextTray = generateTray(state.mode, rng)
  }

  const over = !hasAnyValidMove(nextGrid, nextTray)

  return {
    ...state,
    grid: nextGrid,
    tray: nextTray,
    score: state.score + placePoints + clearPoints,
    combo: nextCombo,
    linesCleared: state.linesCleared + linesCount,
    moves: state.moves + 1,
    status: over ? 'over' : 'playing',
    lastCleared: [...clearedSet],
    lastEvent: over ? 'over' : linesCount > 0 ? 'clear' : 'place',
  }
}

// Chuyển đổi tọa độ axial (q, r) sang tọa độ pixel SVG (pointy-top)
export function axialToPixel(q, r, size = 24) {
  const x = size * Math.sqrt(3) * (q + r / 2)
  const y = size * 1.5 * r
  return { x, y }
}

// Chuỗi đỉnh đa giác lục giác pointy-top
export function hexPoints(cx, cy, size) {
  const pts = []
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30)
    pts.push(`${(cx + size * Math.cos(angle)).toFixed(2)},${(cy + size * Math.sin(angle)).toFixed(2)}`)
  }
  return pts.join(' ')
}
