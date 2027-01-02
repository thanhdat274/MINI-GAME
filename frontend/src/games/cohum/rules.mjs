export const SIZE = 5
export const TOTAL_GOATS = 20
export const WIN_EATEN = 5

export const TIGER = 'T'
export const GOAT = 'G'

const ORTHO = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]
const DIAG = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
]

export const toRC = idx => [Math.floor(idx / SIZE), idx % SIZE]
export const toIdx = (r, c) => r * SIZE + c
export const inBounds = (r, c) => r >= 0 && r < SIZE && c >= 0 && c < SIZE

export function hasDiagonals(idx) {
  const [r, c] = toRC(idx)
  return (r + c) % 2 === 0
}

export function getDirections(idx) {
  return hasDiagonals(idx) ? [...ORTHO, ...DIAG] : ORTHO
}

export function getNeighbors(idx) {
  const [r, c] = toRC(idx)
  const list = []
  for (const [dr, dc] of getDirections(idx)) {
    const nr = r + dr
    const nc = c + dc
    if (inBounds(nr, nc)) list.push(toIdx(nr, nc))
  }
  return list
}

export function getAllEdges() {
  const edges = []
  for (let i = 0; i < SIZE * SIZE; i++) {
    for (const j of getNeighbors(i)) {
      if (i < j) edges.push([i, j])
    }
  }
  return edges
}

export function createGame() {
  const board = Array(SIZE * SIZE).fill(null)
  board[0] = TIGER
  board[4] = TIGER
  board[20] = TIGER
  board[24] = TIGER
  return {
    board,
    turn: GOAT,
    goatsLeft: TOTAL_GOATS,
    goatsEaten: 0,
    winner: null,
    lastMove: null,
    movesCount: 0,
  }
}

export function getTigerMoves(board, from) {
  if (board[from] !== TIGER) return []
  const [r, c] = toRC(from)
  const moves = []
  for (const [dr, dc] of getDirections(from)) {
    const nr = r + dr
    const nc = c + dc
    if (!inBounds(nr, nc)) continue
    const mid = toIdx(nr, nc)
    if (board[mid] === null) {
      moves.push({ type: 'move', from, to: mid })
    } else if (board[mid] === GOAT) {
      const jr = r + dr * 2
      const jc = c + dc * 2
      if (inBounds(jr, jc)) {
        const to = toIdx(jr, jc)
        if (board[to] === null) {
          moves.push({ type: 'jump', from, mid, to })
        }
      }
    }
  }
  return moves
}

export function getAllTigerMoves(board) {
  const moves = []
  for (let i = 0; i < board.length; i++) {
    if (board[i] === TIGER) moves.push(...getTigerMoves(board, i))
  }
  return moves
}

export function getLegalMoves(state) {
  if (state.winner) return []
  const { board, turn, goatsLeft } = state
  if (turn === GOAT) {
    if (goatsLeft > 0) {
      const moves = []
      for (let i = 0; i < board.length; i++) {
        if (board[i] === null) moves.push({ type: 'place', to: i })
      }
      return moves
    }
    const moves = []
    for (let i = 0; i < board.length; i++) {
      if (board[i] === GOAT) {
        for (const to of getNeighbors(i)) {
          if (board[to] === null) moves.push({ type: 'move', from: i, to })
        }
      }
    }
    return moves
  }
  return getAllTigerMoves(board)
}

export function applyMove(state, move) {
  if (state.winner) return state
  const board = state.board.slice()
  let goatsLeft = state.goatsLeft
  let goatsEaten = state.goatsEaten

  if (move.type === 'place') {
    if (state.turn !== GOAT || goatsLeft <= 0 || board[move.to] !== null) return state
    board[move.to] = GOAT
    goatsLeft -= 1
  } else if (move.type === 'move') {
    if (board[move.from] !== state.turn || board[move.to] !== null) return state
    board[move.to] = state.turn
    board[move.from] = null
  } else if (move.type === 'jump') {
    if (state.turn !== TIGER || board[move.from] !== TIGER || board[move.mid] !== GOAT || board[move.to] !== null) {
      return state
    }
    board[move.to] = TIGER
    board[move.from] = null
    board[move.mid] = null
    goatsEaten += 1
  } else {
    return state
  }

  let winner = null
  if (goatsEaten >= WIN_EATEN) {
    winner = TIGER
  } else if (getAllTigerMoves(board).length === 0) {
    winner = GOAT
  }

  const nextTurn = state.turn === GOAT ? TIGER : GOAT
  const nextState = {
    board,
    turn: nextTurn,
    goatsLeft,
    goatsEaten,
    winner,
    lastMove: move,
    movesCount: state.movesCount + 1,
  }

  // If goats have no legal moves on their turn, tiger wins
  if (!winner && nextTurn === GOAT && getLegalMoves(nextState).length === 0) {
    nextState.winner = TIGER
  }

  return nextState
}

export function evaluateBoard(state) {
  if (state.winner === TIGER) return 10000
  if (state.winner === GOAT) return -10000
  const tigerMoves = getAllTigerMoves(state.board)
  let trapped = 0
  for (let i = 0; i < state.board.length; i++) {
    if (state.board[i] === TIGER && getTigerMoves(state.board, i).length === 0) {
      trapped += 1
    }
  }
  const jumpThreats = tigerMoves.filter(m => m.type === 'jump').length
  // Positive favors Tiger, negative favors Goat
  return state.goatsEaten * 180 + tigerMoves.length * 14 + jumpThreats * 25 - trapped * 90
}

function minimax(state, depth, alpha, beta, maximizing) {
  if (depth === 0 || state.winner) {
    return evaluateBoard(state)
  }
  const moves = getLegalMoves(state)
  if (moves.length === 0) return evaluateBoard(state)

  // Order jumps first for better pruning
  moves.sort((a, b) => (b.type === 'jump' ? 1 : 0) - (a.type === 'jump' ? 1 : 0))

  if (maximizing) {
    let best = -Infinity
    for (const m of moves) {
      const val = minimax(applyMove(state, m), depth - 1, alpha, beta, false)
      if (val > best) best = val
      if (best > alpha) alpha = best
      if (beta <= alpha) break
    }
    return best
  } else {
    let best = Infinity
    for (const m of moves) {
      const val = minimax(applyMove(state, m), depth - 1, alpha, beta, true)
      if (val < best) best = val
      if (best < beta) beta = best
      if (beta <= alpha) break
    }
    return best
  }
}

export function pickAiMove(state, difficulty = 'hard', rng = Math.random) {
  const moves = getLegalMoves(state)
  if (moves.length === 0) return null

  if (difficulty === 'easy') {
    const jumps = moves.filter(m => m.type === 'jump')
    if (jumps.length > 0 && rng() < 0.7) {
      return jumps[Math.floor(rng() * jumps.length)]
    }
    return moves[Math.floor(rng() * moves.length)]
  }

  const maximizing = state.turn === TIGER
  const depth = moves.length > 16 ? 2 : 3
  let bestScore = maximizing ? -Infinity : Infinity
  let bestMoves = []

  for (const m of moves) {
    const next = applyMove(state, m)
    const score = minimax(next, depth - 1, -Infinity, Infinity, !maximizing)
    if (maximizing) {
      if (score > bestScore) {
        bestScore = score
        bestMoves = [m]
      } else if (score === bestScore) {
        bestMoves.push(m)
      }
    } else {
      if (score < bestScore) {
        bestScore = score
        bestMoves = [m]
      } else if (score === bestScore) {
        bestMoves.push(m)
      }
    }
  }
  return bestMoves[Math.floor(rng() * bestMoves.length)]
}
