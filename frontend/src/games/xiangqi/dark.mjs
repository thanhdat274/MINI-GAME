// Máy chơi cờ úp. Máy không nhìn mặt quân úp: mỗi lượt nó tự đoán nhiều cách xếp khác nhau rồi chọn nước tốt nhất tính trung bình.
import { K, A, E, R, C, N, P, applyMove, current, inCheck, legalMoves, play, pseudoMoves, result } from './rules.mjs'

const VALUE = { [K]: 0, [A]: 210, [E]: 230, [R]: 900, [C]: 450, [N]: 430, [P]: 110 }
const HIDDEN = 330 // Giá trị trung bình của một quân chưa lật.
const MATE = 100000
// samples: số lần đoán mặt quân úp; time: hết giờ thì dừng đoán thêm (ms).
const PLANS = {
  easy: { depth: 1, samples: 2, noise: 160, time: 500 },
  medium: { depth: 1, samples: 6, noise: 30, time: 800 },
  hard: { depth: 2, samples: 10, noise: 0, time: 1200 },
  master: { depth: 3, samples: 12, noise: 0, time: 3200 }
}

export function guessDark(game, random = Math.random) {
  const pos = current(game), dark = pos.dark.slice()
  for (const side of [1, -1]) {
    const spots = dark.flatMap((piece, sq) => piece * side > 0 ? [sq] : [])
    // Quân úp của mình đã bị ăn thì mình cũng không biết là quân gì.
    const pool = [...spots.map(sq => dark[sq]), ...(side === pos.turn ? game.moves.filter(m => m.hidden && m.captured * side > 0).map(m => m.captured) : [])]
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    spots.forEach((sq, i) => { dark[sq] = pool[i] })
  }
  return { ...pos, dark }
}

function score({ board, dark, turn }) {
  let sum = 0
  for (let sq = 0; sq < 90; sq++) {
    const piece = board[sq]
    if (!piece) continue
    const side = Math.sign(piece), type = piece * side
    if (dark[sq]) { sum += side * HIDDEN; continue }
    const row = side > 0 ? 9 - Math.floor(sq / 9) : Math.floor(sq / 9), wing = Math.abs(sq % 9 - 4)
    sum += side * (VALUE[type] + (type === K ? -row * 20 - wing * 8 : type === P ? (row > 4 ? 60 - (row === 9 ? 40 : 0) : 0) + (4 - wing) * 4 : Math.min(row, 7) * 5 + (4 - wing) * 3))
  }
  return sum * turn
}
const worth = (pos, sq) => pos.dark[sq] ? HIDDEN : VALUE[Math.abs(pos.board[sq])]
const sorted = (pos, moves) => moves.map(m => ({ ...m, rank: pos.board[m.to] ? 10000 + worth(pos, m.to) * 4 - worth(pos, m.from) : pos.dark[m.from] ? 10 : 0 })).sort((a, b) => b.rank - a.rank)

function settle(pos, alpha, beta, depth) {
  const still = score(pos)
  if (still >= beta || !depth) return still
  if (still > alpha) alpha = still
  for (const move of sorted(pos, pseudoMoves(pos, true))) {
    if (Math.abs(pos.board[move.to]) === K) return MATE
    const value = -settle(applyMove(pos, move), -beta, -alpha, depth - 1)
    if (value >= beta) return value
    if (value > alpha) alpha = value
  }
  return alpha
}
function search(pos, depth, alpha, beta, ply) {
  if (!depth) return settle(pos, alpha, beta, 4)
  let best = -Infinity
  for (const move of sorted(pos, pseudoMoves(pos))) {
    const next = applyMove(pos, move)
    if (inCheck(next.board, pos.turn, undefined, true)) continue
    const value = -search(next, depth - 1, -beta, -alpha, ply + 1)
    if (value > best) best = value
    if (value > alpha) alpha = value
    if (alpha >= beta) break
  }
  return best === -Infinity ? ply - MATE : best
}

export function chooseDark(game, { level = 'medium', random = Math.random, time } = {}) {
  const pos = current(game), legal = legalMoves(pos), plan = PLANS[level]
  if (!legal.length || result(game)) return null
  if (legal.length === 1) return legal[0]
  const roots = sorted(pos, legal).map(({ from, to }) => {
    if (pos.dark[from]) return { from, to, sum: 0 }
    // Quân đã lật thì biết chắc thế cờ sau đó, nên hỏi thẳng luật để không tự lặp nước mà thua.
    const next = play(game, { from, to }), over = result(next)
    const seen = !over && next.positions.slice(0, -1).some(p => p.turn === -pos.turn && p.board.every((piece, i) => piece === current(next).board[i]))
    return { from, to, sum: 0, fixed: over ? over.winner * pos.turn * MATE : undefined, repeat: seen ? 60 : 0 }
  })
  const deadline = performance.now() + (time || plan.time)
  let done = 0
  for (; done < plan.samples; done++) {
    const world = guessDark(game, random), values = []
    for (const root of roots) {
      if (done && performance.now() > deadline) break
      values.push(root.fixed ?? -search(applyMove(world, root), plan.depth - 1, -Infinity, Infinity, 1) - root.repeat)
    }
    if (values.length < roots.length) break // Chưa thử hết nước thì bỏ lần đoán này để so cho công bằng.
    values.forEach((value, i) => { roots[i].sum += Math.max(-MATE, value) })
  }
  for (const root of roots) root.score = root.sum / Math.max(1, done) + (random() - 0.5) * 2 * plan.noise
  const best = roots.reduce((a, b) => b.score > a.score ? b : a)
  return { from: best.from, to: best.to }
}
