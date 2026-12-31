// Ô 0 là a8, ô 63 là h1. Quân trắng mang số dương, quân đen số âm.
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6
export const WHITE = 1, BLACK = -1
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

const DIAGONAL = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
const STRAIGHT = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const ALL = [...DIAGONAL, ...STRAIGHT]
const JUMPS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]

// Các ô đi được tính sẵn cho từng ô xuất phát.
const step = (sq, [dr, dc]) => {
  const r = (sq >> 3) + dr, c = (sq & 7) + dc
  return r >= 0 && r < 8 && c >= 0 && c < 8 ? r * 8 + c : -1
}
const squares = Array.from({ length: 64 }, (_, i) => i)
const hops = list => squares.map(sq => list.map(d => step(sq, d)).filter(to => to >= 0))
const rays = list => squares.map(sq => list.map(d => {
  const ray = []
  for (let to = step(sq, d); to >= 0; to = step(to, d)) ray.push(to)
  return ray
}).filter(ray => ray.length))
const KNIGHT = hops(JUMPS), KING = hops(ALL)
const DIAGONAL_RAYS = rays(DIAGONAL), STRAIGHT_RAYS = rays(STRAIGHT), ALL_RAYS = rays(ALL)
// Quyền nhập thành: 1 = K, 2 = Q, 4 = k, 8 = q.
const KEEP = squares.map(sq => ({ 63: ~1, 56: ~2, 60: ~3, 7: ~4, 0: ~8, 4: ~12 })[sq] ?? ~0)

export const squareName = sq => 'abcdefgh'[sq & 7] + (8 - (sq >> 3))
export const squareIndex = name => (8 - name[1]) * 8 + 'abcdefgh'.indexOf(name[0])

export function parseFen(fen) {
  const [rows, turn, castle, ep, half] = fen.split(' ')
  const board = new Int8Array(64)
  let sq = 0
  for (const ch of rows) {
    if (ch === '/') continue
    if (ch >= '1' && ch <= '8') { sq += Number(ch); continue }
    const type = ' pnbrqk'.indexOf(ch.toLowerCase())
    board[sq++] = ch === ch.toLowerCase() ? -type : type
  }
  return {
    board,
    turn: turn === 'w' ? WHITE : BLACK,
    castle: [...'KQkq'].reduce((bits, ch, i) => bits | (castle.includes(ch) ? 1 << i : 0), 0),
    ep: ep === '-' ? -1 : squareIndex(ep),
    half: Number(half) || 0,
    kings: [board.indexOf(K), board.indexOf(-K)]
  }
}

export function attacked(board, sq, by) {
  const back = sq + 8 * by // Tốt của bên `by` tấn công từ hàng phía sau.
  const file = sq & 7
  if (back >= 0 && back < 64) {
    if (file > 0 && board[back - 1] === by * P) return true
    if (file < 7 && board[back + 1] === by * P) return true
  }
  for (const from of KNIGHT[sq]) if (board[from] === by * N) return true
  for (const from of KING[sq]) if (board[from] === by * K) return true
  for (const ray of DIAGONAL_RAYS[sq]) for (const from of ray) {
    const piece = board[from] * by
    if (piece === B || piece === Q) return true
    if (piece) break
  }
  for (const ray of STRAIGHT_RAYS[sq]) for (const from of ray) {
    const piece = board[from] * by
    if (piece === R || piece === Q) return true
    if (piece) break
  }
  return false
}

const kingOf = (pos, side) => pos.kings[side === WHITE ? 0 : 1]
export const inCheck = (pos, side = pos.turn) => attacked(pos.board, kingOf(pos, side), -side)

// Nước giả hợp lệ: chưa kiểm tra vua có bị bỏ mặc trong thế chiếu hay không.
export function pseudoMoves(pos, capturesOnly = false) {
  const { board, turn } = pos
  const moves = []
  const pawn = (from, to) => {
    const row = to >> 3
    if (row === 0 || row === 7) for (const promo of [Q, R, B, N]) moves.push({ from, to, promo })
    else moves.push({ from, to, promo: 0 })
  }
  for (let from = 0; from < 64; from++) {
    const type = board[from] * turn
    if (type <= 0) continue
    if (type === P) {
      const one = from - 8 * turn, file = from & 7
      if (!board[one]) {
        const row = one >> 3
        if (!capturesOnly || row === 0 || row === 7) pawn(from, one)
        const two = one - 8 * turn
        if (!capturesOnly && (from >> 3) === (turn === WHITE ? 6 : 1) && !board[two]) pawn(from, two)
      }
      if (file > 0 && (board[one - 1] * turn < 0 || one - 1 === pos.ep)) pawn(from, one - 1)
      if (file < 7 && (board[one + 1] * turn < 0 || one + 1 === pos.ep)) pawn(from, one + 1)
      continue
    }
    if (type === N || type === K) {
      for (const to of (type === N ? KNIGHT : KING)[from]) {
        const hit = board[to] * turn
        if (hit < 0 || !hit && !capturesOnly) moves.push({ from, to, promo: 0 })
      }
      if (type === K && !capturesOnly && pos.home) moves.push(...castles960(pos, from))
      else if (type === K && !capturesOnly) {
        const [short, long] = turn === WHITE ? [1, 2] : [4, 8]
        if (pos.castle & (short | long) && !attacked(board, from, -turn)) {
          if (pos.castle & short && !board[from + 1] && !board[from + 2] &&
            !attacked(board, from + 1, -turn)) moves.push({ from, to: from + 2, promo: 0 })
          if (pos.castle & long && !board[from - 1] && !board[from - 2] && !board[from - 3] &&
            !attacked(board, from - 1, -turn)) moves.push({ from, to: from - 2, promo: 0 })
        }
      }
      continue
    }
    for (const ray of (type === B ? DIAGONAL_RAYS : type === R ? STRAIGHT_RAYS : ALL_RAYS)[from]) {
      for (const to of ray) {
        const hit = board[to] * turn
        if (hit > 0) break
        if (hit < 0 || !capturesOnly) moves.push({ from, to, promo: 0 })
        if (hit) break
      }
    }
  }
  return moves
}

// Cờ vua 960: hàng quân chính xếp ngẫu nhiên, vua ở giữa hai xe, hai tượng khác màu ô.
// `pos.home` giữ cột [vua, xe cánh g, xe cánh c]. Nhập thành ghi là vua đi vào ô của xe mình.
export const validBack = back => typeof back === 'string' && [...back].sort().join('') === 'bbknnqrr' &&
  /r.*k.*r/.test(back) && (back.indexOf('b') + back.lastIndexOf('b')) % 2 === 1
export function shuffleBack(random = Math.random) {
  const row = Array(8).fill('')
  const put = (ch, free) => { row[free[Math.floor(random() * free.length)]] = ch }
  const empty = () => row.flatMap((ch, i) => ch ? [] : [i])
  put('b', [0, 2, 4, 6])
  put('b', [1, 3, 5, 7])
  for (const ch of 'qnn') put(ch, empty())
  empty().forEach((i, n) => { row[i] = 'rkr'[n] })
  return row.join('')
}
const span = (a, b) => Array.from({ length: Math.abs(a - b) + 1 }, (_, i) => Math.min(a, b) + i)
const goals = (pos, { from, to }) => { // Ô đến của vua và xe khi nhập thành kiểu 960.
  const base = from & ~7
  return to > from ? [base + 6, base + 5] : [base + 2, base + 3]
}
function castles960(pos, from) {
  const { board, turn, home } = pos, list = []
  const rights = pos.castle >> (turn === WHITE ? 0 : 2) & 3
  if (!rights || attacked(board, from, -turn)) return list
  for (const [bit, col] of [[1, home[1]], [2, home[2]]]) {
    if (!(rights & bit)) continue
    const move = { from, to: (from & ~7) + col, promo: 0 }, [king, rook] = goals(pos, move)
    const clear = [...span(from, king), ...span(move.to, rook)].every(sq => sq === from || sq === move.to || !board[sq])
    if (clear && span(from, king).every(sq => !attacked(board, sq, -turn))) list.push(move)
  }
  return list
}
function keep960({ home }, sq) {
  const row = sq >> 3, col = sq & 7
  if (row && row !== 7) return ~0
  const bits = (col === home[0] ? 3 : 0) | (col === home[1] ? 1 : 0) | (col === home[2] ? 2 : 0)
  return ~(row ? bits : bits << 2)
}

const isEnPassant = (pos, { from, to }) => to === pos.ep && Math.abs(pos.board[from]) === P
const isCastle = (pos, { from, to }) => Math.abs(pos.board[from]) === K &&
  (pos.home ? pos.board[to] * pos.board[from] > 0 : Math.abs(to - from) === 2)
const rookMove = ({ from, to }) => to > from ? [from + 3, from + 1] : [from - 4, from - 1]

export function applyMove(pos, move) {
  const { from, to, promo } = move
  const { turn } = pos
  const board = pos.board.slice()
  const piece = board[from], type = piece * turn
  const castling = isCastle(pos, move)
  const quiet = type !== P && (!board[to] || castling)
  let kings = pos.kings
  if (isEnPassant(pos, move)) board[to + 8 * turn] = 0
  if (type === K) {
    const at = castling && pos.home ? goals(pos, move)[0] : to
    kings = turn === WHITE ? [at, kings[1]] : [kings[0], at]
    if (castling && !pos.home) {
      const [a, b] = rookMove(move)
      board[b] = board[a]
      board[a] = 0
    }
  }
  if (castling && pos.home) {
    const [king, rook] = goals(pos, move)
    board[from] = board[to] = 0
    board[king] = piece
    board[rook] = R * turn
  } else {
    board[to] = promo ? promo * turn : piece
    board[from] = 0
  }
  return {
    board, kings, ...(pos.home && { home: pos.home }),
    turn: -turn,
    castle: pos.castle & (pos.home ? keep960(pos, from) & keep960(pos, to) : KEEP[from] & KEEP[to]),
    ep: type === P && Math.abs(to - from) === 16 ? (from + to) / 2 : -1,
    half: quiet ? pos.half + 1 : 0
  }
}

export const legalMoves = pos =>
  pseudoMoves(pos).filter(move => !inCheck(applyMove(pos, move), pos.turn))

// Khóa so sánh thế cờ lặp. Ô bắt tốt qua đường chỉ tính khi thật sự bắt được.
export function positionKey(pos) {
  const ep = pos.ep >= 0 && legalMoves(pos).some(move => isEnPassant(pos, move)) ? pos.ep : -1
  return [pos.board.join(''), pos.turn, pos.castle, ep].join('|')
}

export function insufficient(board) {
  const minors = []
  for (let sq = 0; sq < 64; sq++) {
    const type = Math.abs(board[sq])
    if (!type || type === K) continue
    if (type !== B && type !== N) return false
    minors.push({ type, shade: ((sq >> 3) + sq) & 1 })
  }
  return minors.length < 2 ||
    minors.every(m => m.type === B && m.shade === minors[0].shade)
}

const FIGURES = { [N]: '♞', [B]: '♝', [R]: '♜', [Q]: '♛', [K]: '♚' }
function notation(pos, move, next) {
  const type = Math.abs(pos.board[move.from])
  const takes = pos.board[move.to] * pos.turn < 0 || isEnPassant(pos, move) ? '×' : ''
  let text
  if (isCastle(pos, move)) text = move.to > move.from ? 'O-O' : 'O-O-O'
  else if (type === P) text = (takes ? squareName(move.from)[0] + takes : '') + squareName(move.to)
  else {
    const rivals = legalMoves(pos).filter(m => m.to === move.to && m.from !== move.from &&
      pos.board[m.from] === pos.board[move.from])
    const [file, rank] = squareName(move.from)
    const which = !rivals.length ? '' :
      rivals.every(m => (m.from & 7) !== (move.from & 7)) ? file :
      rivals.every(m => m.from >> 3 !== move.from >> 3) ? rank : file + rank
    text = FIGURES[type] + which + takes + squareName(move.to)
  }
  if (move.promo) text += '=' + FIGURES[move.promo]
  if (inCheck(next)) text += legalMoves(next).length ? '+' : '#'
  return text
}

// Ván cờ gồm mọi thế cờ đã qua. `ids` gắn mã cố định cho từng quân để bàn cờ vẽ chuyển động.
// `back` là thứ tự hàng quân chính của Cờ 960, ví dụ 'bnrqkrnb'.
export function createGame(fen = START, back) {
  const pos = parseFen(back ? `${back}/pppppppp/8/8/8/8/PPPPPPPP/${back.toUpperCase()} w KQkq - 0 1` : fen)
  if (back) pos.home = [back.indexOf('k'), back.lastIndexOf('r'), back.indexOf('r')]
  return { positions: [{ ...pos, ids: [...pos.board].map((piece, sq) => piece ? sq : -1) }], moves: [], resigned: 0 }
}
export const current = game => game.positions[game.positions.length - 1]

export function play(game, { from, to, promo = 0 }) {
  const pos = current(game)
  if (result(game)) return game
  const move = legalMoves(pos).find(m => m.from === from && m.to === to && m.promo === (promo || 0))
  if (!move) return game
  const ids = pos.ids.slice()
  const enPassant = isEnPassant(pos, move)
  const taken = enPassant ? to + 8 * pos.turn : to
  const castling = isCastle(pos, move)
  const captured = castling ? 0 : pos.board[taken]
  if (castling && pos.home) {
    const [king, rook] = goals(pos, move), pair = [ids[from], ids[to]]
    ids[from] = ids[to] = -1
    ids[king] = pair[0]
    ids[rook] = pair[1]
  } else {
    ids[taken] = -1
    ids[to] = ids[from]
    ids[from] = -1
  }
  if (castling && !pos.home) {
    const [a, b] = rookMove(move)
    ids[b] = ids[a]
    ids[a] = -1
  }
  const next = applyMove(pos, move)
  return {
    ...game,
    positions: [...game.positions, { ...next, ids }],
    moves: [...game.moves, { ...move, captured, san: notation(pos, move, next) }]
  }
}

export function undo(game, count = 1) {
  const left = Math.max(0, game.moves.length - count)
  return { positions: game.positions.slice(0, left + 1), moves: game.moves.slice(0, left), resigned: 0 }
}

// null khi ván còn tiếp diễn, winner = 0 khi hòa.
export function result(game) {
  if (game.resigned) return { winner: -game.resigned, reason: 'resign' }
  const pos = current(game)
  if (!legalMoves(pos).length) {
    return inCheck(pos) ? { winner: -pos.turn, reason: 'mate' } : { winner: 0, reason: 'stalemate' }
  }
  if (insufficient(pos.board)) return { winner: 0, reason: 'material' }
  if (pos.half >= 100) return { winner: 0, reason: 'fifty' }
  if (pos.half >= 8) {
    const key = positionKey(pos)
    if (game.positions.slice(-pos.half - 1).filter(p => positionKey(p) === key).length >= 3) {
      return { winner: 0, reason: 'repeat' }
    }
  }
  return null
}
