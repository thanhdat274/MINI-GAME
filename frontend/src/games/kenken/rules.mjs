// Luật chơi Toán học KenKen — hàm thuần, không phụ thuộc DOM/React.

export const DIFFICULTIES = {
  4: { size: 4, label: 'Dễ', desc: '4×4 · 16 ô' },
  5: { size: 5, label: 'Thường', desc: '5×5 · 25 ô' },
  6: { size: 6, label: 'Khó', desc: '6×6 · 36 ô' },
}

function shuffle(arr, rng = Math.random) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Sinh hình vuông Latinh N×N hợp lệ (mỗi hàng và cột chứa đủ 1..N)
export function generateLatinSquare(size, rng = Math.random) {
  const rowOrder = shuffle(Array.from({ length: size }, (_, i) => i), rng)
  const colOrder = shuffle(Array.from({ length: size }, (_, i) => i), rng)
  const symOrder = shuffle(Array.from({ length: size }, (_, i) => i + 1), rng)
  const grid = new Array(size * size)
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      grid[r * size + c] = symOrder[(rowOrder[r] + colOrder[c]) % size]
    }
  }
  return grid
}

function neighbors(idx, size) {
  const r = Math.floor(idx / size)
  const c = idx % size
  const list = []
  if (r > 0) list.push(idx - size)
  if (r < size - 1) list.push(idx + size)
  if (c > 0) list.push(idx - 1)
  if (c < size - 1) list.push(idx + 1)
  return list
}

function makeCageSpec(cells, solution, rng) {
  const vals = cells.map(i => solution[i])
  if (cells.length === 1) {
    return { cells, op: '', target: vals[0] }
  }
  if (cells.length === 2) {
    const [a, b] = vals
    const hi = Math.max(a, b)
    const lo = Math.min(a, b)
    const ops = [
      { op: '+', target: a + b },
      { op: '−', target: hi - lo },
      { op: '×', target: a * b },
    ]
    if (hi % lo === 0) {
      ops.push({ op: '÷', target: hi / lo })
    }
    const chosen = ops[Math.floor(rng() * ops.length)]
    return { cells, op: chosen.op, target: chosen.target }
  }
  // 3 ô: dùng + hoặc ×
  const sum = vals.reduce((s, v) => s + v, 0)
  const prod = vals.reduce((p, v) => p * v, 1)
  if (prod <= 120 && rng() < 0.45) {
    return { cells, op: '×', target: prod }
  }
  return { cells, op: '+', target: sum }
}

// Chia bàn thành các cụm liên thông 1–3 ô kèm phép tính mục tiêu
export function generateCages(solution, size, rng = Math.random) {
  const total = size * size
  const assigned = new Array(total).fill(-1)
  const cages = []

  const order = shuffle(Array.from({ length: total }, (_, i) => i), rng)
  for (const start of order) {
    if (assigned[start] !== -1) continue
    const cageId = cages.length
    const maxLen = rng() < 0.12 ? 1 : rng() < 0.65 ? 2 : 3
    const cells = [start]
    assigned[start] = cageId

    while (cells.length < maxLen) {
      const frontier = []
      for (const cell of cells) {
        for (const nb of neighbors(cell, size)) {
          if (assigned[nb] === -1 && !frontier.includes(nb)) {
            frontier.push(nb)
          }
        }
      }
      if (frontier.length === 0) break
      const next = frontier[Math.floor(rng() * frontier.length)]
      cells.push(next)
      assigned[next] = cageId
    }

    cells.sort((a, b) => a - b)
    cages.push({ id: cageId, ...makeCageSpec(cells, solution, rng) })
  }

  return { cages, cellToCage: assigned }
}

export function createGame(size = 4, rng = Math.random) {
  const n = [4, 5, 6].includes(size) ? size : 4
  const solution = generateLatinSquare(n, rng)
  const { cages, cellToCage } = generateCages(solution, n, rng)
  return {
    size: n,
    solution,
    cages,
    cellToCage,
    board: new Array(n * n).fill(0),
    status: 'playing', // 'playing' | 'won'
  }
}

export function checkCage(cage, board) {
  const vals = cage.cells.map(i => board[i])
  if (vals.some(v => v === 0)) return null // chưa điền đủ
  if (cage.op === '') return vals[0] === cage.target
  if (cage.op === '+') return vals.reduce((s, v) => s + v, 0) === cage.target
  if (cage.op === '×') return vals.reduce((p, v) => p * v, 1) === cage.target
  if (cage.op === '−') return Math.abs(vals[0] - vals[1]) === cage.target
  if (cage.op === '÷') {
    const hi = Math.max(vals[0], vals[1])
    const lo = Math.min(vals[0], vals[1])
    return lo !== 0 && hi % lo === 0 && hi / lo === cage.target
  }
  return false
}

export function validateBoard(game) {
  const { size, board, cages } = game
  const errors = new Set()

  // Kiểm tra trùng hàng
  for (let r = 0; r < size; r++) {
    const seen = new Map()
    for (let c = 0; c < size; c++) {
      const idx = r * size + c
      const v = board[idx]
      if (!v) continue
      if (seen.has(v)) {
        errors.add(idx)
        errors.add(seen.get(v))
      } else {
        seen.set(v, idx)
      }
    }
  }

  // Kiểm tra trùng cột
  for (let c = 0; c < size; c++) {
    const seen = new Map()
    for (let r = 0; r < size; r++) {
      const idx = r * size + c
      const v = board[idx]
      if (!v) continue
      if (seen.has(v)) {
        errors.add(idx)
        errors.add(seen.get(v))
      } else {
        seen.set(v, idx)
      }
    }
  }

  // Kiểm tra phép tính từng cụm
  for (const cage of cages) {
    const ok = checkCage(cage, board)
    if (ok === false) {
      for (const idx of cage.cells) errors.add(idx)
    }
  }

  const filled = board.every(v => v >= 1 && v <= size)
  const solved = filled && errors.size === 0
  return { errors, filled, solved }
}

export function setCell(game, idx, value) {
  if (game.status === 'won') return game
  if (idx < 0 || idx >= game.board.length) return game
  if (value < 0 || value > game.size) return game
  const board = [...game.board]
  board[idx] = value
  const next = { ...game, board }
  const { solved } = validateBoard(next)
  return solved ? { ...next, status: 'won' } : next
}

export function getHint(game) {
  if (game.status === 'won') return null
  // Ưu tiên ô sai trước, sau đó ô trống
  for (let i = 0; i < game.board.length; i++) {
    if (game.board[i] !== 0 && game.board[i] !== game.solution[i]) {
      return { idx: i, value: game.solution[i] }
    }
  }
  for (let i = 0; i < game.board.length; i++) {
    if (game.board[i] === 0) {
      return { idx: i, value: game.solution[i] }
    }
  }
  return null
}

export function resetBoard(game) {
  return {
    ...game,
    board: new Array(game.size * game.size).fill(0),
    status: 'playing',
  }
}

export function formatTime(sec) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
