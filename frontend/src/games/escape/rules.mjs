import { anchors, themes } from './themes.mjs'
export { themes }

export const levels = [
  { id: 0, name: 'Dễ', locks: 3, roots: 2, self: 1, pieces: 3, hints: 5, limit: 10, par: 4 },
  { id: 1, name: 'Vừa', locks: 5, roots: 3, self: 1, pieces: 4, hints: 4, limit: 18, par: 9 },
  { id: 2, name: 'Khó', locks: 7, roots: 4, self: 2, pieces: 5, hints: 3, limit: 28, par: 16 }
]
// Khóa phụ thuộc lấy manh mối từ trong khóa nào, theo thứ tự.
const parents = [[0], [0, 1], [0, 1, 4]]
export const FINE = 10000 // Mỗi lần thử sai cộng thêm 10 giây.
export const SHAPES = ['🔴', '🟦', '🔺', '⭐', '💚']
export const DIRS = { U: [0, -1, '↑', 'lên'], D: [0, 1, '↓', 'xuống'], L: [-1, 0, '←', 'trái'], R: [1, 0, '→', 'phải'] }
const opposite = { U: 'D', D: 'U', L: 'R', R: 'L' }
export const GRID = 4
const minute = 60000
export const isInt = (v, n) => Number.isInteger(v) && v >= 0 && v < n
export const clockText = m => (Math.floor(m / 60) % 12 || 12) + ':' + String(m % 60).padStart(2, '0')
export const timeText = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') }

// Số ngẫu nhiên 128 bit theo chuỗi hạt giống: cùng hạt giống thì ra đúng một căn phòng.
export function random(seed) {
  const s = [1779033703, 3144134277, 1013904242, 2773480762]
  for (let i = 0; i < seed.length; i++) for (let k = 0; k < 4; k++)
    s[k] = Math.imul(s[k] ^ seed.charCodeAt(i) ^ s[(k + 1) % 4] >>> 7, [597399067, 2869860233, 951274213, 2716044179][k])
  let [a, b, c, d] = s
  const next = () => {
    const t = (a + b | 0) + d | 0
    d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0; c = (c << 21 | c >>> 11) + t | 0
    return (t >>> 0) / 4294967296
  }
  for (let i = 0; i < 16; i++) next()
  return next
}
const int = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1))
function shuffle(rnd, list) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) { const j = int(rnd, 0, i); [out[i], out[j]] = [out[j], out[i]] }
  return out
}
const halves = list => [list.slice(0, Math.ceil(list.length / 2)), list.slice(Math.ceil(list.length / 2))]

function permutations(list) {
  if (list.length < 2) return [list]
  return list.flatMap((x, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map(rest => [x, ...rest]))
}
// Mệnh đề về thứ tự: [phép, món thứ nhất, món thứ hai hoặc vị trí].
export function holds([op, a, b], row) {
  const x = row.indexOf(a), y = row.indexOf(b)
  return op === 'at' ? x === b : op === 'not' ? x !== b : op === 'next' ? x + 1 === y : op === 'before' ? x < y : Math.abs(x - y) === 2
}
export const orders = (things, facts) => permutations(things).filter(row => facts.every(f => holds(f, row)))

export function press(cols, lit, i) {
  const n = lit.length, x = i % cols
  return [...lit].map((v, j) => {
    const near = j === i || j === i - cols || j === i + cols || (j === i - 1 && x > 0) || (j === i + 1 && x < cols - 1 && j < n)
    return near ? 1 - v : +v
  }).join('')
}

// Mỗi hàm tạo một loại khóa: face là mặt khóa ai cũng thấy, notes là manh mối phải đi tìm, answer giữ kín.
const makers = {
  cipher(rnd, level, { symbols }) {
    const face = symbols.splice(0, level ? 4 : 3), digits = shuffle(rnd, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
    const value = new Map(face.map((s, i) => [s, digits[i]]))
    const seen = shuffle(rnd, face)
    // [ký hiệu, ký hiệu mốc, hiệu số]; không có mốc thì là giá trị thật.
    const facts = seen.map((s, i) => {
      if (level < 2 || !i) return [s, null, value.get(s)]
      const from = seen[int(rnd, 0, i - 1)]
      return [s, from, value.get(s) - value.get(from)]
    })
    return { face: { symbols: face }, answer: face.map(s => value.get(s)).join(''),
      notes: (level ? halves(shuffle(rnd, facts)) : [facts]).map(facts => ({ facts })) }
  },
  order(rnd, level, { symbols }) {
    const row = symbols.splice(0, level ? 5 : 4), n = row.length, things = shuffle(rnd, row)
    const all = row.flatMap((a, i) => [
      ...level < 2 ? [['at', a, i]] : [],
      ...level ? row.map((_, k) => ['not', a, k]).filter(f => f[2] !== i && (f[2] === 0 || f[2] === n - 1)) : [],
      ...row.flatMap((b, j) => [
        ...j === i + 1 && level < 2 ? [['next', a, b]] : [],
        ...j > i && level ? [['before', a, b]] : [],
        ...j === i + 2 && level ? [['gap', a, b]] : []
      ])
    ])
    let facts = [], left = permutations(row)
    // Vừa chỉ cho biết thẳng vị trí của một món, còn lại phải suy luận.
    let direct = level ? 1 : n
    for (const f of shuffle(rnd, all)) {
      if (left.length === 1) break
      if (f[0] === 'at' && !direct) continue
      const rest = left.filter(r => holds(f, r))
      if (rest.length < left.length) { if (f[0] === 'at') direct--; facts.push(f); left = rest }
    }
    for (const f of [...facts]) {
      const fewer = facts.filter(x => x !== f)
      if (orders(row, fewer).length === 1) facts = fewer
    }
    return { face: { things }, answer: row.map(s => things.indexOf(s)).join(''),
      notes: (level && facts.length > 1 ? halves(facts) : [facts]).map(facts => ({ facts })) }
  },
  path(rnd, level) {
    const n = 4 + level
    let map
    while (!map) {
      let x = int(rnd, 0, GRID - 1), y = int(rnd, 0, GRID - 1), dirs = ''
      const from = [x, y], seen = new Set([x + ',' + y])
      while (dirs.length < n) {
        const open = Object.keys(DIRS).filter(d => {
          const p = [x + DIRS[d][0], y + DIRS[d][1]]
          return p.every(v => v >= 0 && v < GRID) && !seen.has(p.join())
        })
        if (!open.length) break
        const d = open[int(rnd, 0, open.length - 1)]
        x += DIRS[d][0]; y += DIRS[d][1]; dirs += d; seen.add(x + ',' + y)
      }
      if (dirs.length === n && new Set(dirs).size > 1) map = { x: from[0], y: from[1], dirs }
    }
    const rule = level ? ['back', 'flip', 'same'][int(rnd, 0, 3 - level)] : null
    return { face: { steps: n }, answer: walkOf(map.dirs, rule), notes: [{ map }, ...rule ? [{ rule }] : []] }
  },
  clock(rnd, level) {
    const at = int(rnd, 0, 143) * 5, shift = int(rnd, 2, 11) * 5 * (rnd() < .5 ? -1 : 1), fast = level === 2 ? int(rnd, 1, 5) * 5 : 0
    const answer = String((at + shift + fast + 720) % 720)
    return { face: {}, answer, notes: level ? [{ when: at }, { shift, ...fast && { fast } }] : [{ when: at, shift }] }
  },
  switch(rnd, level) {
    const cols = [5, 3, 3][level], n = [5, 6, 9][level], goal = '1'.repeat(n)
    let lit, presses
    do {
      presses = shuffle(rnd, Array.from({ length: n }, (_, i) => i)).slice(0, 2 + level)
      lit = presses.reduce((s, i) => press(cols, s, i), goal)
    } while (lit === goal)
    return { face: { cols, lit }, answer: goal.split('').map((_, i) => +presses.includes(i)).join(''), notes: [] }
  },
  weights(rnd, level) {
    const list = shuffle(rnd, Array.from({ length: 14 }, (_, i) => i + 2)).slice(0, 5 + level), use = list.slice(0, 2 + level)
    const weights = shuffle(rnd, list)
    return { face: { weights, target: use.reduce((a, b) => a + b) }, answer: weights.map(w => +use.includes(w)).join(''), notes: [] }
  },
  count(rnd, level, { decor }) {
    const kinds = shuffle(rnd, Object.entries(decor))
    return { face: { symbols: kinds.map(k => k[0]) }, answer: kinds.map(k => k[1]).join(''), notes: [] }
  }
}
// back: đi từ đích về chỗ xuất phát. flip: bản đồ bị cầm ngược.
export function walkOf(dirs, rule) {
  if (rule === 'back') return [...dirs].reverse().map(d => opposite[d]).join('')
  if (rule === 'flip') return [...dirs].map(d => opposite[d]).join('')
  return dirs
}

export function build(theme, level, seed) {
  const rnd = random(seed + ':' + theme + ':' + level), info = themes[theme], cfg = levels[level]
  const chosen = shuffle(rnd, info.spots.filter(s => s.tool)).slice(0, cfg.locks)
  const free = shuffle(rnd, info.spots.filter(s => !chosen.includes(s))).map(s => s.id)

  const icons = shuffle(rnd, info.decor).slice(0, 3), decor = Object.fromEntries(icons.map(i => [i, int(rnd, 2, 6)]))
  const points = shuffle(rnd, anchors(theme)).map(([x, y]) => [x + int(rnd, -9, 9), y + int(rnd, -5, 5), int(rnd, -18, 18)])
  const stickers = icons.flatMap(icon => Array.from({ length: decor[icon] }, () => [icon, ...points.pop()]))

  const clue = shuffle(rnd, ['cipher', 'order', 'path', 'clock']), self = shuffle(rnd, ['switch', 'weights', 'count'])
  const late = level || rnd() < .5 ? ['key'] : []
  while (late.length < cfg.locks - cfg.roots) late.push(clue.pop())
  const early = self.slice(0, cfg.self)
  while (early.length < cfg.roots) early.push(clue.pop())
  const types = [...shuffle(rnd, early), ...shuffle(rnd, late)]

  const items = [], inside = Object.fromEntries([...info.spots.map(s => s.id), 'door'].map(id => [id, []]))
  let turn = 0
  const hide = (item, at) => { const spot = at ?? free[turn++ % free.length]; item.id = 'i' + items.length; item.at = spot; items.push(item); inside[spot].push(item.id); return item }

  const ctx = { symbols: shuffle(rnd, info.symbols), decor }
  const locks = types.map((type, i) => {
    const spot = chosen[i], parent = i < cfg.roots ? undefined : chosen[parents[level][i - cfg.roots]].id
    if (type === 'key') {
      const tool = hide({ kind: 'tool', icon: spot.tool.icon, name: spot.tool.name, for: spot.id }, parent)
      return { spot: spot.id, type, face: {}, answer: tool.id, parts: 0, needs: [tool.id] }
    }
    const made = makers[type](rnd, level, ctx)
    const needs = made.notes.map((note, k) => hide({ kind: 'note', type, ...note, for: spot.id }, k ? undefined : parent).id)
    return { spot: spot.id, type, face: made.face, answer: made.answer, parts: needs.length, needs }
  })
  // Khóa nào bên trong còn trống thì cất một mảnh mã cửa, nên khóa nào cũng phải mở.
  const shapes = SHAPES.slice(0, cfg.pieces), digits = shapes.map(() => int(rnd, 0, 9))
  const empty = chosen.filter(s => !inside[s.id].length), rest = shuffle(rnd, chosen.filter(s => inside[s.id].length))
  const pieces = shapes.map((shape, i) => hide({ kind: 'piece', shape, digit: digits[i], for: 'door' }, [...empty, ...rest][i].id).id)
  const face = shuffle(rnd, shapes)
  locks.push({ spot: 'door', type: 'door', face: { symbols: face }, answer: face.map(s => digits[shapes.indexOf(s)]).join(''), parts: pieces.length, needs: pieces })
  if (level) hide({ kind: 'tool', icon: info.junk[0], name: info.junk[1], junk: true })
  return { stickers, items, inside, locks }
}

// Dựng phòng là hàm thuần nên chỉ cần nhớ căn vừa dựng, đỡ dựng lại sau từng thao tác.
let last = {}
function roomOf({ theme, level, seed }) {
  const key = [theme, level, seed].join()
  if (last.key !== key) last = { key, room: build(theme, level, seed) }
  return last.room
}
export function check(lock, answer) {
  if (typeof answer !== 'string' || answer.length > 20) return false
  const { type, face } = lock
  if (type === 'switch') return answer.length === face.lit.length && /^[01]+$/.test(answer) &&
    [...answer].reduce((s, v, i) => +v ? press(face.cols, s, i) : s, face.lit) === '1'.repeat(face.lit.length)
  if (type === 'weights') return answer.length === face.weights.length && /^[01]+$/.test(answer) &&
    face.weights.reduce((sum, w, i) => sum + w * answer[i], 0) === face.target
  return answer === lock.answer
}

export const newSeed = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('')
export function daily(day) {
  const rnd = random('ngay-' + day)
  return { theme: int(rnd, 0, themes.length - 1), level: 1, seed: 'ngay-' + day }
}
export function start({ theme, level, timed = true, seed, players = 1, now, match = 1, day }) {
  return { theme, level, timed, seed, match, ...day && { day }, phase: 'play', begin: now, penalty: 0, open: [], hints: [], log: [], steps: 0,
    players: Array.from({ length: players }, () => ({ found: 0, solved: 0, at: '' })), winner: null }
}
export const limitOf = g => levels[g.level].limit * minute
export const elapsed = (g, now) => {
  const t = Math.max(0, (g.end ?? now) - g.begin + g.penalty * FINE)
  return g.timed ? Math.min(t, limitOf(g)) : t
}
export function tick(g, now) {
  if (g.phase !== 'play' || !g.timed || elapsed(g, now) < limitOf(g)) return false
  g.phase = 'end'; g.end = now; g.winner = 99
  return true
}
export const starsOf = (g, now) => g.winner === 0 ? 1 + (elapsed(g, now) <= levels[g.level].par * minute) + !g.hints.length : 0

function note(g, who, kind, spot) { g.log = [...g.log, { n: ++g.steps, who, kind, spot }].slice(-6) }
export const nameOf = (theme, spot) => spot === 'door' ? 'Cửa ra' : themes[theme].spots.find(s => s.id === spot)?.name

const how = {
  cipher: 'Mỗi ký hiệu trên khóa là một chữ số. Tìm giá trị từng ký hiệu trong mảnh giấy rồi nhập theo đúng thứ tự trên khóa.',
  order: 'Thử từng món vào vị trí đầu tiên và loại dần những món trái với lời dặn.',
  path: 'Đi theo đường trên bản đồ, mỗi ô là một mũi tên. Nhớ xem có lời dặn đi ngược hay cầm ngược không.',
  clock: 'Lấy giờ hẹn, cộng số phút tới muộn hoặc trừ số phút tới sớm. Đồng hồ chạy nhanh bao nhiêu thì vặn thêm bấy nhiêu.',
  switch: 'Bấm một bóng đèn hai lần thì như chưa bấm. Mỗi bóng chỉ cần bấm nhiều nhất một lần.',
  weights: 'Bắt đầu từ quả nặng nhất còn vừa với số cần cân, rồi bù phần thiếu.',
  count: 'Nhìn khắp phòng và đếm những hình nhỏ dán trên tường, dưới sàn. Đếm lần lượt từng loại.',
  door: 'Mỗi mảnh mã có một hình và một số. Nhập số theo thứ tự các hình trên cửa.',
  key: 'Mở túi đồ và chọn món hợp với chuyện đang vướng.'
}
function reveal(theme, lock, items, full) {
  const a = lock.answer, half = Math.ceil(a.length / 2)
  if (lock.type === 'key') return 'Dùng ' + items.find(i => i.id === a).name + '.'
  if (lock.type === 'clock') return full ? 'Đặt đồng hồ ' + clockText(+a) + '.' : 'Kim giờ nằm ở số ' + (Math.floor(+a / 60) || 12) + '.'
  if (lock.type === 'switch') {
    const list = [...a].flatMap((v, i) => +v ? [i + 1] : [])
    return (full ? 'Bấm các bóng số ' : 'Trong số bóng cần bấm có bóng số ') + (full ? list : list.slice(0, Math.ceil(list.length / 2))).join(', ') + '.'
  }
  if (lock.type === 'weights') {
    const list = lock.face.weights.filter((_, i) => +a[i])
    return (full ? 'Chọn các quả ' : 'Có một cách dùng quả ') + (full ? list : list.slice(0, Math.ceil(list.length / 2))).join(', ') + '.'
  }
  const show = lock.type === 'order' ? [...a].map(i => lock.face.things[i]) : lock.type === 'path' ? [...a].map(d => DIRS[d][2]) : [...a]
  return full ? 'Đáp án: ' + show.join(' ') : 'Phần đầu là: ' + show.slice(0, half).join(' ') + ' …'
}
// Gợi ý cho một khóa: còn thiếu manh mối thì chỉ chỗ, đủ rồi thì chỉ cách làm, nửa đáp án, cả đáp án.
function hintFor(g, room, lock) {
  const missing = lock.needs.map(id => room.items.find(i => i.id === id)).find(i => !g.open.includes(i.at))
  if (missing) {
    const locked = room.locks.some(l => l.spot === missing.at), where = nameOf(g.theme, missing.at)
    return { step: 0, text: locked ? `Thứ bạn cần nằm trong ${where}. Hãy mở khóa ở đó trước.` : `Hãy lục ${where}, ở đó có thứ bạn cần.` }
  }
  const step = Math.min(3, g.hints.filter(h => h.spot === lock.spot && h.step).length + 1)
  return { step, text: step === 1 ? how[lock.type] : reveal(g.theme, lock, room.items, step === 3) }
}
export const hintsLeft = g => levels[g.level].hints - g.hints.length

// Một thao tác của người chơi i. Trả về { ok, text } để hiện cho người vừa bấm; thao tác không hợp lệ trả về null.
export function act(g, i, a, now) {
  if (g.phase !== 'play' || !a || typeof a !== 'object') return null
  if (tick(g, now)) return null
  const room = roomOf(g), spot = a.spot, who = g.players[i]
  if (a.type === 'hint') {
    // Không chỉ rõ khóa nào thì chọn khóa đầu tiên còn đóng.
    const lock = room.locks.find(l => !g.open.includes(l.spot) && (!spot || l.spot === spot))
    if (!lock) return null
    const { step, text } = hintFor(g, room, lock)
    if (g.hints.some(h => h.spot === lock.spot && h.text === text)) return { ok: true, spot: lock.spot, text }
    if (hintsLeft(g) < 1) return { ok: false, text: 'Hết lượt gợi ý rồi.' }
    g.hints.push({ spot: lock.spot, step, text })
    note(g, i, 'hint', lock.spot)
    return { ok: true, spot: lock.spot, text }
  }
  if (typeof spot !== 'string' || !Object.hasOwn(room.inside, spot)) return null
  if (a.type === 'ping') { note(g, i, 'ping', spot); return { ok: true, text: 'Đã gọi cả đội.' } }
  if (g.open.includes(spot)) return { ok: true, spot, text: 'Chỗ này đã mở rồi.' }
  const lock = room.locks.find(l => l.spot === spot)
  if (a.type === 'search' && !lock) {
    g.open.push(spot)
    who.found += room.inside[spot].length
    note(g, i, room.inside[spot].length ? 'found' : 'empty', spot)
    return { ok: true, spot }
  }
  if (a.type !== 'try' || !lock) return null
  // Chỉ dùng được món đang có trong túi.
  if (lock.type === 'key' && !room.items.some(it => it.id === a.answer && g.open.includes(it.at))) return null
  if (!check(lock, a.answer)) {
    g.penalty++
    note(g, i, 'wrong', spot)
    tick(g, now)
    return { ok: false, spot, text: lock.type === 'key' ? 'Món này không hợp. Cộng 10 giây.' : 'Chưa đúng. Cộng 10 giây.' }
  }
  g.open.push(spot)
  who.solved++
  who.found += room.inside[spot].length
  note(g, i, 'open', spot)
  if (spot === 'door') { g.phase = 'end'; g.end = now; g.winner = 0 }
  return { ok: true, spot }
}

// Những gì người chơi được thấy. Hạt giống, đáp án, manh mối chưa tìm ra không có ở đây.
export function view(g) {
  const room = roomOf(g), done = id => g.open.includes(id)
  const { seed, ...rest } = g
  return {
    ...rest, stickers: room.stickers, hintsLeft: hintsLeft(g), total: room.locks.length,
    locks: room.locks.map(({ spot, type, face, parts }) => ({ spot, type, face, parts, open: done(spot) })),
    // Bỏ chữ `for` để không lộ manh mối dùng cho khóa nào, trừ mức Dễ.
    items: g.open.flatMap(spot => room.inside[spot]).map(id => room.items.find(i => i.id === id)).map(({ for: to, junk, ...item }) =>
      ({ ...item, used: done(to), ...g.level === 0 && item.kind === 'note' && { to } })),
    ...g.phase === 'end' && { stars: starsOf(g), solution: room.locks.filter(l => !done(l.spot)).map(l => ({ spot: l.spot, text: reveal(g.theme, l, room.items, true) })) }
  }
}

// Ván một mình được lưu trên máy: chỉ lưu thời gian đã chơi để lúc nghỉ không bị tính giờ.
export const pack = (g, now) => JSON.stringify({ theme: g.theme, level: g.level, timed: g.timed, seed: g.seed, day: g.day, open: g.open, hints: g.hints, penalty: g.penalty, spent: now - g.begin })
export function unpack(text, now) {
  try {
    const s = JSON.parse(text)
    if (!isInt(s.theme, themes.length) || !isInt(s.level, 3) || typeof s.seed !== 'string' || s.seed.length > 64 || !(s.spent >= 0) || !isInt(s.penalty, 1e5)) return null
    const spots = new Set(themes[s.theme].spots.map(x => x.id))
    if (!Array.isArray(s.open) || !s.open.length || new Set(s.open).size !== s.open.length || !s.open.every(x => spots.has(x))) return null
    if (!Array.isArray(s.hints) || !s.hints.every(h => typeof h?.text === 'string' && typeof h.spot === 'string' && isInt(h.step, 4))) return null
    const g = start({ theme: s.theme, level: s.level, timed: s.timed === true, seed: s.seed, day: typeof s.day === 'string' ? s.day : undefined, now: now - s.spent })
    Object.assign(g, { open: s.open, hints: s.hints, penalty: s.penalty })
    return tick(g, now) ? null : g
  } catch { return null }
}

// Lời trong mảnh giấy.
export function linesOf(item) {
  if (item.type === 'cipher') return item.facts.map(([s, from, n]) => from ? `${s} = ${from} ${n < 0 ? '−' : '+'} ${Math.abs(n)}` : `${s} = ${n}`)
  if (item.type === 'order') return item.facts.map(([op, a, b]) => ({
    at: `${a} đứng thứ ${b + 1} từ trái sang`, not: `${a} không đứng thứ ${b + 1}`, next: `${a} đứng ngay bên trái ${b}`,
    before: `${a} ở đâu đó bên trái ${b}`, gap: `Giữa ${a} và ${b} có đúng một món`
  })[op])
  if (item.type === 'path' && item.rule) return [{ back: 'Đường trên bản đồ là đường vào. Hãy đi ngược từ 🚩 về chỗ chấm tròn.', flip: 'Bản đồ bị cầm ngược! Lên thành xuống, trái thành phải.', same: 'Bản đồ này vẽ chuẩn. Cứ đi đúng như hình, từ chấm tròn tới 🚩.' }[item.rule]]
  if (item.type === 'path') return []
  return [
    Number.isInteger(item.when) ? `Hẹn mở khóa lúc ${clockText(item.when)}.` : '',
    item.shift ? `Người hẹn luôn tới ${item.shift > 0 ? 'muộn' : 'sớm'} ${Math.abs(item.shift)} phút. Hãy đặt đúng giờ người ấy tới.` : '',
    item.fast ? `Riêng chiếc đồng hồ này chạy nhanh ${item.fast} phút, nên phải vặn thêm ${item.fast} phút nữa.` : ''
  ].filter(Boolean)
}
