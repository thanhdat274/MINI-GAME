// Luật chơi Cờ Xoay Bàn (Pentago) — thuần logic, không phụ thuộc DOM/React.

export const SIZE = 6
export const EMPTY = 0
export const P1 = 1 // Trắng
export const P2 = 2 // Đen

// Tọa độ góc trên-trái của 4 ô vuông 3×3: 0 (trên-trái), 1 (trên-phải), 2 (dưới-trái), 3 (dưới-phải).
export const QUADRANTS = [
  { id: 0, r0: 0, c0: 0, label: 'Góc trên trái' },
  { id: 1, r0: 0, c0: 3, label: 'Góc trên phải' },
  { id: 2, r0: 3, c0: 0, label: 'Góc dưới trái' },
  { id: 3, r0: 3, c0: 3, label: 'Góc dưới phải' },
]

export function createBoard() {
  return new Array(SIZE * SIZE).fill(EMPTY)
}

export function createState() {
  return {
    board: createBoard(),
    turn: P1,
    phase: 'place', // 'place' | 'rotate' | 'done'
    winner: null, // null | P1 | P2 | 'draw'
    winLine: [],
    lastCell: null,
    lastRotate: null, // { quadrant, dir }
    moves: 0,
  }
}

export function idx(r, c) {
  return r * SIZE + c
}

// Xoay một góc 3×3 theo chiều kim đồng hồ (dir = 1) hoặc ngược chiều (dir = -1).
export function rotateQuadrant(board, quadrant, dir) {
  const q = QUADRANTS[quadrant]
  if (!q || (dir !== 1 && dir !== -1)) return board.slice()
  const next = board.slice()
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const val = board[idx(q.r0 + r, q.c0 + c)]
      const nr = dir === 1 ? c : 2 - c
      const nc = dir === 1 ? 2 - r : r
      next[idx(q.r0 + nr, q.c0 + nc)] = val
    }
  }
  return next
}

// Tìm tất cả các đường 5 viên thẳng hàng cho một người chơi.
export function findFiveInARow(board, player) {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ]
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[idx(r, c)] !== player) continue
      for (const [dr, dc] of dirs) {
        const line = [idx(r, c)]
        for (let k = 1; k < 5; k++) {
          const nr = r + dr * k
          const nc = c + dc * k
          if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) break
          if (board[idx(nr, nc)] !== player) break
          line.push(idx(nr, nc))
        }
        if (line.length === 5) return line
      }
    }
  }
  return null
}

export function checkOutcome(board) {
  const line1 = findFiveInARow(board, P1)
  const line2 = findFiveInARow(board, P2)
  if (line1 && line2) return { winner: 'draw', winLine: [...line1, ...line2] }
  if (line1) return { winner: P1, winLine: line1 }
  if (line2) return { winner: P2, winLine: line2 }
  if (board.every(cell => cell !== EMPTY)) return { winner: 'draw', winLine: [] }
  return { winner: null, winLine: [] }
}

// Bước 1: Đặt viên bi vào ô trống.
export function placeMarble(state, cell) {
  if (state.phase !== 'place' || state.winner !== null) return state
  if (cell < 0 || cell >= SIZE * SIZE || state.board[cell] !== EMPTY) return state
  const board = state.board.slice()
  board[cell] = state.turn
  const { winner, winLine } = checkOutcome(board)
  if (winner !== null) {
    return {
      ...state,
      board,
      phase: 'done',
      winner,
      winLine,
      lastCell: cell,
      moves: state.moves + 1,
    }
  }
  return {
    ...state,
    board,
    phase: 'rotate',
    lastCell: cell,
    moves: state.moves + 1,
  }
}

// Bước 2: Xoay một góc 3×3 90° theo chiều (1) hoặc ngược chiều (-1).
export function applyRotate(state, quadrant, dir) {
  if (state.phase !== 'rotate' || state.winner !== null) return state
  if (quadrant < 0 || quadrant > 3 || (dir !== 1 && dir !== -1)) return state
  const board = rotateQuadrant(state.board, quadrant, dir)
  const { winner, winLine } = checkOutcome(board)
  if (winner !== null) {
    return {
      ...state,
      board,
      phase: 'done',
      winner,
      winLine,
      lastRotate: { quadrant, dir },
    }
  }
  return {
    ...state,
    board,
    turn: state.turn === P1 ? P2 : P1,
    phase: 'place',
    lastRotate: { quadrant, dir },
  }
}

// Đánh giá bàn cờ cho AI.
function evaluateBoard(board, me) {
  const opp = me === P1 ? P2 : P1
  const out = checkOutcome(board)
  if (out.winner === me) return 100000
  if (out.winner === opp) return -100000
  if (out.winner === 'draw') return 0

  let score = 0
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ]
  // Đánh giá mọi đoạn 5 ô liên tiếp
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      for (const [dr, dc] of dirs) {
        const er = r + dr * 4
        const ec = c + dc * 4
        if (er < 0 || er >= SIZE || ec < 0 || ec >= SIZE) continue
        let myCount = 0
        let oppCount = 0
        for (let k = 0; k < 5; k++) {
          const v = board[idx(r + dr * k, c + dc * k)]
          if (v === me) myCount++
          else if (v === opp) oppCount++
        }
        if (myCount > 0 && oppCount === 0) {
          score += myCount === 4 ? 500 : myCount === 3 ? 60 : myCount === 2 ? 10 : 1
        } else if (oppCount > 0 && myCount === 0) {
          score -= oppCount === 4 ? 700 : oppCount === 3 ? 80 : oppCount === 2 ? 12 : 1
        }
      }
    }
  }
  // Ưu tiên tâm các góc 3×3 (vị trí không đổi khi xoay)
  const centers = [idx(1, 1), idx(1, 4), idx(4, 1), idx(4, 4)]
  for (const ci of centers) {
    if (board[ci] === me) score += 18
    else if (board[ci] === opp) score -= 18
  }
  return score
}

// Chọn nước đi (đặt bi + xoay góc) cho AI.
export function chooseAIMove(state, level = 'hard', rng = Math.random) {
  const me = state.turn
  const empties = []
  for (let i = 0; i < SIZE * SIZE; i++) {
    if (state.board[i] === EMPTY) empties.push(i)
  }
  if (empties.length === 0) return null

  // Kiểm tra thắng ngay sau bước đặt bi
  for (const cell of empties) {
    const placed = placeMarble(state, cell)
    if (placed.winner === me) return { cell, quadrant: 0, dir: 1 }
  }

  if (level === 'easy') {
    // Dễ: thỉnh thoảng thấy nước thắng sau khi xoay, còn lại chọn ngẫu nhiên có ưu tiên nhẹ
    const sample = empties.slice().sort(() => rng() - 0.5).slice(0, 8)
    for (const cell of sample) {
      const placed = placeMarble(state, cell)
      if (placed.phase !== 'rotate') continue
      for (let q = 0; q < 4; q++) {
        for (const dir of [1, -1]) {
          const rotated = applyRotate(placed, q, dir)
          if (rotated.winner === me) return { cell, quadrant: q, dir }
        }
      }
    }
    const cell = empties[Math.floor(rng() * empties.length)]
    const quadrant = Math.floor(rng() * 4)
    const dir = rng() < 0.5 ? 1 : -1
    return { cell, quadrant, dir }
  }

  // Khó: đánh giá tất cả cặp (ô trống, góc xoay, hướng xoay)
  let bestScore = -Infinity
  let bestMoves = []
  for (const cell of empties) {
    const placed = placeMarble(state, cell)
    if (placed.winner !== null) {
      const sc = placed.winner === me ? 100000 : placed.winner === 'draw' ? 0 : -100000
      if (sc > bestScore) {
        bestScore = sc
        bestMoves = [{ cell, quadrant: 0, dir: 1 }]
      }
      continue
    }
    for (let q = 0; q < 4; q++) {
      for (const dir of [1, -1]) {
        const rotated = applyRotate(placed, q, dir)
        const sc = evaluateBoard(rotated.board, me)
        if (sc > bestScore) {
          bestScore = sc
          bestMoves = [{ cell, quadrant: q, dir }]
        } else if (sc === bestScore) {
          bestMoves.push({ cell, quadrant: q, dir })
        }
      }
    }
  }
  return bestMoves[Math.floor(rng() * bestMoves.length)] || { cell: empties[0], quadrant: 0, dir: 1 }
}
