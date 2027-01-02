// Luật chơi Đổ màu loang (Flood-It) — hàm thuần, không phụ thuộc DOM/React.

export const COLORS = [
  { id: 0, name: 'Đỏ', hex: '#ef4444' },
  { id: 1, name: 'Cam', hex: '#f97316' },
  { id: 2, name: 'Vàng', hex: '#eab308' },
  { id: 3, name: 'Lục', hex: '#22c55e' },
  { id: 4, name: 'Lam', hex: '#3b82f6' },
  { id: 5, name: 'Tím', hex: '#a855f7' },
]

export const DIFFICULTIES = {
  easy: { id: 'easy', label: 'Dễ', size: 10, maxMoves: 19, desc: '10×10 · 19 lượt' },
  normal: { id: 'normal', label: 'Thường', size: 12, maxMoves: 22, desc: '12×12 · 22 lượt' },
  hard: { id: 'hard', label: 'Khó', size: 14, maxMoves: 25, desc: '14×14 · 25 lượt' },
}

export function createGame(difficulty = 'easy', rng = Math.random) {
  const cfg = DIFFICULTIES[difficulty] || DIFFICULTIES.easy
  const total = cfg.size * cfg.size
  const board = Array.from({ length: total }, () => Math.floor(rng() * COLORS.length))
  return {
    difficulty: cfg.id,
    size: cfg.size,
    maxMoves: cfg.maxMoves,
    initialBoard: [...board],
    board,
    moves: 0,
    history: [],
    status: 'playing', // 'playing' | 'won' | 'lost'
  }
}

export function getRegion(board, size) {
  const target = board[0]
  const visited = new Set([0])
  const queue = [0]
  while (queue.length > 0) {
    const idx = queue.shift()
    const r = Math.floor(idx / size)
    const c = idx % size
    const nbs = []
    if (r > 0) nbs.push(idx - size)
    if (r < size - 1) nbs.push(idx + size)
    if (c > 0) nbs.push(idx - 1)
    if (c < size - 1) nbs.push(idx + 1)
    for (const nb of nbs) {
      if (!visited.has(nb) && board[nb] === target) {
        visited.add(nb)
        queue.push(nb)
      }
    }
  }
  return visited
}

export function getCoverage(board, size) {
  const region = getRegion(board, size)
  const total = size * size
  return {
    count: region.size,
    total,
    percent: Math.round((region.size / total) * 100),
  }
}

export function floodFill(game, color) {
  if (game.status !== 'playing') return game
  if (color < 0 || color >= COLORS.length) return game
  if (color === game.board[0]) return game

  const region = getRegion(game.board, game.size)
  const nextBoard = [...game.board]
  for (const idx of region) {
    nextBoard[idx] = color
  }

  const moves = game.moves + 1
  const nextRegion = getRegion(nextBoard, game.size)
  const total = game.size * game.size
  let status = 'playing'
  if (nextRegion.size === total) status = 'won'
  else if (moves >= game.maxMoves) status = 'lost'

  return {
    ...game,
    board: nextBoard,
    moves,
    history: [...game.history, game.board],
    status,
  }
}

export function undoMove(game) {
  if (game.history.length === 0) return game
  const prevBoard = game.history[game.history.length - 1]
  return {
    ...game,
    board: prevBoard,
    moves: Math.max(0, game.moves - 1),
    history: game.history.slice(0, -1),
    status: 'playing',
  }
}

export function resetGame(game) {
  return {
    ...game,
    board: [...game.initialBoard],
    moves: 0,
    history: [],
    status: 'playing',
  }
}
