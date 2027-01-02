// Luật chơi thuần JS (không dùng React/DOM) cho "Nối dòng màu" (Flow Free / Numberlink).

const keyOf = (r, c) => `${r},${c}`
const sameCell = (a, b) => a[0] === b[0] && a[1] === b[1]
const isAdjacent = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1

export function getEndpoints(puzzle) {
  const endpoints = {}
  const endpointMap = {}
  for (const [color, path] of Object.entries(puzzle.solution)) {
    const start = path[0]
    const end = path[path.length - 1]
    endpoints[color] = [start, end]
    endpointMap[keyOf(start[0], start[1])] = color
    endpointMap[keyOf(end[0], end[1])] = color
  }
  return { endpoints, endpointMap }
}

export function freshGame(puzzle) {
  const colors = Object.keys(puzzle.solution)
  const { endpoints, endpointMap } = getEndpoints(puzzle)
  const paths = {}
  for (const c of colors) paths[c] = []
  return {
    puzzle,
    size: puzzle.size,
    colors,
    endpoints,
    endpointMap,
    paths,
    activeColor: null,
    status: 'playing',
    hints: 0,
    moves: 0,
  }
}

export function inBounds(state, r, c) {
  return r >= 0 && r < state.size && c >= 0 && c < state.size
}

export function isColorConnected(state, color) {
  const path = state.paths[color]
  if (!path || path.length < 2) return false
  const [e0, e1] = state.endpoints[color]
  const first = path[0]
  const last = path[path.length - 1]
  return (sameCell(first, e0) && sameCell(last, e1)) ||
         (sameCell(first, e1) && sameCell(last, e0))
}

export function connectedCount(state) {
  let count = 0
  for (const color of state.colors) {
    if (isColorConnected(state, color)) count++
  }
  return count
}

export function filledCellCount(state) {
  const seen = new Set()
  for (const color of state.colors) {
    const path = state.paths[color]
    if (!path) continue
    for (const [r, c] of path) {
      seen.add(keyOf(r, c))
    }
  }
  return seen.size
}

export function coveragePercent(state) {
  const total = state.size * state.size
  if (total === 0) return 0
  return Math.round((filledCellCount(state) / total) * 100)
}

export function isSolved(state) {
  if (connectedCount(state) !== state.colors.length) return false
  return filledCellCount(state) === state.size * state.size
}

export function findColorAt(state, r, c) {
  for (const color of state.colors) {
    const path = state.paths[color]
    const idx = path.findIndex(cell => cell[0] === r && cell[1] === c)
    if (idx !== -1) return { color, idx }
  }
  return null
}

// Bắt đầu kéo từ một đầu mút hoặc cắt ngắn đường sẵn có tại ô (r, c).
export function startPath(state, r, c) {
  if (state.status !== 'playing' || !inBounds(state, r, c)) return state

  const epColor = state.endpointMap[keyOf(r, c)]
  if (epColor) {
    return {
      ...state,
      paths: {
        ...state.paths,
        [epColor]: [[r, c]],
      },
      activeColor: epColor,
    }
  }

  const hit = findColorAt(state, r, c)
  if (hit) {
    return {
      ...state,
      paths: {
        ...state.paths,
        [hit.color]: state.paths[hit.color].slice(0, hit.idx + 1),
      },
      activeColor: hit.color,
    }
  }

  if (state.activeColor !== null) {
    return { ...state, activeColor: null }
  }
  return state
}

// Mở rộng đường đang kéo thêm 1 bước trực giao:
// - Lùi lại nếu đi vào ô trước đó trên chính đường của mình (backtrack).
// - Không được đi vào đầu mút của màu khác.
// - Nếu cắt ngang đường màu khác thì cắt sạch phần sau của đường bị cắt.
export function extendPath(state, r, c) {
  if (state.status !== 'playing' || !state.activeColor || !inBounds(state, r, c)) {
    return state
  }

  const color = state.activeColor
  const path = state.paths[color]
  if (!path || path.length === 0) return state

  const head = path[path.length - 1]
  if (head[0] === r && head[1] === c) return state
  if (!isAdjacent(head, [r, c])) return state

  // Kiểm tra lùi lại / tự chạm vào chính đường của mình
  const selfIdx = path.findIndex(cell => cell[0] === r && cell[1] === c)
  if (selfIdx !== -1) {
    const trimmed = path.slice(0, selfIdx + 1)
    const nextPaths = { ...state.paths, [color]: trimmed }
    return {
      ...state,
      paths: nextPaths,
    }
  }

  // Không thể đi tiếp sau khi đã chạm đầu mút đích của chính màu này
  if (isColorConnected(state, color)) {
    return state
  }

  // Không thể đi vào đầu mút của màu khác
  const epColor = state.endpointMap[keyOf(r, c)]
  if (epColor && epColor !== color) {
    return state
  }

  // Cắt ngang đường của màu khác nếu đi qua ô của nó
  const nextPaths = { ...state.paths }
  for (const other of state.colors) {
    if (other === color) continue
    const otherPath = nextPaths[other]
    const cutIdx = otherPath.findIndex(cell => cell[0] === r && cell[1] === c)
    if (cutIdx !== -1) {
      // Nếu cắt ở đầu đường (chỉ còn 0–1 ô) thì xóa hẳn để tránh sót 1 ô lẻ
      nextPaths[other] = cutIdx <= 1 ? [] : otherPath.slice(0, cutIdx)
    }
  }

  nextPaths[color] = [...path, [r, c]]

  const nextState = {
    ...state,
    paths: nextPaths,
    moves: state.moves + 1,
  }

  if (isSolved(nextState)) {
    return {
      ...nextState,
      activeColor: null,
      status: 'won',
    }
  }

  return nextState
}

// Kết thúc thao tác kéo; dọn đường chỉ có 1 ô đơn lẻ.
export function endPath(state) {
  if (!state.activeColor) return state
  const color = state.activeColor
  const path = state.paths[color]
  if (path && path.length <= 1) {
    return {
      ...state,
      paths: { ...state.paths, [color]: [] },
      activeColor: null,
    }
  }
  return {
    ...state,
    activeColor: null,
  }
}

function pathMatchesSolution(path, sol) {
  if (!path || path.length !== sol.length) return false
  const forward = path.every((cell, i) => sameCell(cell, sol[i]))
  if (forward) return true
  return path.every((cell, i) => sameCell(cell, sol[sol.length - 1 - i]))
}

// Gợi ý: tự hoàn thành 1 màu chưa nối (hoặc chưa đúng vị trí để phủ kín 100%) theo lời giải.
export function useHint(state) {
  if (state.status !== 'playing') return state

  // Ưu tiên màu chưa nối xong; nếu tất cả đã nối nhưng chưa phủ 100%, chọn màu lệch lời giải.
  let target = state.colors.find(c => !isColorConnected(state, c))
  if (!target) {
    target = state.colors.find(c => !pathMatchesSolution(state.paths[c], state.puzzle.solution[c]))
  }
  if (!target) return state

  const solPath = state.puzzle.solution[target].map(([r, c]) => [r, c])
  const solSet = new Set(solPath.map(([r, c]) => keyOf(r, c)))

  const nextPaths = { ...state.paths }
  for (const other of state.colors) {
    if (other === target) continue
    const otherPath = nextPaths[other]
    const conflictIdx = otherPath.findIndex(([r, c]) => solSet.has(keyOf(r, c)))
    if (conflictIdx !== -1) {
      nextPaths[other] = conflictIdx <= 1 ? [] : otherPath.slice(0, conflictIdx)
    }
  }
  nextPaths[target] = solPath

  const nextState = {
    ...state,
    paths: nextPaths,
    activeColor: null,
    hints: state.hints + 1,
  }

  if (isSolved(nextState)) {
    return {
      ...nextState,
      status: 'won',
    }
  }

  return nextState
}
