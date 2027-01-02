export const EMPTY = null
export const RED = 'R'
export const BLUE = 'B'

export const otherSide = side => (side === RED ? BLUE : RED)

// Tọa độ lưới 7×7 (0..6) cho 24 giao điểm
export const COORDS = [
  // Vòng ngoài (0..7)
  [0, 0], [3, 0], [6, 0], [6, 3], [6, 6], [3, 6], [0, 6], [0, 3],
  // Vòng giữa (8..15)
  [1, 1], [3, 1], [5, 1], [5, 3], [5, 5], [3, 5], [1, 5], [1, 3],
  // Vòng trong (16..23)
  [2, 2], [3, 2], [4, 2], [4, 3], [4, 4], [3, 4], [2, 4], [2, 3],
]

// 16 hàng 3 (Mills)
export const MILLS = [
  [0, 1, 2], [2, 3, 4], [4, 5, 6], [6, 7, 0],
  [8, 9, 10], [10, 11, 12], [12, 13, 14], [14, 15, 8],
  [16, 17, 18], [18, 19, 20], [20, 21, 22], [22, 23, 16],
  [1, 9, 17], [3, 11, 19], [5, 13, 21], [7, 15, 23],
]

// Danh sách kề của 24 điểm
export const ADJ = [
  [1, 7],        // 0
  [0, 2, 9],     // 1
  [1, 3],        // 2
  [2, 4, 11],    // 3
  [3, 5],        // 4
  [4, 6, 13],    // 5
  [5, 7],        // 6
  [6, 0, 15],    // 7
  [9, 15],       // 8
  [8, 10, 1, 17],// 9
  [9, 11],       // 10
  [10, 12, 3, 19],// 11
  [11, 13],      // 12
  [12, 14, 5, 21],// 13
  [13, 15],      // 14
  [14, 8, 7, 23],// 15
  [17, 23],      // 16
  [16, 18, 9],   // 17
  [17, 19],      // 18
  [18, 20, 11],  // 19
  [19, 21],      // 20
  [20, 22, 13],  // 21
  [21, 23],      // 22
  [22, 16, 15],  // 23
]

export function createInitialState(firstTurn = RED) {
  return {
    board: Array(24).fill(EMPTY),
    inHand: { [RED]: 9, [BLUE]: 9 },
    turn: firstTurn,
    pendingRemove: false,
    done: false,
    winner: null,
    reason: null,
    lastAction: null,
    moves: 0,
  }
}

export function countOnBoard(board, side) {
  let n = 0
  for (let i = 0; i < 24; i++) {
    if (board[i] === side) n++
  }
  return n
}

export function isInMill(board, idx, side = board[idx]) {
  if (!side) return false
  for (const [a, b, c] of MILLS) {
    if ((a === idx || b === idx || c === idx) && board[a] === side && board[b] === side && board[c] === side) {
      return true
    }
  }
  return false
}

export function getRemovableIndices(board, opponentSide) {
  const nonMill = []
  const all = []
  for (let i = 0; i < 24; i++) {
    if (board[i] === opponentSide) {
      all.push(i)
      if (!isInMill(board, i, opponentSide)) {
        nonMill.push(i)
      }
    }
  }
  return nonMill.length > 0 ? nonMill : all
}

export function canFly(state, side) {
  return state.inHand[side] === 0 && countOnBoard(state.board, side) === 3
}

export function getValidDestinations(state, fromIdx) {
  const side = state.board[fromIdx]
  if (!side || state.inHand[side] > 0) return []
  if (canFly(state, side)) {
    const dests = []
    for (let i = 0; i < 24; i++) {
      if (state.board[i] === EMPTY) dests.push(i)
    }
    return dests
  }
  return ADJ[fromIdx].filter(n => state.board[n] === EMPTY)
}

export function hasAnyLegalMove(state, side) {
  if (state.inHand[side] > 0) {
    return state.board.some(cell => cell === EMPTY)
  }
  for (let i = 0; i < 24; i++) {
    if (state.board[i] === side && getValidDestinations(state, i).length > 0) {
      return true
    }
  }
  return false
}

function finalizeTurn(nextState, movedSide) {
  const nextTurn = otherSide(movedSide)
  const oppOnBoard = countOnBoard(nextState.board, nextTurn)
  const oppTotal = oppOnBoard + nextState.inHand[nextTurn]

  if (oppTotal < 3) {
    return {
      ...nextState,
      turn: nextTurn,
      pendingRemove: false,
      done: true,
      winner: movedSide,
      reason: 'less_than_3',
    }
  }

  const candidate = { ...nextState, turn: nextTurn, pendingRemove: false }
  if (!hasAnyLegalMove(candidate, nextTurn)) {
    return {
      ...candidate,
      done: true,
      winner: movedSide,
      reason: 'blocked',
    }
  }
  return candidate
}

export function applyPlace(state, idx) {
  if (state.done || state.pendingRemove) return null
  const side = state.turn
  if (state.inHand[side] <= 0) return null
  if (idx < 0 || idx >= 24 || state.board[idx] !== EMPTY) return null

  const board = state.board.slice()
  board[idx] = side
  const inHand = { ...state.inHand, [side]: state.inHand[side] - 1 }
  const formedMill = isInMill(board, idx, side)

  const base = {
    ...state,
    board,
    inHand,
    lastAction: { type: 'place', side, to: idx, mill: formedMill },
    moves: state.moves + 1,
  }

  if (formedMill && getRemovableIndices(board, otherSide(side)).length > 0) {
    return { ...base, pendingRemove: true }
  }
  return finalizeTurn(base, side)
}

export function applyMove(state, from, to) {
  if (state.done || state.pendingRemove) return null
  const side = state.turn
  if (state.inHand[side] > 0) return null
  if (state.board[from] !== side) return null
  const dests = getValidDestinations(state, from)
  if (!dests.includes(to)) return null

  const board = state.board.slice()
  board[from] = EMPTY
  board[to] = side
  const formedMill = isInMill(board, to, side)

  const base = {
    ...state,
    board,
    lastAction: { type: 'move', side, from, to, mill: formedMill },
    moves: state.moves + 1,
  }

  if (formedMill && getRemovableIndices(board, otherSide(side)).length > 0) {
    return { ...base, pendingRemove: true }
  }
  return finalizeTurn(base, side)
}

export function applyRemove(state, idx) {
  if (state.done || !state.pendingRemove) return null
  const side = state.turn
  const opp = otherSide(side)
  const removable = getRemovableIndices(state.board, opp)
  if (!removable.includes(idx)) return null

  const board = state.board.slice()
  board[idx] = EMPTY
  const base = {
    ...state,
    board,
    pendingRemove: false,
    lastAction: { type: 'remove', side, target: idx },
  }
  return finalizeTurn(base, side)
}

function evaluateState(state, aiSide) {
  const opp = otherSide(aiSide)
  if (state.done) {
    return state.winner === aiSide ? 10000 : -10000
  }
  const myCount = countOnBoard(state.board, aiSide) + state.inHand[aiSide]
  const oppCount = countOnBoard(state.board, opp) + state.inHand[opp]

  let myMills = 0
  let oppMills = 0
  let myTwo = 0
  let oppTwo = 0

  for (const [a, b, c] of MILLS) {
    const vals = [state.board[a], state.board[b], state.board[c]]
    const m = vals.filter(v => v === aiSide).length
    const o = vals.filter(v => v === opp).length
    if (m === 3) myMills++
    else if (o === 3) oppMills++
    else if (m === 2 && o === 0) myTwo++
    else if (o === 2 && m === 0) oppTwo++
  }

  return (myCount - oppCount) * 120 + (myMills - oppMills) * 45 + (myTwo - oppTwo) * 28
}

export function chooseBotAction(state, level = 'kho') {
  if (state.done) return null
  const ai = state.turn
  const opp = otherSide(ai)

  // 1. Đang chọn quân đối thủ để ăn
  if (state.pendingRemove) {
    const targets = getRemovableIndices(state.board, opp)
    if (targets.length === 0) return null
    if (level === 'de') {
      return { type: 'remove', idx: targets[Math.floor(Math.random() * targets.length)] }
    }
    let bestIdx = targets[0]
    let bestScore = -Infinity
    for (const idx of targets) {
      const next = applyRemove(state, idx)
      const score = evaluateState(next, ai) + Math.random() * 5
      if (score > bestScore) {
        bestScore = score
        bestIdx = idx
      }
    }
    return { type: 'remove', idx: bestIdx }
  }

  // 2. Giai đoạn đặt quân
  if (state.inHand[ai] > 0) {
    const empties = []
    for (let i = 0; i < 24; i++) {
      if (state.board[i] === EMPTY) empties.push(i)
    }
    if (empties.length === 0) return null

    const scored = empties.map(idx => {
      let next = applyPlace(state, idx)
      let bonus = 0
      if (next.pendingRemove) {
        bonus += 160
        const rem = chooseBotAction(next, 'kho')
        if (rem) next = applyRemove(next, rem.idx)
      }
      // Chặn hàng 2 của đối thủ
      const oppMillThreat = MILLS.some(
        line => line.includes(idx) && line.filter(p => state.board[p] === opp).length === 2
      )
      if (oppMillThreat) bonus += 90
      const noise = level === 'de' ? Math.random() * 140 : Math.random() * 10
      return { idx, score: evaluateState(next, ai) + bonus + noise }
    })
    scored.sort((a, b) => b.score - a.score)
    return { type: 'place', idx: scored[0].idx }
  }

  // 3. Giai đoạn trượt / nhảy quân
  const moves = []
  for (let i = 0; i < 24; i++) {
    if (state.board[i] !== ai) continue
    for (const to of getValidDestinations(state, i)) {
      moves.push({ from: i, to })
    }
  }
  if (moves.length === 0) return null

  const scored = moves.map(m => {
    let next = applyMove(state, m.from, m.to)
    let bonus = 0
    if (next.pendingRemove) {
      bonus += 180
      const rem = chooseBotAction(next, 'kho')
      if (rem) next = applyRemove(next, rem.idx)
    }
    const noise = level === 'de' ? Math.random() * 140 : Math.random() * 10
    return { m, score: evaluateState(next, ai) + bonus + noise }
  })
  scored.sort((a, b) => b.score - a.score)
  return { type: 'move', from: scored[0].m.from, to: scored[0].m.to }
}
