function buildPuzzle(id, name, difficulty, rows, cols, coords, solution) {
  const islands = coords.map(([r, c], idx) => ({ id: idx, r, c, target: 0 }))
  for (const [a, b, count] of solution) {
    islands[a].target += count
    islands[b].target += count
  }
  return { id, name, difficulty, rows, cols, islands, solution }
}

export const PUZZLES = [
  // 5x5 Dễ (1-4)
  buildPuzzle(1, 'Màn 1', 'Dễ', 5, 5,
    [[0,0],[0,2],[0,4],[2,0],[2,2],[2,4],[4,0],[4,4]],
    [[0,1,1],[1,2,2],[0,3,1],[1,4,1],[2,5,1],[3,4,2],[3,6,1],[5,7,2],[6,7,1]]
  ),
  buildPuzzle(2, 'Màn 2', 'Dễ', 5, 5,
    [[0,0],[0,4],[1,2],[2,0],[2,4],[3,2],[4,0],[4,2],[4,4]],
    [[0,1,2],[0,3,1],[1,4,1],[3,6,2],[4,8,2],[6,7,1],[7,8,2],[7,5,2],[5,2,1]]
  ),
  buildPuzzle(3, 'Màn 3', 'Dễ', 5, 5,
    [[0,1],[0,4],[1,0],[1,2],[2,1],[2,4],[3,2],[4,0],[4,2],[4,4]],
    [[0,1,1],[0,4,2],[1,5,2],[2,7,2],[3,6,2],[6,8,1],[7,8,2],[8,9,1],[5,9,1]]
  ),
  buildPuzzle(4, 'Màn 4', 'Dễ', 5, 5,
    [[0,0],[0,2],[0,4],[2,0],[2,2],[2,4],[4,0],[4,2],[4,4]],
    [[0,1,2],[1,2,1],[0,3,1],[1,4,2],[2,5,2],[3,4,1],[4,5,1],[3,6,2],[4,7,1],[5,8,1],[6,7,2],[7,8,2]]
  ),

  // 6x6 Thường (5-8)
  buildPuzzle(5, 'Màn 5', 'Thường', 6, 6,
    [[0,0],[0,3],[0,5],[2,0],[2,2],[2,5],[4,0],[4,2],[4,4],[5,1],[5,4]],
    [[0,1,2],[1,2,1],[0,3,1],[2,5,2],[3,4,2],[3,6,1],[4,5,1],[4,7,2],[6,7,1],[7,8,2],[8,10,1],[9,10,2]]
  ),
  buildPuzzle(6, 'Màn 6', 'Thường', 6, 6,
    [[0,0],[0,2],[0,5],[1,3],[2,0],[2,2],[2,5],[3,3],[4,0],[4,5],[5,2],[5,5]],
    [[0,1,1],[1,2,2],[0,4,2],[1,5,1],[2,6,1],[3,7,2],[4,5,2],[4,8,1],[5,10,2],[6,9,2],[8,9,1],[9,11,1],[10,11,2],[5,6,1],[1,3,0].slice(0,0)].filter(e => e.length === 3)
  ),
  buildPuzzle(7, 'Màn 7', 'Thường', 6, 6,
    [[0,0],[0,2],[0,5],[2,0],[2,2],[2,4],[3,5],[4,0],[4,2],[4,4],[5,0],[5,5]],
    [[0,1,2],[1,2,1],[0,3,1],[1,4,2],[2,6,2],[3,4,1],[4,5,2],[3,7,2],[4,8,1],[5,9,2],[6,11,1],[7,8,2],[8,9,1],[7,10,1],[10,11,2]]
  ),
  buildPuzzle(8, 'Màn 8', 'Thường', 6, 6,
    [[0,1],[0,3],[0,5],[1,0],[2,1],[2,3],[2,5],[4,0],[4,2],[4,5],[5,2],[5,4]],
    [[0,1,2],[1,2,2],[0,4,1],[1,5,1],[2,6,1],[3,7,2],[4,5,2],[5,6,2],[6,9,1],[7,8,1],[8,9,2],[8,10,2],[10,11,1]]
  ),

  // 7x7 Khó (9-12)
  buildPuzzle(9, 'Màn 9', 'Khó', 7, 7,
    [[0,0],[0,3],[0,6],[2,0],[2,2],[2,4],[2,6],[4,0],[4,2],[4,4],[4,6],[6,0],[6,3],[6,6]],
    [[0,1,2],[1,2,1],[0,3,1],[2,6,2],[3,4,2],[4,5,1],[5,6,2],[3,7,2],[4,8,2],[5,9,1],[6,10,1],[7,8,1],[8,9,2],[9,10,2],[7,11,1],[10,13,2],[11,12,2],[12,13,1]]
  ),
  buildPuzzle(10, 'Màn 10', 'Khó', 7, 7,
    [[0,0],[0,2],[0,4],[0,6],[2,0],[2,2],[2,6],[3,4],[4,0],[4,2],[4,6],[6,0],[6,2],[6,4],[6,6]],
    [[0,1,1],[1,2,2],[2,3,1],[0,4,2],[1,5,1],[2,7,2],[3,6,2],[4,5,2],[4,8,1],[5,9,2],[6,10,1],[7,13,1],[8,9,1],[8,11,2],[9,12,2],[10,14,2],[11,12,1],[12,13,2],[13,14,1]]
  ),
  buildPuzzle(11, 'Màn 11', 'Khó', 7, 7,
    [[0,1],[0,3],[0,6],[1,0],[2,1],[2,3],[2,5],[3,0],[3,6],[4,1],[4,3],[4,5],[6,0],[6,3],[6,6]],
    [[0,1,2],[1,2,1],[0,4,1],[1,5,2],[2,8,2],[3,7,2],[4,5,2],[5,6,1],[4,9,2],[5,10,1],[6,11,2],[7,12,1],[8,14,2],[9,10,2],[10,11,1],[10,13,2],[12,13,2],[13,14,1]]
  ),
  buildPuzzle(12, 'Màn 12', 'Khó', 7, 7,
    [[0,0],[0,2],[0,4],[0,6],[2,0],[2,2],[2,4],[2,6],[4,0],[4,2],[4,4],[4,6],[6,0],[6,2],[6,4],[6,6]],
    [[0,1,2],[1,2,1],[2,3,2],[0,4,1],[1,5,2],[2,6,1],[3,7,2],[4,5,1],[5,6,2],[6,7,1],[4,8,2],[5,9,1],[6,10,2],[7,11,1],[8,9,2],[9,10,1],[10,11,2],[8,12,1],[9,13,2],[10,14,1],[11,15,2],[12,13,2],[13,14,1],[14,15,2]]
  ),
]

// Ensure Puzzle 6 is connected and non-crossing
PUZZLES[5] = buildPuzzle(6, 'Màn 6', 'Thường', 6, 6,
  [[0,0],[0,2],[0,5],[1,3],[1,5],[2,0],[2,2],[3,3],[4,0],[4,5],[5,2],[5,5]],
  [[0,1,1],[1,2,2],[0,5,2],[1,6,1],[2,4,1],[3,4,2],[3,7,2],[5,6,2],[5,8,1],[6,10,2],[4,9,2],[9,11,1],[10,11,2]]
)

export function edgeKey(a, b) {
  return a < b ? `${a}-${b}` : `${b}-${a}`
}

export function parseEdgeKey(key) {
  return key.split('-').map(Number)
}

export function segmentsCross(a1, a2, b1, b2) {
  const aHoriz = a1.r === a2.r
  const bHoriz = b1.r === b2.r
  if (aHoriz === bHoriz) return false
  const h = aHoriz ? [a1, a2] : [b1, b2]
  const v = aHoriz ? [b1, b2] : [a1, a2]
  const hr = h[0].r
  const hMinC = Math.min(h[0].c, h[1].c)
  const hMaxC = Math.max(h[0].c, h[1].c)
  const vc = v[0].c
  const vMinR = Math.min(v[0].r, v[1].r)
  const vMaxR = Math.max(v[0].r, v[1].r)
  return vc > hMinC && vc < hMaxC && hr > vMinR && hr < vMaxR
}

export function canConnect(puzzle, bridges, idA, idB) {
  if (idA === idB) return { ok: false, reason: 'same' }
  const a = puzzle.islands[idA]
  const b = puzzle.islands[idB]
  if (!a || !b) return { ok: false, reason: 'invalid' }
  if (a.r !== b.r && a.c !== b.c) return { ok: false, reason: 'not-aligned' }

  // Check if another island lies strictly between a and b
  for (const isl of puzzle.islands) {
    if (isl.id === idA || isl.id === idB) continue
    if (a.r === b.r && isl.r === a.r) {
      if (isl.c > Math.min(a.c, b.c) && isl.c < Math.max(a.c, b.c)) {
        return { ok: false, reason: 'blocked' }
      }
    }
    if (a.c === b.c && isl.c === a.c) {
      if (isl.r > Math.min(a.r, b.r) && isl.r < Math.max(a.r, b.r)) {
        return { ok: false, reason: 'blocked' }
      }
    }
  }

  // Check if any active bridge crosses this segment
  const targetKey = edgeKey(idA, idB)
  for (const [k, count] of Object.entries(bridges)) {
    if (!count || k === targetKey) continue
    const [u, v] = parseEdgeKey(k)
    if (segmentsCross(a, b, puzzle.islands[u], puzzle.islands[v])) {
      return { ok: false, reason: 'crossing' }
    }
  }

  return { ok: true }
}

export function islandDegree(bridges, id) {
  let sum = 0
  for (const [k, count] of Object.entries(bridges)) {
    if (!count) continue
    const [u, v] = parseEdgeKey(k)
    if (u === id || v === id) sum += count
  }
  return sum
}

export function isConnected(puzzle, bridges) {
  const n = puzzle.islands.length
  if (n === 0) return true
  const adj = Array.from({ length: n }, () => [])
  for (const [k, count] of Object.entries(bridges)) {
    if (!count) continue
    const [u, v] = parseEdgeKey(k)
    adj[u].push(v)
    adj[v].push(u)
  }
  const seen = new Set([0])
  const queue = [0]
  while (queue.length) {
    const cur = queue.shift()
    for (const next of adj[cur]) {
      if (!seen.has(next)) {
        seen.add(next)
        queue.push(next)
      }
    }
  }
  return seen.size === n
}

export function checkWin(puzzle, bridges) {
  for (const isl of puzzle.islands) {
    if (islandDegree(bridges, isl.id) !== isl.target) return false
  }
  return isConnected(puzzle, bridges)
}

export function createGame(puzzleIndex = 0) {
  const idx = Math.max(0, Math.min(PUZZLES.length - 1, puzzleIndex))
  return {
    puzzleIndex: idx,
    puzzle: PUZZLES[idx],
    bridges: {},
    selected: null,
    status: 'playing',
    moves: 0,
  }
}

export function toggleBridge(state, idA, idB) {
  if (state.status === 'won') return { state, ok: false, reason: 'ended' }
  const check = canConnect(state.puzzle, state.bridges, idA, idB)
  if (!check.ok) return { state, ok: false, reason: check.reason }

  const key = edgeKey(idA, idB)
  const cur = state.bridges[key] || 0
  const nextCount = (cur + 1) % 3
  const bridges = { ...state.bridges }
  if (nextCount === 0) delete bridges[key]
  else bridges[key] = nextCount

  const won = checkWin(state.puzzle, bridges)
  return {
    ok: true,
    count: nextCount,
    state: {
      ...state,
      bridges,
      selected: null,
      moves: state.moves + 1,
      status: won ? 'won' : 'playing',
    },
  }
}

export function resetBoard(state) {
  return {
    ...state,
    bridges: {},
    selected: null,
    status: 'playing',
    moves: 0,
  }
}
