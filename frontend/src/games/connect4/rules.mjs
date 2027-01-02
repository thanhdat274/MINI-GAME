export const ROWS = 6
export const COLS = 7

export function createGame(variant = 'classic') {
  return {
    variant: variant === 'popout' ? 'popout' : 'classic',
    board: Array.from({ length: ROWS }, () => Array(COLS).fill(0)),
    turn: 1,
    winner: 0,
    winLine: null,
    draw: false,
    lastMove: null,
    lastAction: null,
    moves: 0,
  }
}

export function cloneBoard(board) {
  return board.map(row => row.slice())
}

export function dropRow(board, col) {
  if (col < 0 || col >= COLS) return -1
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) return r
  }
  return -1
}

export function validCols(board) {
  const cols = []
  for (let c = 0; c < COLS; c++) {
    if (board[0][c] === 0) cols.push(c)
  }
  return cols
}

export function canPopCol(board, col, player) {
  if (col < 0 || col >= COLS) return false
  return board[ROWS - 1][col] === player
}

export function validPopCols(board, player) {
  const cols = []
  for (let c = 0; c < COLS; c++) {
    if (board[ROWS - 1][c] === player) cols.push(c)
  }
  return cols
}

export function findWinLine(board, player) {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ]
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== player) continue
      for (const [dr, dc] of dirs) {
        const line = [[r, c]]
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k
          const nc = c + dc * k
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || board[nr][nc] !== player) break
          line.push([nr, nc])
        }
        if (line.length === 4) return line
      }
    }
  }
  return null
}

export function dropDisc(state, col) {
  if (state.winner || state.draw) return null
  const row = dropRow(state.board, col)
  if (row === -1) return null
  const board = cloneBoard(state.board)
  board[row][col] = state.turn
  const winLine = findWinLine(board, state.turn)
  const winner = winLine ? state.turn : 0
  const moves = state.moves + 1
  const nextTurn = state.turn === 1 ? 2 : 1
  const boardFull = validCols(board).length === 0
  const canNextPop = state.variant === 'popout' && validPopCols(board, nextTurn).length > 0
  const draw = !winner && boardFull && !canNextPop
  return {
    variant: state.variant || 'classic',
    board,
    turn: winner || draw ? state.turn : nextTurn,
    winner,
    winLine,
    draw,
    lastMove: [row, col],
    lastAction: 'drop',
    moves,
  }
}

export function popDisc(state, col) {
  if (state.variant !== 'popout' || state.winner || state.draw) return null
  if (!canPopCol(state.board, col, state.turn)) return null
  const board = cloneBoard(state.board)
  for (let r = ROWS - 1; r > 0; r--) {
    board[r][col] = board[r - 1][col]
  }
  board[0][col] = 0

  const me = state.turn
  const opp = me === 1 ? 2 : 1
  const myWin = findWinLine(board, me)
  const oppWin = findWinLine(board, opp)

  let winner = 0
  let winLine = null
  let draw = false

  if (myWin && oppWin) {
    draw = true
  } else if (myWin) {
    winner = me
    winLine = myWin
  } else if (oppWin) {
    winner = opp
    winLine = oppWin
  }

  return {
    variant: 'popout',
    board,
    turn: winner || draw ? me : opp,
    winner,
    winLine,
    draw,
    lastMove: [ROWS - 1, col],
    lastAction: 'pop',
    moves: state.moves + 1,
  }
}

function scoreWindow(window, ai) {
  const opp = ai === 1 ? 2 : 1
  let aiCount = 0
  let oppCount = 0
  let empty = 0
  for (const v of window) {
    if (v === ai) aiCount++
    else if (v === opp) oppCount++
    else empty++
  }
  if (aiCount === 4) return 10000
  if (aiCount === 3 && empty === 1) return 12
  if (aiCount === 2 && empty === 2) return 3
  if (oppCount === 3 && empty === 1) return -14
  if (oppCount === 2 && empty === 2) return -2
  return 0
}

function evaluate(board, ai) {
  let score = 0
  const centerCol = Math.floor(COLS / 2)
  let centerCount = 0
  for (let r = 0; r < ROWS; r++) {
    if (board[r][centerCol] === ai) centerCount++
  }
  score += centerCount * 4

  // Ngang
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += scoreWindow([board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]], ai)
    }
  }
  // Dọc
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r <= ROWS - 4; r++) {
      score += scoreWindow([board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]], ai)
    }
  }
  // Chéo xuống
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += scoreWindow([board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]], ai)
    }
  }
  // Chéo lên
  for (let r = 3; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += scoreWindow([board[r][c], board[r - 1][c + 1], board[r - 2][c + 2], board[r - 3][c + 3]], ai)
    }
  }
  return score
}

const COL_ORDER = [3, 2, 4, 1, 5, 0, 6]

function minimax(board, depth, alpha, beta, maximizing, ai) {
  const opp = ai === 1 ? 2 : 1
  if (findWinLine(board, ai)) return { score: 100000 + depth }
  if (findWinLine(board, opp)) return { score: -100000 - depth }
  const cols = COL_ORDER.filter(c => board[0][c] === 0)
  if (cols.length === 0) return { score: 0 }
  if (depth === 0) return { score: evaluate(board, ai) }

  if (maximizing) {
    let best = { col: cols[0], score: -Infinity }
    for (const col of cols) {
      const r = dropRow(board, col)
      board[r][col] = ai
      const res = minimax(board, depth - 1, alpha, beta, false, ai)
      board[r][col] = 0
      if (res.score > best.score) best = { col, score: res.score }
      alpha = Math.max(alpha, best.score)
      if (alpha >= beta) break
    }
    return best
  } else {
    let best = { col: cols[0], score: Infinity }
    for (const col of cols) {
      const r = dropRow(board, col)
      board[r][col] = opp
      const res = minimax(board, depth - 1, alpha, beta, true, ai)
      board[r][col] = 0
      if (res.score < best.score) best = { col, score: res.score }
      beta = Math.min(beta, best.score)
      if (alpha >= beta) break
    }
    return best
  }
}

export function bestMove(state, level = 'medium', rng = Math.random) {
  const cols = validCols(state.board)
  if (cols.length === 0 || state.winner || state.draw) return -1
  const ai = state.turn

  if (level === 'easy') {
    for (const col of cols) {
      const next = dropDisc(state, col)
      if (next?.winner === ai && rng() < 0.7) return col
    }
    return cols[Math.floor(rng() * cols.length)]
  }

  const depth = level === 'hard' ? 5 : 3
  const boardCopy = cloneBoard(state.board)
  const { col } = minimax(boardCopy, depth, -Infinity, Infinity, true, ai)
  return col
}

function applyPopInPlace(board, col) {
  const removed = board[ROWS - 1][col]
  for (let r = ROWS - 1; r > 0; r--) board[r][col] = board[r - 1][col]
  board[0][col] = 0
  return removed
}

function undoPopInPlace(board, col, removed) {
  for (let r = 0; r < ROWS - 1; r++) board[r][col] = board[r + 1][col]
  board[ROWS - 1][col] = removed
}

function minimaxPopout(board, depth, alpha, beta, maximizing, ai) {
  const opp = ai === 1 ? 2 : 1
  const aiWin = findWinLine(board, ai)
  const oppWin = findWinLine(board, opp)
  if (aiWin && oppWin) return { score: 0 }
  if (aiWin) return { score: 100000 + depth }
  if (oppWin) return { score: -100000 - depth }

  const cur = maximizing ? ai : opp
  const actions = []
  for (const col of COL_ORDER) {
    if (board[0][col] === 0) actions.push({ type: 'drop', col })
  }
  for (const col of COL_ORDER) {
    if (board[ROWS - 1][col] === cur) actions.push({ type: 'pop', col })
  }
  if (actions.length === 0) return { score: 0 }
  if (depth === 0) return { score: evaluate(board, ai) }

  if (maximizing) {
    let best = { action: actions[0], score: -Infinity }
    for (const action of actions) {
      let res
      if (action.type === 'drop') {
        const r = dropRow(board, action.col)
        board[r][action.col] = ai
        res = minimaxPopout(board, depth - 1, alpha, beta, false, ai)
        board[r][action.col] = 0
      } else {
        const removed = applyPopInPlace(board, action.col)
        res = minimaxPopout(board, depth - 1, alpha, beta, false, ai)
        undoPopInPlace(board, action.col, removed)
      }
      if (res.score > best.score) best = { action, score: res.score }
      alpha = Math.max(alpha, best.score)
      if (alpha >= beta) break
    }
    return best
  } else {
    let best = { action: actions[0], score: Infinity }
    for (const action of actions) {
      let res
      if (action.type === 'drop') {
        const r = dropRow(board, action.col)
        board[r][action.col] = opp
        res = minimaxPopout(board, depth - 1, alpha, beta, true, ai)
        board[r][action.col] = 0
      } else {
        const removed = applyPopInPlace(board, action.col)
        res = minimaxPopout(board, depth - 1, alpha, beta, true, ai)
        undoPopInPlace(board, action.col, removed)
      }
      if (res.score < best.score) best = { action, score: res.score }
      beta = Math.min(beta, best.score)
      if (alpha >= beta) break
    }
    return best
  }
}

export function bestAction(state, level = 'medium', rng = Math.random) {
  if (state.winner || state.draw) return null
  if (state.variant !== 'popout') {
    const col = bestMove(state, level, rng)
    return col >= 0 ? { type: 'drop', col } : null
  }
  const ai = state.turn
  const drops = validCols(state.board).map(col => ({ type: 'drop', col }))
  const pops = validPopCols(state.board, ai).map(col => ({ type: 'pop', col }))
  const all = [...drops, ...pops]
  if (all.length === 0) return null

  if (level === 'easy') {
    for (const a of all) {
      const next = a.type === 'drop' ? dropDisc(state, a.col) : popDisc(state, a.col)
      if (next?.winner === ai && rng() < 0.75) return a
    }
    return all[Math.floor(rng() * all.length)]
  }

  const depth = level === 'hard' ? 4 : 3
  const boardCopy = cloneBoard(state.board)
  const { action } = minimaxPopout(boardCopy, depth, -Infinity, Infinity, true, ai)
  return action || all[0]
}
