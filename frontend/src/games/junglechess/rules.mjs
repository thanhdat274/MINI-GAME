export const ROWS = 9
export const COLS = 7
export const RED = 'R'
export const BLUE = 'B'

export const ANIMALS = {
  8: { rank: 8, name: 'Voi', short: 'Voi', emoji: '🐘', value: 900 },
  7: { rank: 7, name: 'Sư tử', short: 'Sư tử', emoji: '🦁', value: 820 },
  6: { rank: 6, name: 'Hổ', short: 'Hổ', emoji: '🐯', value: 760 },
  5: { rank: 5, name: 'Báo', short: 'Báo', emoji: '🐆', value: 520 },
  4: { rank: 4, name: 'Sói', short: 'Sói', emoji: '🐺', value: 400 },
  3: { rank: 3, name: 'Chó', short: 'Chó', emoji: '🐕', value: 320 },
  2: { rank: 2, name: 'Mèo', short: 'Mèo', emoji: '🐱', value: 240 },
  1: { rank: 1, name: 'Chuột', short: 'Chuột', emoji: '🐭', value: 580 },
}

export const idxOf = (r, c) => r * COLS + c
export const rowOf = idx => Math.floor(idx / COLS)
export const colOf = idx => idx % COLS
export const otherSide = side => (side === RED ? BLUE : RED)

export const BLUE_DEN = idxOf(0, 3)
export const RED_DEN = idxOf(8, 3)

export const BLUE_TRAPS = new Set([idxOf(0, 2), idxOf(0, 4), idxOf(1, 3)])
export const RED_TRAPS = new Set([idxOf(8, 2), idxOf(8, 4), idxOf(7, 3)])

export const RIVER_CELLS = new Set([
  idxOf(3, 1), idxOf(3, 2), idxOf(4, 1), idxOf(4, 2), idxOf(5, 1), idxOf(5, 2),
  idxOf(3, 4), idxOf(3, 5), idxOf(4, 4), idxOf(4, 5), idxOf(5, 4), idxOf(5, 5),
])

export function isRiver(idx) {
  return RIVER_CELLS.has(idx)
}

export function isOwnDen(side, idx) {
  return (side === RED && idx === RED_DEN) || (side === BLUE && idx === BLUE_DEN)
}

export function isEnemyDen(side, idx) {
  return (side === RED && idx === BLUE_DEN) || (side === BLUE && idx === RED_DEN)
}

export function isEnemyTrap(side, idx) {
  return (side === RED && BLUE_TRAPS.has(idx)) || (side === BLUE && RED_TRAPS.has(idx))
}

export function terrainOf(idx) {
  if (idx === BLUE_DEN) return 'den-b'
  if (idx === RED_DEN) return 'den-r'
  if (BLUE_TRAPS.has(idx)) return 'trap-b'
  if (RED_TRAPS.has(idx)) return 'trap-r'
  if (RIVER_CELLS.has(idx)) return 'river'
  return 'land'
}

export function createInitialBoard() {
  const board = Array(ROWS * COLS).fill(null)
  const place = (r, c, side, rank) => {
    board[idxOf(r, c)] = { side, rank }
  }
  // BLUE (trên)
  place(0, 0, BLUE, 7)
  place(0, 6, BLUE, 6)
  place(1, 1, BLUE, 3)
  place(1, 5, BLUE, 2)
  place(2, 0, BLUE, 1)
  place(2, 2, BLUE, 5)
  place(2, 4, BLUE, 4)
  place(2, 6, BLUE, 8)
  // RED (dưới)
  place(8, 6, RED, 7)
  place(8, 0, RED, 6)
  place(7, 5, RED, 3)
  place(7, 1, RED, 2)
  place(6, 6, RED, 1)
  place(6, 4, RED, 5)
  place(6, 2, RED, 4)
  place(6, 0, RED, 8)
  return board
}

export function createInitialState(firstTurn = RED) {
  return {
    board: createInitialBoard(),
    turn: firstTurn,
    done: false,
    winner: null,
    reason: null,
    lastMove: null,
    captured: { [RED]: [], [BLUE]: [] },
    moves: 0,
  }
}

export function canCapture(attacker, fromIdx, defender, toIdx) {
  if (!attacker || !defender || attacker.side === defender.side) return false
  // Chuột dưới sông không thể ăn quân trên bờ và ngược lại
  if (isRiver(fromIdx) !== isRiver(toIdx)) return false
  // Quân đối phương đang đứng trong bẫy của phe tấn công bị hạ sức mạnh về 0
  if (isEnemyTrap(defender.side, toIdx)) return true
  // Chuột (1) ăn được Voi (8), Voi (8) không ăn được Chuột (1)
  if (attacker.rank === 1 && defender.rank === 8) return true
  if (attacker.rank === 8 && defender.rank === 1) return false
  return attacker.rank >= defender.rank
}

const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]

export function getValidDestinations(board, fromIdx) {
  const piece = board[fromIdx]
  if (!piece) return []
  const r = rowOf(fromIdx)
  const c = colOf(fromIdx)
  const dests = []

  for (const [dr, dc] of DIRS) {
    const nr = r + dr
    const nc = c + dc
    if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue
    let targetIdx = idxOf(nr, nc)

    if (isRiver(targetIdx)) {
      if (piece.rank === 1) {
        // Chuột bơi xuống sông
        const target = board[targetIdx]
        if (!target || canCapture(piece, fromIdx, target, targetIdx)) {
          dests.push(targetIdx)
        }
      } else if (piece.rank === 6 || piece.rank === 7) {
        // Hổ và Sư tử nhảy qua sông nếu không có Chuột chắn trên đường nhảy
        let jr = nr
        let jc = nc
        let blocked = false
        while (jr >= 0 && jr < ROWS && jc >= 0 && jc < COLS && isRiver(idxOf(jr, jc))) {
          if (board[idxOf(jr, jc)]) {
            blocked = true
            break
          }
          jr += dr
          jc += dc
        }
        if (!blocked && jr >= 0 && jr < ROWS && jc >= 0 && jc < COLS) {
          const landIdx = idxOf(jr, jc)
          if (!isOwnDen(piece.side, landIdx)) {
            const target = board[landIdx]
            if (!target || canCapture(piece, fromIdx, target, landIdx)) {
              dests.push(landIdx)
            }
          }
        }
      }
      continue
    }

    if (isOwnDen(piece.side, targetIdx)) continue
    const target = board[targetIdx]
    if (!target || canCapture(piece, fromIdx, target, targetIdx)) {
      dests.push(targetIdx)
    }
  }

  return dests
}

export function getAllMoves(board, side) {
  const moves = []
  for (let i = 0; i < board.length; i++) {
    const p = board[i]
    if (!p || p.side !== side) continue
    const dests = getValidDestinations(board, i)
    for (const to of dests) {
      moves.push({ from: i, to })
    }
  }
  return moves
}

export function countPieces(board) {
  let red = 0
  let blue = 0
  for (const p of board) {
    if (!p) continue
    if (p.side === RED) red++
    else blue++
  }
  return { [RED]: red, [BLUE]: blue }
}

export function applyMove(state, from, to) {
  if (state.done) return null
  const piece = state.board[from]
  if (!piece || piece.side !== state.turn) return null
  const valid = getValidDestinations(state.board, from)
  if (!valid.includes(to)) return null

  const board = state.board.slice()
  const target = board[to]
  board[to] = piece
  board[from] = null

  const captured = {
    [RED]: state.captured[RED].slice(),
    [BLUE]: state.captured[BLUE].slice(),
  }
  if (target) {
    captured[state.turn].push(target.rank)
  }

  const nextTurn = otherSide(state.turn)
  let done = false
  let winner = null
  let reason = null

  if (isEnemyDen(state.turn, to)) {
    done = true
    winner = state.turn
    reason = 'den'
  } else {
    const counts = countPieces(board)
    if (counts[nextTurn] === 0) {
      done = true
      winner = state.turn
      reason = 'capture_all'
    } else if (getAllMoves(board, nextTurn).length === 0) {
      done = true
      winner = state.turn
      reason = 'no_moves'
    }
  }

  return {
    board,
    turn: nextTurn,
    done,
    winner,
    reason,
    lastMove: { from, to, piece, captured: target || null },
    captured,
    moves: state.moves + 1,
  }
}

function manhattan(a, b) {
  return Math.abs(rowOf(a) - rowOf(b)) + Math.abs(colOf(a) - colOf(b))
}

function evaluateBoard(board, aiSide) {
  const enemy = otherSide(aiSide)
  const enemyDen = aiSide === BLUE ? RED_DEN : BLUE_DEN
  const ownDen = aiSide === BLUE ? BLUE_DEN : RED_DEN
  let score = 0

  for (let i = 0; i < board.length; i++) {
    const p = board[i]
    if (!p) continue
    const base = ANIMALS[p.rank].value
    if (p.side === aiSide) {
      if (i === enemyDen) return 100000
      const dist = manhattan(i, enemyDen)
      const advance = (12 - dist) * (p.rank >= 6 ? 26 : 16)
      const trapPenalty = isEnemyTrap(aiSide, i) ? -120 : 0
      score += base + advance + trapPenalty
    } else {
      if (i === ownDen) return -100000
      const dist = manhattan(i, ownDen)
      const advance = (12 - dist) * (p.rank >= 6 ? 28 : 18)
      const trapBonus = isEnemyTrap(enemy, i) ? 120 : 0
      score -= base + advance - trapBonus
    }
  }
  return score
}

function orderMoves(board, moves, side) {
  const enemyDen = side === BLUE ? RED_DEN : BLUE_DEN
  return moves.slice().sort((a, b) => {
    const scoreOf = m => {
      if (m.to === enemyDen) return 10000
      const cap = board[m.to] ? ANIMALS[board[m.to].rank].value : 0
      return cap + (12 - manhattan(m.to, enemyDen)) * 10
    }
    return scoreOf(b) - scoreOf(a)
  })
}

function alphabeta(board, side, depth, alpha, beta, aiSide) {
  const moves = getAllMoves(board, side)
  if (moves.length === 0) {
    return side === aiSide ? -90000 - depth : 90000 + depth
  }
  if (depth === 0) {
    return evaluateBoard(board, aiSide)
  }

  const ordered = orderMoves(board, moves, side)
  const maximizing = side === aiSide
  let best = maximizing ? -Infinity : Infinity

  for (const m of ordered) {
    if (isEnemyDen(side, m.to)) {
      return maximizing ? 95000 + depth : -95000 - depth
    }
    const nextBoard = board.slice()
    nextBoard[m.to] = nextBoard[m.from]
    nextBoard[m.from] = null

    const val = alphabeta(nextBoard, otherSide(side), depth - 1, alpha, beta, aiSide)
    if (maximizing) {
      if (val > best) best = val
      if (best > alpha) alpha = best
    } else {
      if (val < best) best = val
      if (best < beta) beta = best
    }
    if (beta <= alpha) break
  }

  return best
}

export function chooseBotMove(state, level = 'kho') {
  if (state.done) return null
  const moves = getAllMoves(state.board, state.turn)
  if (moves.length === 0) return null

  const aiSide = state.turn
  // Kiểm tra thắng ngay
  const winNow = moves.find(m => isEnemyDen(aiSide, m.to))
  if (winNow) return winNow

  if (level === 'de') {
    const captures = moves.filter(m => state.board[m.to])
    if (captures.length > 0 && Math.random() < 0.65) {
      return captures[Math.floor(Math.random() * captures.length)]
    }
    const scored = moves.map(m => {
      const nextBoard = state.board.slice()
      nextBoard[m.to] = nextBoard[m.from]
      nextBoard[m.from] = null
      return { m, s: evaluateBoard(nextBoard, aiSide) + (Math.random() * 140 - 70) }
    })
    scored.sort((a, b) => b.s - a.s)
    const top = scored.slice(0, Math.min(4, scored.length))
    return top[Math.floor(Math.random() * top.length)].m
  }

  // Khó: alpha-beta độ sâu 3
  const ordered = orderMoves(state.board, moves, aiSide)
  let bestMove = ordered[0]
  let bestScore = -Infinity

  for (const m of ordered) {
    const nextBoard = state.board.slice()
    nextBoard[m.to] = nextBoard[m.from]
    nextBoard[m.from] = null
    const val = alphabeta(nextBoard, otherSide(aiSide), 2, -Infinity, Infinity, aiSide) + Math.random() * 4
    if (val > bestScore) {
      bestScore = val
      bestMove = m
    }
  }
  return bestMove
}

/**
 * Gợi ý nước đi tốt nhất cho phe đang tới lượt bằng AI (mức Khó).
 */
export function suggestBestMove(state) {
  return chooseBotMove(state, 'kho')
}

/**
 * Hoàn tác lịch sử ván đấu:
 * - Chế độ 2 người ('local'): lùi 1 lượt.
 * - Chế độ Đấu máy ('bot'): lùi cả lượt máy + người (2 bước) nếu đang tới lượt Đỏ và đủ lịch sử.
 */
export function undoHistory(history, mode = 'bot') {
  if (!Array.isArray(history) || history.length <= 1) return history
  const cur = history[history.length - 1]
  const step = mode === 'bot' && history.length >= 3 && cur.turn === RED ? 2 : 1
  return history.slice(0, Math.max(1, history.length - step))
}
