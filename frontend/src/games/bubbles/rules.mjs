// Pure game logic for Bắn bóng màu (Bubble Shooter) — no React or DOM dependencies.
import { MORE_PUZZLES } from './levels.mjs'

export const EVEN_COLS = 9
export const ODD_COLS = 8
export const MAX_ROWS = 12
export const BUBBLE_R = 20
export const ROW_H = BUBBLE_R * Math.sqrt(3)
export const BOARD_W = EVEN_COLS * BUBBLE_R * 2 // 360
export const DANGER_Y = BUBBLE_R + (MAX_ROWS - 1) * ROW_H + BUBBLE_R // ~421
export const SHOOTER_X = BOARD_W / 2 // 180
export const SHOOTER_Y = 496
export const BOARD_H = 540
export const MIN_ANGLE = -Math.PI + 0.16
export const MAX_ANGLE = -0.16
export const RAINBOW = 7

export const COLORS = {
  1: { name: 'Đỏ', fill: '#ff4b6e', light: '#ff9eb1', dark: '#b81d40' },
  2: { name: 'Xanh dương', fill: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8' },
  3: { name: 'Xanh lá', fill: '#22c55e', light: '#86efac', dark: '#15803d' },
  4: { name: 'Vàng', fill: '#facc15', light: '#fef08a', dark: '#b45309' },
  5: { name: 'Tím', fill: '#a855f7', light: '#d8b4fe', dark: '#6b21a8' },
  6: { name: 'Cam', fill: '#f97316', light: '#fdba74', dark: '#c2410c' },
  [RAINBOW]: { name: 'Cầu vồng', fill: '#ffffff', light: '#ffffff', dark: '#7444eb' }
}

export const DIFFICULTIES = {
  de: { id: 'de', label: 'Dễ', note: '5 màu · trần hạ chậm', colorCount: 5, dropEvery: 6, startRows: 5 },
  vua: { id: 'vua', label: 'Vừa', note: '6 màu · chuẩn', colorCount: 6, dropEvery: 5, startRows: 5 },
  master: {id:'master',label:'Cao thủ',note:'Trần hạ sau 3 lượt',colorCount:6,dropEvery:3,startRows:6},
  kho: { id: 'kho', label: 'Khó', note: '6 màu · trần hạ nhanh', colorCount: 6, dropEvery: 4, startRows: 6 }
}

// 30 màn giải đố thiết kế sẵn, màn 11–30 ở levels.mjs ('.' là ô trống, '1'..'6' là màu bóng).
// Hàng chẵn 9 ký tự, hàng lẻ 8 ký tự.
export const PUZZLES = [
  {
    id: 1,
    name: 'Khởi động',
    shots: 10,
    rows: [
      '..112233.',
      '..112233',
      '...1223..'
    ]
  },
  {
    id: 2,
    name: 'Cắt dây treo',
    shots: 10,
    rows: [
      '.11...22.',
      '.11...22',
      '..3...4..',
      '..3...4.',
      '..34.43..'
    ]
  },
  {
    id: 3,
    name: 'Tam giác ngược',
    shots: 14,
    rows: [
      '.1122334.',
      '.1223344',
      '..23344..',
      '..2344..',
      '...344...'
    ]
  },
  {
    id: 4,
    name: 'Cột màu sắc',
    shots: 15,
    rows: [
      '11.22.33.',
      '11.22.33',
      '44.11.22.',
      '44.11.22',
      '...44....'
    ]
  },
  {
    id: 5,
    name: 'Đập tường',
    shots: 16,
    rows: [
      '112233441',
      '.1223344',
      '..22334..',
      '..1144..',
      '...11....'
    ]
  },
  {
    id: 6,
    name: 'Tháp đôi',
    shots: 14,
    rows: [
      '.11...22.',
      '.11...22',
      '.33...44.',
      '.35...54',
      '..55.55..',
      '..33.44.'
    ]
  },
  {
    id: 7,
    name: 'Kim cương',
    shots: 16,
    rows: [
      '...111...',
      '..2233..',
      '.2244433.',
      '..4555..',
      '...555...',
      '...11...'
    ]
  },
  {
    id: 8,
    name: 'Bức tường thành',
    shots: 20,
    rows: [
      '112233445',
      '12233445',
      '554433221',
      '.5443322',
      '..11552..'
    ]
  },
  {
    id: 9,
    name: 'Chùm nho',
    shots: 16,
    rows: [
      '.11.22.33',
      '.11.22.3',
      '.44.55.66',
      '.44.55.6',
      '.66.44.55'
    ]
  },
  {
    id: 10,
    name: 'Pháo đài cầu vồng',
    shots: 22,
    rows: [
      '112233445',
      '16633665',
      '226556441',
      '.2554411',
      '..33662..',
      '...362..'
    ]
  },
  ...MORE_PUZZLES
]

export function colsForRow(r, parity = 0) {
  return ((r + parity) & 1) === 0 ? EVEN_COLS : ODD_COLS
}

export function isOddRow(r, parity = 0) {
  return ((r + parity) & 1) === 1
}

export function cellCenter(r, c, parity = 0, radius = BUBBLE_R) {
  const odd = isOddRow(r, parity)
  const x = radius + c * radius * 2 + (odd ? radius : 0)
  const y = radius + r * radius * Math.sqrt(3)
  return { x, y }
}

export function hexNeighbors(r, c, parity = 0) {
  const odd = isOddRow(r, parity)
  const deltas = odd
    ? [
        [0, -1], [0, 1],
        [-1, 0], [-1, 1],
        [1, 0], [1, 1]
      ]
    : [
        [0, -1], [0, 1],
        [-1, -1], [-1, 0],
        [1, -1], [1, 0]
      ]

  const out = []
  for (const [dr, dc] of deltas) {
    const nr = r + dr
    const nc = c + dc
    if (nr < 0) continue
    const maxCols = colsForRow(nr, parity)
    if (nc >= 0 && nc < maxCols) out.push({ r: nr, c: nc })
  }
  return out
}

export function cloneGrid(grid) {
  return grid.map(row => row.slice())
}

export function ensureRow(grid, r, parity = 0) {
  while (grid.length <= r) {
    grid.push(Array(colsForRow(grid.length, parity)).fill(0))
  }
}

export function getCell(grid, r, c) {
  if (r < 0 || r >= grid.length) return 0
  const row = grid[r]
  if (!row || c < 0 || c >= row.length) return 0
  return row[c] || 0
}

export function countBubbles(grid) {
  let n = 0
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] > 0) n++
    }
  }
  return n
}

export function activeColors(grid) {
  const set = new Set()
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const v = grid[r][c]
      if (v >= 1 && v < RAINBOW) set.add(v)
    }
  }
  return [...set]
}

export function pickBubbleColor(grid, colorCount, rng = Math.random) {
  const present = activeColors(grid)
  if (present.length > 0) {
    return present[Math.floor(rng() * present.length)]
  }
  return 1 + Math.floor(rng() * colorCount)
}

function makeRandomRow(cols, colorCount, rng) {
  const row = Array(cols)
  for (let c = 0; c < cols; c++) {
    row[c] = 1 + Math.floor(rng() * colorCount)
  }
  return row
}

function parsePuzzleGrid(puzzle) {
  return puzzle.rows.map((str, r) => {
    const cols = colsForRow(r, 0)
    const row = Array(cols).fill(0)
    for (let c = 0; c < cols && c < str.length; c++) {
      const ch = str[c]
      if (ch >= '1' && ch <= '6') row[c] = Number(ch)
    }
    return row
  })
}

export function hasDangerRow(grid) {
  for (let r = MAX_ROWS; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] > 0) return true
    }
  }
  return false
}

function trimEmptyTail(grid) {
  while (grid.length > 0 && grid[grid.length - 1].every(v => !v)) {
    grid.pop()
  }
  return grid
}

export function freshGame({ mode = 'classic', difficulty = 'vua', stage = 1, rng = Math.random } = {}) {
  if (mode === 'puzzle') {
    const idx = Math.max(0, Math.min(PUZZLES.length - 1, stage - 1))
    const puzzle = PUZZLES[idx]
    const grid = parsePuzzleGrid(puzzle)
    const colors = activeColors(grid)
    const colorCount = Math.max(3, colors.length)
    const current = pickBubbleColor(grid, colorCount, rng)
    const next = pickBubbleColor(grid, colorCount, rng)
    return {
      mode: 'puzzle',
      difficulty,
      stage: puzzle.id,
      stageName: puzzle.name,
      parity: 0,
      grid,
      colorCount,
      dropEvery: 0,
      misses: 0,
      shots: 0,
      shotsLeft: puzzle.shots,
      maxShots: puzzle.shots,
      score: 0,
      combo: 0,
      poppedTotal: 0,
      droppedTotal: 0,
      current,
      next,
      status: 'playing'
    }
  }

  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.vua
  const grid = []
  for (let r = 0; r < diff.startRows; r++) {
    grid.push(makeRandomRow(colsForRow(r, 0), diff.colorCount, rng))
  }
  const current = pickBubbleColor(grid, diff.colorCount, rng)
  const next = pickBubbleColor(grid, diff.colorCount, rng)
  return {
    mode: 'classic',
    difficulty: diff.id,
    stage: 1,
    stageName: '',
    parity: 0,
    grid,
    colorCount: diff.colorCount,
    dropEvery: diff.dropEvery,
    misses: 0,
    shots: 0,
    shotsLeft: null,
    maxShots: null,
    score: 0,
    combo: 0,
    poppedTotal: 0,
    droppedTotal: 0,
    current,
    next,
    status: 'playing'
  }
}

export function snapPosition(grid, x, y, parity = 0, radius = BUBBLE_R) {
  const rowH = radius * Math.sqrt(3)
  const estR = Math.max(0, Math.round((y - radius) / rowH))
  const minR = Math.max(0, estR - 2)
  const maxR = Math.min(MAX_ROWS + 1, estR + 2)

  let bestAttached = null
  let bestAttachedDist = Infinity
  let bestAny = null
  let bestAnyDist = Infinity

  for (let r = minR; r <= maxR; r++) {
    const cols = colsForRow(r, parity)
    for (let c = 0; c < cols; c++) {
      if (getCell(grid, r, c) > 0) continue
      const pos = cellCenter(r, c, parity, radius)
      const dx = pos.x - x
      const dy = pos.y - y
      const d2 = dx * dx + dy * dy

      if (d2 < bestAnyDist) {
        bestAnyDist = d2
        bestAny = { r, c }
      }

      const attached = r === 0 || hexNeighbors(r, c, parity).some(n => getCell(grid, n.r, n.c) > 0)
      if (attached && d2 < bestAttachedDist) {
        bestAttachedDist = d2
        bestAttached = { r, c }
      }
    }
  }

  return bestAttached || bestAny || { r: 0, c: 0 }
}

function bfsSameColor(grid, startR, startC, targetColor, parity) {
  const visited = new Set()
  const queue = [{ r: startR, c: startC }]
  visited.add(`${startR},${startC}`)
  const cluster = []

  while (queue.length > 0) {
    const cur = queue.shift()
    cluster.push(cur)
    for (const nb of hexNeighbors(cur.r, cur.c, parity)) {
      const key = `${nb.r},${nb.c}`
      if (visited.has(key)) continue
      const v = getCell(grid, nb.r, nb.c)
      if (v === targetColor || v === RAINBOW) {
        visited.add(key)
        queue.push(nb)
      }
    }
  }
  return cluster
}

export function findCluster(grid, r, c, parity = 0) {
  const color = getCell(grid, r, c)
  if (!color) return []

  if (color === RAINBOW) {
    // Rainbow matches every adjacent color group that reaches >= 3 (including itself).
    const adjColors = new Set()
    for (const nb of hexNeighbors(r, c, parity)) {
      const v = getCell(grid, nb.r, nb.c)
      if (v >= 1 && v < RAINBOW) adjColors.add(v)
    }
    const merged = new Map()
    for (const col of adjColors) {
      const group = bfsSameColor(grid, r, c, col, parity)
      if (group.length >= 3) {
        for (const cell of group) merged.set(`${cell.r},${cell.c}`, cell)
      }
    }
    return merged.size >= 3 ? [...merged.values()] : [{ r, c }]
  }

  return bfsSameColor(grid, r, c, color, parity)
}

export function findFloating(grid, parity = 0) {
  const anchored = new Set()
  const queue = []

  if (grid.length > 0) {
    for (let c = 0; c < grid[0].length; c++) {
      if (grid[0][c] > 0) {
        const key = `0,${c}`
        anchored.add(key)
        queue.push({ r: 0, c })
      }
    }
  }

  while (queue.length > 0) {
    const cur = queue.shift()
    for (const nb of hexNeighbors(cur.r, cur.c, parity)) {
      const key = `${nb.r},${nb.c}`
      if (anchored.has(key)) continue
      if (getCell(grid, nb.r, nb.c) > 0) {
        anchored.add(key)
        queue.push(nb)
      }
    }
  }

  const floating = []
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] > 0 && !anchored.has(`${r},${c}`)) {
        floating.push({ r, c })
      }
    }
  }
  return floating
}

export function swapShooter(state) {
  if (state.status !== 'playing') return state
  return {
    ...state,
    current: state.next,
    next: state.current
  }
}

export function dropCeiling(state, rng = Math.random) {
  const newParity = 1 - state.parity
  const newTopRow = makeRandomRow(colsForRow(0, newParity), state.colorCount, rng)
  const grid = [newTopRow, ...cloneGrid(state.grid)]
  trimEmptyTail(grid)
  const lost = hasDangerRow(grid)
  const nextState = {
    ...state,
    parity: newParity,
    grid,
    status: lost ? 'lost' : state.status
  }
  return { state: nextState, lost }
}

export function applyShot(state, xOrCell, y, rng = Math.random) {
  if (state.status !== 'playing') {
    return { state, placed: null, popped: [], dropped: [], ceilingDropped: false, gained: 0, combo: state.combo }
  }

  const grid = cloneGrid(state.grid)
  const cell = typeof xOrCell === 'object' && xOrCell !== null
    ? { r: xOrCell.r, c: xOrCell.c }
    : snapPosition(grid, xOrCell, y, state.parity, BUBBLE_R)

  ensureRow(grid, cell.r, state.parity)
  const shotColor = state.current
  grid[cell.r][cell.c] = shotColor

  const cluster = findCluster(grid, cell.r, cell.c, state.parity)
  const popped = []
  const dropped = []
  let combo = 0
  let gained = 0

  if (cluster.length >= 3) {
    for (const p of cluster) {
      popped.push({ r: p.r, c: p.c, color: grid[p.r][p.c] })
      grid[p.r][p.c] = 0
    }
    const floats = findFloating(grid, state.parity)
    for (const f of floats) {
      dropped.push({ r: f.r, c: f.c, color: grid[f.r][f.c] })
      grid[f.r][f.c] = 0
    }
    combo = state.combo + 1
    const mult = 1 + (combo - 1) * 0.5
    gained = Math.round((popped.length * 10 + dropped.length * 25) * mult)
  }

  trimEmptyTail(grid)

  const shots = state.shots + 1
  const shotsLeft = state.mode === 'puzzle' ? Math.max(0, state.shotsLeft - 1) : null
  let misses = state.misses
  let parity = state.parity
  let ceilingDropped = false
  let status = state.status
  let finalGrid = grid

  if (state.mode === 'classic') {
    if (popped.length === 0) {
      misses += 1
      if (misses >= state.dropEvery) {
        misses = 0
        ceilingDropped = true
        const droppedRes = dropCeiling({ ...state, grid: finalGrid, parity }, rng)
        finalGrid = droppedRes.state.grid
        parity = droppedRes.state.parity
        if (droppedRes.lost) status = 'lost'
      }
    }
    if (status === 'playing' && hasDangerRow(finalGrid)) {
      status = 'lost'
    }
    if (status === 'playing' && countBubbles(finalGrid) === 0) {
      // Board cleared in endless mode: award bonus and spawn 3 fresh rows.
      gained += 500
      for (let i = 0; i < 3; i++) {
        finalGrid.push(makeRandomRow(colsForRow(i, parity), state.colorCount, rng))
      }
    }
  } else {
    // Puzzle mode
    if (countBubbles(finalGrid) === 0) {
      status = 'won'
      gained += shotsLeft * 150
    } else if (hasDangerRow(finalGrid) || shotsLeft <= 0) {
      status = 'lost'
    }
  }

  const remainingColors = activeColors(finalGrid)
  const triggerRainbow = (shots % 12 === 0) || (combo >= 3 && popped.length >= 3)
  let nextCurrent = state.next
  if (nextCurrent !== RAINBOW && remainingColors.length > 0 && !remainingColors.includes(nextCurrent)) {
    nextCurrent = remainingColors[Math.floor(rng() * remainingColors.length)]
  }
  const nextQueued = triggerRainbow
    ? RAINBOW
    : pickBubbleColor(finalGrid, state.colorCount, rng)

  const nextState = {
    ...state,
    parity,
    grid: finalGrid,
    misses,
    shots,
    shotsLeft,
    score: state.score + gained,
    combo,
    poppedTotal: state.poppedTotal + popped.length,
    droppedTotal: state.droppedTotal + dropped.length,
    current: nextCurrent,
    next: nextQueued,
    status
  }

  return {
    state: nextState,
    placed: { r: cell.r, c: cell.c, color: shotColor },
    popped,
    dropped,
    ceilingDropped,
    gained,
    combo
  }
}

// Trace dotted bank-shot trajectory for aiming preview.
export function traceAim(grid, angle, parity = 0, radius = BUBBLE_R, maxBounces = 2) {
  const clamped = Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, angle))
  let x = SHOOTER_X
  let y = SHOOTER_Y
  let vx = Math.cos(clamped)
  let vy = Math.sin(clamped)
  const step = 4
  const points = [{ x, y }]
  let bounces = 0
  const hitDistSq = (radius * 1.82) * (radius * 1.82)

  for (let i = 0; i < 450; i++) {
    x += vx * step
    y += vy * step

    if (x <= radius) {
      x = radius + (radius - x)
      vx = Math.abs(vx)
      bounces++
      points.push({ x, y })
      if (bounces > maxBounces) break
    } else if (x >= BOARD_W - radius) {
      x = (BOARD_W - radius) - (x - (BOARD_W - radius))
      vx = -Math.abs(vx)
      bounces++
      points.push({ x, y })
      if (bounces > maxBounces) break
    }

    if (y <= radius) {
      y = radius
      points.push({ x, y })
      break
    }

    let hit = false
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (!grid[r][c]) continue
        const pos = cellCenter(r, c, parity, radius)
        const dx = pos.x - x
        const dy = pos.y - y
        if (dx * dx + dy * dy <= hitDistSq) {
          hit = true
          break
        }
      }
      if (hit) break
    }

    if (hit) {
      points.push({ x, y })
      break
    }
  }

  return points
}
