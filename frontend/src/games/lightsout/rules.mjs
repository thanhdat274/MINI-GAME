// Luật chơi Cờ Đèn Tắt (Lights Out) — hàm thuần

export function toggleCells(board, size, index) {
  const next = [...board]
  const r = Math.floor(index / size)
  const c = index % size
  const coords = [
    [r, c],
    [r - 1, c],
    [r + 1, c],
    [r, c - 1],
    [r, c + 1],
  ]
  for (const [nr, nc] of coords) {
    if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
      const idx = nr * size + nc
      next[idx] = !next[idx]
    }
  }
  return next
}

export function isSolved(board) {
  return board.every(cell => !cell)
}

export function countLit(board) {
  let c = 0
  for (const cell of board) if (cell) c++
  return c
}

// Sinh màn bằng cách bấm ngẫu nhiên ngược từ bàn tắt hoàn toàn => 100% có lời giải
export function createGame(size = 5, rng = Math.random) {
  const n = Math.max(4, Math.min(6, Math.floor(size)))
  const total = n * n
  const minClicks = n === 4 ? 5 : n === 5 ? 7 : 9
  const maxClicks = n === 4 ? 8 : n === 5 ? 11 : 14
  const clicksCount = minClicks + Math.floor(rng() * (maxClicks - minClicks + 1))

  // Chọn ngẫu nhiên các ô không trùng nhau
  const indices = Array.from({ length: total }, (_, i) => i)
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = indices[i]
    indices[i] = indices[j]
    indices[j] = tmp
  }

  let board = Array(total).fill(false)
  let solution = []
  for (let i = 0; i < clicksCount; i++) {
    const idx = indices[i]
    board = toggleCells(board, n, idx)
    solution.push(idx)
  }

  // Đảm bảo bàn không vô tình tắt hết
  if (isSolved(board)) {
    board = toggleCells(board, n, 0)
    if (solution.includes(0)) {
      solution = solution.filter(x => x !== 0)
    } else {
      solution.push(0)
    }
  }

  return {
    size: n,
    initialBoard: [...board],
    initialSolution: [...solution],
    board,
    solution, // tập các ô cần bấm để tắt toàn bộ đèn từ trạng thái hiện tại
    moves: 0,
    history: [], // danh sách index đã bấm
    status: 'playing', // 'playing' | 'won'
  }
}

export function pressCell(state, index) {
  if (state.status === 'won') return state
  if (index < 0 || index >= state.size * state.size) return state

  const nextBoard = toggleCells(state.board, state.size, index)
  // Tính chất XOR: bấm ô có trong solution thì xóa, không có thì thêm
  const has = state.solution.includes(index)
  const nextSolution = has
    ? state.solution.filter(x => x !== index)
    : [...state.solution, index]

  const won = isSolved(nextBoard)
  return {
    ...state,
    board: nextBoard,
    solution: nextSolution,
    moves: state.moves + 1,
    history: [...state.history, index],
    status: won ? 'won' : 'playing',
  }
}

export function undoPress(state) {
  if (state.history.length === 0) return state
  const lastIdx = state.history[state.history.length - 1]
  const prevBoard = toggleCells(state.board, state.size, lastIdx)
  const has = state.solution.includes(lastIdx)
  const prevSolution = has
    ? state.solution.filter(x => x !== lastIdx)
    : [...state.solution, lastIdx]

  return {
    ...state,
    board: prevBoard,
    solution: prevSolution,
    moves: Math.max(0, state.moves - 1),
    history: state.history.slice(0, -1),
    status: 'playing',
  }
}

export function resetGame(state) {
  return {
    ...state,
    board: [...state.initialBoard],
    solution: [...state.initialSolution],
    moves: 0,
    history: [],
    status: 'playing',
  }
}

export function getHint(state) {
  if (state.status === 'won' || state.solution.length === 0) return null
  return state.solution[0]
}
