// Luật chơi Tháp Hà Nội — hàm thuần

export const MIN_DISKS = 3
export const MAX_DISKS = 8

export function optimalMoves(disks) {
  return (1 << disks) - 1
}

export function createGame(disks = 4) {
  const n = Math.max(MIN_DISKS, Math.min(MAX_DISKS, Math.floor(disks)))
  const first = []
  for (let d = n; d >= 1; d--) first.push(d)
  return {
    disks: n,
    pegs: [first, [], []],
    moves: 0,
    history: [], // [{ from, to }]
    status: 'playing', // 'playing' | 'won'
  }
}

export function canMove(state, from, to) {
  if (state.status === 'won') return false
  if (from === to || from < 0 || from > 2 || to < 0 || to > 2) return false
  const src = state.pegs[from]
  const dst = state.pegs[to]
  if (src.length === 0) return false
  if (dst.length === 0) return true
  return src[src.length - 1] < dst[dst.length - 1]
}

export function moveDisk(state, from, to) {
  if (!canMove(state, from, to)) return state
  const pegs = state.pegs.map(p => [...p])
  const disk = pegs[from].pop()
  pegs[to].push(disk)
  const won = pegs[2].length === state.disks
  return {
    ...state,
    pegs,
    moves: state.moves + 1,
    history: [...state.history, { from, to }],
    status: won ? 'won' : 'playing',
  }
}

export function undoMove(state) {
  if (state.history.length === 0) return state
  const last = state.history[state.history.length - 1]
  const pegs = state.pegs.map(p => [...p])
  const disk = pegs[last.to].pop()
  pegs[last.from].push(disk)
  return {
    ...state,
    pegs,
    moves: Math.max(0, state.moves - 1),
    history: state.history.slice(0, -1),
    status: 'playing',
  }
}

// Sinh danh sách nước đi tối ưu từ cọc 0 sang cọc 2 cho n đĩa
export function solveHanoi(disks, from = 0, to = 2, aux = 1) {
  const steps = []
  function rec(n, src, dst, mid) {
    if (n <= 0) return
    rec(n - 1, src, mid, dst)
    steps.push([src, dst])
    rec(n - 1, mid, dst, src)
  }
  rec(disks, from, to, aux)
  return steps
}
