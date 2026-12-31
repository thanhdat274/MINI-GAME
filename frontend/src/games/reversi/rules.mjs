// Luật Cờ lật và máy chơi. Máy chủ chạy lại chính tệp này nên máy phải đi giống nhau với cùng một seed:
// chỉ giới hạn theo số thế cờ đã xét, không theo thời gian.
// Bàn 6 × 6, 8 × 8 (chuẩn) hoặc 10 × 10. Cỡ bàn suy ra từ số ô nên ván cũ vẫn đọc được.
export const SIZES = [6, 8, 10]
export const cleanSize = value => SIZES.includes(+value) ? +value : 8
export const sizeOf = cells => Math.sqrt(cells.length)
export const other = piece => piece === 'B' ? 'W' : 'B'
export const cellName = (i, size = 8) => 'abcdefghij'[i % size] + (Math.floor(i / size) + 1)
export const cornersOf = size => [0, size - 1, size * (size - 1), size * size - 1]

// Mỗi ô có tối đa 8 tia, mỗi tia là các ô kế tiếp cho tới mép bàn.
const raysFor = size => Array.from({ length: size * size }, (_, i) => {
  const list = []
  for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) {
    if (!dx && !dy) continue
    const ray = []
    for (let x = i % size + dx, y = Math.floor(i / size) + dy; x >= 0 && y >= 0 && x < size && y < size; x += dx, y += dy) ray.push(y * size + x)
    if (ray.length > 1) list.push(ray)
  }
  return list
})
const raysOf = Object.fromEntries(SIZES.map(size => [size * size, raysFor(size)])) // Theo tổng số ô.

export function flipsOf(cells, i, piece) {
  const rays = raysOf[cells.length]
  if (!Number.isInteger(i) || i < 0 || i >= cells.length || cells[i]) return []
  const found = []
  for (const ray of rays[i]) {
    let n = 0
    while (n < ray.length && cells[ray[n]] && cells[ray[n]] !== piece) n++
    if (n && n < ray.length && cells[ray[n]] === piece) found.push(...ray.slice(0, n))
  }
  return found
}
export const movesOf = (cells, piece) => cells.flatMap((_, i) => flipsOf(cells, i, piece).length ? [i] : [])
export const legal = game => game.done ? [] : movesOf(game.cells, game.turn)
export const countOf = (game, piece) => game.cells.filter(cell => cell === piece).length
export const turnsOf = game => game.cells.length - countOf(game, '') - 4

export function emptyGame(size = 8) {
  const cells = Array(size * size).fill('')
  const at = (size / 2 - 1) * (size + 1) // Ô trên bên trái của bốn ô giữa.
  cells[at] = cells[at + size + 1] = 'W'
  cells[at + 1] = cells[at + size] = 'B'
  return { cells, turn: 'B', last: -1, flips: [], passed: '', done: false, winner: '' }
}

// `passed` là bên vừa bị mất lượt vì không có nước đi. Hai bên cùng hết nước thì hết ván.
export function place(game, i) {
  if (game.done) return null
  const flips = flipsOf(game.cells, i, game.turn)
  if (!flips.length) return null
  const cells = [...game.cells]
  for (const at of [i, ...flips]) cells[at] = game.turn
  const next = { cells, turn: other(game.turn), last: i, flips, passed: '', done: false, winner: '' }
  if (movesOf(cells, next.turn).length) return next
  if (movesOf(cells, game.turn).length) return { ...next, turn: game.turn, passed: next.turn }
  const black = countOf(next, 'B'), white = countOf(next, 'W')
  return { ...next, done: true, winner: black > white ? 'B' : white > black ? 'W' : '' }
}

// Đi lại từ đầu theo danh sách nước. Trả về mọi thế cờ, hoặc null nếu có nước sai.
export function replay(moves, size = 8) {
  const history = [emptyGame(size)]
  if (!Array.isArray(moves) || moves.length > size * size - 4) return null
  for (const move of moves) {
    const next = place(history.at(-1), move)
    if (!next) return null
    history.push(next)
  }
  return history
}

// ---- Máy ----
// Giá trị từng ô theo khoảng cách tới hai mép gần nhất. Ô sát góc xấu khi góc còn trống,
// vì mở đường cho đối thủ chiếm góc.
function worth(near, far) {
  if (!near) return [60, -12, 8][far] ?? 5
  if (near === 1) return far === 1 ? -24 : -3
  return near === 2 && far === 2 ? 3 : 1
}
const plans = Object.fromEntries(SIZES.map(size => {
  const edge = n => Math.min(n, size - 1 - n)
  const weights = Int8Array.from({ length: size * size }, (_, i) => {
    const x = edge(i % size), y = edge(Math.floor(i / size))
    return worth(Math.min(x, y), Math.max(x, y))
  })
  const corners = cornersOf(size).map((corner, n) => {
    const dx = n % 2 ? -1 : 1, dy = n > 1 ? -size : size
    return [corner, [corner + dx, corner + dy, corner + dx + dy]]
  })
  return [size * size, { weights, corners, order: [...weights.keys()].sort((a, b) => weights[b] - weights[a] || a - b) }]
}))
const WIN = 100000

function can(board, i, side) {
  for (const ray of raysOf[board.length][i]) {
    let n = 0
    while (n < ray.length && board[ray[n]] === -side) n++
    if (n && n < ray.length && board[ray[n]] === side) return true
  }
  return false
}
function play(board, i, side) {
  const turned = []
  for (const ray of raysOf[board.length][i]) {
    let n = 0
    while (n < ray.length && board[ray[n]] === -side) n++
    if (n && n < ray.length && board[ray[n]] === side) while (n--) turned.push(ray[n])
  }
  if (turned.length) {
    board[i] = side
    for (const at of turned) board[at] = side
  }
  return turned
}
function undo(board, i, side, turned) {
  board[i] = 0
  for (const at of turned) board[at] = -side
}
function final(board, side) {
  let sum = 0
  for (const cell of board) sum += cell
  sum *= side
  return sum ? sum * 100 + (sum > 0 ? WIN : -WIN) : 0
}
function evaluate(board, side) {
  const { weights, corners } = plans[board.length]
  let score = 0, mine = 0, theirs = 0
  for (let i = 0; i < board.length; i++) {
    if (board[i]) score += weights[i] * board[i] * side
    else {
      if (can(board, i, side)) mine++
      if (can(board, i, -side)) theirs++
    }
  }
  if (!mine && !theirs) return final(board, side) // Hết ván.
  corners.forEach(([corner, near]) => {
    if (!board[corner]) return
    // Đã có góc thì ô sát góc không còn xấu nữa.
    for (const i of near) if (board[i]) score += (board[i] === board[corner] ? 6 - weights[i] : -weights[i]) * board[i] * side
  })
  return score + (mine - theirs) * 7 + (mine ? 0 : -25) + (theirs ? 0 : 25)
}

const STOP = Symbol('hết lượt tính')
function search(board, side, depth, alpha, beta, budget, passed) {
  if (budget.left-- <= 0) throw STOP
  if (depth <= 0) return evaluate(board, side)
  let best = -Infinity
  for (const i of plans[board.length].order) {
    if (board[i]) continue
    const turned = play(board, i, side)
    if (!turned.length) continue
    let value
    try { value = -search(board, -side, depth - 1, -beta, -Math.max(alpha, best), budget, false) }
    finally { undo(board, i, side, turned) }
    if (value > best) best = value
    if (best >= beta) return best
  }
  if (best > -Infinity) return best
  if (passed) return final(board, side)
  return -search(board, -side, depth, -beta, -alpha, budget, true)
}

const toBoard = game => Int8Array.from(game.cells, cell => cell === 'B' ? 1 : cell === 'W' ? -1 : 0)
const sideOf = game => game.turn === 'B' ? 1 : -1

// Chấm điểm từng nước, tìm sâu dần tới khi hết số thế cờ cho phép. Nước tốt nhất đứng đầu.
function rate(game, nodes, maxDepth = 60) {
  const board = toBoard(game), side = sideOf(game), empties = countOf(game, '')
  let list = plans[board.length].order.filter(i => !board[i] && can(board, i, side)).map(move => ({ move, value: 0 }))
  const budget = { left: nodes }
  for (let depth = 1; depth <= Math.min(maxDepth, empties); depth++) {
    const round = []
    let best = -Infinity
    try {
      for (const { move } of list) {
        const turned = play(board, move, side)
        let value
        try { value = -search(board, -side, depth - 1, -Infinity, -best, budget, false) }
        finally { undo(board, move, side, turned) }
        round.push({ move, value })
        best = Math.max(best, value)
      }
    } catch (error) {
      if (error !== STOP) throw error
      break
    }
    list = round.sort((a, b) => b.value - a.value)
  }
  return list
}

function random(seed, turn) {
  let h = 2166136261 ^ turn
  for (const char of String(seed)) h = Math.imul(h ^ char.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ h >>> 15, 2246822507) + 0x6d2b79f5 | 0
    return ((h ^ h >>> 13) >>> 0) / 4294967296
  }
}

const HARD = 9000
export function computerMove(game, level = 'medium', seed = '') {
  const moves = legal(game)
  if (moves.length < 2) return moves[0] ?? -1
  const next = random(seed, turnsOf(game))
  // Dễ: ham lật nhiều quân, thỉnh thoảng đi bừa, đúng lỗi của người mới.
  if (level === 'easy') {
    if (next() < 0.4) return moves[Math.floor(next() * moves.length)]
    return moves.map(move => ({ move, n: flipsOf(game.cells, move, game.turn).length + next() })).sort((a, b) => b.n - a.n)[0].move
  }
  if (level === 'medium') {
    const board = toBoard(game), side = sideOf(game)
    return moves.map(move => {
      const turned = play(board, move, side)
      const value = -search(board, -side, 1, -Infinity, Infinity, { left: 1e6 }, false) + next() * 22
      undo(board, move, side, turned)
      return { move, value }
    }).sort((a, b) => b.value - a.value)[0].move
  }
  // Khai cuộc có nhiều nước ngang nhau nên đổi nước cho mỗi ván một khác.
  if (turnsOf(game) < 2) return moves[Math.floor(next() * moves.length)]
  return rate(game, HARD)[0].move
}

export const hint = game => legal(game).length ? rate(game, HARD)[0].move : -1

// Tìm nước làm bên thua thiệt hại nhất: so nước đã đi với nước tốt nhất ở cùng thế cờ.
export function turningPoint(history) {
  const end = history.at(-1)
  if (!end.done || !end.winner) return null
  const loser = other(end.winner)
  let worst = null
  for (let at = 1; at < history.length; at++) {
    const before = history[at - 1]
    if (before.turn !== loser || legal(before).length < 2) continue
    const played = history[at].last
    const depth = countOf(before, '') <= 9 ? 60 : 4
    const best = rate(before, 6000, depth)[0]
    if (best.move === played) continue
    const board = toBoard(before), side = sideOf(before)
    play(board, played, side)
    let value
    try { value = -search(board, -side, depth === 60 ? 60 : 3, -Infinity, Infinity, { left: 20000 }, false) } catch { continue }
    // Thắng thua cuối ván có điểm rất lớn, giới hạn lại để so được với giữa ván.
    const cap = n => Math.max(-400, Math.min(400, n))
    const loss = cap(best.value) - cap(value)
    if (loss > 25 && (!worst || loss > worst.loss)) worst = { at, better: best.move, loss }
  }
  return worst
}
