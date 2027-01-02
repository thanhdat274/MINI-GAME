// Cờ vây vua (Hnefatafl bàn 9×9): phe hộ vệ đưa vua ra một góc, phe vây bắt vua.
export const N = 9, ATT = 'a', DEF = 'd', KING = 'k'
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const CENTRE = 40, CORNERS = [0, 8, 72, 80]
export const special = i => i === CENTRE || CORNERS.includes(i)
export const sideOf = piece => piece === ATT ? ATT : piece ? DEF : null

const LAYOUT = ['...aaa...', '....a....', '....d....', 'a...d...a', 'aaddkddaa', 'a...d...a', '....d....', '....a....', '...aaa...']
export const createGame = () => ({ board: LAYOUT.join('').split('').map(c => c === '.' ? '' : c), turn: ATT, winner: null, count: 0, last: [] })

const step = (i, [dx, dy]) => {
  const x = i % N + dx, y = Math.floor(i / N) + dy
  return x >= 0 && y >= 0 && x < N && y < N ? y * N + x : -1
}
// Đi thẳng như xe, không nhảy qua quân. Chỉ vua được dừng ở ngai và bốn góc.
export function targets(board, from) {
  const found = []
  for (const d of DIRS) for (let to = step(from, d); to >= 0 && !board[to]; to = step(to, d)) {
    if (board[from] === KING || !special(to)) found.push(to)
  }
  return found
}
export const allMoves = (board, side) => board.flatMap((p, from) => sideOf(p) === side ? targets(board, from).map(to => [from, to]) : [])

export function move(game, from, to) {
  if (game.winner || sideOf(game.board[from]) !== game.turn || !targets(game.board, from).includes(to)) return game
  const board = [...game.board], side = game.turn
  board[to] = board[from]
  board[from] = ''
  // Ô đặc biệt còn trống tính như một quân của người đang đi khi kẹp.
  const ally = i => i >= 0 && (sideOf(board[i]) === side || (special(i) && !board[i]))
  for (const d of DIRS) {
    const near = step(to, d)
    if (near < 0 || !board[near] || sideOf(board[near]) === side || board[near] === KING) continue
    if (ally(step(near, d))) board[near] = ''
  }
  const king = board.indexOf(KING), other = side === ATT ? DEF : ATT
  let winner = null
  if (CORNERS.includes(king)) winner = DEF
  // Vua bị bắt khi cả bốn phía là quân vây hoặc ngai trống; đứng ở mép thì không bắt được.
  else if (side === ATT && DIRS.every(d => { const i = step(king, d); return i >= 0 && (board[i] === ATT || (i === CENTRE && !board[i])) })) winner = ATT
  else if (!allMoves(board, other).length) winner = side
  const count = game.count + 1
  if (!winner && count >= 200) winner = 'draw'
  return { board, turn: other, winner, count, last: [from, to] }
}

function value(game) {
  if (game.winner) return game.winner === ATT ? 1e6 : game.winner === DEF ? -1e6 : 0
  const { board } = game, king = board.indexOf(KING)
  const x = king % N, y = Math.floor(king / N)
  const corner = Math.min(x, 8 - x) + Math.min(y, 8 - y)
  const around = DIRS.filter(d => board[step(king, d)] === ATT).length
  const open = targets(board, king).filter(i => CORNERS.includes(i)).length
  return board.filter(p => p === ATT).length * 10 - board.filter(p => p === DEF).length * 16 + around * 7 + corner * 3 - open * 200
}
// Dễ: nhìn một nước. Khó: nhìn thêm nước đáp của đối thủ.
export function choose(game, level, rng = Math.random) {
  const sign = game.turn === ATT ? 1 : -1
  const moves = allMoves(game.board, game.turn)
  let best = null, top = -Infinity
  for (const [from, to] of moves) {
    const next = move(game, from, to)
    let score = value(next) * sign
    if (level === 'hard' && !next.winner) for (const [a, b] of allMoves(next.board, next.turn)) {
      score = Math.min(score, value(move(next, a, b)) * sign)
      if (score <= top - 5) break
    }
    score += rng() * (level === 'easy' ? 25 : 2)
    if (score > top) { top = score; best = [from, to] }
  }
  return best
}
