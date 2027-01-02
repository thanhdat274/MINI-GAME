export const SIZE = 7
export const EMPTY = 0
export const RED = 1
export const BLUE = 2
export const WALL = -1

export const rowOf = idx => Math.floor(idx / SIZE)
export const colOf = idx => idx % SIZE
export const idxOf = (r, c) => r * SIZE + c
export const inBounds = (r, c) => r >= 0 && r < SIZE && c >= 0 && c < SIZE

const WALL_COORDS = [
  [2, 2],
  [2, 4],
  [4, 2],
  [4, 4],
]

export function createInitialBoard(map = 'empty') {
  const board = new Array(SIZE * SIZE).fill(EMPTY)
  board[idxOf(0, 0)] = RED
  board[idxOf(SIZE - 1, SIZE - 1)] = RED
  board[idxOf(0, SIZE - 1)] = BLUE
  board[idxOf(SIZE - 1, 0)] = BLUE

  if (map === 'walls') {
    for (const [r, c] of WALL_COORDS) {
      board[idxOf(r, c)] = WALL
    }
  }
  return board
}

export function createInitialState(map = 'empty') {
  return {
    map,
    board: createInitialBoard(map),
    turn: RED,
    done: false,
    winner: null, // RED, BLUE, or 0 (draw)
    lastMove: null,
    passed: false,
    moveCount: 0,
  }
}

export function countPieces(board) {
  let red = 0
  let blue = 0
  let empty = 0
  for (let i = 0; i < board.length; i++) {
    if (board[i] === RED) red++
    else if (board[i] === BLUE) blue++
    else if (board[i] === EMPTY) empty++
  }
  return { red, blue, empty }
}

export function getMovesForPiece(board, from) {
  const r = rowOf(from)
  const c = colOf(from)
  const moves = []
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      if (dr === 0 && dc === 0) continue
      const nr = r + dr
      const nc = c + dc
      if (!inBounds(nr, nc)) continue
      const to = idxOf(nr, nc)
      if (board[to] !== EMPTY) continue
      const dist = Math.max(Math.abs(dr), Math.abs(dc))
      moves.push({ from, to, type: dist === 1 ? 'clone' : 'jump' })
    }
  }
  return moves
}

export function getLegalMoves(board, side) {
  const moves = []
  for (let i = 0; i < board.length; i++) {
    if (board[i] === side) {
      moves.push(...getMovesForPiece(board, i))
    }
  }
  return moves
}

export function applyMove(state, from, to) {
  if (state.done) return null
  if (state.board[from] !== state.turn || state.board[to] !== EMPTY) return null

  const dr = Math.abs(rowOf(to) - rowOf(from))
  const dc = Math.abs(colOf(to) - colOf(from))
  const dist = Math.max(dr, dc)
  if (dist !== 1 && dist !== 2) return null

  const board = state.board.slice()
  const type = dist === 1 ? 'clone' : 'jump'
  if (type === 'jump') {
    board[from] = EMPTY
  }
  board[to] = state.turn

  const opp = state.turn === RED ? BLUE : RED
  const tr = rowOf(to)
  const tc = colOf(to)
  const infected = []
  for (let r = tr - 1; r <= tr + 1; r++) {
    for (let c = tc - 1; c <= tc + 1; c++) {
      if (!inBounds(r, c)) continue
      const idx = idxOf(r, c)
      if (board[idx] === opp) {
        board[idx] = state.turn
        infected.push(idx)
      }
    }
  }

  const counts = countPieces(board)
  const nextMoves = getLegalMoves(board, opp)
  const curMoves = getLegalMoves(board, state.turn)

  if (counts.empty === 0 || counts.red === 0 || counts.blue === 0 || (nextMoves.length === 0 && curMoves.length === 0)) {
    const winner = counts.red > counts.blue ? RED : counts.blue > counts.red ? BLUE : 0
    return {
      ...state,
      board,
      done: true,
      winner,
      lastMove: { from, to, type, infected },
      passed: false,
      moveCount: state.moveCount + 1,
    }
  }

  if (nextMoves.length === 0) {
    return {
      ...state,
      board,
      turn: state.turn,
      done: false,
      winner: null,
      lastMove: { from, to, type, infected },
      passed: true,
      moveCount: state.moveCount + 1,
    }
  }

  return {
    ...state,
    board,
    turn: opp,
    done: false,
    winner: null,
    lastMove: { from, to, type, infected },
    passed: false,
    moveCount: state.moveCount + 1,
  }
}

function evaluateBoard(board, aiSide) {
  const counts = countPieces(board)
  const my = aiSide === RED ? counts.red : counts.blue
  const opp = aiSide === RED ? counts.blue : counts.red
  if (opp === 0) return 10000
  if (my === 0) return -10000
  return (my - opp) * 10
}

function minimax(state, depth, alpha, beta, aiSide) {
  if (state.done) {
    if (state.winner === aiSide) return 10000 + depth
    if (state.winner === 0) return 0
    return -10000 - depth
  }
  if (depth <= 0) {
    return evaluateBoard(state.board, aiSide)
  }

  const moves = getLegalMoves(state.board, state.turn)
  if (moves.length === 0) {
    return evaluateBoard(state.board, aiSide)
  }

  const maximizing = state.turn === aiSide
  if (maximizing) {
    let best = -Infinity
    for (const m of moves) {
      const next = applyMove(state, m.from, m.to)
      const val = minimax(next, depth - 1, alpha, beta, aiSide)
      if (val > best) best = val
      if (best > alpha) alpha = best
      if (beta <= alpha) break
    }
    return best
  } else {
    let best = Infinity
    for (const m of moves) {
      const next = applyMove(state, m.from, m.to)
      const val = minimax(next, depth - 1, alpha, beta, aiSide)
      if (val < best) best = val
      if (best < beta) beta = best
      if (beta <= alpha) break
    }
    return best
  }
}

export function chooseBotMove(state, level = 'kho') {
  if (state.done) return null
  const moves = getLegalMoves(state.board, state.turn)
  if (moves.length === 0) return null

  // Loại bỏ các nước nhân bản trùng đích để tăng tốc tìm kiếm
  const seenClone = new Set()
  const uniqueMoves = []
  for (const m of moves) {
    if (m.type === 'clone') {
      if (seenClone.has(m.to)) continue
      seenClone.add(m.to)
    }
    uniqueMoves.push(m)
  }

  if (level === 'de') {
    const scored = uniqueMoves.map(m => {
      const next = applyMove(state, m.from, m.to)
      const gain = (next.lastMove?.infected.length || 0) + (m.type === 'clone' ? 1 : 0)
      return { m, score: gain + Math.random() * 4 }
    })
    scored.sort((a, b) => b.score - a.score)
    return scored[0].m
  }

  const aiSide = state.turn
  let bestScore = -Infinity
  let bestMoves = []

  for (const m of uniqueMoves) {
    const next = applyMove(state, m.from, m.to)
    const score = minimax(next, 1, -Infinity, Infinity, aiSide) + (m.type === 'clone' ? 1 : 0)
    if (score > bestScore) {
      bestScore = score
      bestMoves = [m]
    } else if (score === bestScore) {
      bestMoves.push(m)
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)]
}
