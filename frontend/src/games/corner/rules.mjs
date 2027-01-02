// Cờ chiếm góc: đặt khối lên bàn 14×14, khối cùng màu chỉ được chạm nhau ở góc.
export const N = 14
export const STARTS = [[4, 9], [9, 4]]
const SHAPES = ['X', 'XX', 'XXX', 'XX/X.', 'XXXX', 'XXX/X..', 'XXX/.X.', 'XX/XX', 'XX./.XX',
  'XXXXX', 'XXXX/X...', 'XXX./..XX', 'XXX/XX.', 'XXX/.X./.X.', 'X.X/XXX', 'X../X../XXX', 'X../XX./.XX', '.X./XXX/.X.', 'XXXX/.X..', 'XX./.X./.XX', '.XX/XX./.X.']
const cellsOf = text => text.split('/').flatMap((row, y) => [...row].flatMap((c, x) => c === 'X' ? [[x, y]] : []))
const normal = cells => {
  const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]))
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0])
}
export const turn90 = cells => normal(cells.map(([x, y]) => [-y, x]))
export const flip = cells => normal(cells.map(([x, y]) => [-x, y]))
export const PIECES = SHAPES.map(s => normal(cellsOf(s)))
// Mọi hướng xoay, lật khác nhau của mỗi khối.
export const FORMS = PIECES.map(piece => {
  const seen = new Map()
  let form = piece
  for (let i = 0; i < 8; i++) {
    seen.set(JSON.stringify(form), form)
    form = i === 3 ? flip(form) : turn90(form)
  }
  return [...seen.values()]
})

export const createGame = () => ({ board: Array(N * N).fill(null), hands: [PIECES.map((_, i) => i), PIECES.map((_, i) => i)], turn: 0, over: false, last: [] })

const at = (board, x, y) => x >= 0 && y >= 0 && x < N && y < N ? board[y * N + x] : undefined
export function legal(board, player, cells, first) {
  let touches = false
  for (const [x, y] of cells) {
    if (at(board, x, y) !== null) return false
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(board, x + dx, y + dy) === player)) return false
    if (first) touches ||= x === STARTS[player][0] && y === STARTS[player][1]
    else touches ||= [[1, 1], [-1, 1], [1, -1], [-1, -1]].some(([dx, dy]) => at(board, x + dx, y + dy) === player)
  }
  return touches
}
const isFirst = (game, player) => game.hands[player].length === PIECES.length

export function moves(game, player = game.turn, limit = Infinity) {
  const found = [], first = isFirst(game, player)
  for (const piece of [...game.hands[player]].reverse()) for (const form of FORMS[piece]) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const cells = form.map(([dx, dy]) => [x + dx, y + dy])
      if (legal(game.board, player, cells, first)) {
        found.push({ piece, cells })
        if (found.length >= limit) return found
      }
    }
  }
  return found
}

export function place(game, piece, cells) {
  const player = game.turn
  if (game.over || !game.hands[player].includes(piece) || !legal(game.board, player, cells, isFirst(game, player))) return game
  const board = [...game.board]
  for (const [x, y] of cells) board[y * N + x] = player
  const hands = game.hands.map((h, i) => i === player ? h.filter(p => p !== piece) : h)
  const next = { board, hands, turn: 1 - player, over: false, last: cells.map(([x, y]) => y * N + x) }
  if (!moves(next, next.turn, 1).length) {
    next.turn = player
    next.over = !moves(next, player, 1).length
  }
  return next
}
export const score = (game, player) => game.board.filter(v => v === player).length

// Máy ưu tiên khối to, tiến về giữa bàn và chắn góc của đối thủ.
export function choose(game, level, rng = Math.random) {
  const all = moves(game)
  if (!all.length) return null
  const value = m => {
    if (level === 'easy') return m.cells.length + rng() * 4
    const centre = m.cells.reduce((s, [x, y]) => s - Math.abs(x - 6.5) - Math.abs(y - 6.5), 0) / m.cells.length
    const block = m.cells.filter(([x, y]) => [[1, 1], [-1, 1], [1, -1], [-1, -1]].some(([dx, dy]) => at(game.board, x + dx, y + dy) === 1 - game.turn)).length
    return m.cells.length * 4 + centre + block * 2 + rng()
  }
  return all.map(m => [value(m), m]).sort((a, b) => b[0] - a[0])[0][1]
}
