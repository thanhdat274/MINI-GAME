// Cờ thế: Đỏ đi trước và phải thắng trong số nước cho trước, Đen chống đỡ tốt nhất.
import { K, A, E, R, C, N, P, RED, inCheck, legalMoves, pseudoMoves } from './rules.mjs'

const PIECES = { k: K, a: A, b: E, r: R, c: C, n: N, p: P }
// Đọc bàn cờ dạng FEN: chữ hoa là quân Đỏ, hàng đầu ở phía Đen.
export function readBoard(fen) {
  return fen.split('/').flatMap(row => [...row].flatMap(ch => +ch ? Array(+ch).fill(0) : [PIECES[ch.toLowerCase()] * (ch < 'a' ? 1 : -1)]))
}
export function writeBoard(board) {
  return Array.from({ length: 10 }, (_, r) => board.slice(r * 9, r * 9 + 9)
    .map(piece => piece ? (piece > 0 ? ' KABRCNP' : ' kabrcnp')[Math.abs(piece)] : '1').join('').replace(/1+/g, run => run.length)).join('/')
}
export const samePlace = (a, b) => a.from === b.from && a.to === b.to
export const createPuzzle = ({ fen }) => ({ handicap: 'none', giver: RED, positions: [{ board: readBoard(fen), turn: RED, quiet: 0 }], moves: [], resigned: 0, agreed: false })

// Thử `move` ngay trên bàn rồi trả lại như cũ. Nước tự để tướng bị chiếu thì trả về undefined.
function trying(board, turn, { from, to }, look) {
  const taken = board[to]
  board[to] = board[from]
  board[from] = 0
  const value = inCheck(board, turn) ? undefined : look()
  board[from] = board[to]
  board[to] = taken
  return value
}

// Nước giúp `turn` thoát thua trong `left` lượt tới của đối thủ. null là không thoát được.
function escape(board, turn, left, first) {
  const moves = pseudoMoves({ board, turn })
  if (first) moves.sort((a, b) => samePlace(b, first) - samePlace(a, first))
  for (const move of moves) if (trying(board, turn, move, () => !left || !wins(board, -turn, left))) return move
  return null
}

// `turn` đang được đi có chắc thắng trong tối đa `left` nước không. `checks`: chỉ xét các nước chiếu.
export function wins(board, turn, left, checks = false) {
  const moves = pseudoMoves({ board, turn })
  let killer = null
  for (const deep of left > 1 ? [1, left] : [1]) for (const move of moves) {
    if (trying(board, turn, move, () => {
      if (checks && !inCheck(board, -turn)) return false
      const out = checks && deep > 1 ? flee(board, -turn, deep - 1) : escape(board, -turn, deep - 1, killer)
      if (out) killer = out
      return !out
    })) return true
  }
  return false
}
function flee(board, turn, left) {
  for (const move of pseudoMoves({ board, turn })) if (trying(board, turn, move, () => !wins(board, -turn, left, true))) return move
  return null
}

// Các nước vẫn giữ được thắng trong `left` nước.
export const solutions = (pos, left) => legalMoves(pos).filter(move => !refute(pos, move, left))
// Nước Đen dùng để thoát sau khi Đỏ đi `move`, null nếu `move` đúng.
export function refute({ board, turn }, move, left) {
  board = board.slice()
  return trying(board, turn, move, () => escape(board, -turn, left - 1))
}

// Nước chống đỡ tốt nhất của bên đang bị dồn: kéo dài nhất, rồi để lại ít lời giải nhất.
export function defend(pos, left) {
  let best = null
  for (const move of legalMoves(pos)) {
    const board = pos.board.slice()
    board[move.to] = board[move.from]
    board[move.from] = 0
    const next = { board, turn: -pos.turn, quiet: 0 }
    let length = 1
    while (length < left && !wins(board, -pos.turn, length)) length++
    const rank = length * 1000 - solutions(next, length).length * 10 + (pos.board[move.to] ? 5 : 0)
    if (!best || rank > best.rank) best = { ...move, rank }
  }
  return best && { from: best.from, to: best.to }
}
