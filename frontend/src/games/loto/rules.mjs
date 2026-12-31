// Luật Lô tô. Hàm thuần, máy chủ dùng chung. Mọi mốc thời gian tính theo `now` truyền vào.
export const TOTAL = 90, SEATS = 30, READY = 12000, CHECK = 3500, REST = 12000, LOCK = 3
export const speeds = [['Chậm', 7000], ['Vừa', 5000], ['Nhanh', 3000]]
export const goals = [['Một hàng', 'Kín 1 hàng'], ['Hai hàng', 'Cùng một vé'], ['Kín vé', 'Đủ 3 hàng']]
export const settings = { tickets: 2, goal: 1, speed: 1, auto: false }

const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi
export const clean = d => ({
  tickets: whole(d.tickets, 1, 3) ? d.tickets : settings.tickets,
  goal: whole(d.goal, 1, 3) ? d.goal : settings.goal,
  speed: whole(d.speed, 0, 2) ? d.speed : settings.speed,
  auto: typeof d.auto === 'boolean' ? d.auto : settings.auto
})

function shuffle(list, rnd) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]]
  }
  return list
}
export const drawOrder = (rnd = Math.random) => shuffle(Array.from({ length: TOTAL }, (_, i) => i + 1), rnd)

// Cột 0 giữ 1–9, cột 1 giữ 10–19… cột 8 giữ 80–90.
export const columnOf = n => Math.min(8, Math.floor(n / 10))
const pool = c => Array.from({ length: c === 8 ? 11 : c ? 10 : 9 }, (_, i) => c * 10 + i + (c ? 0 : 1))

// Tờ lô tô 9 hàng × 9 cột: mỗi hàng năm số, mỗi cột năm số, không số nào lặp. Ba hàng là một vé.
export function makeCard(tickets, rnd = Math.random) {
  const need = Array(9).fill(5), rows = []
  for (let left = 9; left; left--) {
    // Cột còn thiếu đúng bằng số hàng còn lại thì bắt buộc phải lấy.
    const must = [], may = []
    need.forEach((n, c) => n === left ? must.push(c) : n && may.push(c))
    const row = [...must, ...shuffle(may, rnd).slice(0, 5 - must.length)]
    for (const c of row) need[c]--
    rows.push(row)
  }
  const cells = rows.map(() => [])
  for (let c = 0; c < 9; c++) {
    const numbers = shuffle(pool(c), rnd)
    for (let t = 0; t < 9; t += 3) {
      const at = [t, t + 1, t + 2].filter(r => rows[r].includes(c))
      const own = numbers.splice(0, at.length).sort((a, b) => a - b)
      at.forEach((r, i) => cells[r].push(own[i]))
    }
  }
  return cells.slice(0, tickets * 3)
}

// Từng vé: các hàng đã kín và số ô còn thiếu để đủ `goal` hàng.
export function check(card, goal, marked) {
  const has = marked instanceof Set ? marked : new Set(marked), list = []
  for (let t = 0; t < card.length; t += 3) {
    const miss = [0, 1, 2].map(r => card[t + r].filter(n => !has.has(n)).length)
    list.push({
      rows: [0, 1, 2].filter(r => !miss[r]).map(r => t + r),
      left: [...miss].sort((a, b) => a - b).slice(0, goal).reduce((a, b) => a + b, 0)
    })
  }
  return list
}
export const missing = (card, goal, marked) => Math.min(...check(card, goal, marked).map(t => t.left))
// Những số mà chỉ cần gọi thêm một là Kinh.
export function waiting(card, goal, marked) {
  const has = new Set(marked)
  if (missing(card, goal, has) !== 1) return []
  return card.flat().filter(n => !has.has(n) && !missing(card, goal, new Set([...has, n]))).sort((a, b) => a - b)
}
// Vé này đủ điều kiện sau bao nhiêu số được gọi.
export function finish(card, goal, order) {
  const at = new Map(order.map((n, i) => [n, i + 1]))
  let best = TOTAL
  for (let t = 0; t < card.length; t += 3) {
    const rows = card.slice(t, t + 3).map(row => Math.max(...row.map(n => at.get(n)))).sort((a, b) => a - b)
    best = Math.min(best, rows[goal - 1])
  }
  return best
}

const react = rnd => Math.round(1100 + rnd() * 2300)
export function start(count, config, bots, now, match = 1, rnd = Math.random) {
  const c = clean(config), order = drawOrder(rnd)
  const cards = Array.from({ length: count }, () => makeCard(c.tickets, rnd))
  return { ...c, phase: 'play', match, order, cards, done: cards.map(x => finish(x, c.goal, order)),
    react: cards.map(() => react(rnd)), bots: [...bots], from: {}, ready: [], locks: {}, winners: [],
    begin: now + READY }
}
export function called(g, now) {
  if (g.stop != null) return g.stop
  return now < g.begin ? 0 : Math.min(TOTAL, Math.floor((now - g.begin) / speeds[g.speed][1]) + 1)
}
// Lúc máy ở ghế i sẽ hô.
const shout = (g, i) => Math.max(g.begin + (g.done[i] - 1) * speeds[g.speed][1] + g.react[i], g.from[i] || 0)

export function advance(g, now) {
  let changed = false
  if (g.phase === 'play') {
    const first = Math.min(...g.bots.map(i => shout(g, i)))
    const over = g.begin + (TOTAL - 1) * speeds[g.speed][1] + REST
    if (first <= Math.min(now, over)) {
      g.stop = called(g, first)
      g.phase = 'check'; g.until = first + CHECK
      changed = true
    } else if (now >= over) {
      g.stop = TOTAL; g.phase = 'end'
      return true
    }
  }
  if (g.phase === 'check') {
    for (const i of g.bots) if (!g.winners.includes(i) && g.done[i] <= g.stop && shout(g, i) <= Math.min(now, g.until)) {
      g.winners.push(i)
      changed = true
    }
    if (now >= g.until) { g.phase = 'end'; changed = true }
  }
  return changed
}

// Hô Kinh. Trả về 'win', 'miss' (còn sót số chưa đánh dấu), 'false' (hô nhầm) hoặc '' khi không tính.
export function claim(g, i, marks, now) {
  if (!['play', 'check'].includes(g.phase) || now < g.begin || g.winners.includes(i) || !g.cards[i]) return ''
  const count = called(g, now)
  if (count < g.locks[i]) return ''
  if (g.done[i] > count) {
    // Đang dò vé người khác thì chỉ báo chưa đủ, không phạt.
    if (g.phase === 'check') return ''
    g.locks[i] = count + LOCK
    g.foul = { i, count }
    return 'false'
  }
  if (!g.auto) {
    const seen = new Set(g.order.slice(0, count))
    const own = Array.isArray(marks) ? marks.slice(0, 45).filter(n => seen.has(n)) : []
    if (missing(g.cards[i], g.goal, own)) return 'miss'
  }
  g.winners.push(i)
  if (g.phase === 'play') { g.stop = count; g.phase = 'check'; g.until = now + CHECK }
  return 'win'
}
// Đổi vé khi chưa gọi số.
export function swap(g, i, now, rnd = Math.random) {
  if (g.phase !== 'play' || now >= g.begin - 700 || !g.cards[i] || g.ready.includes(i)) return false
  g.cards[i] = makeCard(g.tickets, rnd)
  g.done[i] = finish(g.cards[i], g.goal, g.order)
  return true
}
// Mọi người thật đều sẵn sàng thì gọi số sớm.
export function ready(g, i, now, present = () => true) {
  if (g.phase !== 'play' || now >= g.begin || g.ready.includes(i)) return false
  g.ready.push(i)
  if (g.cards.every((_, j) => g.bots.includes(j) || g.ready.includes(j) || !present(j))) g.begin = Math.min(g.begin, now + 1500)
  return true
}
// Ghế có người rời đi thì máy ngồi thay, không hô ngay lập tức.
export function replace(g, i, now) {
  if (g.bots.includes(i)) return
  g.bots.push(i)
  g.from[i] = now + 2500
}
// Những gì ghế i được thấy: không có số sắp gọi, không có vé người khác trước khi dò.
export function view(g, i, now) {
  const count = called(g, now), seen = g.order.slice(0, count), has = new Set(seen)
  return {
    phase: g.phase === 'play' && now < g.begin ? 'ready' : g.phase, match: g.match, begin: g.begin, until: g.until,
    tickets: g.tickets, goal: g.goal, speed: g.speed, auto: g.auto, called: seen, card: g.cards[i], ready: g.ready, bots: g.bots,
    lock: Math.max(0, (g.locks[i] || 0) - count), foul: g.foul, winners: g.winners,
    near: count ? g.cards.flatMap((c, j) => j !== i && missing(c, g.goal, has) === 1 ? [j] : []) : [],
    shown: g.winners.map(j => ({ i: j, card: g.cards[j], rows: check(g.cards[j], g.goal, has).find(t => !t.left)?.rows || [] })),
    left: g.phase === 'end' ? g.cards.map(c => missing(c, g.goal, has)) : null
  }
}
