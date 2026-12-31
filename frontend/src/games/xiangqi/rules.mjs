// Luật Cờ tướng. Bàn là mảng 90 điểm, hàng 0 ở phía Đen. Quân Đỏ là số dương, quân Đen là số âm.
export const RED = 1, BLACK = -1
export const K = 1, A = 2, E = 3, R = 4, C = 5, N = 6, P = 7
export const COLS = 9, ROWS = 10
export const LETTERS = ['', 'Tg', 'S', 'T', 'X', 'P', 'M', 'B']
export const NAMES = ['', 'Tướng', 'Sĩ', 'Tượng', 'Xe', 'Pháo', 'Mã', 'Tốt']
export const HANDICAPS = { none: 'Không chấp', horse: '1 mã', horses: '2 mã', rook: '1 xe' }
export const DARK = 8 // Quân úp mà người xem chưa biết mặt.
export const QUIET_LIMIT = 120 // Mỗi bên 60 nước.

const BACK = [R, N, E, A, K, A, E, N, R]
const LINES = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const DIAGONALS = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
// Mỗi nước mã: [hàng, cột, hàng của chân, cột của chân].
const JUMPS = [[-2, -1, -1, 0], [-2, 1, -1, 0], [2, -1, 1, 0], [2, 1, 1, 0], [-1, -2, 0, -1], [1, -2, 0, -1], [-1, 2, 0, 1], [1, 2, 0, 1]]
const inside = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS
const palace = (r, c, side) => c >= 3 && c <= 5 && (side === RED ? r >= 7 && r < ROWS : r >= 0 && r <= 2)
const home = (r, side) => side === RED ? r >= 5 : r <= 4
export const crossed = (sq, side) => !home(Math.floor(sq / 9), side)

export function setup(handicap = 'none', giver = RED) {
  const board = Array(90).fill(0)
  BACK.forEach((piece, c) => { board[c] = -piece; board[81 + c] = piece })
  for (const c of [1, 7]) { board[18 + c] = -C; board[63 + c] = C }
  for (const c of [0, 2, 4, 6, 8]) { board[27 + c] = -P; board[54 + c] = P }
  // Bỏ quân bên trái của người chấp; chấp hai mã thì bỏ cả hai.
  const base = giver === RED ? 81 : 0, left = giver === RED ? 0 : 8
  const off = { horse: [Math.abs(left - 1)], horses: [1, 7], rook: [left] }[handicap] || []
  for (const c of off) board[base + c] = 0
  return board
}

// Cờ úp: trộn 15 quân mỗi bên (trừ tướng). Mảng ghi mặt thật của quân đứng ở từng chỗ xuất phát.
export function shuffleDeal(random = Math.random) {
  const deal = setup()
  for (const side of [RED, BLACK]) {
    const spots = deal.flatMap((piece, sq) => piece * side > K ? [sq] : [])
    for (let i = spots.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[deal[spots[i]], deal[spots[j]]] = [deal[spots[j]], deal[spots[i]]]
    }
  }
  return deal
}
export const validDeal = deal => {
  const list = side => home => home.filter(piece => piece * side > 0).sort((a, b) => a - b).join()
  const start = setup()
  return Array.isArray(deal) && deal.length === 90 && start.every((piece, sq) => Math.sign(piece) === Math.sign(deal[sq]) && (Math.abs(piece) === K) === (Math.abs(deal[sq]) === K)) &&
    [RED, BLACK].every(side => list(side)(deal) === list(side)(start))
}

// Các nước đi theo cách di chuyển của quân, chưa xét tướng có bị chiếu hay không.
export function pseudoMoves({ board, turn, dark }, captures = false) {
  const moves = []
  for (let from = 0; from < 90; from++) if (board[from] * turn > 0) reach(board, from, captures, to => moves.push({ from, to }), dark)
  return moves
}

// Cờ úp: quân úp đi theo chỗ đang đứng; sĩ và tượng đã lật thì ra khỏi cung và qua sông được.
function reach(board, from, captures, add, dark) {
  const free = dark && !dark[from]
  const piece = board[from], turn = Math.sign(piece), type = piece * turn, r = Math.floor(from / 9), c = from % 9
  const step = (y, x) => {
    const to = y * 9 + x, there = board[to] * turn
    if (there < 0 || (!there && !captures)) add(to)
  }
  if (type === K) {
    for (const [y, x] of LINES) if (palace(r + y, c + x, turn)) step(r + y, c + x)
  } else if (type === A) {
    for (const [y, x] of DIAGONALS) if (free ? inside(r + y, c + x) : palace(r + y, c + x, turn)) step(r + y, c + x)
  } else if (type === E) {
    for (const [y, x] of DIAGONALS) {
      const to = [r + 2 * y, c + 2 * x]
      if (inside(...to) && (free || home(to[0], turn)) && !board[(r + y) * 9 + c + x]) step(...to)
    }
  } else if (type === N) {
    for (const [y, x, ly, lx] of JUMPS) if (inside(r + y, c + x) && !board[(r + ly) * 9 + c + lx]) step(r + y, c + x)
  } else if (type === P) {
    if (inside(r - turn, c)) step(r - turn, c)
    if (!home(r, turn)) for (const x of [c - 1, c + 1]) if (inside(r, x)) step(r, x)
  } else for (const [y, x] of LINES) {
    let jumped = false
    for (let i = r + y, j = c + x; inside(i, j); i += y, j += x) {
      const there = board[i * 9 + j]
      if (!jumped) {
        if (!there) { if (!captures) add(i * 9 + j); continue }
        if (type === R) { if (there * turn < 0) add(i * 9 + j); break }
        jumped = true // Pháo cần đúng một quân làm ngòi để ăn.
      } else if (there) {
        if (there * turn < 0) add(i * 9 + j)
        break
      }
    }
  }
}

// Tướng của `side` có đang bị chiếu không. Hai tướng nhìn thẳng mặt nhau cũng tính là bị chiếu.
export function inCheck(board, side, king = board.indexOf(side * K), free = false) {
  if (king < 0) return true
  const r = Math.floor(king / 9), c = king % 9
  for (const [y, x] of LINES) {
    let count = 0
    for (let i = r + y, j = c + x, gap = 1; inside(i, j); i += y, j += x, gap++) {
      const piece = -board[i * 9 + j] * side
      if (!piece) continue
      count++
      if (count === 1) {
        if (piece === R || (piece === K && !x)) return true
        if (piece === P && gap === 1 && (x || y === -side)) return true
      } else {
        if (piece === C) return true
        break
      }
    }
  }
  for (const [y, x] of JUMPS) {
    // Chân mã nằm cạnh con mã, tức ô chéo sát tướng.
    if (inside(r + y, c + x) && board[(r + y) * 9 + c + x] === -side * N && !board[(r + Math.sign(y)) * 9 + c + Math.sign(x)]) return true
  }
  if (free) for (const [y, x] of DIAGONALS) {
    if (inside(r + y, c + x) && board[(r + y) * 9 + c + x] === -side * A) return true
    if (inside(r + 2 * y, c + 2 * x) && board[(r + 2 * y) * 9 + c + 2 * x] === -side * E && !board[(r + y) * 9 + c + x]) return true
  }
  return false
}

export function applyMove({ board, turn, quiet, dark }, { from, to }) {
  const next = board.slice()
  next[to] = dark?.[from] || next[from]
  next[from] = 0
  const pos = { board: next, turn: -turn, quiet: board[to] || dark?.[from] ? 0 : quiet + 1 }
  if (dark) {
    pos.dark = dark.slice()
    pos.dark[from] = pos.dark[to] = 0
  }
  return pos
}
export const checked = pos => inCheck(pos.board, pos.turn, undefined, !!pos.dark)
const safe = (pos, move) => !inCheck(applyMove(pos, move).board, pos.turn, undefined, !!pos.dark)
export const legalMoves = pos => pseudoMoves(pos).filter(move => safe(pos, move))

// Ký hiệu kiểu Việt Nam: quân, cột tính từ bên phải người đi, rồi "." tiến, "/" thoái, "-" bình.
export function notation({ board, turn }, { from, to }) {
  const piece = board[from], type = Math.abs(piece)
  const file = sq => turn === RED ? 9 - sq % 9 : sq % 9 + 1
  const ahead = (Math.floor(from / 9) - Math.floor(to / 9)) * turn
  let where = String(file(from))
  if (![K, A, E].includes(type)) {
    const same = []
    for (let r = 0; r < ROWS; r++) if (board[r * 9 + from % 9] === piece) same.push(r * 9 + from % 9)
    if (turn === BLACK) same.reverse() // Quân đứng trước xếp đầu.
    const at = same.indexOf(from)
    if (same.length > 1) where = at === 0 ? 't' : at === same.length - 1 ? 's' : same.length === 3 ? 'g' : String(at + 1)
  }
  const straight = [K, R, C, P].includes(type)
  return LETTERS[type] + where + (!ahead ? '-' : ahead > 0 ? '.' : '/') + (ahead && straight ? Math.abs(ahead) : file(to))
}

// Có `deal` là ván cờ úp, khi đó không chấp quân.
export function createGame({ handicap = 'none', giver = RED, deal = null } = {}) {
  if (deal) return { handicap: 'none', giver, deal, positions: [{ board: setup(), turn: RED, quiet: 0, dark: deal.map(piece => Math.abs(piece) === K ? 0 : piece) }], moves: [], resigned: 0, agreed: false }
  const first = handicap === 'none' ? RED : -giver
  return { handicap, giver, positions: [{ board: setup(handicap, giver), turn: first, quiet: 0 }], moves: [], resigned: 0, agreed: false }
}
export const current = game => game.positions[game.positions.length - 1]

// Trả về chính `game` khi nước đi không hợp lệ hoặc ván đã xong.
export function play(game, move) {
  const pos = current(game), { from, to } = move || {}
  if (![from, to].every(sq => Number.isInteger(sq) && sq >= 0 && sq < 90) || !(pos.board[from] * pos.turn > 0) || result(game)) return game
  let found = false
  reach(pos.board, from, false, sq => { found ||= sq === to }, pos.dark)
  if (!found || !safe(pos, { from, to })) return game
  const next = applyMove(pos, { from, to })
  return { ...game, positions: [...game.positions, next],
    moves: [...game.moves, { from, to, captured: pos.dark?.[to] || pos.board[to], ...(pos.dark && { hidden: !!pos.dark[to], shown: pos.dark[from] }),
      check: checked(next), text: notation(pos, { from, to }) }] }
}
export function undo(game, count = 1) {
  const keep = Math.max(0, game.moves.length - count)
  return { ...game, positions: game.positions.slice(0, keep + 1), moves: game.moves.slice(0, keep), resigned: 0, agreed: false }
}
// Dựng lại ván từ danh sách [from, to]. Trả về null khi có nước sai.
export function replay(moves, options) {
  if (!Array.isArray(moves)) return null
  let game = createGame(options)
  for (const move of moves) {
    const next = Array.isArray(move) ? play(game, { from: move[0], to: move[1] }) : game
    if (next === game) return null
    game = next
  }
  return game
}

const canAttack = piece => [R, C, N, P].includes(Math.abs(piece))
// Bên không còn xe, pháo, mã, tốt thì không thể thắng.
export const canWin = (board, side, free = false) => board.some(piece => piece * side > 0 && (free ? Math.abs(piece) !== K : canAttack(piece)))

// Quân ở `sq` có đang bị bên `by` dọa ăn thật không. Tướng và tốt được phép đuổi nên không tính.
const WORTH = [0, 0, 2, 2, 9, 4.5, 4, 1]
function threatened({ board, dark }, sq, by) {
  const pos = { board, dark, turn: by, quiet: 0 }, target = Math.abs(board[sq])
  if (target === K || (target === P && !crossed(sq, -by))) return false
  return pseudoMoves(pos, true).some(move => {
    const hunter = Math.abs(board[move.from])
    if (move.to !== sq || hunter === K || hunter === P || !safe(pos, move)) return false
    if (hunter === target) {
      // Hai quân cùng loại ăn được lẫn nhau là mời đổi quân, không phải đuổi.
      const back = { board, dark, turn: -by, quiet: 0 }
      if (pseudoMoves(back, true).some(m => m.from === sq && m.to === move.from && safe(back, m))) return false
    }
    if (WORTH[target] > WORTH[hunter] + 1) return true
    const after = applyMove(pos, move)
    return !pseudoMoves(after, true).some(m => m.to === sq && safe(after, m)) // Quân có người giữ thì không tính.
  })
}

// Nước đi của `side` có mới tạo ra đe dọa ăn một quân không được giữ / giá trị cao hơn hay không.
function newlyChases(before, after, side) {
  for (let sq = 0; sq < 90; sq++) {
    if (after.board[sq] * side < 0 && threatened(after, sq, side) && !threatened(before, sq, side)) return true
  }
  return false
}

// Bên `side` có phạm luật trường tróc (đuổi mãi 1 quân, đổi mục tiêu luân phiên, hoặc nhất chiếu nhất tróc) hay không.
function chases(game, start, side) {
  const { moves, positions } = game
  let hasChase = false
  for (let i = start; i < moves.length; i++) {
    if (positions[i].turn !== side) continue
    if (moves[i].check) continue
    if (!newlyChases(positions[i], positions[i + 1], side)) return false
    hasChase = true
  }
  return hasChase
}

const seenAt = game => {
  // Sau một lần ăn quân thì thế cũ không thể trở lại, nên chỉ xét từ lần ăn gần nhất.
  const now = current(game), last = game.positions.length - 1, list = []
  for (let i = Math.max(0, last - now.quiet); i <= last; i++) {
    const pos = game.positions[i]
    if (pos.turn === now.turn && pos.board.every((piece, sq) => piece === now.board[sq])) list.push(i)
  }
  return list
}
// Xử thế cờ lặp: chỉ một bên chiếu mãi hoặc đuổi mãi thì bên đó thua, còn lại là hòa.
function judge(game, start) {
  const guilty = test => [RED, BLACK].filter(test)
  const checks = guilty(side => game.moves.every((m, i) => i < start || game.positions[i].turn !== side || m.check))
  if (checks.length) return checks.length === 2 ? { winner: 0, reason: 'repeat' } : { winner: -checks[0], reason: 'checks' }
  const hunts = guilty(side => chases(game, start, side))
  return hunts.length === 1 ? { winner: -hunts[0], reason: 'chase' } : { winner: 0, reason: 'repeat' }
}

const results = new WeakMap()
// null khi ván chưa xong, ngược lại { winner: 1 | -1 | 0, reason }.
export function result(game) {
  if (!results.has(game)) results.set(game, decide(game))
  return results.get(game)
}
function decide(game) {
  if (game.resigned) return { winner: -game.resigned, reason: 'resign' }
  if (game.agreed) return { winner: 0, reason: 'agreed' }
  const pos = current(game), { board, turn } = pos
  // Hết nước đi là thua, kể cả khi không bị chiếu.
  if (!pseudoMoves(pos).some(move => safe(pos, move))) return { winner: -turn, reason: checked(pos) ? 'mate' : 'stalemate' }
  if (!canWin(board, RED, !!pos.dark) && !canWin(board, BLACK, !!pos.dark)) return { winner: 0, reason: 'material' }
  if (pos.quiet >= 8) {
    const seen = seenAt(game)
    if (seen.length >= 3) return judge(game, seen[0])
  }
  if (pos.quiet >= QUIET_LIMIT) {
    // Luật thi đấu quốc gia: không tính các nước chiếu tướng vào bộ đếm 60 hiệp không ăn quân.
    const recent = game.moves.slice(-pos.quiet)
    if (recent.filter(m => !m.check).length >= QUIET_LIMIT) return { winner: 0, reason: 'quiet' }
  }
  return null
}
// Thế cờ đã gặp lần thứ hai: cho biết nếu lặp thêm lần nữa thì ván xử thế nào.
export function repeatWarning(game) {
  if (current(game).quiet < 4 || result(game)) return null
  const seen = seenAt(game)
  return seen.length === 2 ? judge(game, seen[0]) : null
}
