export const SIZE = 8
export const EMPTY = 0
export const RED = 1
export const RED_KING = 2
export const BLACK = -1
export const BLACK_KING = -2

export const rowOf = idx => Math.floor(idx / SIZE)
export const colOf = idx => idx % SIZE
export const idxOf = (r, c) => r * SIZE + c
export const inBounds = (r, c) => r >= 0 && r < SIZE && c >= 0 && c < SIZE
export const isDark = (r, c) => (r + c) % 2 === 1

export function sideOf(piece) {
  if (piece > 0) return RED
  if (piece < 0) return BLACK
  return EMPTY
}

export function isKing(piece) {
  return Math.abs(piece) === 2
}

export function createInitialBoard() {
  const board = new Array(SIZE * SIZE).fill(EMPTY)
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (!isDark(r, c)) continue
      if (r < 3) board[idxOf(r, c)] = BLACK
      else if (r > 4) board[idxOf(r, c)] = RED
    }
  }
  return board
}

export function createInitialState() {
  return {
    board: createInitialBoard(),
    turn: RED,
    chainFrom: -1,
    done: false,
    winner: null,
    lastMove: null,
    moveCount: 0,
  }
}

export function countPieces(board) {
  let red = 0
  let black = 0
  let redKings = 0
  let blackKings = 0
  for (let i = 0; i < board.length; i++) {
    const p = board[i]
    if (p === RED) red++
    else if (p === RED_KING) {
      red++
      redKings++
    } else if (p === BLACK) black++
    else if (p === BLACK_KING) {
      black++
      blackKings++
    }
  }
  return { red, black, redKings, blackKings }
}

function moveDirs(piece) {
  if (isKing(piece)) {
    return [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ]
  }
  return piece > 0
    ? [
        [-1, -1],
        [-1, 1],
      ]
    : [
        [1, -1],
        [1, 1],
      ]
}

export function getCapturesForPiece(board, from) {
  const piece = board[from]
  const side = sideOf(piece)
  if (!side) return []
  const r = rowOf(from)
  const c = colOf(from)
  const captures = []
  for (const [dr, dc] of moveDirs(piece)) {
    const mr = r + dr
    const mc = c + dc
    const tr = r + dr * 2
    const tc = c + dc * 2
    if (!inBounds(tr, tc)) continue
    const mid = idxOf(mr, mc)
    const to = idxOf(tr, tc)
    if (sideOf(board[mid]) === -side && board[to] === EMPTY) {
      captures.push({ from, to, captured: mid })
    }
  }
  return captures
}

export function getSimpleMovesForPiece(board, from) {
  const piece = board[from]
  const side = sideOf(piece)
  if (!side) return []
  const r = rowOf(from)
  const c = colOf(from)
  const moves = []
  for (const [dr, dc] of moveDirs(piece)) {
    const tr = r + dr
    const tc = c + dc
    if (!inBounds(tr, tc)) continue
    const to = idxOf(tr, tc)
    if (board[to] === EMPTY) {
      moves.push({ from, to, captured: -1 })
    }
  }
  return moves
}

export function getLegalMoves(state) {
  if (state.done) return []
  const { board, turn, chainFrom } = state
  if (chainFrom >= 0) {
    return getCapturesForPiece(board, chainFrom)
  }

  const captures = []
  for (let i = 0; i < board.length; i++) {
    if (sideOf(board[i]) === turn) {
      captures.push(...getCapturesForPiece(board, i))
    }
  }
  if (captures.length > 0) return captures

  const simples = []
  for (let i = 0; i < board.length; i++) {
    if (sideOf(board[i]) === turn) {
      simples.push(...getSimpleMovesForPiece(board, i))
    }
  }
  return simples
}

export function applyMove(state, from, to) {
  if (state.done) return null
  const legal = getLegalMoves(state)
  const move = legal.find(m => m.from === from && m.to === to)
  if (!move) return null

  const board = state.board.slice()
  let piece = board[from]
  board[from] = EMPTY
  if (move.captured >= 0) {
    board[move.captured] = EMPTY
  }

  const destRow = rowOf(to)
  let promoted = false
  if (piece === RED && destRow === 0) {
    piece = RED_KING
    promoted = true
  } else if (piece === BLACK && destRow === SIZE - 1) {
    piece = BLACK_KING
    promoted = true
  }
  board[to] = piece

  // Ăn liên hoàn: nếu vừa ăn và chưa phong Vua, kiểm tra xem quân đó có thể ăn tiếp không.
  if (move.captured >= 0 && !promoted) {
    const nextCaptures = getCapturesForPiece(board, to)
    if (nextCaptures.length > 0) {
      return {
        board,
        turn: state.turn,
        chainFrom: to,
        done: false,
        winner: null,
        lastMove: { from, to, captured: move.captured, promoted, chain: true },
        moveCount: state.moveCount + 1,
      }
    }
  }

  const nextTurn = -state.turn
  const nextState = {
    board,
    turn: nextTurn,
    chainFrom: -1,
    done: false,
    winner: null,
    lastMove: { from, to, captured: move.captured, promoted, chain: false },
    moveCount: state.moveCount + 1,
  }

  const nextMoves = getLegalMoves(nextState)
  if (nextMoves.length === 0) {
    nextState.done = true
    nextState.winner = state.turn
  }

  return nextState
}

function evaluateBoard(board, aiSide) {
  let score = 0
  for (let i = 0; i < board.length; i++) {
    const p = board[i]
    if (p === EMPTY) continue
    const r = rowOf(i)
    const c = colOf(i)
    const side = sideOf(p)
    const king = isKing(p)
    let val = king ? 240 : 100
    if (!king) {
      val += side === RED ? (7 - r) * 8 : r * 8
      if ((side === RED && r === 7) || (side === BLACK && r === 0)) val += 14
    }
    if (c >= 2 && c <= 5 && r >= 2 && r <= 5) val += 12
    score += side === aiSide ? val : -val
  }
  return score
}

function minimax(state, depth, alpha, beta, aiSide) {
  if (state.done) {
    if (state.winner === aiSide) return 100000 + depth * 10
    if (state.winner === -aiSide) return -100000 - depth * 10
    return 0
  }
  if (depth <= 0) {
    return evaluateBoard(state.board, aiSide)
  }

  const moves = getLegalMoves(state)
  if (moves.length === 0) {
    return state.turn === aiSide ? -100000 : 100000
  }

  const maximizing = state.turn === aiSide
  if (maximizing) {
    let best = -Infinity
    for (const m of moves) {
      const next = applyMove(state, m.from, m.to)
      const nextDepth = next.turn === state.turn ? depth : depth - 1
      const val = minimax(next, nextDepth, alpha, beta, aiSide)
      if (val > best) best = val
      if (best > alpha) alpha = best
      if (beta <= alpha) break
    }
    return best
  } else {
    let best = Infinity
    for (const m of moves) {
      const next = applyMove(state, m.from, m.to)
      const nextDepth = next.turn === state.turn ? depth : depth - 1
      const val = minimax(next, nextDepth, alpha, beta, aiSide)
      if (val < best) best = val
      if (best < beta) beta = best
      if (beta <= alpha) break
    }
    return best
  }
}

export function chooseBotMove(state, level = 'kho') {
  const moves = getLegalMoves(state)
  if (moves.length === 0) return null
  if (moves.length === 1) return moves[0]

  if (level === 'de') {
    return moves[Math.floor(Math.random() * moves.length)]
  }

  const aiSide = state.turn
  const depth = 5
  let bestScore = -Infinity
  let bestMoves = []

  for (const m of moves) {
    const next = applyMove(state, m.from, m.to)
    const nextDepth = next.turn === state.turn ? depth : depth - 1
    const score = minimax(next, nextDepth, -Infinity, Infinity, aiSide)
    if (score > bestScore) {
      bestScore = score
      bestMoves = [m]
    } else if (score === bestScore) {
      bestMoves.push(m)
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)]
}
