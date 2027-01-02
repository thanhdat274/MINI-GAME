// Logic thuần cho trò Giải tranh số (Nonogram / Picross) — không phụ thuộc React hay DOM.

export function lineRuns(line) {
  const runs = []
  let count = 0
  for (let i = 0; i < line.length; i++) {
    if (line[i] === 1) {
      count++
    } else if (count > 0) {
      runs.push(count)
      count = 0
    }
  }
  if (count > 0) runs.push(count)
  return runs.length ? runs : [0]
}

export function computeClues(grid) {
  const height = grid.length
  const width = height ? grid[0].length : 0
  const rows = grid.map(row => lineRuns(row))
  const cols = []
  for (let c = 0; c < width; c++) {
    const col = []
    for (let r = 0; r < height; r++) col.push(grid[r][c])
    cols.push(lineRuns(col))
  }
  return { rows, cols }
}

export function isLineSatisfied(line, clue) {
  const runs = lineRuns(line)
  if (runs.length !== clue.length) return false
  for (let i = 0; i < runs.length; i++) {
    if (runs[i] !== clue[i]) return false
  }
  return true
}

export function freshGame(puzzle, lives = 3) {
  const size = puzzle.size
  return {
    puzzle,
    size,
    clues: computeClues(puzzle.grid),
    board: Array.from({ length: size }, () => Array(size).fill(0)), // 0 = trống, 1 = tô, 2 = đánh dấu X
    lives,
    maxLives: lives,
    mistakes: 0,
    hints: 0,
    status: 'playing', // 'playing' | 'won' | 'lost'
    lastMistake: null,
    lastHint: null,
  }
}

export function getCol(board, c) {
  const col = []
  for (let r = 0; r < board.length; r++) col.push(board[r][c])
  return col
}

export function isSolved(state) {
  const { puzzle, board, size } = state
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const target = puzzle.grid[r][c]
      const cell = board[r][c]
      if (target === 1 && cell !== 1) return false
      if (target === 0 && cell === 1) return false
    }
  }
  return true
}

function autoCrossCompletedLines(board, clues, r, c) {
  const size = board.length
  if (isLineSatisfied(board[r], clues.rows[r])) {
    for (let j = 0; j < size; j++) {
      if (board[r][j] === 0) board[r][j] = 2
    }
  }
  if (isLineSatisfied(getCol(board, c), clues.cols[c])) {
    for (let i = 0; i < size; i++) {
      if (board[i][c] === 0) board[i][c] = 2
    }
  }
}

export function countProgress(state) {
  const { puzzle, board, size } = state
  let filled = 0
  let total = 0
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (puzzle.grid[r][c] === 1) {
        total++
        if (board[r][c] === 1) filled++
      }
    }
  }
  return { filled, total }
}

// Áp dụng thao tác lên ô (r, c):
// - tool === 'fill': tô ô; nếu sai đáp án thì trừ 1 tim và tự đánh dấu X (2).
// - tool === 'cross': đánh dấu X (2) hoặc bỏ đánh dấu X (0). Nếu truyền forceCross (0 hoặc 2) thì dùng giá trị đó (tiện cho kéo chuột/ngón tay).
export function applyCell(state, r, c, tool = 'fill', forceCross = null) {
  if (state.status !== 'playing') return state
  if (r < 0 || r >= state.size || c < 0 || c >= state.size) return state

  const cur = state.board[r][c]

  if (tool === 'cross') {
    if (cur === 1) return state
    const nextVal = forceCross === 0 || forceCross === 2 ? forceCross : (cur === 2 ? 0 : 2)
    if (nextVal === cur) return state
    const board = state.board.map(row => [...row])
    board[r][c] = nextVal
    return {
      ...state,
      board,
      lastMistake: null,
      lastHint: null,
    }
  }

  // tool === 'fill'
  if (cur !== 0) return state

  const board = state.board.map(row => [...row])
  const correct = state.puzzle.grid[r][c] === 1

  if (correct) {
    board[r][c] = 1
    autoCrossCompletedLines(board, state.clues, r, c)
    const next = {
      ...state,
      board,
      lastMistake: null,
      lastHint: null,
    }
    if (isSolved(next)) {
      return { ...next, status: 'won' }
    }
    return next
  }

  // Tô nhầm ô trống -> trừ 1 tim, đánh dấu X
  board[r][c] = 2
  const lives = Math.max(0, state.lives - 1)
  return {
    ...state,
    board,
    lives,
    mistakes: state.mistakes + 1,
    status: lives <= 0 ? 'lost' : 'playing',
    lastMistake: { r, c },
    lastHint: null,
  }
}

export function useHint(state, rand = Math.random) {
  if (state.status !== 'playing') return state
  const candidates = []
  for (let r = 0; r < state.size; r++) {
    for (let c = 0; c < state.size; c++) {
      if (state.puzzle.grid[r][c] === 1 && state.board[r][c] !== 1) {
        candidates.push([r, c])
      }
    }
  }
  if (!candidates.length) return state

  const [r, c] = candidates[Math.floor(rand() * candidates.length)]
  const board = state.board.map(row => [...row])
  board[r][c] = 1
  autoCrossCompletedLines(board, state.clues, r, c)

  const next = {
    ...state,
    board,
    hints: state.hints + 1,
    lastMistake: null,
    lastHint: { r, c },
  }
  if (isSolved(next)) {
    return { ...next, status: 'won' }
  }
  return next
}

// Tranh chung mỗi ngày: chỉ có số gợi ý, không biết ô nào đúng. Tô nhầm thì tự bấm lại để xóa.
export const DAILY_SIZE = 10
export function dailyState(clues, board) {
  const size = clues.rows.length
  return {
    puzzle: {}, size, clues,
    board: board || Array.from({ length: size }, () => Array(size).fill(0)),
    status: 'playing', lastMistake: null, lastHint: null,
  }
}
export function markCell(state, r, c, value) {
  if (state.board[r][c] === value) return state
  const board = state.board.map(row => [...row])
  board[r][c] = value
  return { ...state, board }
}
export const fitsClues = (board, clues) =>
  clues.rows.every((clue, r) => isLineSatisfied(board[r], clue)) &&
  clues.cols.every((clue, c) => isLineSatisfied(getCol(board, c), clue))
