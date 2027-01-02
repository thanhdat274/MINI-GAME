export const SIZE = 8

export const MODES = {
  classic: { id: 'classic', name: 'Cổ điển', note: '60 giây ghi điểm', seconds: 60 },
  endless: { id: 'endless', name: 'Vô tận', note: '20 lượt, lên cấp hồi lượt', moves: 20 },
  mission: { id: 'mission', name: 'Phá băng', note: 'Xóa hết băng trong giới hạn lượt', moves: 20 },
}

export const DIFFICULTIES = {
  easy: { id: 'easy', name: 'Dễ', note: '5 màu đá quý', colors: 5, targetBase: 800, targetStep: 600 },
  normal: { id: 'normal', name: 'Thường', note: '6 màu đá quý', colors: 6, targetBase: 1200, targetStep: 900 },
  hard: { id: 'hard', name: 'Khó', note: '6 màu · mục tiêu cao', colors: 6, targetBase: 1800, targetStep: 1200 },
}

let nextId = 1
const makeGem = (color, special = null) => ({ id: nextId++, color, special })

export function inBounds(r, c) {
  return r >= 0 && r < SIZE && c >= 0 && c < SIZE
}

export function areAdjacent(r1, c1, r2, c2) {
  return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1
}

export function cloneBoard(board) {
  return board.map(row => row.map(cell => (cell ? { ...cell } : null)))
}

export function createIceGrid(level = 1, rng = Math.random) {
  const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(0))
  const targetCount = Math.min(36, 10 + (level - 1) * 4)
  const cells = []
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      cells.push([r, c])
    }
  }
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[cells[i], cells[j]] = [cells[j], cells[i]]
  }
  for (let i = 0; i < targetCount; i++) {
    const [r, c] = cells[i]
    grid[r][c] = 1
  }
  return grid
}

export function countIce(ice) {
  if (!ice) return 0
  let total = 0
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (ice[r][c] > 0) total++
    }
  }
  return total
}

export function findMatches(board) {
  const horiz = []
  const vert = []

  // Horizontal runs
  for (let r = 0; r < SIZE; r++) {
    let c = 0
    while (c < SIZE) {
      const cell = board[r][c]
      if (!cell || cell.special === 'rainbow') {
        c++
        continue
      }
      let end = c + 1
      while (end < SIZE && board[r][end] && board[r][end].special !== 'rainbow' && board[r][end].color === cell.color) {
        end++
      }
      const len = end - c
      if (len >= 3) {
        const cells = []
        for (let x = c; x < end; x++) cells.push([r, x])
        horiz.push({ dir: 'h', color: cell.color, cells })
      }
      c = end
    }
  }

  // Vertical runs
  for (let c = 0; c < SIZE; c++) {
    let r = 0
    while (r < SIZE) {
      const cell = board[r][c]
      if (!cell || cell.special === 'rainbow') {
        r++
        continue
      }
      let end = r + 1
      while (end < SIZE && board[end][c] && board[end][c].special !== 'rainbow' && board[end][c].color === cell.color) {
        end++
      }
      const len = end - r
      if (len >= 3) {
        const cells = []
        for (let y = r; y < end; y++) cells.push([y, c])
        vert.push({ dir: 'v', color: cell.color, cells })
      }
      r = end
    }
  }

  return [...horiz, ...vert]
}

export function findHint(board) {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const dirs = [[0, 1], [1, 0]]
      for (const [dr, dc] of dirs) {
        const nr = r + dr
        const nc = c + dc
        if (!inBounds(nr, nc)) continue
        const a = board[r][c]
        const b = board[nr][nc]
        if (!a || !b) continue
        if (a.special === 'rainbow' || b.special === 'rainbow') {
          return [r, c, nr, nc]
        }
        if (a.color === b.color) continue
        const copy = cloneBoard(board)
        copy[r][c] = b
        copy[nr][nc] = a
        if (findMatches(copy).length > 0) {
          return [r, c, nr, nc]
        }
      }
    }
  }
  return null
}

export function hasValidMoves(board) {
  return findHint(board) !== null
}

export function createBoard(colors = 6, rng = Math.random) {
  for (let attempt = 0; attempt < 50; attempt++) {
    const board = Array.from({ length: SIZE }, () => Array(SIZE).fill(null))
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const forbidden = new Set()
        if (c >= 2 && board[r][c - 1].color === board[r][c - 2].color) {
          forbidden.add(board[r][c - 1].color)
        }
        if (r >= 2 && board[r - 1][c].color === board[r - 2][c].color) {
          forbidden.add(board[r - 1][c].color)
        }
        const choices = []
        for (let k = 0; k < colors; k++) {
          if (!forbidden.has(k)) choices.push(k)
        }
        const color = choices[Math.floor(rng() * choices.length)]
        board[r][c] = makeGem(color)
      }
    }
    if (hasValidMoves(board)) return board
  }
  // Fallback: guarantee at least one board
  const board = Array.from({ length: SIZE }, (_, r) =>
    Array.from({ length: SIZE }, (_, c) => makeGem((r * 2 + c) % colors))
  )
  return board
}

export function shuffleBoard(board, colors = 6, rng = Math.random) {
  const flat = []
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c]) flat.push(board[r][c])
    }
  }
  for (let attempt = 0; attempt < 30; attempt++) {
    const arr = flat.map(g => ({ ...g }))
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    const next = Array.from({ length: SIZE }, (_, r) =>
      Array.from({ length: SIZE }, (_, c) => arr[r * SIZE + c])
    )
    if (findMatches(next).length === 0 && hasValidMoves(next)) {
      return next
    }
  }
  return createBoard(colors, rng)
}

function applyGravityAndRefill(board, colors, rng) {
  for (let c = 0; c < SIZE; c++) {
    let write = SIZE - 1
    for (let r = SIZE - 1; r >= 0; r--) {
      if (board[r][c]) {
        if (write !== r) {
          board[write][c] = board[r][c]
          board[r][c] = null
        }
        write--
      }
    }
    for (let r = write; r >= 0; r--) {
      board[r][c] = makeGem(Math.floor(rng() * colors))
    }
  }
}

function expandSpecials(board, toClear) {
  const queue = [...toClear]
  const seen = new Set(queue.map(([r, c]) => `${r},${c}`))

  while (queue.length > 0) {
    const [r, c] = queue.shift()
    const cell = board[r][c]
    if (!cell || !cell.special) continue

    if (cell.special === 'row') {
      for (let x = 0; x < SIZE; x++) {
        const key = `${r},${x}`
        if (!seen.has(key)) {
          seen.add(key)
          queue.push([r, x])
        }
      }
    } else if (cell.special === 'col') {
      for (let y = 0; y < SIZE; y++) {
        const key = `${y},${c}`
        if (!seen.has(key)) {
          seen.add(key)
          queue.push([y, c])
        }
      }
    }
  }

  return [...seen].map(s => s.split(',').map(Number))
}

export function createGame(mode = 'classic', difficulty = 'normal', rng = Math.random) {
  const m = MODES[mode] || MODES.classic
  const d = DIFFICULTIES[difficulty] || DIFFICULTIES.normal
  const ice = m.id === 'mission' ? createIceGrid(1, rng) : null
  const missionMoves = d.id === 'easy' ? 22 : d.id === 'hard' ? 18 : m.moves
  return {
    mode: m.id,
    difficulty: d.id,
    colors: d.colors,
    board: createBoard(d.colors, rng),
    ice,
    iceLeft: countIce(ice),
    score: 0,
    combo: 0,
    maxCombo: 0,
    level: 1,
    target: d.targetBase,
    movesLeft: m.id === 'endless' ? m.moves : m.id === 'mission' ? missionMoves : null,
    timeLeft: m.id === 'classic' ? m.seconds * 1000 : null,
    status: 'playing',
    lastCleared: [],
    event: 'start',
    turn: 0,
  }
}

export function makeMove(state, r1, c1, r2, c2, rng = Math.random) {
  if (state.status !== 'playing') return state
  if (!inBounds(r1, c1) || !inBounds(r2, c2) || !areAdjacent(r1, c1, r2, c2)) {
    return { ...state, event: 'invalid', turn: state.turn + 1 }
  }

  const board = cloneBoard(state.board)
  let ice = state.ice ? state.ice.map(row => [...row]) : null
  const a = board[r1][c1]
  const b = board[r2][c2]
  if (!a || !b) return { ...state, event: 'invalid', turn: state.turn + 1 }

  // Swap
  board[r1][c1] = b
  board[r2][c2] = a

  const isRainbowSwap = a.special === 'rainbow' || b.special === 'rainbow'
  let matches = findMatches(board)

  if (!isRainbowSwap && matches.length === 0) {
    return { ...state, event: 'invalid', turn: state.turn + 1 }
  }

  let totalCleared = 0
  let totalScore = 0
  let combo = 0
  let lastCleared = []
  let superCombo = false

  const meltIce = (cells) => {
    if (!ice) return
    for (const [r, c] of cells) {
      if (ice[r][c] > 0) ice[r][c] = Math.max(0, ice[r][c] - 1)
    }
  }

  // Handle rainbow swap first
  if (isRainbowSwap) {
    combo = 1
    let targets = []
    const other = a.special === 'rainbow' ? b : a
    const isRainbowSpecial = (a.special === 'rainbow' && (b.special === 'row' || b.special === 'col'))
      || (b.special === 'rainbow' && (a.special === 'row' || a.special === 'col'))

    if (a.special === 'rainbow' && b.special === 'rainbow') {
      superCombo = true
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) targets.push([r, c])
      }
    } else if (isRainbowSpecial) {
      superCombo = true
      let targetColor = other.color
      if (targetColor === undefined || targetColor === null) {
        const counts = new Map()
        for (let r = 0; r < SIZE; r++) {
          for (let c = 0; c < SIZE; c++) {
            const cell = board[r][c]
            if (cell && cell.special !== 'rainbow') {
              counts.set(cell.color, (counts.get(cell.color) || 0) + 1)
            }
          }
        }
        let bestCount = -1
        for (const [col, cnt] of counts.entries()) {
          if (cnt > bestCount) {
            bestCount = cnt
            targetColor = col
          }
        }
      }
      targets.push([r1, c1], [r2, c2])
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          if (board[r][c] && board[r][c].color === targetColor) {
            board[r][c] = { ...board[r][c], special: rng() < 0.5 ? 'row' : 'col' }
            targets.push([r, c])
          }
        }
      }
    } else {
      const targetColor = other.color
      targets.push([r1, c1], [r2, c2])
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          if (board[r][c] && board[r][c].color === targetColor) {
            targets.push([r, c])
          }
        }
      }
    }
    const expanded = expandSpecials(board, targets)
    meltIce(expanded)
    for (const [r, c] of expanded) board[r][c] = null
    totalCleared += expanded.length
    totalScore += expanded.length * (superCombo ? 50 : 40)
    lastCleared = expanded
    applyGravityAndRefill(board, state.colors, rng)
    matches = findMatches(board)
  }

  // Cascade loop
  const focusPoints = [[r1, c1], [r2, c2]]
  while (matches.length > 0) {
    combo++
    const clearSet = new Map()
    const spawns = []

    // Detect L/T intersections of same color
    const cellCount = new Map()
    for (const m of matches) {
      for (const [r, c] of m.cells) {
        const key = `${r},${c}`
        cellCount.set(key, (cellCount.get(key) || 0) + 1)
        clearSet.set(key, [r, c])
      }
    }

    const usedKeys = new Set()
    for (const m of matches) {
      const len = m.cells.length
      const hasIntersection = m.cells.some(([r, c]) => cellCount.get(`${r},${c}`) > 1)
      if (len >= 5 || hasIntersection) {
        const anchor = m.cells.find(([r, c]) => cellCount.get(`${r},${c}`) > 1)
          || m.cells.find(([r, c]) => focusPoints.some(([fr, fc]) => fr === r && fc === c))
          || m.cells[Math.floor(len / 2)]
        const key = `${anchor[0]},${anchor[1]}`
        if (!usedKeys.has(key)) {
          usedKeys.add(key)
          spawns.push({ r: anchor[0], c: anchor[1], color: m.color, special: 'rainbow' })
        }
      } else if (len === 4) {
        const anchor = m.cells.find(([r, c]) => focusPoints.some(([fr, fc]) => fr === r && fc === c))
          || m.cells[1]
        const key = `${anchor[0]},${anchor[1]}`
        if (!usedKeys.has(key)) {
          usedKeys.add(key)
          spawns.push({
            r: anchor[0],
            c: anchor[1],
            color: m.color,
            special: m.dir === 'h' ? 'row' : 'col',
          })
        }
      }
    }

    const expanded = expandSpecials(board, [...clearSet.values()])
    meltIce(expanded)
    for (const [r, c] of expanded) {
      board[r][c] = null
    }
    for (const sp of spawns) {
      board[sp.r][sp.c] = makeGem(sp.color, sp.special)
    }

    totalCleared += expanded.length
    totalScore += expanded.length * 25 * combo
    lastCleared = expanded

    applyGravityAndRefill(board, state.colors, rng)
    matches = findMatches(board)
  }

  let finalBoard = board
  let event = superCombo ? 'supercombo' : 'match'
  if (!hasValidMoves(finalBoard)) {
    finalBoard = shuffleBoard(finalBoard, state.colors, rng)
    event = 'shuffle'
  }

  let nextScore = state.score + totalScore
  let nextLevel = state.level
  let nextTarget = state.target
  let nextMoves = state.movesLeft !== null ? state.movesLeft - 1 : null
  let nextStatus = state.status
  let nextIce = ice
  let nextIceLeft = countIce(ice)

  const diff = DIFFICULTIES[state.difficulty] || DIFFICULTIES.normal
  if (state.mode === 'endless') {
    while (nextScore >= nextTarget) {
      nextLevel++
      nextTarget += diff.targetStep * nextLevel
      nextMoves = Math.min(25, nextMoves + 10)
      event = 'levelup'
    }
    if (nextMoves <= 0) {
      nextStatus = 'lost'
      event = 'lost'
    }
  } else if (state.mode === 'mission') {
    if (nextIceLeft === 0) {
      nextScore += 300 * nextLevel
      nextLevel++
      nextIce = createIceGrid(nextLevel, rng)
      nextIceLeft = countIce(nextIce)
      const baseMoves = diff.id === 'easy' ? 22 : diff.id === 'hard' ? 18 : 20
      nextMoves = Math.min(26, baseMoves + Math.floor(nextLevel / 2))
      event = 'levelup'
    } else if (nextMoves <= 0) {
      nextStatus = 'lost'
      event = 'lost'
    }
  }

  return {
    ...state,
    board: finalBoard,
    ice: nextIce,
    iceLeft: nextIceLeft,
    score: nextScore,
    combo,
    maxCombo: Math.max(state.maxCombo, combo),
    level: nextLevel,
    target: nextTarget,
    movesLeft: nextMoves,
    status: nextStatus,
    lastCleared,
    event,
    turn: state.turn + 1,
  }
}

export function tickTimer(state, dtMs) {
  if (state.status !== 'playing' || state.mode !== 'classic') return state
  const left = Math.max(0, state.timeLeft - dtMs)
  if (left <= 0) {
    return { ...state, timeLeft: 0, status: 'lost', event: 'lost', turn: state.turn + 1 }
  }
  return { ...state, timeLeft: left }
}
