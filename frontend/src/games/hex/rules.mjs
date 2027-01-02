export const EMPTY = 0
export const RED = 1 // Nối cạnh trên (row 0) xuống cạnh dưới (row size-1)
export const BLUE = 2 // Nối cạnh trái (col 0) sang cạnh phải (col size-1)

export const DIRS = [
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
]

export const idxOf = (r, c, size) => r * size + c
export const rowOf = (idx, size) => Math.floor(idx / size)
export const colOf = (idx, size) => idx % size
export const inBounds = (r, c, size) => r >= 0 && r < size && c >= 0 && c < size

export function getNeighbors(idx, size) {
  const r = rowOf(idx, size)
  const c = colOf(idx, size)
  const list = []
  for (const [dr, dc] of DIRS) {
    const nr = r + dr
    const nc = c + dc
    if (inBounds(nr, nc, size)) list.push(idxOf(nr, nc, size))
  }
  return list
}

export function createInitialState(size = 7) {
  return {
    size,
    board: new Array(size * size).fill(EMPTY),
    turn: RED,
    done: false,
    winner: null,
    winPath: [],
    lastMove: -1,
    moveCount: 0,
  }
}

export function findWinningPath(board, size, player) {
  const n = size * size
  const parent = new Int32Array(n).fill(-2)
  const queue = []

  if (player === RED) {
    for (let c = 0; c < size; c++) {
      const idx = idxOf(0, c, size)
      if (board[idx] === RED) {
        parent[idx] = -1
        queue.push(idx)
      }
    }
  } else {
    for (let r = 0; r < size; r++) {
      const idx = idxOf(r, 0, size)
      if (board[idx] === BLUE) {
        parent[idx] = -1
        queue.push(idx)
      }
    }
  }

  let head = 0
  while (head < queue.length) {
    const cur = queue[head++]
    const r = rowOf(cur, size)
    const c = colOf(cur, size)
    if ((player === RED && r === size - 1) || (player === BLUE && c === size - 1)) {
      const path = []
      let node = cur
      while (node !== -1) {
        path.push(node)
        node = parent[node]
      }
      path.reverse()
      return path
    }
    for (const [dr, dc] of DIRS) {
      const nr = r + dr
      const nc = c + dc
      if (!inBounds(nr, nc, size)) continue
      const next = idxOf(nr, nc, size)
      if (board[next] === player && parent[next] === -2) {
        parent[next] = cur
        queue.push(next)
      }
    }
  }

  return null
}

export function applyMove(state, idx) {
  if (state.done) return null
  if (idx < 0 || idx >= state.board.length) return null
  if (state.board[idx] !== EMPTY) return null

  const board = state.board.slice()
  board[idx] = state.turn
  const winPath = findWinningPath(board, state.size, state.turn)

  if (winPath) {
    return {
      ...state,
      board,
      done: true,
      winner: state.turn,
      winPath,
      lastMove: idx,
      moveCount: state.moveCount + 1,
    }
  }

  return {
    ...state,
    board,
    turn: state.turn === RED ? BLUE : RED,
    done: false,
    winner: null,
    winPath: [],
    lastMove: idx,
    moveCount: state.moveCount + 1,
  }
}

// 0-1 BFS tính số ô trống ít nhất cần đặt để nối hai cạnh đối diện.
export function shortestDistance(board, size, player) {
  const n = size * size
  const INF = 1e9
  const dist = new Int32Array(n).fill(INF)
  const deque = []

  if (player === RED) {
    for (let c = 0; c < size; c++) {
      const idx = idxOf(0, c, size)
      if (board[idx] === RED) {
        dist[idx] = 0
        deque.unshift(idx)
      } else if (board[idx] === EMPTY) {
        dist[idx] = 1
        deque.push(idx)
      }
    }
  } else {
    for (let r = 0; r < size; r++) {
      const idx = idxOf(r, 0, size)
      if (board[idx] === BLUE) {
        dist[idx] = 0
        deque.unshift(idx)
      } else if (board[idx] === EMPTY) {
        dist[idx] = 1
        deque.push(idx)
      }
    }
  }

  while (deque.length > 0) {
    const cur = deque.shift()
    const d = dist[cur]
    const r = rowOf(cur, size)
    const c = colOf(cur, size)
    if ((player === RED && r === size - 1) || (player === BLUE && c === size - 1)) {
      return d
    }
    for (const [dr, dc] of DIRS) {
      const nr = r + dr
      const nc = c + dc
      if (!inBounds(nr, nc, size)) continue
      const next = idxOf(nr, nc, size)
      const cell = board[next]
      if (cell !== player && cell !== EMPTY) continue
      const w = cell === player ? 0 : 1
      if (d + w < dist[next]) {
        dist[next] = d + w
        if (w === 0) deque.unshift(next)
        else deque.push(next)
      }
    }
  }

  return INF
}

function evaluateBoard(board, size, aiSide) {
  const oppSide = aiSide === RED ? BLUE : RED
  const myDist = shortestDistance(board, size, aiSide)
  const oppDist = shortestDistance(board, size, oppSide)
  if (myDist === 0) return 10000
  if (oppDist === 0) return -10000
  return (oppDist - myDist) * 100
}

export function chooseBotMove(state, level = 'kho') {
  if (state.done) return -1
  const { board, size, turn } = state
  const opp = turn === RED ? BLUE : RED
  const empties = []
  for (let i = 0; i < board.length; i++) {
    if (board[i] === EMPTY) empties.push(i)
  }
  if (empties.length === 0) return -1

  // Kiểm tra thắng ngay lập tức
  for (const idx of empties) {
    board[idx] = turn
    const win = findWinningPath(board, size, turn)
    board[idx] = EMPTY
    if (win) return idx
  }

  // Kiểm tra chặn đối thủ thắng ngay
  for (const idx of empties) {
    board[idx] = opp
    const oppWin = findWinningPath(board, size, opp)
    board[idx] = EMPTY
    if (oppWin) return idx
  }

  if (level === 'de') {
    const center = (size - 1) / 2
    const weighted = empties.map(idx => {
      const r = rowOf(idx, size)
      const c = colOf(idx, size)
      const distCenter = Math.abs(r - center) + Math.abs(c - center)
      return { idx, score: -distCenter + Math.random() * 5 }
    })
    weighted.sort((a, b) => b.score - a.score)
    return weighted[0].idx
  }

  // Mức Khó: chấm điểm bằng khoảng cách nối cạnh ngắn nhất (0-1 BFS) + ưu tiên trung tâm
  const center = (size - 1) / 2
  let bestScore = -Infinity
  let bestMoves = []

  for (const idx of empties) {
    board[idx] = turn
    const r = rowOf(idx, size)
    const c = colOf(idx, size)
    const centerBonus = (size - (Math.abs(r - center) + Math.abs(c - center))) * 2
    const score = evaluateBoard(board, size, turn) + centerBonus
    board[idx] = EMPTY

    if (score > bestScore) {
      bestScore = score
      bestMoves = [idx]
    } else if (score === bestScore) {
      bestMoves.push(idx)
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)]
}
