// Cờ thế: bên đi trước phải chiếu hết trong số nước cho trước, bên kia chống đỡ tốt nhất.
import { applyMove, createGame, inCheck, legalMoves, pseudoMoves } from './rules.mjs'

export const sameMove = (a, b) => a.from === b.from && a.to === b.to && (a.promo || 0) === (b.promo || 0)
export const createPuzzle = ({ fen }) => createGame(fen + ' - - 0 1')

// Nước chiếu xét trước để tìm ra lời giải nhanh hơn.
const ranked = pos => pseudoMoves(pos).map(move => ({ move, next: applyMove(pos, move) }))
  .filter(({ next }) => !inCheck(next, pos.turn)).map(item => ({ ...item, check: inCheck(item.next) })).sort((a, b) => b.check - a.check)

// Nước giúp bên bị dồn không thua trong `left` lượt tới. null là đã bị chiếu hết hoặc không thoát được.
function escape(pos, left, check, first) {
  const moves = pseudoMoves(pos)
  if (first) moves.sort((a, b) => sameMove(b, first) - sameMove(a, first))
  let any = false
  for (const move of moves) {
    const next = applyMove(pos, move)
    if (inCheck(next, pos.turn)) continue
    any = true
    if (!left || !wins(next, left)) return move
  }
  return any || check ? null : { from: -1, to: -1 } // Hết nước mà không bị chiếu là hòa.
}

// Bên đang được đi có chắc chiếu hết trong tối đa `left` nước không.
export function wins(pos, left) {
  const moves = ranked(pos)
  let killer = null
  for (const deep of left > 1 ? [1, left] : [1]) for (const { next, check } of moves) {
    if (deep === 1 && !check) break
    const out = escape(next, deep - 1, check, killer)
    if (!out) return true
    killer = out
  }
  return false
}

// Nước đối thủ dùng để thoát sau khi đi `move`, null nếu `move` vẫn giữ được chiếu hết.
export function refute(pos, move, left) {
  const next = applyMove(pos, move)
  return escape(next, left - 1, inCheck(next))
}
export const solutions = (pos, left) => legalMoves(pos).filter(move => !refute(pos, move, left))

// Nước chống đỡ kéo dài nhất, rồi để lại ít lời giải nhất.
export function defend(pos, left) {
  let best = null
  for (const move of legalMoves(pos)) {
    const next = applyMove(pos, move)
    let length = 1
    while (length < left && !wins(next, length)) length++
    const rank = length * 1000 - solutions(next, length).length * 10 + (pos.board[move.to] ? 5 : 0)
    if (!best || rank > best.rank) best = { move, rank }
  }
  return best && { from: best.move.from, to: best.move.to, promo: best.move.promo }
}
