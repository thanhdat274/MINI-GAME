import { P, K, pseudoMoves, legalMoves, applyMove, inCheck, positionKey, insufficient } from './rules.mjs'

export const LEVELS = {
  easy: { name: 'Dễ', depth: 1, noise: 130, quiet: false },
  medium: { name: 'Trung bình', depth: 2, noise: 25, quiet: true },
  hard: { name: 'Khó', depth: 20, noise: 0, quiet: true, time: 1500 }
}

const VALUE = [0, 100, 320, 330, 500, 900, 0]
const MATE = 100000
// Điểm vị trí nhìn từ phía Trắng, hàng 8 ở trên cùng.
const TABLES = [null,
  [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5,
    0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30,
    -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10,
    -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
    -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5,
    0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10,
    20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
]
const center = sq => Math.abs((sq >> 3) - 3.5) + Math.abs((sq & 7) - 3.5) // 1 ở giữa, 7 ở góc

export function evaluate(pos) {
  const { board, kings } = pos
  let score = 0
  const force = [0, 0], pawns = [0, 0]
  for (let sq = 0; sq < 64; sq++) {
    const piece = board[sq]
    if (!piece) continue
    const side = piece > 0 ? 0 : 1, sign = side ? -1 : 1, type = piece * sign
    if (type === K) continue
    if (type === P) pawns[side]++
    else force[side] += VALUE[type]
    score += sign * (VALUE[type] + TABLES[type][side ? sq ^ 56 : sq])
  }
  const ending = force[0] + force[1] <= 2600
  for (const side of [0, 1]) {
    const sign = side ? -1 : 1, sq = kings[side]
    score += sign * (ending ? 24 - 8 * center(sq) : TABLES[K][side ? sq ^ 56 : sq])
    // Đối thủ chỉ còn vua: dồn vua đó ra biên và đưa vua mình lại gần để chiếu hết.
    if (!force[1 - side] && !pawns[1 - side] && force[side] >= 500) {
      const other = kings[1 - side]
      const gap = Math.abs((sq >> 3) - (other >> 3)) + Math.abs((sq & 7) - (other & 7))
      score += sign * (20 * center(other) + 6 * (14 - gap))
    }
  }
  return score * pos.turn
}

const gain = (board, m) => {
  const victim = Math.abs(board[m.to])
  return (victim ? 10 * VALUE[victim] - VALUE[Math.abs(board[m.from])] / 10 + 1000 : 0) + (m.promo ? VALUE[m.promo] * 5 : 0)
}
const same = (a, b) => a && a.from === b.from && a.to === b.to && a.promo === b.promo

function order(pos, moves, killer) {
  for (const m of moves) m.rank = gain(pos.board, m) || (same(killer, m) ? 900 : 0)
  return moves.sort((a, b) => b.rank - a.rank)
}

const TIMEOUT = Symbol('timeout')

export function chooseMove(pos, { level = 'medium', history = [], time, random = Math.random } = {}) {
  const config = { ...LEVELS[level], ...(time && { time }) }
  const deadline = config.time ? performance.now() + config.time : Infinity
  const seen = new Set(history)
  const killers = []
  let nodes = 0

  const tick = () => {
    if ((++nodes & 1023) === 0 && performance.now() > deadline) throw TIMEOUT
  }
  function quiesce(p, alpha, beta) {
    tick()
    const stand = evaluate(p)
    if (stand >= beta) return stand
    if (stand > alpha) alpha = stand
    let best = stand
    for (const move of order(p, pseudoMoves(p, true))) {
      const next = applyMove(p, move)
      if (inCheck(next, p.turn)) continue
      const score = -quiesce(next, -beta, -alpha)
      if (score > best) best = score
      if (score > alpha) alpha = score
      if (alpha >= beta) break
    }
    return best
  }
  function search(p, depth, alpha, beta, ply) {
    tick()
    if (p.half >= 100 || insufficient(p.board)) return 0
    const check = inCheck(p)
    if (check && ply < 16 && config.quiet) depth++
    if (depth <= 0) return config.quiet ? quiesce(p, alpha, beta) : evaluate(p)
    let best = -Infinity
    for (const move of order(p, pseudoMoves(p), killers[ply])) {
      const next = applyMove(p, move)
      if (inCheck(next, p.turn)) continue
      const score = -search(next, depth - 1, -beta, -alpha, ply + 1)
      if (score > best) best = score
      if (score > alpha) alpha = score
      if (alpha >= beta) {
        if (!p.board[move.to]) killers[ply] = move
        break
      }
    }
    return best === -Infinity ? (check ? ply - MATE : 0) : best
  }

  let roots = order(pos, legalMoves(pos)).map(move => {
    const next = applyMove(pos, move)
    return { move, next, repeats: seen.has(positionKey(next)), score: 0 }
  })
  if (!roots.length) return null
  let best = roots[0]
  const start = config.time ? 1 : config.depth
  try {
    for (let depth = start; depth <= config.depth; depth++) {
      let alpha = -Infinity, leader = null
      for (const root of roots) {
        // Có nhiễu thì cần điểm chính xác của mọi nước nên không cắt tỉa ở gốc.
        const floor = config.noise ? -Infinity : alpha
        root.score = root.repeats ? 0 : -search(root.next, depth - 1, -Infinity, -floor, 1)
        if (config.noise && Math.abs(root.score) < MATE / 2) root.score += (random() - 0.5) * 2 * config.noise
        if (!leader || root.score > leader.score) leader = root
        if (root.score > alpha) alpha = root.score
      }
      best = leader
      roots = [leader, ...roots.filter(r => r !== leader)]
      if (Math.abs(best.score) > MATE / 2 || roots.length === 1) break
    }
  } catch (error) {
    if (error !== TIMEOUT) throw error
  }
  const { from, to, promo } = best.move
  return { from, to, promo }
}
