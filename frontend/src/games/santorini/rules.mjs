export const SIZE = 5
export const CELLS = SIZE * SIZE
export const P1 = 1
export const P2 = 2
export const DOME = 4

export function opponent(p) {
  return p === P1 ? P2 : P1
}

export function toRC(idx) {
  return [Math.floor(idx / SIZE), idx % SIZE]
}

export function toIdx(r, c) {
  return r * SIZE + c
}

export function neighbors(idx) {
  const [r, c] = toRC(idx)
  const out = []
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue
      const nr = r + dr
      const nc = c + dc
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
        out.push(toIdx(nr, nc))
      }
    }
  }
  return out
}

export function createInitialState() {
  return {
    levels: Array(CELLS).fill(0),
    workers: Array(CELLS).fill(0),
    turn: P1,
    phase: 'place', // 'place' | 'move' | 'build'
    placedCount: { [P1]: 0, [P2]: 0 },
    movedTo: null,
    lastMove: null, // { from, to, build }
    done: false,
    winner: 0,
    winReason: null, // 'tower' | 'trapped'
  }
}

export function getPlayerWorkers(state, player) {
  const out = []
  for (let i = 0; i < CELLS; i++) {
    if (state.workers[i] === player) out.push(i)
  }
  return out
}

export function getValidMoves(state, from) {
  if (state.done || state.phase !== 'move') return []
  if (state.workers[from] !== state.turn) return []
  const fromLevel = state.levels[from]
  return neighbors(from).filter(to => {
    if (state.workers[to] !== 0) return false
    if (state.levels[to] >= DOME) return false
    return state.levels[to] <= fromLevel + 1
  })
}

export function getValidBuilds(state, from = state.movedTo) {
  if (state.done || state.phase !== 'build' || from === null) return []
  return neighbors(from).filter(pos => state.workers[pos] === 0 && state.levels[pos] < DOME)
}

export function hasAnyMove(state, player) {
  const ws = getPlayerWorkers(state, player)
  for (const w of ws) {
    const fromLevel = state.levels[w]
    for (const to of neighbors(w)) {
      if (state.workers[to] === 0 && state.levels[to] < DOME && state.levels[to] <= fromLevel + 1) {
        return true
      }
    }
  }
  return false
}

export function placeWorker(state, pos) {
  if (state.done || state.phase !== 'place') return state
  if (pos < 0 || pos >= CELLS || state.workers[pos] !== 0) return state

  const workers = state.workers.slice()
  workers[pos] = state.turn
  const placedCount = {
    ...state.placedCount,
    [state.turn]: state.placedCount[state.turn] + 1,
  }

  const allPlaced = placedCount[P1] === 2 && placedCount[P2] === 2
  return {
    ...state,
    workers,
    placedCount,
    turn: allPlaced ? P1 : opponent(state.turn),
    phase: allPlaced ? 'move' : 'place',
    lastMove: { place: pos, player: state.turn },
  }
}

export function moveWorker(state, from, to) {
  if (state.done || state.phase !== 'move') return state
  if (!getValidMoves(state, from).includes(to)) return state

  const workers = state.workers.slice()
  workers[from] = 0
  workers[to] = state.turn

  if (state.levels[to] === 3) {
    return {
      ...state,
      workers,
      movedTo: to,
      lastMove: { from, to, build: null, player: state.turn },
      done: true,
      winner: state.turn,
      winReason: 'tower',
    }
  }

  const next = {
    ...state,
    workers,
    phase: 'build',
    movedTo: to,
    lastMove: { from, to, build: null, player: state.turn },
  }

  // Trường hợp hiếm: thợ đi xong không có ô nào để xây thì bị kẹt thua
  if (getValidBuilds(next, to).length === 0) {
    return {
      ...next,
      done: true,
      winner: opponent(state.turn),
      winReason: 'trapped',
    }
  }

  return next
}

export function buildAt(state, pos) {
  if (state.done || state.phase !== 'build') return state
  if (!getValidBuilds(state, state.movedTo).includes(pos)) return state

  const levels = state.levels.slice()
  levels[pos] = levels[pos] + 1

  const nextTurn = opponent(state.turn)
  const next = {
    ...state,
    levels,
    turn: nextTurn,
    phase: 'move',
    movedTo: null,
    lastMove: { ...(state.lastMove || {}), build: pos, player: state.turn },
  }

  if (!hasAnyMove(next, nextTurn)) {
    return {
      ...next,
      done: true,
      winner: state.turn,
      winReason: 'trapped',
    }
  }

  return next
}

export function canWinNextTurn(state, player) {
  const ws = getPlayerWorkers(state, player)
  for (const w of ws) {
    if (state.levels[w] !== 2) continue
    for (const to of neighbors(w)) {
      if (state.workers[to] === 0 && state.levels[to] === 3) {
        return true
      }
    }
  }
  return false
}

function centerBonus(idx) {
  const [r, c] = toRC(idx)
  const dist = Math.abs(r - 2) + Math.abs(c - 2)
  return 4 - dist
}

function evaluateState(state, botPlayer) {
  const opp = opponent(botPlayer)
  if (state.done) {
    if (state.winner === botPlayer) return 100000
    if (state.winner === opp) return -100000
  }
  if (canWinNextTurn(state, opp)) return -50000

  let score = 0
  const myWorkers = getPlayerWorkers(state, botPlayer)
  const oppWorkers = getPlayerWorkers(state, opp)

  for (const w of myWorkers) {
    const h = state.levels[w]
    score += h * 22 + (h === 2 ? 35 : 0) + centerBonus(w) * 3
    for (const n of neighbors(w)) {
      if (state.workers[n] === 0 && state.levels[n] < DOME) {
        if (state.levels[n] === h + 1) score += 10
        if (h === 2 && state.levels[n] === 3) score += 60
      }
    }
  }

  for (const w of oppWorkers) {
    const h = state.levels[w]
    score -= h * 22 + (h === 2 ? 40 : 0) + centerBonus(w) * 2
    for (const n of neighbors(w)) {
      if (state.workers[n] === 0 && state.levels[n] === h + 1 && state.levels[n] < DOME) {
        score -= 8
      }
    }
  }

  return score
}

export function chooseBotPlace(state, level = 'kho') {
  const empties = []
  for (let i = 0; i < CELLS; i++) {
    if (state.workers[i] === 0) empties.push(i)
  }
  if (empties.length === 0) return -1
  if (level === 'de') {
    return empties[Math.floor(Math.random() * empties.length)]
  }
  // Ưu tiên vùng trung tâm 3x3
  const preferred = [12, 7, 11, 13, 17, 6, 8, 16, 18].filter(i => state.workers[i] === 0)
  const pool = preferred.length > 0 ? preferred : empties
  return pool[Math.floor(Math.random() * Math.min(3, pool.length))]
}

export function chooseBotTurn(state, level = 'kho') {
  if (state.done || state.phase !== 'move') return null
  const bot = state.turn
  const workers = getPlayerWorkers(state, bot)
  const actions = []

  for (const from of workers) {
    const moves = getValidMoves(state, from)
    for (const to of moves) {
      const afterMove = moveWorker(state, from, to)
      if (afterMove.done && afterMove.winner === bot) {
        return { from, to, build: null }
      }
      if (afterMove.done) continue
      const builds = getValidBuilds(afterMove, to)
      for (const build of builds) {
        const afterBuild = buildAt(afterMove, build)
        actions.push({ from, to, build, score: evaluateState(afterBuild, bot) })
      }
    }
  }

  if (actions.length === 0) return null

  if (level === 'de') {
    // 50% chọn ngẫu nhiên, 50% chọn trong top 5
    actions.sort((a, b) => b.score - a.score)
    const topK = Math.random() < 0.5 ? actions.length : Math.min(5, actions.length)
    return actions[Math.floor(Math.random() * topK)]
  }

  actions.sort((a, b) => b.score - a.score)
  const bestScore = actions[0].score
  const tied = actions.filter(a => a.score >= bestScore - 4)
  return tied[Math.floor(Math.random() * tied.length)]
}
