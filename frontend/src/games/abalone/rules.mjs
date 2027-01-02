// Luật chơi Cờ Đẩy Bi Lục Giác (Abalone: bàn mini 37 ô và bàn chuẩn 61 ô) — thuần logic, không phụ thuộc DOM/React.

export const RADIUS = 3
export const EMPTY = 0
export const P1 = 1 // Trắng (phía dưới)
export const P2 = 2 // Đen (phía trên)
export const TARGET_CAPTURES = 4 // bàn mini

export const VARIANTS = {
  mini: { radius: 3, target: 4 },
  standard: { radius: 4, target: 6 },
}

export const DIRS = [
  [1, 0],   // 0: Phải
  [1, -1],  // 1: Trên-phải
  [0, -1],  // 2: Trên-trái
  [-1, 0],  // 3: Trái
  [-1, 1],  // 4: Dưới-trái
  [0, 1],   // 5: Dưới-phải
]

export const keyOf = (q, r) => `${q},${r}`

export function parseKey(k) {
  const [q, r] = k.split(',').map(Number)
  return [q, r]
}

export function isOnBoard(q, r, radius = RADIUS) {
  return Math.abs(q) <= radius && Math.abs(r) <= radius && Math.abs(q + r) <= radius
}

export function hexDist(q, r) {
  return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r))
}

function buildCells(radius) {
  const list = []
  for (let r = -radius; r <= radius; r++) {
    for (let q = -radius; q <= radius; q++) {
      if (isOnBoard(q, r, radius)) list.push({ q, r, key: keyOf(q, r) })
    }
  }
  return list
}

const CELLS = { mini: buildCells(3), standard: buildCells(4) }
export const cellsFor = variant => CELLS[variant] || CELLS.mini
// Danh sách 37 ô của bàn mini
export const ALL_CELLS = CELLS.mini

export function createInitialBoard(variant = 'mini') {
  const board = {}
  for (const { q, r, key } of cellsFor(variant)) {
    let owner = EMPTY
    if (variant === 'standard') {
      // Thế khai cuộc chuẩn: hai hàng cuối đầy bi, hàng thứ ba có 3 bi ở giữa.
      const middle = Math.abs(2 * q + r) <= 2
      if (r <= -3 || (r === -2 && middle)) owner = P2
      else if (r >= 3 || (r === 2 && middle)) owner = P1
    } else if (r <= -2) owner = P2
    else if (r >= 2) owner = P1
    board[key] = owner
  }
  return board
}

export function createState(variant = 'mini') {
  return {
    variant,
    board: createInitialBoard(variant),
    turn: P1,
    captured: { [P1]: 0, [P2]: 0 },
    winner: null,
    moves: 0,
    lastMoved: [],
  }
}

// Kiểm tra tập 1..3 ô chọn có thuộc cùng người chơi và thẳng hàng liên tiếp không.
export function isValidSelection(board, keys, player) {
  if (!Array.isArray(keys) || keys.length < 1 || keys.length > 3) return false
  const uniq = new Set(keys)
  if (uniq.size !== keys.length) return false
  for (const k of keys) {
    if (board[k] !== player) return false
  }
  if (keys.length === 1) return true

  const coords = keys.map(parseKey)
  for (let d = 0; d < 3; d++) {
    const [dq, dr] = DIRS[d]
    // Chiếu theo trục d
    const base = coords[0]
    const offsets = []
    let ok = true
    for (const [q, r] of coords) {
      const diffQ = q - base[0]
      const diffR = r - base[1]
      // Kiểm tra (diffQ, diffR) = t * (dq, dr)
      let t = null
      if (dq !== 0) {
        if (diffQ % dq !== 0) { ok = false; break }
        t = diffQ / dq
        if (diffR !== t * dr) { ok = false; break }
      } else {
        if (diffQ !== 0 || diffR % dr !== 0) { ok = false; break }
        t = diffR / dr
      }
      offsets.push(t)
    }
    if (!ok) continue
    offsets.sort((a, b) => a - b)
    let contiguous = true
    for (let i = 1; i < offsets.length; i++) {
      if (offsets[i] !== offsets[i - 1] + 1) { contiguous = false; break }
    }
    if (contiguous) return true
  }
  return false
}

// Kiểm tra hướng dirIndex có cùng trục với tập ô đang chọn không.
function isInlineDir(keys, dirIndex) {
  if (keys.length <= 1) return true
  const [dq, dr] = DIRS[dirIndex]
  const [q0, r0] = parseKey(keys[0])
  const [q1, r1] = parseKey(keys[1])
  const diffQ = q1 - q0
  const diffR = r1 - r0
  // Cùng trục nếu (diffQ, diffR) tỉ lệ với (dq, dr)
  return diffQ * dr === diffR * dq
}

// Kiểm tra nước đi hợp lệ và trả về kết quả mô phỏng { board, pushedOut, movedKeys } hoặc null.
export function simulateMove(board, keys, dirIndex, player) {
  if (!isValidSelection(board, keys, player)) return null
  if (dirIndex < 0 || dirIndex >= DIRS.length) return null
  const [dq, dr] = DIRS[dirIndex]
  const opp = player === P1 ? P2 : P1

  if (isInlineDir(keys, dirIndex)) {
    // Sắp xếp các ô từ sau ra trước theo hướng (dq, dr)
    const sorted = keys.map(k => {
      const [q, r] = parseKey(k)
      return { k, q, r, proj: q * dq + r * dr }
    }).sort((a, b) => a.proj - b.proj)

    const lead = sorted[sorted.length - 1]
    const nq = lead.q + dq
    const nr = lead.r + dr
    const nextKey = keyOf(nq, nr)
    if (!(nextKey in board)) return null

    const nextVal = board[nextKey]

    if (nextVal === player) return null

    if (nextVal === EMPTY) {
      const nextBoard = { ...board }
      nextBoard[sorted[0].k] = EMPTY
      nextBoard[nextKey] = player
      const movedKeys = sorted.slice(1).map(x => x.k).concat(nextKey)
      return { board: nextBoard, pushedOut: false, movedKeys }
    }

    // Đẩy quân đối thủ (sumito)
    const oppChain = []
    let cq = nq
    let cr = nr
    while (board[keyOf(cq, cr)] === opp) {
      oppChain.push({ q: cq, r: cr, k: keyOf(cq, cr) })
      cq += dq
      cr += dr
    }

    // Phải có ưu thế quân số (2 đẩy 1, 3 đẩy 1 hoặc 2)
    if (oppChain.length >= sorted.length) return null

    // Ô sau chuỗi quân đối thủ phải trống hoặc ra ngoài mép bàn
    const pushedOut = !(keyOf(cq, cr) in board)
    if (!pushedOut && board[keyOf(cq, cr)] !== EMPTY) return null

    const nextBoard = { ...board }
    // Dịch quân đối thủ lên 1 ô (nếu chưa rơi)
    if (!pushedOut) {
      nextBoard[keyOf(cq, cr)] = opp
    }
    // Dịch quân mình lên 1 ô
    nextBoard[sorted[0].k] = EMPTY
    nextBoard[nextKey] = player
    const movedKeys = sorted.slice(1).map(x => x.k).concat(nextKey)
    return { board: nextBoard, pushedOut, movedKeys }
  }

  // Đẩy ngang (broadside): tất cả ô đích phải trên bàn và trống
  const nextBoard = { ...board }
  const movedKeys = []
  for (const k of keys) {
    const [q, r] = parseKey(k)
    const nq = q + dq
    const nr = r + dr
    const nk = keyOf(nq, nr)
    if (board[nk] !== EMPTY) return null
    movedKeys.push(nk)
  }
  for (const k of keys) nextBoard[k] = EMPTY
  for (const nk of movedKeys) nextBoard[nk] = player
  return { board: nextBoard, pushedOut: false, movedKeys }
}

export function getValidDirections(board, keys, player) {
  if (!isValidSelection(board, keys, player)) return []
  const valid = []
  for (let d = 0; d < DIRS.length; d++) {
    const sim = simulateMove(board, keys, d, player)
    if (sim) valid.push({ dirIndex: d, pushedOut: sim.pushedOut, movedKeys: sim.movedKeys })
  }
  return valid
}

export function applyMove(state, keys, dirIndex) {
  if (state.winner !== null) return state
  const sim = simulateMove(state.board, keys, dirIndex, state.turn)
  if (!sim) return state

  const captured = { ...state.captured }
  if (sim.pushedOut) captured[state.turn] += 1

  const winner = captured[state.turn] >= VARIANTS[state.variant || 'mini'].target ? state.turn : null
  return {
    variant: state.variant,
    board: sim.board,
    turn: winner !== null ? state.turn : (state.turn === P1 ? P2 : P1),
    captured,
    winner,
    moves: state.moves + 1,
    lastMoved: sim.movedKeys,
  }
}

// Sinh tất cả nước đi hợp lệ của một người chơi
export function getAllLegalMoves(board, player) {
  const myCells = Object.keys(board).filter(key => board[key] === player).map(key => {
    const [q, r] = parseKey(key)
    return { q, r, key }
  })
  const selections = []

  // Chọn 1 viên
  for (const c of myCells) selections.push([c.key])

  // Chọn 2 và 3 viên dọc theo 3 trục chính (0, 1, 2)
  for (const c of myCells) {
    for (let d = 0; d < 3; d++) {
      const [dq, dr] = DIRS[d]
      const k2 = keyOf(c.q + dq, c.r + dr)
      if (board[k2] === player) {
        selections.push([c.key, k2])
        const k3 = keyOf(c.q + dq * 2, c.r + dr * 2)
        if (board[k3] === player) {
          selections.push([c.key, k2, k3])
        }
      }
    }
  }

  const moves = []
  for (const sel of selections) {
    for (let d = 0; d < DIRS.length; d++) {
      const sim = simulateMove(board, sel, d, player)
      if (sim) moves.push({ keys: sel, dirIndex: d, sim })
    }
  }
  return moves
}

function evaluateState(board, captured, me, variant = 'mini') {
  const { radius, target } = VARIANTS[variant]
  const opp = me === P1 ? P2 : P1
  if (captured[me] >= target) return 100000
  if (captured[opp] >= target) return -100000

  let score = (captured[me] - captured[opp]) * 180
  for (const { q, r, key } of cellsFor(variant)) {
    const v = board[key]
    if (v === EMPTY) continue
    const dist = hexDist(q, r)
    // Giữ tâm tốt hơn, đứng sát mép (dist = 3) nguy hiểm
    const posVal = (radius - dist) * 14 - (dist === radius ? 10 : 0)
    if (v === me) score += posVal
    else score -= posVal
  }
  return score
}

export function chooseAIMove(state, level = 'hard', rng = Math.random) {
  const me = state.turn
  const moves = getAllLegalMoves(state.board, me)
  if (moves.length === 0) return null

  if (level === 'easy') {
    const pushing = moves.filter(m => m.sim.pushedOut)
    if (pushing.length > 0 && rng() < 0.7) {
      const pick = pushing[Math.floor(rng() * pushing.length)]
      return { keys: pick.keys, dirIndex: pick.dirIndex }
    }
    const pick = moves[Math.floor(rng() * moves.length)]
    return { keys: pick.keys, dirIndex: pick.dirIndex }
  }

  let bestScore = -Infinity
  let bestMoves = []
  for (const m of moves) {
    const nextCap = { ...state.captured }
    if (m.sim.pushedOut) nextCap[me] += 1
    let sc = evaluateState(m.sim.board, nextCap, me, state.variant)
    // Ưu tiên đẩy quân đối thủ ra xa tâm
    if (m.sim.pushedOut) sc += 220
    if (sc > bestScore) {
      bestScore = sc
      bestMoves = [m]
    } else if (sc === bestScore) {
      bestMoves.push(m)
    }
  }
  const chosen = bestMoves[Math.floor(rng() * bestMoves.length)]
  return { keys: chosen.keys, dirIndex: chosen.dirIndex }
}
