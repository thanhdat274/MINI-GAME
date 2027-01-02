export const P1 = 1
export const P2 = 2

export function createInitialState(size = 4) {
  const n = size === 5 ? 5 : 4
  return {
    size: n,
    h: Array((n + 1) * n).fill(0),
    v: Array(n * (n + 1)).fill(0),
    boxes: Array(n * n).fill(0),
    turn: P1,
    scores: { [P1]: 0, [P2]: 0 },
    done: false,
    winner: null,
    lastMove: null,
    lastBoxes: [],
  }
}

export function hIndex(size, r, c) {
  return r * size + c
}

export function vIndex(size, r, c) {
  return r * (size + 1) + c
}

export function boxIndex(size, r, c) {
  return r * size + c
}

export function getBoxEdgeCount(state, r, c) {
  const { size, h, v } = state
  let count = 0
  if (h[hIndex(size, r, c)]) count++
  if (h[hIndex(size, r + 1, c)]) count++
  if (v[vIndex(size, r, c)]) count++
  if (v[vIndex(size, r, c + 1)]) count++
  return count
}

export function getLegalMoves(state) {
  if (state.done) return []
  const { size, h, v } = state
  const moves = []
  for (let r = 0; r <= size; r++) {
    for (let c = 0; c < size; c++) {
      if (!h[hIndex(size, r, c)]) moves.push({ dir: 'h', r, c })
    }
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c <= size; c++) {
      if (!v[vIndex(size, r, c)]) moves.push({ dir: 'v', r, c })
    }
  }
  return moves
}

function adjacentBoxes(size, dir, r, c) {
  const list = []
  if (dir === 'h') {
    if (r > 0) list.push([r - 1, c])
    if (r < size) list.push([r, c])
  } else {
    if (c > 0) list.push([r, c - 1])
    if (c < size) list.push([r, c])
  }
  return list
}

export function applyMove(state, move) {
  if (state.done || !move) return null
  const { dir, r, c } = move
  const { size } = state

  if (dir === 'h') {
    if (r < 0 || r > size || c < 0 || c >= size) return null
    if (state.h[hIndex(size, r, c)]) return null
  } else if (dir === 'v') {
    if (r < 0 || r >= size || c < 0 || c > size) return null
    if (state.v[vIndex(size, r, c)]) return null
  } else {
    return null
  }

  const h = state.h.slice()
  const v = state.v.slice()
  const boxes = state.boxes.slice()
  const player = state.turn

  if (dir === 'h') h[hIndex(size, r, c)] = player
  else v[vIndex(size, r, c)] = player

  const nextCheck = { size, h, v }
  const claimed = []
  for (const [br, bc] of adjacentBoxes(size, dir, r, c)) {
    const idx = boxIndex(size, br, bc)
    if (!boxes[idx] && getBoxEdgeCount(nextCheck, br, bc) === 4) {
      boxes[idx] = player
      claimed.push(idx)
    }
  }

  const scores = {
    [P1]: state.scores[P1] + (player === P1 ? claimed.length : 0),
    [P2]: state.scores[P2] + (player === P2 ? claimed.length : 0),
  }

  const totalBoxes = size * size
  const done = scores[P1] + scores[P2] === totalBoxes
  const winner = done
    ? scores[P1] > scores[P2]
      ? P1
      : scores[P2] > scores[P1]
        ? P2
        : 0
    : null

  return {
    size,
    h,
    v,
    boxes,
    turn: done ? player : claimed.length > 0 ? player : player === P1 ? P2 : P1,
    scores,
    done,
    winner,
    lastMove: { dir, r, c, player },
    lastBoxes: claimed,
  }
}

function countChainGiveaway(stateAfterMove) {
  let sim = stateAfterMove
  let given = 0
  while (!sim.done) {
    const moves = getLegalMoves(sim)
    const scoring = moves.find(m => {
      for (const [br, bc] of adjacentBoxes(sim.size, m.dir, m.r, m.c)) {
        if (getBoxEdgeCount(sim, br, bc) === 3) return true
      }
      return false
    })
    if (!scoring) break
    const next = applyMove(sim, scoring)
    given += next.lastBoxes.length
    sim = next
  }
  return given
}

export function chooseBotMove(state, level = 'kho') {
  const moves = getLegalMoves(state)
  if (!moves.length) return null

  const scoringMoves = []
  const safeMoves = []
  const riskyMoves = []

  for (const move of moves) {
    const adj = adjacentBoxes(state.size, move.dir, move.r, move.c)
    let completes = 0
    let createsThree = false
    for (const [br, bc] of adj) {
      const cnt = getBoxEdgeCount(state, br, bc)
      if (cnt === 3) completes++
      else if (cnt === 2) createsThree = true
    }
    if (completes > 0) scoringMoves.push({ move, completes })
    else if (!createsThree) safeMoves.push(move)
    else riskyMoves.push(move)
  }

  if (level === 'de') {
    if (scoringMoves.length && Math.random() < 0.75) {
      return scoringMoves[Math.floor(Math.random() * scoringMoves.length)].move
    }
    return moves[Math.floor(Math.random() * moves.length)]
  }

  // Hard AI:
  // 1. Always take scoring moves, preferring double-box completions
  if (scoringMoves.length) {
    scoringMoves.sort((a, b) => b.completes - a.completes)
    const bestCount = scoringMoves[0].completes
    const best = scoringMoves.filter(x => x.completes === bestCount)
    return best[Math.floor(Math.random() * best.length)].move
  }

  // 2. Prefer safe moves that don't create a 3-edge box for the opponent
  if (safeMoves.length) {
    return safeMoves[Math.floor(Math.random() * safeMoves.length)]
  }

  // 3. All moves give away a chain: minimize how many boxes the opponent can immediately capture
  let bestMove = riskyMoves[0]
  let minGiven = Infinity
  for (const move of riskyMoves) {
    const next = applyMove(state, move)
    const given = countChainGiveaway(next)
    if (given < minGiven) {
      minGiven = given
      bestMove = move
    }
  }
  return bestMove
}
