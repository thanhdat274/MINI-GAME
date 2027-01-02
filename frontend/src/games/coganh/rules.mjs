// Luật chơi Cờ gánh truyền thống Việt Nam — bàn 5×5 giao điểm (25 điểm, chỉ số 0..24).

export const SIZE = 5
export const POINTS = SIZE * SIZE
export const RED = 'R'
export const BLUE = 'B'
export const MAX_QUIET_MOVES = 100

export const rowOf = index => Math.floor(index / SIZE)
export const colOf = index => index % SIZE
export const indexOf = (row, col) => row * SIZE + col
export const inBounds = (row, col) => row >= 0 && row < SIZE && col >= 0 && col < SIZE
export const hasDiagonals = index => (rowOf(index) + colOf(index)) % 2 === 0
export const other = side => (side === RED ? BLUE : RED)

// Danh sách láng giềng hợp lệ cho từng giao điểm 0..24.
// Ngang/dọc luôn nối; chéo nối khi (r + c) % 2 === 0.
const ORTHO = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]]

export const NEIGHBORS = Array.from({ length: POINTS }, (_, index) => {
  const r = rowOf(index)
  const c = colOf(index)
  const dirs = (r + c) % 2 === 0 ? [...ORTHO, ...DIAG] : ORTHO
  const list = []
  for (const [dr, dc] of dirs) {
    const nr = r + dr
    const nc = c + dc
    if (inBounds(nr, nc)) list.push(indexOf(nr, nc))
  }
  return Object.freeze(list)
})

// Các cạnh [a, b] (a < b) dùng để vẽ bàn cờ.
export const EDGES = (() => {
  const pairs = []
  for (let a = 0; a < POINTS; a++) {
    for (const b of NEIGHBORS[a]) {
      if (a < b) pairs.push([a, b])
    }
  }
  return Object.freeze(pairs)
})()

// Trọng số vị trí cho AI: tâm bàn và các giao điểm chéo (8 hướng) có giá trị chiến lược cao hơn.
const POS_WEIGHT = Array.from({ length: POINTS }, (_, i) => {
  const r = rowOf(i)
  const c = colOf(i)
  const dist = Math.abs(r - 2) + Math.abs(c - 2)
  const centerBonus = (4 - dist) * 2
  const diagBonus = (r + c) % 2 === 0 ? 3 : 0
  return centerBonus + diagBonus
})

// Thế cờ khởi đầu chuẩn đối xứng 8 vs 8:
// Đỏ (R, đi trước) ở phía dưới: hàng 4 (0..4), hàng 3 (0, 4), hàng 2 (4).
// Xanh (B) ở phía trên: hàng 0 (0..4), hàng 1 (0, 4), hàng 2 (0).
export function createInitialBoard() {
  const board = Array(POINTS).fill(null)
  const redSpots = [20, 21, 22, 23, 24, 15, 19, 14]
  const blueSpots = [0, 1, 2, 3, 4, 5, 9, 10]
  for (const i of redSpots) board[i] = RED
  for (const i of blueSpots) board[i] = BLUE
  return board
}

// open: bật luật "thế mở" — vừa dời quân ra mà để đối phương vào đó gánh được thì đối phương bắt buộc phải gánh.
export function createInitialState(firstTurn = RED, open = false) {
  return {
    board: createInitialBoard(),
    turn: firstTurn,
    open,
    forced: [],
    lastMove: null,
    quietMoves: 0,
    movesCount: 0,
    done: false,
    winner: null,
  }
}

export function countPieces(board) {
  let R = 0
  let B = 0
  for (let i = 0; i < POINTS; i++) {
    if (board[i] === RED) R++
    else if (board[i] === BLUE) B++
  }
  return { R, B }
}

export function getValidDestinations(board, from) {
  if (from < 0 || from >= POINTS || !board[from]) return []
  return NEIGHBORS[from].filter(to => board[to] === null)
}

export function getLegalMoves(board, side) {
  const moves = []
  for (let from = 0; from < POINTS; from++) {
    if (board[from] !== side) continue
    for (const to of NEIGHBORS[from]) {
      if (board[to] === null) moves.push({ from, to })
    }
  }
  return moves
}

// Tìm các quân địch bị Gánh khi mover vừa đi vào điểm `to`.
export function findGanhCaptures(board, to, mover) {
  const enemy = other(mover)
  const r = rowOf(to)
  const c = colOf(to)
  const axes = (r + c) % 2 === 0
    ? [[[0, -1], [0, 1]], [[-1, 0], [1, 0]], [[-1, -1], [1, 1]], [[-1, 1], [1, -1]]]
    : [[[0, -1], [0, 1]], [[-1, 0], [1, 0]]]

  const captured = []
  for (const [[dr1, dc1], [dr2, dc2]] of axes) {
    const r1 = r + dr1
    const c1 = c + dc1
    const r2 = r + dr2
    const c2 = c + dc2
    if (!inBounds(r1, c1) || !inBounds(r2, c2)) continue
    const p1 = indexOf(r1, c1)
    const p2 = indexOf(r2, c2)
    if (board[p1] === enemy && board[p2] === enemy) {
      captured.push(p1, p2)
    }
  }
  return captured
}

// Thế mở: các nước bắt buộc của `side` khi đối phương vừa dời quân khỏi `vacated`.
export function findForcedMoves(board, vacated, side) {
  if (findGanhCaptures(board, vacated, side).length === 0) return []
  return NEIGHBORS[vacated].filter(from => board[from] === side).map(from => ({ from, to: vacated }))
}

// Các nước được đi ở lượt này, đã tính thế mở.
export function getTurnMoves(state) {
  return state.forced?.length ? state.forced : getLegalMoves(state.board, state.turn)
}

// Tìm các quân địch bị Chẹt / Vây (thành phần liên thông của địch không còn điểm trống kề nào).
export function findVayCaptures(board, mover) {
  const enemy = other(mover)
  const visited = new Uint8Array(POINTS)
  const captured = []

  for (let i = 0; i < POINTS; i++) {
    if (board[i] !== enemy || visited[i]) continue
    const component = []
    const queue = [i]
    visited[i] = 1
    let hasLiberty = false

    for (let q = 0; q < queue.length; q++) {
      const cur = queue[q]
      component.push(cur)
      for (const nxt of NEIGHBORS[cur]) {
        const cell = board[nxt]
        if (cell === null) {
          hasLiberty = true
        } else if (cell === enemy && !visited[nxt]) {
          visited[nxt] = 1
          queue.push(nxt)
        }
      }
    }

    if (!hasLiberty) {
      for (const idx of component) captured.push(idx)
    }
  }

  return captured
}

export function applyMove(state, from, to) {
  if (state.done) return null
  if (from < 0 || from >= POINTS || to < 0 || to >= POINTS) return null
  const mover = state.turn
  if (state.board[from] !== mover || state.board[to] !== null) return null
  if (!NEIGHBORS[from].includes(to)) return null
  if (state.forced?.length && !state.forced.some(move => move.from === from && move.to === to)) return null

  const board = state.board.slice()
  board[from] = null
  board[to] = mover

  // 1. Gánh trước
  const ganh = findGanhCaptures(board, to, mover)
  for (const idx of ganh) board[idx] = mover

  // 2. Chẹt / Vây sau
  const vay = findVayCaptures(board, mover)
  for (const idx of vay) board[idx] = mover

  const captured = [...ganh, ...vay]
  const enemy = other(mover)
  const counts = countPieces(board)
  const quietMoves = captured.length > 0 ? 0 : state.quietMoves + 1
  const movesCount = state.movesCount + 1

  let done = false
  let winner = null

  if (counts[enemy] === 0 || getLegalMoves(board, enemy).length === 0) {
    done = true
    winner = mover
  } else if (quietMoves >= MAX_QUIET_MOVES) {
    done = true
    winner = null
  }

  // Nước đi có ăn quân thì không tính là mở.
  const forced = state.open && !done && captured.length === 0 ? findForcedMoves(board, from, enemy) : []

  return {
    board,
    turn: enemy,
    open: Boolean(state.open),
    forced,
    lastMove: { from, to, mover, ganh, vay, captured },
    quietMoves,
    movesCount,
    done,
    winner,
  }
}

// Hàm lượng giá bàn cờ theo góc nhìn của `perspective`.
export function evaluateState(state, perspective) {
  const foe = other(perspective)
  if (state.done) {
    if (state.winner === perspective) return 10000 - state.movesCount
    if (state.winner === foe) return -10000 + state.movesCount
    return 0
  }

  let myPieces = 0
  let foePieces = 0
  let myPos = 0
  let foePos = 0
  let myMob = 0
  let foeMob = 0

  const { board } = state
  for (let i = 0; i < POINTS; i++) {
    const cell = board[i]
    if (!cell) continue
    let liberties = 0
    for (const n of NEIGHBORS[i]) {
      if (board[n] === null) liberties++
    }
    if (cell === perspective) {
      myPieces++
      myPos += POS_WEIGHT[i]
      myMob += liberties
    } else {
      foePieces++
      foePos += POS_WEIGHT[i]
      foeMob += liberties
    }
  }

  return (myPieces - foePieces) * 120 + (myPos - foePos) * 3 + (myMob - foeMob) * 5
}

function orderMoves(state, moves) {
  return moves
    .map(move => {
      const next = applyMove(state, move.from, move.to)
      const capScore = next.lastMove.captured.length * 100 + POS_WEIGHT[move.to]
      return { move, next, capScore }
    })
    .sort((a, b) => b.capScore - a.capScore)
}

function alphaBeta(state, depth, alpha, beta, perspective, maximizing) {
  if (depth === 0 || state.done) {
    return evaluateState(state, perspective)
  }

  const moves = getTurnMoves(state)
  if (moves.length === 0) {
    return evaluateState(state, perspective)
  }

  const ordered = orderMoves(state, moves)

  if (maximizing) {
    let best = -Infinity
    for (const { next } of ordered) {
      const score = alphaBeta(next, depth - 1, alpha, beta, perspective, false)
      if (score > best) best = score
      if (best > alpha) alpha = best
      if (beta <= alpha) break
    }
    return best
  } else {
    let best = Infinity
    for (const { next } of ordered) {
      const score = alphaBeta(next, depth - 1, alpha, beta, perspective, true)
      if (score < best) best = score
      if (best < beta) beta = best
      if (beta <= alpha) break
    }
    return best
  }
}

export function chooseBotMove(state, level = 'vua', rng = Math.random) {
  if (state.done) return null
  const moves = getTurnMoves(state)
  if (moves.length === 0) return null
  if (moves.length === 1) return moves[0]

  const perspective = state.turn

  // Dễ: ưu tiên ăn quân nếu có (65% cơ hội), còn lại đi ngẫu nhiên.
  if (level === 'de') {
    const scored = orderMoves(state, moves)
    const captures = scored.filter(item => item.next.lastMove.captured.length > 0)
    if (captures.length > 0 && rng() < 0.65) {
      return captures[Math.floor(rng() * captures.length)].move
    }
    return moves[Math.floor(rng() * moves.length)]
  }

  // Vừa: 1-ply lookahead theo lượng giá + chút ngẫu nhiên nhỏ khi điểm gần bằng nhau.
  if (level === 'vua') {
    let bestScore = -Infinity
    let bestMoves = []
    for (const move of moves) {
      const next = applyMove(state, move.from, move.to)
      const score = evaluateState(next, perspective) + (rng() - 0.5) * 4
      if (score > bestScore) {
        bestScore = score
        bestMoves = [move]
      } else if (score === bestScore) {
        bestMoves.push(move)
      }
    }
    return bestMoves[Math.floor(rng() * bestMoves.length)]
  }

  // Khó: minimax + alpha-beta độ sâu 3 (tính quân số + kiểm soát trung tâm + độ linh hoạt).
  const ordered = orderMoves(state, moves)
  let bestScore = -Infinity
  let bestMoves = []
  let alpha = -Infinity
  const beta = Infinity

  for (const { move, next } of ordered) {
    const score = alphaBeta(next, 2, alpha, beta, perspective, false)
    if (score > bestScore) {
      bestScore = score
      bestMoves = [move]
    } else if (score === bestScore) {
      bestMoves.push(move)
    }
    if (bestScore > alpha) alpha = bestScore
  }

  return bestMoves[Math.floor(rng() * bestMoves.length)]
}
