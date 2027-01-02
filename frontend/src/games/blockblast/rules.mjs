export const SIZE = 8

export const MODES = {
  classic: { id: 'classic', name: 'Cổ điển', note: 'Khối cân bằng, dễ tạo combo' },
  hard: { id: 'hard', name: 'Khó', note: 'Nhiều khối lớn 3×3 và chữ L' },
  gems: { id: 'gems', name: 'Đá quý', note: 'Xóa hàng/cột chứa đá quý để thu thập & qua màn' },
}

export const SHAPES = [
  { id: '1x1', cells: [[0, 0]], color: 0, wClassic: 4, wHard: 2 },
  { id: '1x2', cells: [[0, 0], [0, 1]], color: 1, wClassic: 5, wHard: 3 },
  { id: '2x1', cells: [[0, 0], [1, 0]], color: 1, wClassic: 5, wHard: 3 },
  { id: '1x3', cells: [[0, 0], [0, 1], [0, 2]], color: 2, wClassic: 5, wHard: 4 },
  { id: '3x1', cells: [[0, 0], [1, 0], [2, 0]], color: 2, wClassic: 5, wHard: 4 },
  { id: '1x4', cells: [[0, 0], [0, 1], [0, 2], [0, 3]], color: 3, wClassic: 3, wHard: 4 },
  { id: '4x1', cells: [[0, 0], [1, 0], [2, 0], [3, 0]], color: 3, wClassic: 3, wHard: 4 },
  { id: '2x2', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], color: 4, wClassic: 5, wHard: 4 },
  { id: '3x3', cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], color: 5, wClassic: 2, wHard: 5 },
  { id: 'L3', cells: [[0, 0], [1, 0], [1, 1]], color: 0, wClassic: 4, wHard: 3 },
  { id: 'L3r', cells: [[0, 0], [0, 1], [1, 0]], color: 0, wClassic: 4, wHard: 3 },
  { id: 'L4', cells: [[0, 0], [1, 0], [2, 0], [2, 1]], color: 5, wClassic: 3, wHard: 5 },
  { id: 'L4r', cells: [[0, 0], [0, 1], [0, 2], [1, 0]], color: 5, wClassic: 3, wHard: 5 },
  { id: 'T4', cells: [[0, 0], [0, 1], [0, 2], [1, 1]], color: 2, wClassic: 3, wHard: 4 },
  { id: 'Z4', cells: [[0, 0], [0, 1], [1, 1], [1, 2]], color: 3, wClassic: 2, wHard: 4 },
]

let uidCounter = 1

export function createEmptyBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(null))
}

export function createEmptyGems() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(false))
}

export function getComboBanner(lines) {
  if (lines >= 4) return 'Hủy diệt!'
  if (lines === 3) return 'Siêu đỉnh!'
  if (lines === 2) return 'Tuyệt vời!'
  return null
}

export function spawnGemsOnBoard(board, count, rng = Math.random) {
  const nextBoard = board.map(r => [...r])
  const gems = createEmptyGems()
  const candidates = []
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (nextBoard[r][c] === null) candidates.push([r, c])
    }
  }
  // Shuffle candidates
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[candidates[i], candidates[j]] = [candidates[j], candidates[i]]
  }
  let placed = 0
  for (const [r, c] of candidates) {
    if (placed >= count) break
    // Avoid completing a row or column on spawn
    const rowFilled = nextBoard[r].filter(v => v !== null).length
    let colFilled = 0
    for (let rr = 0; rr < SIZE; rr++) {
      if (nextBoard[rr][c] !== null) colFilled++
    }
    if (rowFilled >= SIZE - 1 || colFilled >= SIZE - 1) continue
    nextBoard[r][c] = Math.floor(rng() * 6)
    gems[r][c] = true
    placed++
  }
  return { board: nextBoard, gems, spawned: placed }
}

function pickShape(mode, rng) {
  const isHard = mode === 'hard'
  const total = SHAPES.reduce((acc, s) => acc + (isHard ? s.wHard : s.wClassic), 0)
  let r = rng() * total
  for (const s of SHAPES) {
    r -= isHard ? s.wHard : s.wClassic
    if (r <= 0) return { ...s, uid: uidCounter++ }
  }
  return { ...SHAPES[0], uid: uidCounter++ }
}

export function dealTray(mode = 'classic', rng = Math.random) {
  return [pickShape(mode, rng), pickShape(mode, rng), pickShape(mode, rng)]
}

export function canPlace(board, shape, row, col) {
  if (!shape) return false
  for (const [dr, dc] of shape.cells) {
    const r = row + dr
    const c = col + dc
    if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return false
    if (board[r][c] !== null) return false
  }
  return true
}

export function canPlaceAny(board, tray) {
  for (const piece of tray) {
    if (!piece) continue
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (canPlace(board, piece, r, c)) return true
      }
    }
  }
  return false
}

export function createGame(mode = 'classic', rng = Math.random) {
  const m = MODES[mode] ? mode : 'classic'
  let board = createEmptyBoard()
  let gems = createEmptyGems()
  const level = 1
  let gemsTarget = 0
  if (m === 'gems') {
    gemsTarget = 6
    const spawned = spawnGemsOnBoard(board, gemsTarget, rng)
    board = spawned.board
    gems = spawned.gems
    gemsTarget = spawned.spawned
  }
  return {
    mode: m,
    board,
    gems,
    tray: dealTray(m, rng),
    score: 0,
    combo: 0,
    linesCleared: 0,
    lastLinesCleared: 0,
    comboBanner: null,
    level,
    gemsCollected: 0,
    gemsTarget,
    status: 'playing',
    event: 'start',
    turn: 0,
  }
}

export function placePiece(state, trayIndex, row, col, rng = Math.random) {
  if (state.status !== 'playing') return state
  const piece = state.tray[trayIndex]
  if (!piece || !canPlace(state.board, piece, row, col)) {
    return { ...state, event: 'invalid', comboBanner: null, lastLinesCleared: 0, turn: state.turn + 1 }
  }

  let board = state.board.map(r => [...r])
  let gems = state.gems ? state.gems.map(r => [...r]) : createEmptyGems()
  for (const [dr, dc] of piece.cells) {
    board[row + dr][col + dc] = piece.color
  }

  const fullRows = []
  const fullCols = []
  for (let r = 0; r < SIZE; r++) {
    if (board[r].every(v => v !== null)) fullRows.push(r)
  }
  for (let c = 0; c < SIZE; c++) {
    let full = true
    for (let r = 0; r < SIZE; r++) {
      if (board[r][c] === null) {
        full = false
        break
      }
    }
    if (full) fullCols.push(c)
  }

  let newlyCollected = 0
  for (const r of fullRows) {
    for (let c = 0; c < SIZE; c++) {
      if (gems[r][c]) {
        gems[r][c] = false
        newlyCollected++
      }
      board[r][c] = null
    }
  }
  for (const c of fullCols) {
    for (let r = 0; r < SIZE; r++) {
      if (gems[r][c]) {
        gems[r][c] = false
        newlyCollected++
      }
      board[r][c] = null
    }
  }

  const lines = fullRows.length + fullCols.length
  const nextCombo = lines > 0 ? state.combo + 1 : 0
  const lineBonus = lines > 0 ? lines * 10 * lines * nextCombo : 0
  const gemBonus = newlyCollected * 25
  let nextScore = state.score + piece.cells.length + lineBonus + gemBonus
  let level = state.level || 1
  let gemsCollected = (state.gemsCollected || 0) + newlyCollected
  let gemsTarget = state.gemsTarget || 0
  let leveledUp = false

  if (state.mode === 'gems' && gemsTarget > 0 && gemsCollected >= gemsTarget) {
    leveledUp = true
    nextScore += level * 150
    level += 1
    gemsCollected = 0
    const nextTarget = Math.min(12, 4 + level * 2)
    const spawned = spawnGemsOnBoard(createEmptyBoard(), nextTarget, rng)
    board = spawned.board
    gems = spawned.gems
    gemsTarget = spawned.spawned
  }

  let nextTray = state.tray.map((p, i) => (i === trayIndex ? null : p))
  if (nextTray.every(p => p === null)) {
    nextTray = dealTray(state.mode, rng)
  }

  const alive = canPlaceAny(board, nextTray)
  const event = !alive ? 'lost' : leveledUp ? 'levelup' : lines > 0 ? 'clear' : 'place'

  return {
    ...state,
    board,
    gems,
    tray: nextTray,
    score: nextScore,
    combo: nextCombo,
    linesCleared: state.linesCleared + lines,
    lastLinesCleared: lines,
    comboBanner: getComboBanner(lines),
    level,
    gemsCollected,
    gemsTarget,
    status: alive ? 'playing' : 'lost',
    event,
    turn: state.turn + 1,
  }
}
