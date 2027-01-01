import { K, A, E, R, C, N, P, RED, current, inCheck, legalMoves, play, pseudoMoves, result } from './rules.mjs'

// `noise` làm máy chấm điểm lệch đi để dễ thắng hơn. Có `time` thì máy tìm sâu dần đến khi hết giờ (ms).
export const LEVELS = {
  easy: { name: 'Dễ', bot: 'tho', depth: 1, noise: 90 },
  medium: { name: 'Trung bình', bot: 'meo', depth: 2, noise: 25, quiet: true },
  hard: { name: 'Khó', bot: 'cu', depth: 30, noise: 0, quiet: true, time: 900 },
  master: { name: 'Cao thủ', bot: 'rong', depth: 30, noise: 0, quiet: true, time: 3000 }
}

const VALUE = [0, 0, 120, 120, 900, 450, 410, 60]
export const MATE = 100000
// Điểm theo vị trí, nhìn từ phía Đỏ. Tính một lần rồi tra bảng.
const TABLE = VALUE.map((value, type) => Array.from({ length: 90 }, (_, sq) => {
  const r = Math.floor(sq / 9), c = sq % 9, wing = Math.abs(c - 4), up = 9 - r
  if (type === K) return c === 4 && r === 9 ? 10 : r === 9 ? 0 : (r - 9) * 15
  if (type === A) return value + (c === 4 ? 8 : 0)
  if (type === E) return value + (c === 4 ? 10 : wing === 4 ? -8 : 0)
  if (type === R) return value + (up === 0 ? -8 : 0) + (up >= 5 ? 14 : up >= 3 ? 8 : 0) + (4 - wing) * 2 + (up === 8 ? 8 : 0)
  if (type === C) return value + (c === 4 ? 24 : 0) - (up === 0 ? 5 : 0) + (up >= 7 ? 8 : 0) + (wing <= 2 ? 4 : 0)
  if (type === N) return value - (up === 0 ? 22 : 0) - wing * 5 + Math.min(up, 7) * 7 - (up === 9 ? 25 : 0) - (c === 4 && r === 8 ? 40 : 0)
  if (type === P) return up < 5 ? value + (up === 4 ? 12 : 0) + (c % 4 ? 6 : 0) : up === 9 ? value + 25 : value + 45 + (up - 5) * 10 + (4 - wing) * 11
  return 0
}))
const pieceScore = (piece, sq) => piece > 0 ? TABLE[piece][sq] : -TABLE[-piece][89 - sq]

// Máy nhận lời hòa khi ván đã dài và máy không hơn quân.
export const acceptsDraw = (game, side) => game.moves.length >= 40 &&
  current(game).board.reduce((sum, piece, sq) => sum + (piece ? pieceScore(piece, sq) : 0), 0) * side < 60

// Khóa Zobrist để nhớ các thế đã tính. Số ngẫu nhiên cố định nên kết quả lặp lại được.
let seed = 20260727
const random32 = () => {
  seed = (seed + 0x6D2B79F5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return (t ^ (t >>> 14)) >>> 0
}
const HASH = Array.from({ length: 2 }, () => Uint32Array.from({ length: 15 * 90 }, random32))
const at = (piece, sq) => (piece + 7) * 90 + sq
const TIMEOUT = Symbol('timeout')
const MEMORY = 400000

// Vài nước ra quân quen thuộc để ván nào cũng khác nhau.
function opening(game, random) {
  if (game.handicap !== 'none' || game.positions[0].board[81] !== R) return null
  const pick = list => { const [from, to] = list[Math.floor(random() * list.length)]; return { from, to } }
  if (!game.moves.length) return pick([[70, 67], [64, 67], [88, 69], [87, 67], [56, 47]])
  if (game.moves.length === 1 && !game.moves[0].captured) return pick([[7, 24], [1, 20]])
  return null
}

export function chooseMove(game, { level = 'medium', random = Math.random, time } = {}) {
  const legal = legalMoves(current(game))
  if (!legal.length || result(game)) return null
  if (legal.length === 1) return legal[0]
  const book = opening(game, random)
  if (book && legal.some(m => m.from === book.from && m.to === book.to)) return book
  return study(game, { level, random, time }).move
}

// Trả về nước tốt nhất và điểm của nó, nhìn từ bên sắp đi. `skip` bỏ qua một nước để xem lựa chọn kế tiếp.
export function study(game, { level = 'medium', random = Math.random, time, skip } = {}) {
  const config = { ...LEVELS[level], ...(time && LEVELS[level].time && { time }) }
  const legal = legalMoves(current(game)).filter(move => !skip || move.from !== skip.from || move.to !== skip.to)
  if (!legal.length || result(game)) return null
  const board = current(game).board.slice()
  let turn = current(game).turn, nodes = 0, hurry = false, score = 0
  let h1 = 0, h2 = 0
  const place = [board.indexOf(K), board.indexOf(-K)] // Vị trí hai tướng.
  board.forEach((piece, sq) => { if (piece) { score += pieceScore(piece, sq); h1 ^= HASH[0][at(piece, sq)]; h2 ^= HASH[1][at(piece, sq)] } })
  const deadline = config.time ? performance.now() + config.time : Infinity
  const memory = new Map(), killers = [], history = new Uint32Array(8100), path = []

  const toggle = (piece, sq) => { h1 ^= HASH[0][at(piece, sq)]; h2 ^= HASH[1][at(piece, sq)] }
  const keyOf = () => ((h1 >>> 0) * 1048576 + ((h2 >>> 0) & 1048575)) * (turn === RED ? 1 : -1)
  const kingOf = side => place[side === RED ? 0 : 1]
  function make({ from, to }) {
    const piece = board[from], taken = board[to]
    score += pieceScore(piece, to) - pieceScore(piece, from) - (taken ? pieceScore(taken, to) : 0)
    toggle(piece, from); toggle(piece, to)
    if (taken) toggle(taken, to)
    board[to] = piece; board[from] = 0
    if (piece === K) place[0] = to
    else if (piece === -K) place[1] = to
    turn = -turn
    return taken
  }
  function unmake({ from, to }, taken) {
    const piece = board[to]
    score -= pieceScore(piece, to) - pieceScore(piece, from) - (taken ? pieceScore(taken, to) : 0)
    toggle(piece, from); toggle(piece, to)
    if (taken) toggle(taken, to)
    board[from] = piece; board[to] = taken
    if (piece === K) place[0] = from
    else if (piece === -K) place[1] = from
    turn = -turn
  }
  const tick = () => { if ((++nodes & 511) === 0 && hurry && performance.now() > deadline) throw TIMEOUT }
  function order(moves, first, killer) {
    for (const m of moves) {
      const code = m.from * 90 + m.to, victim = board[m.to]
      m.code = code
      m.rank = code === first ? 1e12 : victim ? 1e10 + VALUE[Math.abs(victim)] * 10 - VALUE[Math.abs(board[m.from])] + (Math.abs(victim) === K ? 1e9 : 0)
        : code === killer ? 1e9 : history[code]
    }
    return moves.sort((a, b) => b.rank - a.rank)
  }
  function settle(alpha, beta) {
    tick()
    let best = score * turn
    if (best >= beta) return best
    if (best > alpha) alpha = best
    for (const move of order(pseudoMoves({ board, turn }, true))) {
      const side = turn, taken = make(move)
      if (inCheck(board, side, kingOf(side))) { unmake(move, taken); continue }
      const value = -settle(-beta, -alpha)
      unmake(move, taken)
      if (value > best) best = value
      if (value > alpha) alpha = value
      if (alpha >= beta) break
    }
    return best
  }
  function search(depth, alpha, beta, ply) {
    tick()
    const key = keyOf()
    if (path.includes(key)) return 0
    const check = inCheck(board, turn, kingOf(turn))
    if (check && ply < 20 && config.quiet) depth++
    if (depth <= 0) return config.quiet ? settle(alpha, beta) : score * turn
    const known = memory.get(key)
    if (known && known.depth >= depth && Math.abs(known.score) < MATE / 2 &&
      (known.kind === 0 || (known.kind > 0 ? known.score >= beta : known.score <= alpha))) return known.score
    const floor = alpha
    let best = -Infinity, chosen = 0, count = 0
    path.push(key)
    try {
      for (const move of order(pseudoMoves({ board, turn }), known?.move, killers[ply])) {
        const side = turn, taken = make(move)
        try {
          if (inCheck(board, side, kingOf(side))) continue
          count++
          let value
          // Nước đầu tính đủ, các nước sau dò bằng cửa sổ hẹp; nước yên tĩnh xếp cuối thì giảm độ sâu.
          if (count === 1) value = -search(depth - 1, -beta, -alpha, ply + 1)
          else {
            const less = depth >= 3 && count > 6 && !taken && !check ? 1 : 0
            value = -search(depth - 1 - less, -alpha - 1, -alpha, ply + 1)
            if (value > alpha && (less || value < beta)) value = -search(depth - 1, -beta, -alpha, ply + 1)
          }
          if (value > best) { best = value; chosen = move.code }
          if (value > alpha) alpha = value
        } finally { unmake(move, taken) }
        if (alpha >= beta) {
          if (!taken) { killers[ply] = move.code; history[move.code] += depth * depth }
          break
        }
      }
    } finally { path.pop() }
    if (!count) return ply - MATE // Hết nước đi là thua, bị chiếu hay không cũng vậy.
    if (memory.size >= MEMORY) memory.clear()
    memory.set(key, { depth, score: best, move: chosen, kind: best >= beta ? 1 : best <= floor ? -1 : 0 })
    return best
  }

  // Ở gốc thì hỏi thẳng luật để tránh lặp nước tới mức hòa hoặc bị xử thua.
  const me = turn
  let roots = order(legal).map(({ from, to }) => {
    const next = play(game, { from, to }), over = result(next)
    const seen = !over && next.positions.slice(0, -1).some(p => p.turn === -me && p.board.every((piece, i) => piece === current(next).board[i]))
    return { from, to, fixed: over ? (over.winner === me ? MATE : over.winner ? -MATE : 0) : seen ? -20 : null, score: 0 }
  })
  const winning = roots.find(root => root.fixed === MATE)
  if (winning) return { move: { from: winning.from, to: winning.to }, score: MATE - 1 }
  let best = roots[0], top = 0
  const start = config.time ? 1 : config.depth
  try {
    for (let depth = start; depth <= config.depth; depth++) {
      hurry = depth > start
      let alpha = -Infinity, leader = null
      for (const root of roots) {
        if (root.fixed !== null) root.score = root.fixed
        else {
          const taken = make(root)
          try { root.score = -search(depth - 1, -Infinity, config.noise ? Infinity : -alpha, 1) } finally { unmake(root, taken) }
          if (config.noise && Math.abs(root.score) < MATE / 2) root.score += (random() - 0.5) * 2 * config.noise
        }
        if (!leader || root.score > leader.score) leader = root
        if (root.score > alpha) alpha = root.score
      }
      best = leader
      top = best.score
      roots = [leader, ...roots.filter(root => root !== leader)]
      if (Math.abs(best.score) > MATE / 2) break
    }
  } catch (error) { if (error !== TIMEOUT) throw error }
  return { move: { from: best.from, to: best.to }, score: top }
}
