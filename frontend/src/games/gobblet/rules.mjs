export const P1 = 1
export const P2 = 2
export const SIZES = [1, 2, 3] // 1: Nhỏ, 2: Vừa, 3: Lớn
export const SIZE_NAMES = { 1: 'Nhỏ', 2: 'Vừa', 3: 'Lớn' }

export const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

export function opponent(p) {
  return p === P1 ? P2 : P1
}

export function createInitialState() {
  return {
    board: Array.from({ length: 9 }, () => []),
    reserve: {
      [P1]: { 1: 2, 2: 2, 3: 2 },
      [P2]: { 1: 2, 2: 2, 3: 2 },
    },
    turn: P1,
    moves: 0,
    done: false,
    winner: 0,
    winLine: null,
    winReason: null, // 'line' | 'uncovered'
  }
}

export function topPiece(board, idx) {
  const stack = board[idx]
  return stack && stack.length > 0 ? stack[stack.length - 1] : null
}

export function findWinLine(board, player) {
  for (const line of LINES) {
    const a = topPiece(board, line[0])
    const b = topPiece(board, line[1])
    const c = topPiece(board, line[2])
    if (a && b && c && a.player === player && b.player === player && c.player === player) {
      return line
    }
  }
  return null
}

export function canPlaceOn(board, to, size) {
  if (to < 0 || to >= 9) return false
  const top = topPiece(board, to)
  return !top || top.size < size
}

export function getValidTargetsForReserve(state, size) {
  if (state.done) return []
  if ((state.reserve[state.turn][size] || 0) <= 0) return []
  const out = []
  for (let i = 0; i < 9; i++) {
    if (canPlaceOn(state.board, i, size)) out.push(i)
  }
  return out
}

export function getValidTargetsForBoard(state, from) {
  if (state.done || from < 0 || from >= 9) return []
  const top = topPiece(state.board, from)
  if (!top || top.player !== state.turn) return []
  const out = []
  for (let i = 0; i < 9; i++) {
    if (i !== from && canPlaceOn(state.board, i, top.size)) out.push(i)
  }
  return out
}

export function getAllValidMoves(state) {
  if (state.done) return []
  const moves = []
  for (const size of SIZES) {
    if (state.reserve[state.turn][size] > 0) {
      for (const to of getValidTargetsForReserve(state, size)) {
        moves.push({ type: 'place', size, to })
      }
    }
  }
  for (let from = 0; from < 9; from++) {
    const top = topPiece(state.board, from)
    if (top && top.player === state.turn) {
      for (const to of getValidTargetsForBoard(state, from)) {
        moves.push({ type: 'move', from, to })
      }
    }
  }
  return moves
}

export function applyMove(state, move) {
  if (state.done || !move) return state
  const board = state.board.map(stack => stack.slice())
  const reserve = {
    [P1]: { ...state.reserve[P1] },
    [P2]: { ...state.reserve[P2] },
  }
  const me = state.turn
  const opp = opponent(me)

  if (move.type === 'place') {
    if ((reserve[me][move.size] || 0) <= 0) return state
    if (!canPlaceOn(board, move.to, move.size)) return state
    reserve[me][move.size] -= 1
    board[move.to].push({ player: me, size: move.size })
  } else if (move.type === 'move') {
    const top = topPiece(board, move.from)
    if (!top || top.player !== me) return state
    if (move.from === move.to || !canPlaceOn(board, move.to, top.size)) return state
    const lifted = board[move.from].pop()

    // Luật lộ hàng 3: nếu nhấc quân làm lộ hàng 3 của đối thủ thì đối thủ thắng ngay
    const uncoveredLine = findWinLine(board, opp)
    if (uncoveredLine) {
      return {
        ...state,
        board,
        reserve,
        moves: state.moves + 1,
        done: true,
        winner: opp,
        winLine: uncoveredLine,
        winReason: 'uncovered',
      }
    }

    board[move.to].push(lifted)
  } else {
    return state
  }

  const myWin = findWinLine(board, me)
  if (myWin) {
    return {
      ...state,
      board,
      reserve,
      moves: state.moves + 1,
      done: true,
      winner: me,
      winLine: myWin,
      winReason: 'line',
    }
  }

  const oppWin = findWinLine(board, opp)
  if (oppWin) {
    return {
      ...state,
      board,
      reserve,
      moves: state.moves + 1,
      done: true,
      winner: opp,
      winLine: oppWin,
      winReason: 'line',
    }
  }

  return {
    ...state,
    board,
    reserve,
    turn: opp,
    moves: state.moves + 1,
  }
}

function evaluateBoard(state, bot) {
  const opp = opponent(bot)
  if (state.done) {
    if (state.winner === bot) return 10000
    if (state.winner === opp) return -10000
    return 0
  }

  let score = 0
  // Điểm ô trung tâm & góc
  const center = topPiece(state.board, 4)
  if (center) score += (center.player === bot ? 1 : -1) * (10 + center.size * 4)

  for (let i = 0; i < 9; i++) {
    const p = topPiece(state.board, i)
    if (p) score += (p.player === bot ? 1 : -1) * (p.size * 3)
  }

  for (const line of LINES) {
    let myCount = 0
    let oppCount = 0
    for (const idx of line) {
      const p = topPiece(state.board, idx)
      if (!p) continue
      if (p.player === bot) myCount++
      else oppCount++
    }
    if (myCount === 2 && oppCount === 0) score += 28
    if (oppCount === 2 && myCount === 0) score -= 32
  }

  return score
}

function minimax(state, depth, alpha, beta, maximizing, bot) {
  if (state.done || depth === 0) {
    return evaluateBoard(state, bot) + (state.done && state.winner === bot ? depth * 10 : 0)
  }

  const moves = getAllValidMoves(state)
  if (moves.length === 0) return 0

  if (maximizing) {
    let best = -Infinity
    for (const m of moves) {
      const next = applyMove(state, m)
      const val = minimax(next, depth - 1, alpha, beta, false, bot)
      if (val > best) best = val
      if (best > alpha) alpha = best
      if (beta <= alpha) break
    }
    return best
  } else {
    let best = Infinity
    for (const m of moves) {
      const next = applyMove(state, m)
      const val = minimax(next, depth - 1, alpha, beta, true, bot)
      if (val < best) best = val
      if (best < beta) beta = best
      if (beta <= alpha) break
    }
    return best
  }
}

export function chooseBotMove(state, level = 'kho') {
  const moves = getAllValidMoves(state)
  if (moves.length === 0) return null
  const bot = state.turn

  // Thắng ngay lập tức
  for (const m of moves) {
    const next = applyMove(state, m)
    if (next.done && next.winner === bot) return m
  }

  if (level === 'de') {
    const safe = moves.filter(m => {
      const next = applyMove(state, m)
      return !(next.done && next.winner !== bot)
    })
    const pool = safe.length > 0 ? safe : moves
    return pool[Math.floor(Math.random() * pool.length)]
  }

  let bestScore = -Infinity
  let bestMoves = []
  for (const m of moves) {
    const next = applyMove(state, m)
    const val = minimax(next, 2, -Infinity, Infinity, false, bot)
    if (val > bestScore) {
      bestScore = val
      bestMoves = [m]
    } else if (val === bestScore) {
      bestMoves.push(m)
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)]
}
