export const RED = 'R'
export const BLUE = 'B'

export const otherSide = side => (side === RED ? BLUE : RED)
export const wallKey = (r, c, dir) => `${r},${c},${dir}`

export function createInitialState(size = 7, firstTurn = RED) {
  const s = size === 9 ? 9 : 7
  const wallsPerPlayer = s === 9 ? 10 : 6
  const mid = Math.floor(s / 2)
  return {
    size: s,
    pawns: {
      [RED]: { r: s - 1, c: mid },
      [BLUE]: { r: 0, c: mid },
    },
    walls: [], // [{ r, c, dir: 'H' | 'V', side }]
    wallsLeft: {
      [RED]: wallsPerPlayer,
      [BLUE]: wallsPerPlayer,
    },
    turn: firstTurn,
    done: false,
    winner: null,
    lastAction: null,
    moves: 0,
  }
}

export function isBlockedByWall(walls, r1, c1, r2, c2) {
  const dr = r2 - r1
  const dc = c2 - c1
  if (Math.abs(dr) + Math.abs(dc) !== 1) return true
  if (dr === 1) {
    // Đi xuống từ (r1, c1) -> (r1+1, c1): bị chặn bởi tường H tại (r1, c1) hoặc (r1, c1-1)
    return walls.some(w => w.dir === 'H' && w.r === r1 && (w.c === c1 || w.c === c1 - 1))
  }
  if (dr === -1) {
    // Đi lên từ (r1, c1) -> (r1-1, c1): bị chặn bởi tường H tại (r1-1, c1) hoặc (r1-1, c1-1)
    return walls.some(w => w.dir === 'H' && w.r === r1 - 1 && (w.c === c1 || w.c === c1 - 1))
  }
  if (dc === 1) {
    // Đi phải từ (r1, c1) -> (r1, c1+1): bị chặn bởi tường V tại (r1, c1) hoặc (r1-1, c1)
    return walls.some(w => w.dir === 'V' && w.c === c1 && (w.r === r1 || w.r === r1 - 1))
  }
  if (dc === -1) {
    // Đi trái từ (r1, c1) -> (r1, c1-1): bị chặn bởi tường V tại (r1, c1-1) hoặc (r1-1, c1-1)
    return walls.some(w => w.dir === 'V' && w.c === c1 - 1 && (w.r === r1 || w.r === r1 - 1))
  }
  return false
}

const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]

export function shortestPathLength(size, walls, start, goalRow) {
  if (start.r === goalRow) return 0
  const visited = new Uint8Array(size * size)
  const queue = [{ r: start.r, c: start.c, d: 0 }]
  visited[start.r * size + start.c] = 1
  let head = 0

  while (head < queue.length) {
    const cur = queue[head++]
    for (const [dr, dc] of DIRS) {
      const nr = cur.r + dr
      const nc = cur.c + dc
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue
      const idx = nr * size + nc
      if (visited[idx]) continue
      if (isBlockedByWall(walls, cur.r, cur.c, nr, nc)) continue
      if (nr === goalRow) return cur.d + 1
      visited[idx] = 1
      queue.push({ r: nr, c: nc, d: cur.d + 1 })
    }
  }
  return -1
}

export function getValidPawnMoves(state, side = state.turn) {
  const { size, walls, pawns } = state
  const me = pawns[side]
  const opp = pawns[otherSide(side)]
  const moves = []

  for (const [dr, dc] of DIRS) {
    const nr = me.r + dr
    const nc = me.c + dc
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue
    if (isBlockedByWall(walls, me.r, me.c, nr, nc)) continue

    if (nr === opp.r && nc === opp.c) {
      // Thử nhảy thẳng qua đối thủ
      const jr = nr + dr
      const jc = nc + dc
      if (jr >= 0 && jr < size && jc >= 0 && jc < size && !isBlockedByWall(walls, nr, nc, jr, jc)) {
        moves.push({ r: jr, c: jc })
      } else {
        // Bị chặn phía sau đối thủ -> nhảy chéo sang 2 bên đối thủ
        const sides = dr !== 0 ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]]
        for (const [sr, sc] of sides) {
          const dr2 = nr + sr
          const dc2 = nc + sc
          if (dr2 < 0 || dr2 >= size || dc2 < 0 || dc2 >= size) continue
          if (!isBlockedByWall(walls, nr, nc, dr2, dc2)) {
            moves.push({ r: dr2, c: dc2 })
          }
        }
      }
    } else {
      moves.push({ r: nr, c: nc })
    }
  }
  return moves
}

export function canPlaceWall(state, r, c, dir, side = state.turn) {
  const { size, walls, wallsLeft, pawns } = state
  if (state.done) return false
  if (wallsLeft[side] <= 0) return false
  if (dir !== 'H' && dir !== 'V') return false
  if (r < 0 || r >= size - 1 || c < 0 || c >= size - 1) return false

  for (const w of walls) {
    if (w.r === r && w.c === c) return false // Trùng hoặc cắt chéo tại tâm
    if (dir === 'H' && w.dir === 'H' && w.r === r && Math.abs(w.c - c) === 1) return false
    if (dir === 'V' && w.dir === 'V' && w.c === c && Math.abs(w.r - r) === 1) return false
  }

  const nextWalls = [...walls, { r, c, dir, side }]
  if (shortestPathLength(size, nextWalls, pawns[RED], 0) < 0) return false
  if (shortestPathLength(size, nextWalls, pawns[BLUE], size - 1) < 0) return false
  return true
}

export function applyPawnMove(state, r, c) {
  if (state.done) return null
  const valid = getValidPawnMoves(state, state.turn)
  if (!valid.some(m => m.r === r && m.c === c)) return null

  const pawns = {
    [RED]: { ...state.pawns[RED] },
    [BLUE]: { ...state.pawns[BLUE] },
  }
  pawns[state.turn] = { r, c }

  const goalRow = state.turn === RED ? 0 : state.size - 1
  const done = r === goalRow
  return {
    ...state,
    pawns,
    turn: otherSide(state.turn),
    done,
    winner: done ? state.turn : null,
    lastAction: { type: 'move', side: state.turn, r, c },
    moves: state.moves + 1,
  }
}

export function applyWallPlacement(state, r, c, dir) {
  if (!canPlaceWall(state, r, c, dir, state.turn)) return null
  const walls = [...state.walls, { r, c, dir, side: state.turn }]
  const wallsLeft = {
    ...state.wallsLeft,
    [state.turn]: state.wallsLeft[state.turn] - 1,
  }
  return {
    ...state,
    walls,
    wallsLeft,
    turn: otherSide(state.turn),
    lastAction: { type: 'wall', side: state.turn, r, c, dir },
    moves: state.moves + 1,
  }
}

export function chooseBotMove(state, level = 'kho') {
  if (state.done) return null
  const ai = state.turn
  const enemy = otherSide(ai)
  const aiGoal = ai === RED ? 0 : state.size - 1
  const enemyGoal = enemy === RED ? 0 : state.size - 1

  const pawnMoves = getValidPawnMoves(state, ai)
  if (pawnMoves.length === 0) return null

  // Thắng ngay nếu bước tới đích
  const winMove = pawnMoves.find(m => m.r === aiGoal)
  if (winMove) return { type: 'move', r: winMove.r, c: winMove.c }

  const curAiDist = shortestPathLength(state.size, state.walls, state.pawns[ai], aiGoal)
  const curEnemyDist = shortestPathLength(state.size, state.walls, state.pawns[enemy], enemyGoal)

  // Đánh giá các nước đi quân
  let bestAction = null
  let bestScore = -Infinity

  for (const m of pawnMoves) {
    const next = applyPawnMove(state, m.r, m.c)
    const dAi = shortestPathLength(state.size, next.walls, next.pawns[ai], aiGoal)
    const dEn = shortestPathLength(state.size, next.walls, next.pawns[enemy], enemyGoal)
    const noise = level === 'de' ? Math.random() * 1.6 : Math.random() * 0.15
    const score = (dEn - dAi) * 2.2 - dAi * 0.4 + noise
    if (score > bestScore) {
      bestScore = score
      bestAction = { type: 'move', r: m.r, c: m.c }
    }
  }

  // Cân nhắc đặt tường
  if (state.wallsLeft[ai] > 0 && (level === 'kho' || Math.random() < 0.35)) {
    const ep = state.pawns[enemy]
    const candidates = []
    for (let r = 0; r < state.size - 1; r++) {
      for (let c = 0; c < state.size - 1; c++) {
        // Ưu tiên vùng gần đối thủ để tốc độ nhanh
        if (Math.abs(r - ep.r) > 2 || Math.abs(c - ep.c) > 2) continue
        for (const dir of ['H', 'V']) {
          if (canPlaceWall(state, r, c, dir, ai)) {
            candidates.push({ r, c, dir })
          }
        }
      }
    }

    for (const w of candidates) {
      const next = applyWallPlacement(state, w.r, w.c, w.dir)
      const dAi = shortestPathLength(state.size, next.walls, next.pawns[ai], aiGoal)
      const dEn = shortestPathLength(state.size, next.walls, next.pawns[enemy], enemyGoal)
      const gain = (dEn - curEnemyDist) - (dAi - curAiDist)
      if (gain <= 0 && level === 'kho') continue
      const noise = level === 'de' ? Math.random() * 1.8 : Math.random() * 0.15
      const score = (dEn - dAi) * 2.2 - dAi * 0.35 - 0.55 + noise
      if (score > bestScore) {
        bestScore = score
        bestAction = { type: 'wall', r: w.r, c: w.c, dir: w.dir }
      }
    }
  }

  return bestAction
}
