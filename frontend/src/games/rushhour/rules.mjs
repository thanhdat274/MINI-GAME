export const BOARD_SIZE = 6
export const EXIT_ROW = 2

export function validateVehicles(vehicles) {
  if (!Array.isArray(vehicles) || vehicles.length === 0) {
    throw new Error('Puzzle must contain at least one vehicle')
  }
  const grid = new Array(BOARD_SIZE * BOARD_SIZE).fill(null)
  const seenIds = new Set()
  let targetCount = 0

  for (const v of vehicles) {
    if (!v || typeof v.id !== 'string' || !v.id) {
      throw new Error('Vehicle must have a non-empty string id')
    }
    if (seenIds.has(v.id)) {
      throw new Error(`Duplicate vehicle id: ${v.id}`)
    }
    seenIds.add(v.id)

    if (v.dir !== 'h' && v.dir !== 'v') {
      throw new Error(`Invalid direction for vehicle ${v.id}: ${v.dir}`)
    }
    if (v.len !== 2 && v.len !== 3) {
      throw new Error(`Invalid length for vehicle ${v.id}: ${v.len}`)
    }
    if (!Number.isInteger(v.row) || !Number.isInteger(v.col)) {
      throw new Error(`Invalid coordinates for vehicle ${v.id}`)
    }
    if (v.target) {
      targetCount++
      if (v.dir !== 'h' || v.row !== EXIT_ROW) {
        throw new Error(`Target vehicle ${v.id} must be horizontal on row ${EXIT_ROW}`)
      }
    }

    for (let i = 0; i < v.len; i++) {
      const r = v.dir === 'v' ? v.row + i : v.row
      const c = v.dir === 'h' ? v.col + i : v.col
      if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) {
        throw new Error(`Vehicle ${v.id} out of bounds at (${r}, ${c})`)
      }
      const idx = r * BOARD_SIZE + c
      if (grid[idx] !== null) {
        throw new Error(`Overlap at (${r}, ${c}) between ${grid[idx]} and ${v.id}`)
      }
      grid[idx] = v.id
    }
  }

  if (targetCount !== 1) {
    throw new Error(`Puzzle must have exactly 1 target vehicle, found ${targetCount}`)
  }
  return true
}

export function cloneVehicles(vehicles) {
  return vehicles.map(v => ({ ...v }))
}

export function isSolved(vehicles) {
  const target = vehicles.find(v => v.target)
  return Boolean(target && target.col + target.len === BOARD_SIZE)
}

export function freshPuzzle(puzzle) {
  const raw = Array.isArray(puzzle) ? puzzle : puzzle?.vehicles
  validateVehicles(raw)
  const vehicles = cloneVehicles(raw)
  return {
    puzzleId: Array.isArray(puzzle) ? null : (puzzle.id ?? null),
    optimal: Array.isArray(puzzle) ? null : (puzzle.optimal ?? null),
    vehicles,
    moves: 0,
    history: [],
    status: isSolved(vehicles) ? 'won' : 'playing',
  }
}

function buildOccupancy(vehicles, ignoreId = null) {
  const grid = new Uint8Array(BOARD_SIZE * BOARD_SIZE)
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i]
    if (v.id === ignoreId) continue
    if (v.dir === 'h') {
      const base = v.row * BOARD_SIZE + v.col
      for (let k = 0; k < v.len; k++) grid[base + k] = 1
    } else {
      let idx = v.row * BOARD_SIZE + v.col
      for (let k = 0; k < v.len; k++) {
        grid[idx] = 1
        idx += BOARD_SIZE
      }
    }
  }
  return grid
}

export function getSlideRange(vehicles, id) {
  const v = vehicles.find(item => item.id === id)
  if (!v) return { minDelta: 0, maxDelta: 0 }
  const grid = buildOccupancy(vehicles, id)
  let minDelta = 0
  let maxDelta = 0

  if (v.dir === 'h') {
    for (let c = v.col - 1; c >= 0; c--) {
      if (grid[v.row * BOARD_SIZE + c]) break
      minDelta = c - v.col
    }
    for (let c = v.col + v.len; c < BOARD_SIZE; c++) {
      if (grid[v.row * BOARD_SIZE + c]) break
      maxDelta = c - (v.col + v.len) + 1
    }
  } else {
    for (let r = v.row - 1; r >= 0; r--) {
      if (grid[r * BOARD_SIZE + v.col]) break
      minDelta = r - v.row
    }
    for (let r = v.row + v.len; r < BOARD_SIZE; r++) {
      if (grid[r * BOARD_SIZE + v.col]) break
      maxDelta = r - (v.row + v.len) + 1
    }
  }

  return { minDelta, maxDelta }
}

export function canSlide(vehicles, id, delta) {
  if (!Number.isInteger(delta) || delta === 0) return false
  const v = vehicles.find(item => item.id === id)
  if (!v) return false
  const { minDelta, maxDelta } = getSlideRange(vehicles, id)
  return delta >= minDelta && delta <= maxDelta
}

export function slideVehicle(state, id, delta) {
  if (!state || state.status === 'won') return state
  if (!canSlide(state.vehicles, id, delta)) return state

  const nextVehicles = state.vehicles.map(v => {
    if (v.id !== id) return v
    return v.dir === 'h'
      ? { ...v, col: v.col + delta }
      : { ...v, row: v.row + delta }
  })

  const won = isSolved(nextVehicles)
  return {
    ...state,
    vehicles: nextVehicles,
    moves: state.moves + 1,
    history: [...state.history, { vehicles: state.vehicles, id, delta }],
    status: won ? 'won' : 'playing',
  }
}

export function undoMove(state) {
  if (!state || state.history.length === 0) return state
  const prev = state.history[state.history.length - 1]
  return {
    ...state,
    vehicles: prev.vehicles,
    moves: Math.max(0, state.moves - 1),
    history: state.history.slice(0, -1),
    status: 'playing',
  }
}

export function solveBFS(vehicles, maxStates = 120000) {
  validateVehicles(vehicles)
  const n = vehicles.length
  const targetIdx = vehicles.findIndex(v => v.target)
  const dirs = new Uint8Array(n) // 0 = h, 1 = v
  const lens = new Uint8Array(n)
  const fixed = new Uint8Array(n) // row for h, col for v
  const initPos = new Uint8Array(n)

  for (let i = 0; i < n; i++) {
    const v = vehicles[i]
    dirs[i] = v.dir === 'h' ? 0 : 1
    lens[i] = v.len
    fixed[i] = v.dir === 'h' ? v.row : v.col
    initPos[i] = v.dir === 'h' ? v.col : v.row
  }

  const goalPos = BOARD_SIZE - lens[targetIdx]
  if (initPos[targetIdx] === goalPos) {
    return { solvable: true, moves: 0, path: [] }
  }

  const encode = pos => {
    let key = ''
    for (let i = 0; i < n; i++) key += pos[i]
    return key
  }

  const visited = new Set()
  const initKey = encode(initPos)
  visited.add(initKey)

  const queuePos = [initPos]
  const parentIdx = [-1]
  const moveVehicleIdx = [-1]
  const moveDelta = [0]

  const grid = new Uint8Array(BOARD_SIZE * BOARD_SIZE)

  for (let head = 0; head < queuePos.length; head++) {
    const pos = queuePos[head]
    grid.fill(0)

    for (let i = 0; i < n; i++) {
      const len = lens[i]
      if (dirs[i] === 0) {
        const base = fixed[i] * BOARD_SIZE + pos[i]
        for (let k = 0; k < len; k++) grid[base + k] = 1
      } else {
        let idx = pos[i] * BOARD_SIZE + fixed[i]
        for (let k = 0; k < len; k++) {
          grid[idx] = 1
          idx += BOARD_SIZE
        }
      }
    }

    for (let i = 0; i < n; i++) {
      const p = pos[i]
      const len = lens[i]
      const fix = fixed[i]
      const isH = dirs[i] === 0

      // Slide negative (-1, -2, ...)
      for (let np = p - 1; np >= 0; np--) {
        const checkIdx = isH ? fix * BOARD_SIZE + np : np * BOARD_SIZE + fix
        if (grid[checkIdx]) break
        const nextPos = pos.slice()
        nextPos[i] = np
        const key = encode(nextPos)
        if (!visited.has(key)) {
          visited.add(key)
          const idx = queuePos.length
          queuePos.push(nextPos)
          parentIdx.push(head)
          moveVehicleIdx.push(i)
          moveDelta.push(np - p)
          if (i === targetIdx && np === goalPos) {
            return reconstructPath(idx, parentIdx, moveVehicleIdx, moveDelta, vehicles)
          }
          if (visited.size >= maxStates) {
            return { solvable: false, moves: -1, path: [] }
          }
        }
      }

      // Slide positive (+1, +2, ...)
      for (let np = p + 1; np + len <= BOARD_SIZE; np++) {
        const lead = np + len - 1
        const checkIdx = isH ? fix * BOARD_SIZE + lead : lead * BOARD_SIZE + fix
        if (grid[checkIdx]) break
        const nextPos = pos.slice()
        nextPos[i] = np
        const key = encode(nextPos)
        if (!visited.has(key)) {
          visited.add(key)
          const idx = queuePos.length
          queuePos.push(nextPos)
          parentIdx.push(head)
          moveVehicleIdx.push(i)
          moveDelta.push(np - p)
          if (i === targetIdx && np === goalPos) {
            return reconstructPath(idx, parentIdx, moveVehicleIdx, moveDelta, vehicles)
          }
          if (visited.size >= maxStates) {
            return { solvable: false, moves: -1, path: [] }
          }
        }
      }
    }
  }

  return { solvable: false, moves: -1, path: [] }
}

function reconstructPath(endIdx, parentIdx, moveVehicleIdx, moveDelta, vehicles) {
  const path = []
  let cur = endIdx
  while (parentIdx[cur] !== -1) {
    path.push({
      id: vehicles[moveVehicleIdx[cur]].id,
      delta: moveDelta[cur],
    })
    cur = parentIdx[cur]
  }
  path.reverse()
  return { solvable: true, moves: path.length, path }
}

export function getHint(vehicles) {
  const sol = solveBFS(vehicles)
  if (!sol.solvable || sol.path.length === 0) return null
  return sol.path[0]
}

export function starRating(moves, optimal) {
  if (!optimal || optimal <= 0) return 3
  if (moves <= optimal + 1) return 3
  if (moves <= Math.ceil(optimal * 1.5) + 2) return 2
  return 1
}
