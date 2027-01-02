// Pure JS 3D-layered Mahjong Solitaire engine ("Mạt chược xếp tầng").
// Half-cell coordinates (x, y, z): each tile occupies [x, x+2) × [y, y+2) on layer z.

export const TILE_FACES = [
  // Bính (Circles)
  { id: 'binh1', symbol: '◎', sub: '1', label: 'Nhất Bính', suit: 'binh', color: '#0284c7' },
  { id: 'binh2', symbol: '◉', sub: '2', label: 'Nhị Bính', suit: 'binh', color: '#0369a1' },
  { id: 'binh5', symbol: '❖', sub: '5', label: 'Ngũ Bính', suit: 'binh', color: '#0d9488' },
  { id: 'binh9', symbol: '❂', sub: '9', label: 'Cửu Bính', suit: 'binh', color: '#1d4ed8' },
  // Sách (Bamboo)
  { id: 'sach1', symbol: '🎋', sub: '1', label: 'Nhất Sách', suit: 'sach', color: '#15803d' },
  { id: 'sach2', symbol: '🌿', sub: '2', label: 'Nhị Sách', suit: 'sach', color: '#16a34a' },
  { id: 'sach5', symbol: '🎍', sub: '5', label: 'Ngũ Sách', suit: 'sach', color: '#059669' },
  { id: 'sach8', symbol: '🍀', sub: '8', label: 'Bát Sách', suit: 'sach', color: '#047857' },
  // Vạn (Characters)
  { id: 'van1', symbol: '一', sub: 'Vạn', label: 'Nhất Vạn', suit: 'van', color: '#dc2626' },
  { id: 'van3', symbol: '三', sub: 'Vạn', label: 'Tam Vạn', suit: 'van', color: '#b91c1c' },
  { id: 'van5', symbol: '五', sub: 'Vạn', label: 'Ngũ Vạn', suit: 'van', color: '#e11d48' },
  { id: 'van9', symbol: '九', sub: 'Vạn', label: 'Cửu Vạn', suit: 'van', color: '#991b1b' },
  // Gió (Winds)
  { id: 'dong', symbol: '東', sub: 'Đông', label: 'Gió Đông', suit: 'gio', color: '#4338ca' },
  { id: 'tay', symbol: '西', sub: 'Tây', label: 'Gió Tây', suit: 'gio', color: '#6d28d9' },
  { id: 'nam', symbol: '南', sub: 'Nam', label: 'Gió Nam', suit: 'gio', color: '#7c3aed' },
  { id: 'bac', symbol: '北', sub: 'Bắc', label: 'Gió Bắc', suit: 'gio', color: '#3730a3' },
  // Rồng (Dragons)
  { id: 'trung', symbol: '中', sub: 'Trung', label: 'Hồng Trung', suit: 'rong', color: '#dc2626' },
  { id: 'phat', symbol: '發', sub: 'Phát', label: 'Phát Tài', suit: 'rong', color: '#15803d' },
  { id: 'bach', symbol: '▣', sub: 'Bạch', label: 'Bạch Bản', suit: 'rong', color: '#1d4ed8' },
  // Hoa (Flowers)
  { id: 'mai', symbol: '🌸', sub: 'Mai', label: 'Hoa Mai', suit: 'hoa', color: '#db2777' },
  { id: 'sen', symbol: '🪷', sub: 'Sen', label: 'Hoa Sen', suit: 'hoa', color: '#e11d48' },
  { id: 'cuc', symbol: '🌼', sub: 'Cúc', label: 'Hoa Cúc', suit: 'hoa', color: '#d97706' },
  // Mùa (Seasons)
  { id: 'xuan', symbol: '🌱', sub: 'Xuân', label: 'Mùa Xuân', suit: 'mua', color: '#16a34a' },
  { id: 'thu', symbol: '🍁', sub: 'Thu', label: 'Mùa Thu', suit: 'mua', color: '#ea580c' },
]

export const FACE_MAP = Object.fromEntries(TILE_FACES.map(f => [f.id, f]))

function grid(xs, ys, z) {
  const out = []
  for (const y of ys) for (const x of xs) out.push({ x, y, z })
  return out
}

function buildKimTuThap() {
  // 48 tiles, 3 layers: 28 + 18 + 2, authentic half-offset pyramid
  return [
    ...grid([0, 2, 4, 6, 8, 10, 12], [0, 2, 4, 6], 0), // 28
    ...grid([1, 3, 5, 7, 9, 11], [1, 3, 5], 1),       // 18
    { x: 6, y: 2, z: 2 },
    { x: 6, y: 4, z: 2 },                             // 2
  ]
}

function buildHoaSen() {
  // 60 tiles, 3 layers: 34 + 20 + 6, symmetric lotus bloom
  const z0 = [
    ...grid([4, 6, 8], [0, 10], 0),                   // 6
    ...grid([0, 2, 4, 6, 8, 10, 12], [2, 4, 6, 8], 0),// 28
  ]
  const z1 = [
    ...grid([3, 5, 7, 9], [2, 8], 1),                 // 8
    ...grid([1, 3, 5, 7, 9, 11], [4, 6], 1),          // 12
  ]
  const z2 = [
    ...grid([4, 6, 8], [4, 6], 2),                    // 6
  ]
  return [...z0, ...z1, ...z2]
}

function buildRongBay() {
  // 72 tiles, 4 layers: 36 + 24 + 10 + 2, dragon fortress
  const z0 = [
    ...grid([2, 4, 6, 8, 10, 12], [0, 8], 0),         // 12
    ...grid([0, 2, 4, 6, 8, 10, 12, 14], [2, 4, 6], 0),// 24
  ]
  const z1 = [
    ...grid([3, 5, 7, 9, 11], [1, 7], 1),             // 10
    ...grid([1, 3, 5, 7, 9, 11, 13], [3, 5], 1),      // 14
  ]
  const z2 = [
    ...grid([6, 8], [2, 6], 2),                       // 4
    ...grid([2, 4, 6, 8, 10, 12], [4], 2),            // 6
  ]
  const z3 = [
    { x: 7, y: 3, z: 3 },
    { x: 7, y: 5, z: 3 },                             // 2
  ]
  return [...z0, ...z1, ...z2, ...z3]
}

function makeLayout(id, name, note, positions) {
  const width = Math.max(...positions.map(p => p.x + 2))
  const height = Math.max(...positions.map(p => p.y + 2))
  const layers = Math.max(...positions.map(p => p.z)) + 1
  return { id, name, note, layers, count: positions.length, width, height, positions }
}

export const LAYOUTS = [
  makeLayout('kim_tu_thap', 'Kim tự tháp', '48 quân · 3 tầng', buildKimTuThap()),
  makeLayout('hoa_sen', 'Hoa sen', '60 quân · 3 tầng', buildHoaSen()),
  makeLayout('rong_bay', 'Rồng bay', '72 quân · 4 tầng', buildRongBay()),
]

export function getLayout(layoutId) {
  return LAYOUTS.find(l => l.id === layoutId) || LAYOUTS[0]
}

function shuffled(list, rng) {
  const arr = [...list]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/**
 * A tile is free iff:
 * 1) It is active (!removed),
 * 2) NO active tile on z + 1 overlaps its 2×2 footprint,
 * 3) Either its left side (x - 2) OR its right side (x + 2) on the same layer z
 *    has NO overlapping active tile.
 */
export function isFree(tiles, tileOrId) {
  const tile = typeof tileOrId === 'object' ? tileOrId : tiles.find(t => t.id === tileOrId)
  if (!tile || tile.removed) return false

  let leftBlocked = false
  let rightBlocked = false

  for (let i = 0; i < tiles.length; i++) {
    const other = tiles[i]
    if (other.removed || other.id === tile.id) continue

    // Top layer blocking (z + 1)
    if (other.z === tile.z + 1) {
      if (Math.abs(other.x - tile.x) < 2 && Math.abs(other.y - tile.y) < 2) {
        return false
      }
      continue
    }

    // Same layer left / right blocking
    if (other.z === tile.z && Math.abs(other.y - tile.y) < 2) {
      if (other.x === tile.x - 2) leftBlocked = true
      else if (other.x === tile.x + 2) rightBlocked = true
      if (leftBlocked && rightBlocked) return false
    }
  }

  return !leftBlocked || !rightBlocked
}

export function findValidPairs(tiles) {
  const freeByFace = new Map()
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i]
    if (!isFree(tiles, t)) continue
    let group = freeByFace.get(t.faceId)
    if (!group) {
      group = []
      freeByFace.set(t.faceId, group)
    }
    group.push(t)
  }

  const pairs = []
  for (const group of freeByFace.values()) {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        pairs.push([group[i], group[j]])
      }
    }
  }
  return pairs
}

function pickWeightedFreePair(freeTiles, rng) {
  // Prefer higher-z tiles slightly so reverse peeling rarely isolates a single tower.
  const pickOne = pool => {
    let total = 0
    const weights = pool.map(t => {
      const w = (t.z + 1) * (t.z + 1)
      total += w
      return w
    })
    let r = rng() * total
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i]
      if (r <= 0) return pool[i]
    }
    return pool[pool.length - 1]
  }

  const first = pickOne(freeTiles)
  const rest = freeTiles.filter(t => t.id !== first.id)
  const second = pickOne(rest)
  return [first, second]
}

/**
 * Assigns pairFaceIds (array of length positions.length / 2) onto positions
 * in reverse removal order so every deal is 100% solvable from the start.
 */
function dealSolvableFaces(positions, pairFaceIds, rng) {
  const n = positions.length
  if (n === 0) return new Map()

  for (let attempt = 0; attempt < 40; attempt++) {
    const sim = positions.map(p => ({ id: p.id, x: p.x, y: p.y, z: p.z, removed: false }))
    const assigned = new Map()
    const faces = shuffled(pairFaceIds, rng)
    let ok = true

    for (let step = 0; step < faces.length; step++) {
      const free = sim.filter(t => isFree(sim, t))
      if (free.length < 2) {
        ok = false
        break
      }
      const [a, b] = attempt < 25
        ? pickWeightedFreePair(free, rng)
        : free.sort((u, v) => v.z - u.z || u.x - v.x).slice(0, 2)
      a.removed = true
      b.removed = true
      assigned.set(a.id, faces[step])
      assigned.set(b.id, faces[step])
    }

    if (ok) return assigned
  }

  // Fallback for arbitrary mid-game degenerate shapes: shuffle faces until at least 1 valid pair exists.
  const allFaces = pairFaceIds.flatMap(f => [f, f])
  for (let attempt = 0; attempt < 30; attempt++) {
    const mixed = shuffled(allFaces, rng)
    const testTiles = positions.map((p, idx) => ({ ...p, faceId: mixed[idx], removed: false }))
    if (findValidPairs(testTiles).length > 0) {
      return new Map(testTiles.map(t => [t.id, t.faceId]))
    }
  }
  const mixed = shuffled(allFaces, rng)
  return new Map(positions.map((p, idx) => [p.id, mixed[idx]]))
}

function makePairFaceIds(totalTiles, rng) {
  const pairCount = totalTiles / 2
  const pool = shuffled(TILE_FACES.map(f => f.id), rng)
  const pairFaceIds = []
  // Use 2 pairs (4 tiles) per face for classic Mahjong feel, using distinct faces first.
  const distinctCount = Math.min(pool.length, Math.max(12, Math.ceil(pairCount / 2)))
  for (let i = 0; i < pairCount; i++) {
    pairFaceIds.push(pool[i % distinctCount])
  }
  return pairFaceIds
}

export function freshGame(layoutId = 'kim_tu_thap', rng = Math.random) {
  const layout = getLayout(layoutId)
  const positions = layout.positions.map((p, idx) => ({ id: idx, x: p.x, y: p.y, z: p.z }))
  const pairFaceIds = makePairFaceIds(positions.length, rng)
  const faceById = dealSolvableFaces(positions, pairFaceIds, rng)

  const tiles = positions.map(p => ({
    id: p.id,
    x: p.x,
    y: p.y,
    z: p.z,
    faceId: faceById.get(p.id),
    removed: false,
  }))

  return {
    layoutId: layout.id,
    layout: {
      id: layout.id,
      name: layout.name,
      note: layout.note,
      layers: layout.layers,
      count: layout.count,
      width: layout.width,
      height: layout.height,
    },
    tiles,
    selectedId: null,
    hintPair: null,
    history: [],
    status: 'ready',
    moves: 0,
    shuffles: 0,
    hintsUsed: 0,
    event: null,
    turn: 0,
  }
}

export function selectTile(state, tileId) {
  if (state.status === 'won') return state
  const tile = state.tiles.find(t => t.id === tileId)
  if (!tile || tile.removed) return state

  if (!isFree(state.tiles, tile)) {
    return { ...state, event: 'locked', turn: state.turn + 1 }
  }

  if (state.selectedId === tileId) {
    return { ...state, selectedId: null, event: 'deselect', turn: state.turn + 1 }
  }

  if (state.selectedId === null) {
    return {
      ...state,
      status: state.status === 'ready' ? 'playing' : state.status,
      selectedId: tileId,
      event: 'select',
      turn: state.turn + 1,
    }
  }

  const prev = state.tiles.find(t => t.id === state.selectedId)
  if (!prev || prev.removed || !isFree(state.tiles, prev)) {
    return {
      ...state,
      status: state.status === 'ready' ? 'playing' : state.status,
      selectedId: tileId,
      event: 'select',
      turn: state.turn + 1,
    }
  }

  if (prev.faceId === tile.faceId) {
    const nextTiles = state.tiles.map(t =>
      t.id === prev.id || t.id === tile.id ? { ...t, removed: true } : t
    )
    const remaining = nextTiles.filter(t => !t.removed).length
    let status = 'playing'
    let event = 'match'
    if (remaining === 0) {
      status = 'won'
      event = 'won'
    } else if (findValidPairs(nextTiles).length === 0) {
      status = 'stuck'
      event = 'stuck'
    }
    return {
      ...state,
      tiles: nextTiles,
      selectedId: null,
      hintPair: null,
      history: [...state.history, { ids: [prev.id, tile.id] }],
      status,
      moves: state.moves + 1,
      event,
      turn: state.turn + 1,
    }
  }

  return {
    ...state,
    status: state.status === 'ready' ? 'playing' : state.status,
    selectedId: tileId,
    event: 'miss',
    turn: state.turn + 1,
  }
}

export function undoMove(state) {
  if (state.history.length === 0) return state
  const last = state.history[state.history.length - 1]
  const restoreSet = new Set(last.ids)
  const nextTiles = state.tiles.map(t => (restoreSet.has(t.id) ? { ...t, removed: false } : t))

  return {
    ...state,
    tiles: nextTiles,
    selectedId: null,
    hintPair: null,
    history: state.history.slice(0, -1),
    status: 'playing',
    event: 'undo',
    turn: state.turn + 1,
  }
}

export function takeHint(state) {
  if (state.status === 'won') return state
  const pairs = findValidPairs(state.tiles)
  if (pairs.length === 0) {
    return {
      ...state,
      status: 'stuck',
      hintPair: null,
      event: 'stuck',
      turn: state.turn + 1,
    }
  }

  // Prefer pairs on higher layers to help uncover blocked tiles.
  pairs.sort((a, b) => (b[0].z + b[1].z) - (a[0].z + a[1].z))
  const [first, second] = pairs[0]

  return {
    ...state,
    status: state.status === 'ready' ? 'playing' : state.status,
    selectedId: null,
    hintPair: [first.id, second.id],
    hintsUsed: state.hintsUsed + 1,
    event: 'hint',
    turn: state.turn + 1,
  }
}

export function shuffleRemaining(state, rng = Math.random) {
  if (state.status === 'won') return state
  const active = state.tiles.filter(t => !t.removed)
  if (active.length < 2) return state

  // Extract the exact remaining pairs of faceIds.
  const counts = new Map()
  for (const t of active) counts.set(t.faceId, (counts.get(t.faceId) || 0) + 1)
  const pairFaceIds = []
  for (const [faceId, count] of counts.entries()) {
    for (let i = 0; i < Math.floor(count / 2); i++) pairFaceIds.push(faceId)
  }

  const faceById = dealSolvableFaces(active, pairFaceIds, rng)
  const nextTiles = state.tiles.map(t =>
    t.removed ? t : { ...t, faceId: faceById.get(t.id) }
  )

  return {
    ...state,
    tiles: nextTiles,
    selectedId: null,
    hintPair: null,
    status: findValidPairs(nextTiles).length > 0 ? 'playing' : 'stuck',
    shuffles: state.shuffles + 1,
    event: 'shuffle',
    turn: state.turn + 1,
  }
}
