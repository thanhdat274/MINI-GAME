export const TRACK_LEN = 52
export const HOME_STEPS = 6
export const PAWNS_PER_PLAYER = 4

export const COLORS = [
  { id: 'red', name: 'Đỏ', hex: '#e63e64', light: '#ffd4de', dark: '#a11b3b', start: 0 },
  { id: 'blue', name: 'Xanh dương', hex: '#2e86de', light: '#d0e8ff', dark: '#1b5391', start: 13 },
  { id: 'yellow', name: 'Vàng', hex: '#f5b700', light: '#fff2bf', dark: '#a87b00', start: 26 },
  { id: 'green', name: 'Xanh lá', hex: '#22b573', light: '#ccf5e2', dark: '#117548', start: 39 }
]

// 52 outer track cells on a 15x15 grid (col, row) in [0..14]
export const TRACK_COORDS = [
  // Red arm (0..12)
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
  [7, 0], [8, 0],
  // Blue arm (13..25)
  [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
  [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6],
  [14, 7], [14, 8],
  // Yellow arm (26..38)
  [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
  [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14],
  [7, 14], [6, 14],
  // Green arm (39..51)
  [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
  [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  [0, 7], [0, 6]
]

// 6 home column cells per player (step 1..6)
export const HOME_COORDS = [
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],     // Red
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],     // Blue
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]], // Yellow
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]]  // Green
]

// 4 yard resting positions per player, centred in each 6x6 corner
export const YARD_COORDS = [[0, 0], [9, 0], [9, 9], [0, 9]].map(([x, y]) =>
  [[1.5, 1.5], [3.5, 1.5], [1.5, 3.5], [3.5, 3.5]].map(([dx, dy]) => [x + dx, y + dy])
)

// Optional special cells, repeated on every arm so no colour has an advantage
export const BOLT_CELLS = COLORS.map(c => c.start + 5)   // landing here grants another roll
export const SHIELD_CELLS = COLORS.map(c => c.start + 8) // pawns here cannot be kicked

export function getPawnGridPos(playerIdx, pawnIdx, pawn) {
  if (pawn.zone === 'yard') return YARD_COORDS[playerIdx][pawnIdx]
  if (pawn.zone === 'track') return TRACK_COORDS[pawn.pos]
  return HOME_COORDS[playerIdx][pawn.step - 1]
}

// Chạm vào ô (x, y) thì đi ngựa nào: lấy ngựa đi được hoặc ô đích gần nhất trong tầm `reach` ô.
export function nearestMove(state, moves, x, y, reach) {
  let best = null, near = reach
  for (const move of moves) {
    const { colorIdx, pawns } = state.players[state.turn]
    const target = { zone: move.targetZone, pos: move.targetPos, step: move.targetStep }
    for (const place of [pawns[move.pawnIdx], target]) {
      const [col, row] = getPawnGridPos(colorIdx, move.pawnIdx, place)
      const away = Math.hypot(col - x, row - y)
      if (away < near) { near = away; best = move.pawnIdx }
    }
  }
  return best
}
