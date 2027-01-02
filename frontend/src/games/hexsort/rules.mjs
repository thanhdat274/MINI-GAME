// Xếp màu lục giác: đặt chồng vào ô trống, lớp trên cùng giống màu ở ô kề sẽ dồn sang; đủ 10 thì nổ.
export const CLEAR = 10
export const LEVELS = { easy: { colors: 4, goal: 100 }, hard: { colors: 6, goal: 150 } }
export const CELLS = []
for (let r = -2; r <= 2; r++) for (let q = -2; q <= 2; q++) if (Math.abs(q + r) <= 2) CELLS.push([q, r])
export const NEAR = CELLS.map(([q, r]) => CELLS.flatMap(([a, b], i) => Math.max(Math.abs(a - q), Math.abs(b - r), Math.abs(a + b - q - r)) === 1 ? [i] : []))

export function deal(colors, rng = Math.random) {
  return Array.from({ length: 3 }, () => {
    const stack = []
    const groups = 1 + Math.floor(rng() * 3)
    for (let g = 0; g < groups; g++) {
      const color = Math.floor(rng() * colors), size = 1 + Math.floor(rng() * 3)
      for (let i = 0; i < size; i++) stack.push(color)
    }
    return stack
  })
}
export const createGame = (level, rng) => ({ level, board: CELLS.map(() => []), offer: deal(LEVELS[level].colors, rng), score: 0, status: 'playing' })

const topRun = stack => { let n = 0; while (n < stack.length && stack[stack.length - 1 - n] === stack[stack.length - 1]) n++; return n }

// Dồn quân quanh ô vừa đổi cho tới khi không còn gì chuyển được.
function settle(board, start) {
  let gained = 0
  const queue = [start]
  for (let guard = 0; queue.length && guard < 200; guard++) {
    const at = queue.shift(), stack = board[at]
    if (!stack.length) continue
    const color = stack.at(-1)
    for (const j of NEAR[at]) {
      if (!board[j].length || board[j].at(-1) !== color) continue
      // Chồng nào lớp trên dày hơn thì giữ, chồng kia đổ sang.
      const [to, from] = topRun(board[j]) > topRun(board[at]) ? [j, at] : [at, j]
      const moved = board[from].splice(board[from].length - topRun(board[from]))
      board[to].push(...moved)
      queue.push(to, from)
      break
    }
    for (const i of [at, ...NEAR[at]]) {
      const run = board[i].length ? topRun(board[i]) : 0
      if (run >= CLEAR) { board[i].splice(board[i].length - run); gained += run; queue.push(i) }
    }
  }
  return gained
}

export function place(game, slot, cell, rng = Math.random) {
  const stack = game.offer[slot]
  if (game.status !== 'playing' || !stack || game.board[cell].length) return game
  const board = game.board.map(s => [...s])
  board[cell] = [...stack]
  const score = game.score + settle(board, cell)
  let offer = game.offer.map((s, i) => i === slot ? null : s)
  if (offer.every(s => !s)) offer = deal(LEVELS[game.level].colors, rng)
  const status = score >= LEVELS[game.level].goal ? 'won' : board.every(s => s.length) ? 'lost' : 'playing'
  return { ...game, board, offer, score, status }
}
