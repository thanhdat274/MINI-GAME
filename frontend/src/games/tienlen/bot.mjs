// Máy chơi Tiến lên. Chỉ dùng phần nhìn thấy (viewOf), không xem bài người khác.
import { PIG, beats, combosOf, isBomb, priceOf, rankOf } from './rules.mjs'

// Số lượt cần để đánh hết tay bài, có tính lá nhỏ khó ra hơn lá lớn.
function costOf(hand) {
  const start = Array(13).fill(0), memo = new Map()
  for (const card of hand) start[rankOf(card)]++
  const weigh = top => 1 - .045 * top
  function solve(n) {
    const low = n.findIndex(Boolean)
    if (low < 0) return 0
    const key = n.join('')
    if (memo.has(key)) return memo.get(key)
    let best = Infinity
    const use = (from, to, each, price) => {
      const next = [...n]
      for (let r = from; r <= to; r++) next[r] -= each
      best = Math.min(best, price + solve(next))
    }
    if (low === PIG) use(low, low, n[low], n[low] === 4 ? .2 : .25 * n[low])
    else {
      for (let each = 1; each <= n[low]; each++) use(low, low, each, each === 4 ? .15 : weigh(low))
      for (let end = low + 1; end < PIG && n[end]; end++) if (end - low >= 2) use(low, end, 1, weigh(end))
      for (let end = low + 1; end < PIG && n[end] > 1; end++) if (end - low >= 2) use(low, end, 2, .15)
    }
    memo.set(key, best)
    return best
  }
  return solve(start)
}
const without = (hand, combo) => hand.filter(card => !combo.cards.includes(card))

// Trả về các lá sẽ đánh, hoặc null khi bỏ lượt. level: 0 dễ, 1 vừa, 2 khó.
export function botMove(view, level = 1, random = Math.random) {
  const { hand, moves, top, seat, left, seen } = view
  if (!moves.length) return null
  const finish = moves.find(m => m.cards.length === hand.length)
  if (finish) return finish.cards
  if (level === 0) {
    // Mức dễ: đánh bộ nhỏ nhất, hay xé bài và hay quên.
    if (top && random() < .22) return null
    const calm = moves.filter(m => !isBomb(m) || (top && rankOf(top.combo.top) === PIG))
    const list = [...(calm.length ? calm : moves)].sort((a, b) => a.top - b.top || b.cards.length - a.cards.length)
    return list[Math.floor(random() * Math.min(3, list.length))].cards
  }
  const others = left.filter((n, i) => i !== seat && n)
  const danger = Math.min(...others), now = costOf(hand)
  const hidden = level === 2 ? Array.from({ length: 52 }, (_, i) => i).filter(c => !hand.includes(c) && !seen.includes(c)) : null
  const threats = hidden && combosOf(hidden).filter(m => !isBomb(m) && m.cards.length <= Math.max(...others))
  const rate = move => {
    const rest = without(hand, move), after = costOf(rest)
    let score = after
    const pigs = move.cards.filter(c => rankOf(c) === PIG).length, bomb = isBomb(move)
    if (bomb && top) score -= priceOf(top.combo) * .7
    else if (bomb) score += .5
    if (!bomb && pigs) score += danger <= 3 || hand.length <= 5 ? .1 : .45 * pigs
    // Có người sắp hết bài: đừng mở bộ mà họ có thể về, hoặc phải chặn bằng lá lớn.
    if (!bomb && move.cards.length <= danger && danger <= 2) score += (52 - move.top) / 52 * 1.4
    if (threats) {
      const sure = !threats.some(m => beats(m, move))
      if (sure) score -= .35
      if (sure && rest.length && combosOf(rest).some(m => m.cards.length === rest.length)) score -= 3
    }
    return score + move.top * .004
  }
  let best = null, value = Infinity
  for (const move of moves) {
    const score = rate(move)
    if (score < value) { value = score; best = move }
  }
  if (!top) return best.cards
  // Bỏ lượt là mất quyền ra bài, nhưng không đáng để xé tan tay bài.
  return value <= now + (danger <= 3 ? .9 : .28) ? best.cards : null
}
