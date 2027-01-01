// Chấm từng nước của ván Cờ tướng đã xong. Cách quy điểm và xếp loại dùng chung với Cờ vua.
import { RED, current, legalMoves } from './rules.mjs'
import { MATE, study } from './ai.mjs'
import { MARKS, chance, judge } from '../chess/review.mjs'

export { MARKS, chance, judge }
const same = (a, b) => a && b && a.from === b.from && a.to === b.to

// Chạy trong worker cho ván tính đến thế cần chấm. `second` là điểm của lựa chọn kế tiếp khi người chơi đi đúng nước tốt nhất.
export function inspect({ game, played, time = 250 }) {
  const best = study(game, { level: 'hard', time })
  if (!best) return { score: 0, move: null }
  const alone = legalMoves(current(game)).length === 1
  const second = !alone && same(best.move, played) ? study(game, { level: 'hard', time: time / 2, skip: best.move }).score : null
  return { ...best, second, alone }
}

// Điểm của thế cuối khi ván đã ngã ngũ trên bàn, nhìn từ bên sắp đi.
export const finalScore = (end, turn) => end.winner * turn * MATE

export function verdict(score, side) {
  const lead = score * side, who = lead > 0 ? 'Đỏ' : 'Đen'
  if (Math.abs(score) > MATE / 2) {
    const count = Math.ceil((MATE - Math.abs(score)) / 2)
    return who + (count ? ` chiếu hết sau ${count} nước` : ' đã thắng')
  }
  if (Math.abs(lead) < 50) return 'Cân bằng'
  const gap = Math.abs(lead)
  return who + ' hơn ' + (gap >= 850 ? 'từ một xe trở lên' : gap >= 380 ? 'khoảng một quân lớn' : gap >= 110 ? 'khoảng một sĩ, tượng' : 'khoảng một tốt')
}
export const sideOf = ply => ply % 2 ? -RED : RED
