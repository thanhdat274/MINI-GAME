export const P1 = 1
export const P2 = 2

export const LINES = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [8, 9, 10, 11],
  [12, 13, 14, 15],
  [0, 4, 8, 12],
  [1, 5, 9, 13],
  [2, 6, 10, 14],
  [3, 7, 11, 15],
  [0, 5, 10, 15],
  [3, 6, 9, 12],
]

export function pieceAttrs(id) {
  return {
    tall: Boolean(id & 1),
    dark: Boolean(id & 2),
    round: Boolean(id & 4),
    hollow: Boolean(id & 8),
  }
}

export function describePiece(id) {
  const a = pieceAttrs(id)
  return [
    a.tall ? 'Cao' : 'Thấp',
    a.dark ? 'Tối' : 'Sáng',
    a.round ? 'Tròn' : 'Vuông',
    a.hollow ? 'Rỗng' : 'Đặc',
  ].join(', ')
}

export function sharedAttrLabel(mask) {
  if (mask & 1) return 'Cao'
  if (mask & 2) return 'Tối'
  if (mask & 4) return 'Tròn'
  if (mask & 8) return 'Rỗng'
  if (mask & 16) return 'Thấp'
  if (mask & 32) return 'Sáng'
  if (mask & 64) return 'Vuông'
  if (mask & 128) return 'Đặc'
  return ''
}

export function checkQuarto(board) {
  for (const line of LINES) {
    const vals = line.map(i => board[i])
    if (vals.some(v => v === null || v === undefined)) continue
    const allOne = vals[0] & vals[1] & vals[2] & vals[3]
    const allZero = ~vals[0] & ~vals[1] & ~vals[2] & ~vals[3] & 15
    if (allOne !== 0 || allZero !== 0) {
      const mask = allOne | (allZero << 4)
      return { line, mask, label: sharedAttrLabel(mask) }
    }
  }
  return null
}

export function createInitialState() {
  return {
    board: Array(16).fill(null),
    available: Array.from({ length: 16 }, (_, i) => i),
    turn: P1,
    phase: 'give', // 'give' = pick a piece for opponent, 'place' = place pendingPiece on board
    pendingPiece: null,
    done: false,
    winner: null,
    winLine: null,
    winLabel: '',
    lastCell: -1,
  }
}

export function givePiece(state, pieceId) {
  if (state.done || state.phase !== 'give') return null
  if (!state.available.includes(pieceId)) return null
  return {
    ...state,
    available: state.available.filter(id => id !== pieceId),
    pendingPiece: pieceId,
    turn: state.turn === P1 ? P2 : P1,
    phase: 'place',
  }
}

export function placePiece(state, cellIndex) {
  if (state.done || state.phase !== 'place' || state.pendingPiece === null) return null
  if (cellIndex < 0 || cellIndex >= 16 || state.board[cellIndex] !== null) return null

  const board = state.board.slice()
  board[cellIndex] = state.pendingPiece

  const win = checkQuarto(board)
  if (win) {
    return {
      ...state,
      board,
      pendingPiece: null,
      done: true,
      winner: state.turn,
      winLine: win.line,
      winLabel: win.label,
      lastCell: cellIndex,
    }
  }

  if (state.available.length === 0) {
    return {
      ...state,
      board,
      pendingPiece: null,
      done: true,
      winner: 0,
      winLine: null,
      winLabel: '',
      lastCell: cellIndex,
    }
  }

  return {
    ...state,
    board,
    pendingPiece: null,
    phase: 'give',
    lastCell: cellIndex,
  }
}

function emptyCells(board) {
  const cells = []
  for (let i = 0; i < 16; i++) {
    if (board[i] === null) cells.push(i)
  }
  return cells
}

function canPieceWinOnBoard(board, pieceId) {
  for (let i = 0; i < 16; i++) {
    if (board[i] !== null) continue
    const next = board.slice()
    next[i] = pieceId
    if (checkQuarto(next)) return true
  }
  return false
}

export function chooseBotPlace(state, level = 'kho') {
  if (state.done || state.phase !== 'place' || state.pendingPiece === null) return -1
  const cells = emptyCells(state.board)
  if (!cells.length) return -1

  // Check for immediate winning placement
  const winning = cells.filter(cell => {
    const next = state.board.slice()
    next[cell] = state.pendingPiece
    return Boolean(checkQuarto(next))
  })
  if (winning.length) {
    if (level === 'kho' || Math.random() < 0.75) {
      return winning[Math.floor(Math.random() * winning.length)]
    }
  }

  if (level === 'de') {
    return cells[Math.floor(Math.random() * cells.length)]
  }

  // Hard AI: prefer a cell that leaves at least one safe piece to give to opponent
  let bestCells = []
  let bestSafeCount = -1
  for (const cell of cells) {
    const next = state.board.slice()
    next[cell] = state.pendingPiece
    let safeCount = 0
    for (const p of state.available) {
      if (!canPieceWinOnBoard(next, p)) safeCount++
    }
    if (safeCount > bestSafeCount) {
      bestSafeCount = safeCount
      bestCells = [cell]
    } else if (safeCount === bestSafeCount) {
      bestCells.push(cell)
    }
  }
  return bestCells[Math.floor(Math.random() * bestCells.length)]
}

export function chooseBotGive(state, level = 'kho') {
  if (state.done || state.phase !== 'give' || !state.available.length) return -1
  if (level === 'de') {
    return state.available[Math.floor(Math.random() * state.available.length)]
  }
  const safe = state.available.filter(p => !canPieceWinOnBoard(state.board, p))
  const pool = safe.length ? safe : state.available
  return pool[Math.floor(Math.random() * pool.length)]
}
