export const MODES = [
  { id: 'easy', name: 'Dễ', note: '11×11 · Đèn pin rộng', size: 11, radius: 2 },
  { id: 'normal', name: 'Thường', note: '15×15 · Đèn pin vừa', size: 15, radius: 2 },
  { id: 'hard', name: 'Khó', note: '19×19 · Đèn pin hẹp', size: 19, radius: 1 },
]

export function getMode(modeId) {
  return MODES.find(m => m.id === modeId) || MODES[0]
}

const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]

export function bfsDistances(grid, start) {
  const size = grid.length
  const dist = Array.from({ length: size }, () => Array(size).fill(-1))
  dist[start.r][start.c] = 0
  const queue = [start]
  let head = 0
  while (head < queue.length) {
    const { r, c } = queue[head++]
    for (const [dr, dc] of DIRS) {
      const nr = r + dr
      const nc = c + dc
      if (nr >= 0 && nr < size && nc >= 0 && nc < size && grid[nr][nc] === 0 && dist[nr][nc] === -1) {
        dist[nr][nc] = dist[r][c] + 1
        queue.push({ r: nr, c: nc })
      }
    }
  }
  return dist
}

export function hasPath(grid, from, to) {
  const dist = bfsDistances(grid, from)
  return dist[to.r]?.[to.c] >= 0
}

export function generateMaze(size, rng = Math.random) {
  // Ensure odd size >= 5
  const n = size % 2 === 1 ? size : size + 1
  const grid = Array.from({ length: n }, () => Array(n).fill(1))

  const start = { r: 1, c: 1 }
  grid[start.r][start.c] = 0
  const stack = [start]

  while (stack.length > 0) {
    const cur = stack[stack.length - 1]
    const neighbors = []
    for (const [dr, dc] of DIRS) {
      const nr = cur.r + dr * 2
      const nc = cur.c + dc * 2
      if (nr > 0 && nr < n - 1 && nc > 0 && nc < n - 1 && grid[nr][nc] === 1) {
        neighbors.push({ nr, nc, mr: cur.r + dr, mc: cur.c + dc })
      }
    }
    if (neighbors.length === 0) {
      stack.pop()
    } else {
      const pick = neighbors[Math.floor(rng() * neighbors.length)]
      grid[pick.mr][pick.mc] = 0
      grid[pick.nr][pick.nc] = 0
      stack.push({ r: pick.nr, c: pick.nc })
    }
  }

  // Place exit at farthest reachable cell from start
  const distFromStart = bfsDistances(grid, start)
  let exitPos = start
  let maxDist = -1
  for (let r = 1; r < n - 1; r++) {
    for (let c = 1; c < n - 1; c++) {
      if (distFromStart[r][c] > maxDist) {
        maxDist = distFromStart[r][c]
        exitPos = { r, c }
      }
    }
  }

  // Place key at farthest cell from exit (excluding start & exit)
  const distFromExit = bfsDistances(grid, exitPos)
  let keyPos = { r: 1, c: 3 }
  let bestKeyScore = -1
  for (let r = 1; r < n - 1; r++) {
    for (let c = 1; c < n - 1; c++) {
      if (grid[r][c] !== 0) continue
      if ((r === start.r && c === start.c) || (r === exitPos.r && c === exitPos.c)) continue
      const score = distFromExit[r][c] + distFromStart[r][c] * 0.5
      if (score > bestKeyScore) {
        bestKeyScore = score
        keyPos = { r, c }
      }
    }
  }

  return { grid, size: n, start, keyPos, exitPos }
}

function markLit(visited, pos, radius, size) {
  const next = { ...visited }
  for (let dr = -radius; dr <= radius; dr++) {
    for (let dc = -radius; dc <= radius; dc++) {
      if (dr * dr + dc * dc <= radius * radius + 1) {
        const r = pos.r + dr
        const c = pos.c + dc
        if (r >= 0 && r < size && c >= 0 && c < size) {
          next[`${r},${c}`] = true
        }
      }
    }
  }
  return next
}

export function createGame(modeId = 'easy', rng = Math.random) {
  const mode = getMode(modeId)
  const { grid, size, start, keyPos, exitPos } = generateMaze(mode.size, rng)
  const visited = markLit({}, start, mode.radius, size)
  return {
    modeId: mode.id,
    mode,
    grid,
    size,
    start,
    keyPos,
    exitPos,
    pos: { ...start },
    hasKey: false,
    visited,
    steps: 0,
    status: 'playing', // 'playing' | 'won'
  }
}

export function visibilityOf(state, r, c) {
  const dr = r - state.pos.r
  const dc = c - state.pos.c
  const rad = state.mode.radius
  if (dr * dr + dc * dc <= rad * rad + 1) return 'lit'
  if (state.visited[`${r},${c}`]) return 'seen'
  return 'fog'
}

export function movePlayer(state, dr, dc) {
  if (state.status !== 'playing') return { state, moved: false, event: 'ended' }
  const nr = state.pos.r + dr
  const nc = state.pos.c + dc
  if (nr < 0 || nr >= state.size || nc < 0 || nc >= state.size || state.grid[nr][nc] !== 0) {
    return { state, moved: false, event: 'wall' }
  }

  const pos = { r: nr, c: nc }
  const visited = markLit(state.visited, pos, state.mode.radius, state.size)
  let hasKey = state.hasKey
  let status = state.status
  let event = 'step'

  if (!hasKey && nr === state.keyPos.r && nc === state.keyPos.c) {
    hasKey = true
    event = 'key'
  }

  if (nr === state.exitPos.r && nc === state.exitPos.c) {
    if (hasKey) {
      status = 'won'
      event = 'win'
    } else {
      event = 'locked'
    }
  }

  return {
    moved: true,
    event,
    state: {
      ...state,
      pos,
      hasKey,
      visited,
      steps: state.steps + 1,
      status,
    },
  }
}
