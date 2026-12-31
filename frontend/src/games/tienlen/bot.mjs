// Máy chơi Tiến lên. Chỉ dùng phần nhìn thấy (viewOf), không xem bài người khác.
import { PIG, beats, combosOf, foulEnd, isBomb, priceOf, rankOf } from './rules.mjs'

// Số lượt cần để đánh hết tay bài, có tính lá nhỏ khó ra hơn lá lớn.
function costOf(hand, law = 'nam') {
  if (law === 'bac') return suitCost(hand)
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
      if (law === 'sam' && low === 0) for (const first of [-2, -1]) {
        if (!n[PIG] || (first < -1 && !n[PIG - 1])) continue
        for (let end = 0; end < PIG - 1 && n[end]; end++) if (end - first >= 2) {
          const next = n.map((left, r) => left - (r <= end || r === PIG || (first < -1 && r === PIG - 1) ? 1 : 0))
          best = Math.min(best, .2 + weigh(end) + solve(next))
        }
      }
      for (let each = 1; each <= n[low]; each++) use(low, low, each, each === 4 ? .15 : weigh(low))
      for (let end = low + 1; end < PIG && n[end]; end++) if (end - low >= 2) use(low, end, 1, weigh(end))
      if (law === 'nam') for (let end = low + 1; end < PIG && n[end] > 1; end++) if (end - low >= 2) use(low, end, 2, .15)
    }
    memo.set(key, best)
    return best
  }
  return solve(start)
}
// Miền Bắc: chất quyết định bộ, nên chia theo từng lá thay vì theo hạng.
function suitCost(hand) {
  const memo = new Map([[0, 0]]), bit = new Map(hand.map((card, i) => [card, 1 << i]))
  const sets = combosOf(hand, 'bac').map(combo => ({
    mask: combo.cards.reduce((sum, card) => sum | bit.get(card), 0),
    price: combo.kind === 'quad' ? .15 : rankOf(combo.top) === PIG ? .25 * combo.size : 1 - .045 * rankOf(combo.top)
  }))
  function solve(mask) {
    if (memo.has(mask)) return memo.get(mask)
    const low = mask & -mask
    let best = Infinity
    for (const set of sets) if (set.mask & low && (set.mask & mask) === set.mask) best = Math.min(best, set.price + solve(mask ^ set.mask))
    memo.set(mask, best)
    return best
  }
  return solve((1 << hand.length) - 1)
}
const unseen = (hand, seen) => Array.from({ length: 52 }, (_, i) => i).filter(c => !hand.includes(c) && !seen.includes(c))

// Có nên báo sâm không: chia được tay bài mà nhiều nhất một bộ có thể bị chặn, để bộ đó đánh cuối.
export function botCall({ hand }, level = 1) {
  if (!level) return false
  const all = combosOf(unseen(hand, []), 'sam').filter(m => !isBomb(m))
  const search = (rest, weak) => {
    if (!rest.length) return true
    const low = rankOf(rest[0])
    return combosOf(rest, 'sam').some(m => {
      if (!m.cards.some(card => rankOf(card) === low)) return false
      // Ba lá từ 10 và sảnh từ sáu lá hiếm khi bị chặn dù vẫn có bộ lớn hơn.
      const now = weak + (!(m.kind === 'triple' && m.high > 6) && !(m.kind === 'run' && m.size > 5) && all.some(other => beats(other, m)) ? 1 : 0)
      return now < 2 && search(rest.filter(card => !m.cards.includes(card)), now)
    })
  }
  return search(hand, 0)
}
const without = (hand, combo) => hand.filter(card => !combo.cards.includes(card))

// Trả về các lá sẽ đánh, hoặc null khi bỏ lượt. level: 0 dễ, 1 vừa, 2 khó.
export function botMove(view, level = 1, random = Math.random) {
  const { hand, moves, top, seat, left, seen, law = 'nam', sam = null } = view
  if (!moves.length) return null
  const finish = moves.find(m => m.cards.length === hand.length && !foulEnd(m))
  if (finish) return finish.cards
  // Có người báo sâm: chặn được là phải chặn ngay.
  if (sam !== null && sam !== seat) return [...moves].sort((a, b) => a.top - b.top)[0].cards
  if (level === 0) {
    // Mức dễ: đánh bộ nhỏ nhất, hay xé bài và hay quên.
    if (top && random() < .22) return null
    const calm = moves.filter(m => !(foulEnd(m) && m.cards.length === hand.length) && (!isBomb(m) || (top && rankOf(top.combo.top) === PIG)))
    const list = [...(calm.length ? calm : moves)].sort((a, b) => a.top - b.top || b.cards.length - a.cards.length)
    return list[Math.floor(random() * Math.min(3, list.length))].cards
  }
  const others = left.filter((n, i) => i !== seat && n)
  const danger = Math.min(...others), now = costOf(hand, law)
  const hidden = level === 2 || sam === seat ? unseen(hand, seen) : null
  const threats = hidden && combosOf(hidden, law).filter(m => !isBomb(m) && m.cards.length <= Math.max(...others))
  const rate = move => {
    const rest = without(hand, move), after = costOf(rest, law)
    let score = after
    // Miền Bắc và Sâm: đừng để cuối cùng chỉ còn heo.
    if (law !== 'nam' && (rest.length ? rest.every(c => rankOf(c) === PIG) : foulEnd(move))) score += rest.length ? 2 : 6
    const pigs = move.cards.filter(c => rankOf(c) === PIG).length, bomb = isBomb(move)
    if (bomb && top) score -= priceOf(top.combo) * .7
    else if (bomb) score += .5
    if (!bomb && pigs) score += danger <= 3 || hand.length <= 5 ? .1 : .45 * pigs
    // Có người sắp hết bài: đừng mở bộ mà họ có thể về, hoặc phải chặn bằng lá lớn.
    if (!bomb && move.cards.length <= danger && danger <= 2) score += (52 - move.top) / 52 * 1.4
    if (threats) {
      const sure = !threats.some(m => beats(m, move))
      if (sam === seat) score += sure ? 0 : 4
      if (sure) score -= .35
      if (sure && rest.length && combosOf(rest, law).some(m => m.cards.length === rest.length && !foulEnd(m))) score -= 3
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
