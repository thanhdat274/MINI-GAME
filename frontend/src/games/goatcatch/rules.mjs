// Bịt mắt bắt dê: sân tối, chỉ nghe tiếng dê. Mỗi lần đi một ô thì dê cũng có thể đi.
export const LEVELS = { easy: { size: 5, steps: 25, flee: 0.35 }, hard: { size: 7, steps: 30, flee: 0.5 } }
export const MOVES = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
export const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)

export function createHunt(level) {
  const { size, steps } = LEVELS[level]
  return { level, size, left: steps, you: { x: 0, y: size - 1 }, goat: { x: size - 1, y: 0 }, trail: [], status: 'playing' }
}

export function go(state, dir, rng = Math.random) {
  if (state.status !== 'playing') return state
  const { size, level } = state, [dx, dy] = MOVES[dir]
  const inside = p => p.x >= 0 && p.y >= 0 && p.x < size && p.y < size
  const you = { x: state.you.x + dx, y: state.you.y + dy }
  if (!inside(you)) return state
  const left = state.left - 1, trail = [...state.trail, state.you]
  if (distance(you, state.goat) === 0) return { ...state, you, left, trail, status: 'won' }
  let goat = state.goat
  if (rng() < LEVELS[level].flee) {
    // Dê chạy ra ô xa người hơn, nên dồn nó vào góc mới bắt được.
    const away = Object.values(MOVES).map(([x, y]) => ({ x: goat.x + x, y: goat.y + y }))
      .filter(p => inside(p) && distance(p, you) > distance(goat, you))
    if (away.length) goat = away[Math.floor(rng() * away.length)]
  }
  return { ...state, you, goat, left, trail, status: left <= 0 ? 'lost' : 'playing' }
}

export function hearing({ you, goat }) {
  const d = distance(you, goat)
  const side = [goat.y < you.y ? 'phía trên' : goat.y > you.y ? 'phía dưới' : '', goat.x < you.x ? 'bên trái' : goat.x > you.x ? 'bên phải' : ''].filter(Boolean).join(', ')
  const loud = d <= 1 ? 'Be be! Sát ngay cạnh' : d <= 3 ? 'Be be, khá gần' : 'Be… nghe xa lắm'
  // Xa quá thì chỉ nghe được một hướng.
  return loud + ' · ' + (d > 3 ? side.split(', ')[0] : side)
}
