export const PIECE_DEFS = {
  lg1: {
    id: 'lg1',
    kind: 'lg',
    name: 'Tam giác lớn 1',
    color: '#ef4444',
    points: [
      [-2, -1],
      [2, -1],
      [0, 1],
    ],
  },
  lg2: {
    id: 'lg2',
    kind: 'lg',
    name: 'Tam giác lớn 2',
    color: '#f97316',
    points: [
      [-2, -1],
      [2, -1],
      [0, 1],
    ],
  },
  md: {
    id: 'md',
    kind: 'md',
    name: 'Tam giác vừa',
    color: '#eab308',
    points: [
      [-1, -1],
      [1, -1],
      [-1, 1],
    ],
  },
  sm1: {
    id: 'sm1',
    kind: 'sm',
    name: 'Tam giác nhỏ 1',
    color: '#22c55e',
    points: [
      [-1, -0.5],
      [1, -0.5],
      [0, 0.5],
    ],
  },
  sm2: {
    id: 'sm2',
    kind: 'sm',
    name: 'Tam giác nhỏ 2',
    color: '#06b6d4',
    points: [
      [-1, -0.5],
      [1, -0.5],
      [0, 0.5],
    ],
  },
  sq: {
    id: 'sq',
    kind: 'sq',
    name: 'Hình vuông',
    color: '#3b82f6',
    points: [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ],
  },
  para: {
    id: 'para',
    kind: 'para',
    name: 'Hình bình hành',
    color: '#a855f7',
    points: [
      [-1.5, -0.5],
      [0.5, -0.5],
      [1.5, 0.5],
      [-0.5, 0.5],
    ],
  },
}

export const PIECE_IDS = ['lg1', 'lg2', 'md', 'sm1', 'sm2', 'sq', 'para']

export const PUZZLES = [
  {
    id: 'vuong',
    name: 'Vuông cổ điển',
    solution: [
      { id: 'lg1', x: 0, y: -1, rot: 0, flipped: false },
      { id: 'lg2', x: -1, y: 0, rot: 6, flipped: false },
      { id: 'sq', x: 1, y: 0, rot: 0, flipped: false },
      { id: 'sm1', x: 0, y: 0.5, rot: 4, flipped: false },
      { id: 'sm2', x: 1.5, y: -1, rot: 2, flipped: false },
      { id: 'md', x: 1, y: 1, rot: 4, flipped: false },
      { id: 'para', x: -0.5, y: 1.5, rot: 0, flipped: true },
    ],
  },
  {
    id: 'nha',
    name: 'Ngôi nhà',
    solution: [
      { id: 'lg1', x: 0, y: -1.5, rot: 4, flipped: false },
      { id: 'lg2', x: 0, y: 1, rot: 0, flipped: false },
      { id: 'sq', x: 1, y: 1, rot: 1, flipped: false },
      { id: 'md', x: -1, y: 1, rot: 0, flipped: false },
      { id: 'sm1', x: -1.5, y: -1, rot: 2, flipped: false },
      { id: 'sm2', x: 1.5, y: -1, rot: 6, flipped: false },
      { id: 'para', x: 0.5, y: -2.5, rot: 0, flipped: false },
    ],
  },
  {
    id: 'thuyen',
    name: 'Con thuyền',
    solution: [
      { id: 'lg1', x: 0, y: 1.5, rot: 0, flipped: false },
      { id: 'lg2', x: -0.5, y: -0.5, rot: 6, flipped: false },
      { id: 'md', x: 1, y: -0.5, rot: 2, flipped: false },
      { id: 'sq', x: -1.5, y: 1.5, rot: 1, flipped: false },
      { id: 'sm1', x: 2, y: 1.5, rot: 4, flipped: false },
      { id: 'sm2', x: -2.5, y: 1.5, rot: 0, flipped: false },
      { id: 'para', x: 0.5, y: 2.5, rot: 0, flipped: false },
    ],
  },
  {
    id: 'meo',
    name: 'Con mèo',
    solution: [
      { id: 'sq', x: -1, y: -1.5, rot: 0, flipped: false },
      { id: 'sm1', x: -1.5, y: -2.5, rot: 4, flipped: false },
      { id: 'sm2', x: -0.5, y: -2.5, rot: 4, flipped: false },
      { id: 'lg1', x: 0, y: 0.5, rot: 6, flipped: false },
      { id: 'lg2', x: 1, y: 1.5, rot: 4, flipped: false },
      { id: 'md', x: -1, y: 1, rot: 2, flipped: false },
      { id: 'para', x: 2.5, y: 1, rot: 6, flipped: false },
    ],
  },
  {
    id: 'muiten',
    name: 'Mũi tên',
    solution: [
      { id: 'lg1', x: 0, y: -1.5, rot: 4, flipped: false },
      { id: 'lg2', x: 0, y: 0.5, rot: 0, flipped: false },
      { id: 'sq', x: 0, y: 1.5, rot: 1, flipped: false },
      { id: 'md', x: -1.5, y: -0.5, rot: 2, flipped: false },
      { id: 'sm1', x: 1.5, y: -0.5, rot: 6, flipped: false },
      { id: 'sm2', x: 0, y: 2.5, rot: 0, flipped: false },
      { id: 'para', x: 0, y: -0.5, rot: 0, flipped: false },
    ],
  },
  {
    id: 'tenlua',
    name: 'Tên lửa',
    solution: [
      { id: 'sm1', x: 0, y: -2.5, rot: 4, flipped: false },
      { id: 'sq', x: 0, y: -1, rot: 1, flipped: false },
      { id: 'lg1', x: -1, y: 0.5, rot: 6, flipped: false },
      { id: 'lg2', x: 1, y: 0.5, rot: 2, flipped: false },
      { id: 'md', x: 0, y: 1.5, rot: 4, flipped: false },
      { id: 'sm2', x: -1.5, y: 2, rot: 4, flipped: false },
      { id: 'para', x: 1.5, y: 2, rot: 0, flipped: false },
    ],
  },
  {
    id: 'ca',
    name: 'Con cá',
    solution: [
      { id: 'lg1', x: -1, y: 0, rot: 2, flipped: false },
      { id: 'lg2', x: -1, y: 0, rot: 6, flipped: false },
      { id: 'sq', x: 1, y: 0, rot: 0, flipped: false },
      { id: 'md', x: 2, y: 0, rot: 4, flipped: false },
      { id: 'sm1', x: 0, y: -1.5, rot: 4, flipped: false },
      { id: 'sm2', x: 0, y: 1.5, rot: 0, flipped: false },
      { id: 'para', x: -2.5, y: 0, rot: 2, flipped: false },
    ],
  },
  {
    id: 'coixay',
    name: 'Cối xay',
    solution: [
      { id: 'sq', x: 0, y: 0, rot: 1, flipped: false },
      { id: 'lg1', x: 0, y: -2, rot: 0, flipped: false },
      { id: 'lg2', x: 0, y: 2, rot: 4, flipped: false },
      { id: 'md', x: -2, y: 0, rot: 2, flipped: false },
      { id: 'sm1', x: 1.5, y: -0.5, rot: 6, flipped: false },
      { id: 'sm2', x: 1.5, y: 0.5, rot: 2, flipped: false },
      { id: 'para', x: 2, y: 1.5, rot: 0, flipped: false },
    ],
  },
  {
    id: 'thiennga',
    name: 'Thiên nga',
    solution: [
      { id: 'lg1', x: 0.5, y: 1, rot: 0, flipped: false },
      { id: 'lg2', x: 1, y: 0, rot: 2, flipped: false },
      { id: 'md', x: -0.5, y: 1.5, rot: 4, flipped: false },
      { id: 'sq', x: -1.5, y: 0.5, rot: 1, flipped: false },
      { id: 'para', x: -1.5, y: -1, rot: 2, flipped: false },
      { id: 'sm1', x: -1, y: -2.5, rot: 4, flipped: false },
      { id: 'sm2', x: 2, y: 1.5, rot: 0, flipped: false },
    ],
  },
  {
    id: 'caythong',
    name: 'Cây thông',
    solution: [
      { id: 'sm1', x: 0, y: -2.5, rot: 4, flipped: false },
      { id: 'md', x: 0, y: -1, rot: 4, flipped: false },
      { id: 'lg1', x: 0, y: 0, rot: 4, flipped: false },
      { id: 'lg2', x: 0, y: 1.5, rot: 4, flipped: false },
      { id: 'sq', x: 0, y: 2.5, rot: 1, flipped: false },
      { id: 'sm2', x: -1.5, y: 1, rot: 4, flipped: false },
      { id: 'para', x: 1.5, y: 1, rot: 0, flipped: false },
    ],
  },
]

export function snapCoord(val) {
  return Math.round(val * 2) / 2
}

export function normalizeRot(rot) {
  return ((rot % 8) + 8) % 8
}

export function getPieceVertices(piece) {
  const def = PIECE_DEFS[piece.id]
  if (!def) return []
  const rad = (normalizeRot(piece.rot) * Math.PI) / 4
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  return def.points.map(([px, py]) => {
    const fx = piece.flipped ? -px : px
    const rx = fx * cos - py * sin
    const ry = fx * sin + py * cos
    return [piece.x + rx, piece.y + ry]
  })
}

export function verticesMatch(vertsA, vertsB, eps = 0.28) {
  if (vertsA.length !== vertsB.length) return false
  const used = Array(vertsB.length).fill(false)
  for (const [ax, ay] of vertsA) {
    let found = -1
    for (let j = 0; j < vertsB.length; j++) {
      if (used[j]) continue
      const dx = ax - vertsB[j][0]
      const dy = ay - vertsB[j][1]
      if (dx * dx + dy * dy <= eps * eps) {
        found = j
        break
      }
    }
    if (found < 0) return false
    used[found] = true
  }
  return true
}

export function createScatteredPieces() {
  return [
    { id: 'lg1', x: -2.5, y: 3.5, rot: 0, flipped: false },
    { id: 'lg2', x: 2.5, y: 3.5, rot: 4, flipped: false },
    { id: 'md', x: -3, y: -3, rot: 2, flipped: false },
    { id: 'sm1', x: 0, y: 3.5, rot: 0, flipped: false },
    { id: 'sm2', x: 3, y: -3, rot: 6, flipped: false },
    { id: 'sq', x: -3.5, y: 0, rot: 0, flipped: false },
    { id: 'para', x: 3.5, y: 0, rot: 0, flipped: false },
  ]
}

export function countMatchedPieces(pieces, puzzle) {
  const targetVerts = puzzle.solution.map(t => ({
    kind: PIECE_DEFS[t.id].kind,
    verts: getPieceVertices(t),
  }))
  const usedTarget = Array(targetVerts.length).fill(false)
  let matched = 0

  for (const p of pieces) {
    const kind = PIECE_DEFS[p.id].kind
    const verts = getPieceVertices(p)
    for (let i = 0; i < targetVerts.length; i++) {
      if (usedTarget[i] || targetVerts[i].kind !== kind) continue
      if (verticesMatch(verts, targetVerts[i].verts)) {
        usedTarget[i] = true
        matched++
        break
      }
    }
  }
  return matched
}

export function isPuzzleSolved(pieces, puzzle) {
  return countMatchedPieces(pieces, puzzle) === PIECE_IDS.length
}

export function applyHint(pieces, puzzle) {
  const targetVerts = puzzle.solution.map(t => ({
    target: t,
    kind: PIECE_DEFS[t.id].kind,
    verts: getPieceVertices(t),
  }))
  const matchedPieceIds = new Set()
  const usedTargets = new Set()

  for (const p of pieces) {
    const kind = PIECE_DEFS[p.id].kind
    const verts = getPieceVertices(p)
    for (let i = 0; i < targetVerts.length; i++) {
      if (usedTargets.has(i) || targetVerts[i].kind !== kind) continue
      if (verticesMatch(verts, targetVerts[i].verts)) {
        matchedPieceIds.add(p.id)
        usedTargets.add(i)
        break
      }
    }
  }

  for (let i = 0; i < targetVerts.length; i++) {
    if (usedTargets.has(i)) continue
    const t = targetVerts[i].target
    const kind = targetVerts[i].kind
    const candidate = pieces.find(p => !matchedPieceIds.has(p.id) && PIECE_DEFS[p.id].kind === kind)
    if (candidate) {
      return {
        hintedId: candidate.id,
        pieces: pieces.map(p =>
          p.id === candidate.id
            ? { id: p.id, x: t.x, y: t.y, rot: t.rot, flipped: t.flipped }
            : p
        ),
      }
    }
  }
  return null
}
