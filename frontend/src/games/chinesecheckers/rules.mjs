export const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, -1],
  [-1, 1],
]

export const keyOf = (q, r) => `${q},${r}`
export const parseKey = key => key.split(',').map(Number)

export function isOnStar(q, r) {
  const s = -q - r
  const triA = q >= -4 && r >= -4 && s >= -4
  const triB = q <= 4 && r <= 4 && s <= 4
  return triA || triB
}

export function buildBoardCells() {
  const cells = []
  for (let q = -8; q <= 8; q++) {
    for (let r = -8; r <= 8; r++) {
      if (isOnStar(q, r)) cells.push([q, r])
    }
  }
  return cells
}

export const BOARD_CELLS = buildBoardCells()
export const CELL_SET = new Set(BOARD_CELLS.map(([q, r]) => keyOf(q, r)))

export function tipOf(q, r) {
  const s = -q - r
  if (r > 4) return 0 // Nam (dưới)
  if (q < -4) return 1 // Tây Nam
  if (s > 4) return 2 // Tây Bắc
  if (r < -4) return 3 // Bắc (trên)
  if (q > 4) return 4 // Đông Bắc
  if (s < -4) return 5 // Đông Nam
  return -1
}

export const HOME_ZONES = Array.from({ length: 6 }, (_, tip) =>
  BOARD_CELLS.filter(([q, r]) => tipOf(q, r) === tip).map(([q, r]) => keyOf(q, r))
)

export const TARGET_APEX = {
  0: [-4, 8],
  1: [-8, 4],
  2: [-4, -4],
  3: [4, -8],
  4: [8, -4],
  5: [4, 4],
}

export function hexDist(a, b) {
  const [q1, r1] = a
  const [q2, r2] = b
  const dq = q1 - q2
  const dr = r1 - r2
  const ds = (-q1 - r1) - (-q2 - r2)
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(ds)) / 2
}

const SETUP_2P = [
  { id: 1, home: 0, target: 3 },
  { id: 2, home: 3, target: 0 },
]

const SETUP_3P = [
  { id: 1, home: 0, target: 3 },
  { id: 2, home: 2, target: 5 },
  { id: 3, home: 4, target: 1 },
]

export function createGame(playerCount = 2) {
  const setup = playerCount === 3 ? SETUP_3P : SETUP_2P
  const board = {}
  for (const [q, r] of BOARD_CELLS) board[keyOf(q, r)] = 0
  for (const p of setup) {
    for (const k of HOME_ZONES[p.home]) board[k] = p.id
  }
  return {
    board,
    players: setup,
    turnIndex: 0,
    winner: 0,
    moves: 0,
    lastMove: null,
  }
}

export function currentPlayer(state) {
  return state.players[state.turnIndex]
}

export function countInTarget(state, playerObj) {
  let count = 0
  for (const k of HOME_ZONES[playerObj.target]) {
    if (state.board[k] === playerObj.id) count++
  }
  return count
}

export function getValidMoves(state, fromKey) {
  const p = currentPlayer(state)
  if (state.winner || state.board[fromKey] !== p.id) return []
  const [q, r] = parseKey(fromKey)
  const destinations = new Set()

  // 1 bước sang ô kề trống
  for (const [dq, dr] of DIRS) {
    const nk = keyOf(q + dq, r + dr)
    if (CELL_SET.has(nk) && state.board[nk] === 0) destinations.add(nk)
  }

  // Nhảy liên tiếp qua đầu quân khác (BFS)
  const visited = new Set([fromKey])
  const queue = [[q, r]]
  while (queue.length > 0) {
    const [cq, cr] = queue.shift()
    for (const [dq, dr] of DIRS) {
      const midKey = keyOf(cq + dq, cr + dr)
      const landKey = keyOf(cq + 2 * dq, cr + 2 * dr)
      if (
        CELL_SET.has(midKey) &&
        state.board[midKey] !== 0 &&
        CELL_SET.has(landKey) &&
        state.board[landKey] === 0 &&
        !visited.has(landKey)
      ) {
        visited.add(landKey)
        destinations.add(landKey)
        queue.push([cq + 2 * dq, cr + 2 * dr])
      }
    }
  }

  return Array.from(destinations)
}

export function makeMove(state, fromKey, toKey) {
  if (state.winner) return null
  const valid = getValidMoves(state, fromKey)
  if (!valid.includes(toKey)) return null
  const p = currentPlayer(state)
  const board = { ...state.board, [fromKey]: 0, [toKey]: p.id }
  const next = {
    ...state,
    board,
    moves: state.moves + 1,
    lastMove: { from: fromKey, to: toKey, player: p.id },
  }
  if (countInTarget(next, p) === 10) {
    next.winner = p.id
  } else {
    next.turnIndex = (state.turnIndex + 1) % state.players.length
  }
  return next
}

export function allMovesForCurrent(state) {
  const p = currentPlayer(state)
  const list = []
  for (const [k, val] of Object.entries(state.board)) {
    if (val !== p.id) continue
    for (const to of getValidMoves(state, k)) {
      list.push({ from: k, to })
    }
  }
  return list
}

function scoreMove(state, move, playerObj) {
  const apex = TARGET_APEX[playerObj.target]
  const fromCoord = parseKey(move.from)
  const toCoord = parseKey(move.to)
  const dFrom = hexDist(fromCoord, apex)
  const dTo = hexDist(toCoord, apex)
  const progress = dFrom - dTo

  // Ưu tiên kéo quân tụt lại phía sau lên trước, và đưa quân vào sâu vùng đích
  const inTargetFrom = HOME_ZONES[playerObj.target].includes(move.from)
  const inTargetTo = HOME_ZONES[playerObj.target].includes(move.to)
  let bonus = 0
  if (!inTargetFrom && inTargetTo) bonus += 4.5
  if (inTargetFrom && !inTargetTo) bonus -= 6
  if (dFrom > 10) bonus += progress * 0.35

  // Kiểm tra thắng ngay
  const next = makeMove(state, move.from, move.to)
  if (next?.winner === playerObj.id) return 10000

  return progress * 3 + bonus - dTo * 0.15
}

export function bestMove(state, level = 'hard', rng = Math.random) {
  if (state.winner) return null
  const moves = allMovesForCurrent(state)
  if (moves.length === 0) return null
  const p = currentPlayer(state)
  const scored = moves.map(m => ({ move: m, score: scoreMove(state, m, p) }))
  scored.sort((a, b) => b.score - a.score)

  if (level === 'easy') {
    const pool = scored.slice(0, Math.min(6, scored.length))
    return pool[Math.floor(rng() * pool.length)].move
  }

  const bestScore = scored[0].score
  const top = scored.filter(x => x.score >= bestScore - 0.15)
  return top[Math.floor(rng() * top.length)].move
}
