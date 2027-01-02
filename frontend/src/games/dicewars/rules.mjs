export const MAX_DICE = 8

export const FACTIONS = [
  { id: 0, name: 'Đỏ (Bạn)', short: 'Bạn', color: '#ef4444', dark: '#b91c1c', light: '#fca5a5', dot: '🔴' },
  { id: 1, name: 'Xanh dương', short: 'Lam', color: '#3b82f6', dark: '#1d4ed8', light: '#93c5fd', dot: '🔵' },
  { id: 2, name: 'Xanh lá', short: 'Lục', color: '#22c55e', dark: '#15803d', light: '#86efac', dot: '🟢' },
  { id: 3, name: 'Vàng', short: 'Vàng', color: '#eab308', dark: '#a16207', light: '#fde047', dot: '🟡' },
  { id: 4, name: 'Tím', short: 'Tím', color: '#a855f7', dark: '#7e22ce', light: '#d8b4fe', dot: '🟣' },
]

export const MODES = {
  mapSmall: {
    id: 'mapSmall',
    label: 'Bản đồ nhỏ',
    note: '3 phe · 21 ô',
    cols: 5,
    rows: 5,
    targetLand: 21,
    factions: 3,
  },
  mapMedium: {
    id: 'mapMedium',
    label: 'Bản đồ vừa',
    note: '4 phe · 28 ô',
    cols: 6,
    rows: 6,
    targetLand: 28,
    factions: 4,
  },
  mapLarge: {
    id: 'mapLarge',
    label: 'Đại chiến',
    note: '5 phe · 35 ô',
    cols: 7,
    rows: 6,
    targetLand: 35,
    factions: 5,
  },
}

export const DIFFICULTIES = {
  de: { id: 'de', label: 'Dễ', note: 'Máy đánh thoải mái' },
  vua: { id: 'vua', label: 'Vừa', note: 'Máy tính toán, đôi khi bỏ lỡ' },
  kho: { id: 'kho', label: 'Khó', note: 'Máy gom cụm & cắt mạch' },
}

export function createRng(seed = 1) {
  let s = (seed >>> 0) || 1
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle(list, rng) {
  const arr = [...list]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

// Odd-r offset coordinates (pointy-top hexes)
const EVEN_DIRS = [
  [-1, -1],
  [0, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
]
const ODD_DIRS = [
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [0, 1],
  [1, 1],
]

export function hexNeighbors(col, row, cols, rows) {
  const dirs = row % 2 === 0 ? EVEN_DIRS : ODD_DIRS
  const out = []
  for (const [dc, dr] of dirs) {
    const nc = col + dc
    const nr = row + dr
    if (nc >= 0 && nc < cols && nr >= 0 && nr < rows) {
      out.push([nc, nr])
    }
  }
  return out
}

export function isConnected(tiles) {
  if (!tiles || tiles.length === 0) return false
  const byId = new Map(tiles.map(t => [t.id, t]))
  const visited = new Set([tiles[0].id])
  const queue = [tiles[0].id]
  while (queue.length > 0) {
    const cur = byId.get(queue.shift())
    for (const nb of cur.neighbors) {
      if (!visited.has(nb) && byId.has(nb)) {
        visited.add(nb)
        queue.push(nb)
      }
    }
  }
  return visited.size === tiles.length
}

function isGridConnected(landSet, cols, rows) {
  if (landSet.size === 0) return false
  const first = landSet.values().next().value
  const visited = new Set([first])
  const queue = [first]
  while (queue.length > 0) {
    const key = queue.shift()
    const col = key % cols
    const row = Math.floor(key / cols)
    for (const [nc, nr] of hexNeighbors(col, row, cols, rows)) {
      const nk = nr * cols + nc
      if (landSet.has(nk) && !visited.has(nk)) {
        visited.add(nk)
        queue.push(nk)
      }
    }
  }
  return visited.size === landSet.size
}

export function freshMap(modeId = 'mapMedium', options = {}) {
  const cfg = MODES[modeId] || MODES.mapMedium
  const difficulty = Object.hasOwn(DIFFICULTIES, options.difficulty) ? options.difficulty : 'de'
  const rng = options.rng || (options.seed !== undefined ? createRng(options.seed) : Math.random)
  const { cols, rows, targetLand, factions: factionCount } = cfg

  // Start with full grid and carve sea gaps while keeping single connected component
  const landSet = new Set()
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      landSet.add(r * cols + c)
    }
  }

  const totalCells = cols * rows
  const toRemove = Math.max(0, totalCells - targetLand)
  const candidates = shuffle([...landSet], rng)
  let removed = 0
  for (const key of candidates) {
    if (removed >= toRemove) break
    landSet.delete(key)
    if (isGridConnected(landSet, cols, rows)) {
      removed++
    } else {
      landSet.add(key)
    }
  }

  // Build indexed land tiles
  const sortedKeys = [...landSet].sort((a, b) => a - b)
  const keyToId = new Map()
  sortedKeys.forEach((k, idx) => keyToId.set(k, idx))

  const tiles = sortedKeys.map((key, id) => {
    const col = key % cols
    const row = Math.floor(key / cols)
    const neighbors = []
    for (const [nc, nr] of hexNeighbors(col, row, cols, rows)) {
      const nk = nr * cols + nc
      if (keyToId.has(nk)) neighbors.push(keyToId.get(nk))
    }
    neighbors.sort((a, b) => a - b)
    return { id, col, row, owner: 0, dice: 1, neighbors }
  })

  // Assign owners fairly round-robin on shuffled tile indices
  const order = shuffle(
    tiles.map(t => t.id),
    rng
  )
  for (let i = 0; i < order.length; i++) {
    tiles[order[i]].owner = i % factionCount
  }

  // Give each faction balanced starting dice (at least 1 per tile + extra pool)
  const avgTiles = tiles.length / factionCount
  const baseTotalDice = Math.max(Math.ceil(avgTiles * 2.5), Math.ceil(avgTiles) + 4)

  for (let f = 0; f < factionCount; f++) {
    const owned = tiles.filter(t => t.owner === f)
    let extra = Math.max(2, baseTotalDice - owned.length)
    while (extra > 0) {
      const avail = owned.filter(t => t.dice < MAX_DICE)
      if (avail.length === 0) break
      const pick = avail[Math.floor(rng() * avail.length)]
      pick.dice++
      extra--
    }
  }

  // Guarantee player (faction 0) has at least one tile with >= 2 dice adjacent to an enemy
  const playerTiles = tiles.filter(t => t.owner === 0)
  const hasStarter = playerTiles.some(
    t => t.dice >= 2 && t.neighbors.some(nb => tiles[nb].owner !== 0)
  )
  if (!hasStarter) {
    const border = playerTiles.find(t => t.neighbors.some(nb => tiles[nb].owner !== 0))
    if (border && border.dice < 2) border.dice = 2
  }

  const factions = Array.from({ length: factionCount }, (_, i) => i)

  return {
    mode: cfg.id,
    difficulty,
    cols,
    rows,
    factions,
    turn: 0,
    round: 1,
    tiles,
    winner: null,
    lastBattle: null,
    lastReinforce: null,
  }
}

export function largestCluster(state, factionId) {
  const owned = new Set()
  for (const t of state.tiles) {
    if (t.owner === factionId) owned.add(t.id)
  }
  if (owned.size === 0) return 0

  const visited = new Set()
  let best = 0
  for (const startId of owned) {
    if (visited.has(startId)) continue
    let size = 0
    const queue = [startId]
    visited.add(startId)
    while (queue.length > 0) {
      const curId = queue.shift()
      size++
      const tile = state.tiles[curId]
      for (const nb of tile.neighbors) {
        if (owned.has(nb) && !visited.has(nb)) {
          visited.add(nb)
          queue.push(nb)
        }
      }
    }
    if (size > best) best = size
  }
  return best
}

export function factionStats(state) {
  return state.factions.map(id => {
    let tiles = 0
    let dice = 0
    for (const t of state.tiles) {
      if (t.owner === id) {
        tiles++
        dice += t.dice
      }
    }
    return {
      id,
      tiles,
      dice,
      cluster: tiles > 0 ? largestCluster(state, id) : 0,
      alive: tiles > 0,
    }
  })
}

export function checkWinner(state) {
  let found = null
  for (const t of state.tiles) {
    if (found === null) found = t.owner
    else if (t.owner !== found) return null
  }
  return found
}

export function canAttack(state, fromId, toId) {
  if (!state || state.winner !== null) return false
  const from = state.tiles[fromId]
  const to = state.tiles[toId]
  if (!from || !to) return false
  if (from.owner !== state.turn) return false
  if (from.dice < 2) return false
  if (to.owner === state.turn) return false
  return from.neighbors.includes(toId)
}

export function hasAnyAttack(state, factionId = state.turn) {
  if (!state || state.winner !== null) return false
  for (const t of state.tiles) {
    if (t.owner === factionId && t.dice >= 2) {
      if (t.neighbors.some(nb => state.tiles[nb].owner !== factionId)) {
        return true
      }
    }
  }
  return false
}

export function rollDice(count, rng = Math.random) {
  const rolls = []
  for (let i = 0; i < count; i++) {
    rolls.push(1 + Math.floor(rng() * 6))
  }
  return rolls
}

export function attackTerritory(state, fromId, toId, rng = Math.random) {
  if (!canAttack(state, fromId, toId)) {
    return { state, ok: false, battle: null }
  }

  const from = state.tiles[fromId]
  const to = state.tiles[toId]
  const atkRolls = rollDice(from.dice, rng)
  const defRolls = rollDice(to.dice, rng)
  const atkSum = atkRolls.reduce((a, b) => a + b, 0)
  const defSum = defRolls.reduce((a, b) => a + b, 0)
  const won = atkSum > defSum

  const tiles = state.tiles.map(t => ({ ...t }))
  const movedDice = won ? from.dice - 1 : 0

  if (won) {
    tiles[toId].owner = from.owner
    tiles[toId].dice = movedDice
    tiles[fromId].dice = 1
  } else {
    tiles[fromId].dice = 1
  }

  const battle = {
    fromId,
    toId,
    attacker: from.owner,
    defender: to.owner,
    atkDice: from.dice,
    defDice: to.dice,
    atkRolls,
    defRolls,
    atkSum,
    defSum,
    won,
    movedDice,
  }

  const nextState = {
    ...state,
    tiles,
    lastBattle: battle,
  }
  nextState.winner = checkWinner(nextState)

  return { state: nextState, ok: true, battle }
}

export function endTurn(state, rng = Math.random) {
  if (!state || state.winner !== null) {
    return { state, reinforce: null }
  }

  const faction = state.turn
  const bonus = largestCluster(state, faction)
  const tiles = state.tiles.map(t => ({ ...t }))
  const placements = {}
  let added = 0
  let remaining = bonus

  while (remaining > 0) {
    const candidates = tiles.filter(t => t.owner === faction && t.dice < MAX_DICE)
    if (candidates.length === 0) break
    const pick = candidates[Math.floor(rng() * candidates.length)]
    pick.dice++
    placements[pick.id] = (placements[pick.id] || 0) + 1
    added++
    remaining--
  }

  const reinforce = {
    faction,
    bonus,
    added,
    wasted: bonus - added,
    placements,
  }

  // Find next alive faction
  const aliveSet = new Set(tiles.map(t => t.owner))
  const curIdx = state.factions.indexOf(faction)
  let nextTurn = faction
  let round = state.round

  for (let step = 1; step <= state.factions.length; step++) {
    const idx = (curIdx + step) % state.factions.length
    const cand = state.factions[idx]
    if (aliveSet.has(cand)) {
      if (idx <= curIdx) round++
      nextTurn = cand
      break
    }
  }

  const nextState = {
    ...state,
    tiles,
    turn: nextTurn,
    round,
    lastReinforce: reinforce,
  }
  nextState.winner = checkWinner(nextState)

  return { state: nextState, reinforce }
}

export function botChooseAttack(state, level = state?.difficulty || 'de', rng = Math.random) {
  if (!state || state.winner !== null) return null
  const faction = state.turn

  // Gather all legal attacks
  const moves = []
  for (const from of state.tiles) {
    if (from.owner !== faction || from.dice < 2) continue
    for (const toId of from.neighbors) {
      const to = state.tiles[toId]
      if (to.owner === faction) continue
      moves.push({ from, to })
    }
  }
  if (moves.length === 0) return null

  const currentCluster = largestCluster(state, faction)
  const tileCounts = new Map()
  for (const t of state.tiles) {
    tileCounts.set(t.owner, (tileCounts.get(t.owner) || 0) + 1)
  }

  let leader = faction
  let leaderTiles = -1
  for (const [fId, cnt] of tileCounts.entries()) {
    if (fId !== faction && cnt > leaderTiles) {
      leader = fId
      leaderTiles = cnt
    }
  }

  const scored = []
  for (const { from, to } of moves) {
    const diff = from.dice - to.dice
    const isMaxVsMax = from.dice === MAX_DICE && to.dice === MAX_DICE

    if (level === 'de') {
      // Easy bot attacks when it has advantage, or 8v8, or occasional equal 4+
      if (diff < 0) continue
      if (diff === 0 && !isMaxVsMax && !(from.dice >= 5 && rng() < 0.35)) continue
      const score = diff * 10 + from.dice + rng() * 6
      scored.push({ fromId: from.id, toId: to.id, score })
    } else if (level === 'vua' && diff === 0 && !isMaxVsMax && rng() < 0.5) {
      continue
    } else {
      // Hard bot: evaluates win odds, cluster growth, eliminating factions, and hurting leader
      if (diff < 0) continue
      if (diff === 0 && !isMaxVsMax && from.dice < 4) continue

      let score = diff * 14 + (isMaxVsMax ? 12 : 0) + from.dice * 1.2

      // Equal odds with 4..7 dice: only take if strategically rewarding
      if (diff === 0 && !isMaxVsMax) {
        score -= 8
      }

      // Check how many friendly neighbors the target has (cluster merging!)
      const friendlyNeighbors = to.neighbors.filter(nb => state.tiles[nb].owner === faction).length
      if (friendlyNeighbors >= 2) {
        // Simulate taking toId to see if it increases largestCluster significantly
        const simTiles = state.tiles.map(t => (t.id === to.id ? { ...t, owner: faction } : t))
        const nextCluster = largestCluster({ tiles: simTiles }, faction)
        const clusterGain = nextCluster - currentCluster
        score += clusterGain * 7
      } else {
        score += 3
      }

      // Bonus for eliminating an enemy completely
      if (tileCounts.get(to.owner) === 1) {
        score += 18
      }

      // Bonus for hitting the leading rival
      if (to.owner === leader) {
        score += 6
      }

      // Bonus for relieving a maxed-out 8-dice tile so reinforcement isn't wasted
      if (from.dice === MAX_DICE) {
        score += 8
      }

      // Small tie-breaker noise
      score += rng() * 2

      if (score > 4) {
        scored.push({ fromId: from.id, toId: to.id, score })
      }
    }
  }

  if (scored.length === 0) return null
  scored.sort((a, b) => b.score - a.score)

  if (level === 'de') {
    const topK = Math.min(3, scored.length)
    const pick = scored[Math.floor(rng() * topK)]
    return { fromId: pick.fromId, toId: pick.toId }
  }

  return { fromId: scored[0].fromId, toId: scored[0].toId }
}
