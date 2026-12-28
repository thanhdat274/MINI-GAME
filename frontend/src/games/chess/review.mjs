// Chấm từng nước của ván đã xong: so điểm trước và sau nước đi, quy ra cơ hội thắng.
import { legalMoves } from './rules.mjs'
import { MATE, study } from './ai.mjs'

export const MARKS = {
  great: { icon: '!', name: 'Nước hay', text: 'Nước duy nhất giữ được thế cờ.' },
  best: { icon: '★', name: 'Tốt nhất', text: 'Đúng nước máy chọn.' },
  good: { icon: '', name: 'Ổn', text: '' },
  soft: { icon: '?!', name: 'Chưa chính xác', text: 'Có nước tốt hơn một chút.' },
  wrong: { icon: '?', name: 'Nước sai', text: 'Để mất một phần lợi thế.' },
  blunder: { icon: '??', name: 'Sai lầm lớn', text: 'Thế cờ xấu đi hẳn.' }
}
const same = (a, b) => a && b && a.from === b.from && a.to === b.to && (a.promo || 0) === (b.promo || 0)
// Cơ hội thắng từ 0 đến 100 cho bên có điểm `score`.
export const chance = score => 100 / (1 + Math.exp(-0.00368 * Math.max(-2000, Math.min(2000, score))))

// Chạy trong worker cho từng thế cờ. `second` là điểm của lựa chọn kế tiếp khi người chơi đi đúng nước tốt nhất.
export function inspect({ pos, played, time = 250 }) {
  const best = study(pos, { level: 'hard', time })
  if (!best) return { score: 0, move: null }
  const alone = legalMoves(pos).length === 1
  const second = !alone && same(best.move, played) ? study(pos, { level: 'hard', time: time / 2, skip: best.move }).score : null
  return { ...best, second, alone }
}

// Điểm của thế cờ cuối khi ván đã ngã ngũ trên bàn, nhìn từ bên sắp đi.
export const finalScore = end => end.reason === 'mate' ? -MATE : 0

// `now` và `next` là kết quả của thế cờ trước và sau nước `move`. `before` là nước ngay trước đó.
export function judge(move, now, next, before) {
  const loss = chance(now.score) - chance(-next.score)
  if (same(now.move, move) || now.alone) {
    const retake = before?.captured && before.to === move.to
    return now.second !== null && now.second !== undefined && !retake && chance(now.score) - chance(now.second) >= 12 ? 'great' : 'best'
  }
  return loss >= 22 ? 'blunder' : loss >= 13 ? 'wrong' : loss >= 7 ? 'soft' : 'good'
}

export function verdict(score, side) {
  const lead = score * side // Từ phía Trắng.
  if (Math.abs(score) > MATE / 2) {
    const count = Math.ceil((MATE - Math.abs(score)) / 2)
    return `${lead > 0 ? 'Trắng' : 'Đen'} ${count ? `chiếu hết sau ${count} nước` : 'đã chiếu hết'}`
  }
  if (Math.abs(lead) < 40) return 'Cân bằng'
  return `${lead > 0 ? 'Trắng' : 'Đen'} hơn ${(Math.abs(lead) / 100).toFixed(1).replace('.', ',')} điểm`
}
