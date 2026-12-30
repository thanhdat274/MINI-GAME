import { pictures, picture, inLevel, levels } from './pictures.mjs'
export { pictures, picture, inLevel, levels }

// Bàn tô là một chuỗi, mỗi ô một ký tự: "." là chưa tô, "0" đến "3" là ghế của người đã tô ô đó.
export const seatColors = ['#e8590c', '#1c7ed6', '#2f9e44', '#9c36b5']
export const colorAt = (pic, i) => pic.cells[i] === '.' ? 0 : parseInt(pic.cells[i], 36)
export const empty = pic => '.'.repeat(pic.cells.length)
export const total = pic => pic.cells.length - (pic.cells.match(/\./g)?.length || 0)
export const painted = board => board.length - (board.match(/\./g)?.length || 0)
export const count = (board, seat) => board.split(String(seat)).length - 1
export const isDone = (pic, board) => painted(board) === total(pic)
const set = (board, i, seat) => board.slice(0, i) + seat + board.slice(i + 1)

// Tô một ô. status: "ok" tô được, "miss" sai số, "skip" ô nền hoặc đã tô.
export function paint(pic, board, i, color, seat = 0) {
  if (!Number.isInteger(i) || i < 0 || i >= board.length || pic.cells[i] === '.' || board[i] !== '.') return { status: 'skip', board }
  if (colorAt(pic, i) !== color) return { status: 'miss', board }
  return { status: 'ok', board: set(board, i, seat) }
}
// Số ô còn lại của từng màu; phần tử 0 là màu số 1.
export function remaining(pic, board) {
  const left = pic.palette.map(() => 0)
  for (let i = 0; i < board.length; i++) if (board[i] === '.' && pic.cells[i] !== '.') left[colorAt(pic, i) - 1]++
  return left
}
export const nextColor = (left, from = 1) => {
  for (let k = 0; k < left.length; k++) if (left[(from - 1 + k) % left.length]) return (from - 1 + k) % left.length + 1
  return 0
}
// Đổ màu: mọi ô chưa tô cùng số, nối cạnh với ô vừa chạm.
export function region(pic, board, start) {
  const found = new Set(), stack = [start], { size, cells } = pic
  if (board[start] !== '.' || cells[start] === '.') return []
  while (stack.length) {
    const i = stack.pop()
    if (found.has(i) || board[i] !== '.' || cells[i] !== cells[start]) continue
    found.add(i)
    const x = i % size
    if (x) stack.push(i - 1)
    if (x < size - 1) stack.push(i + 1)
    if (i >= size) stack.push(i - size)
    if (i + size < cells.length) stack.push(i + size)
  }
  return [...found]
}
// Các ô nằm trên đường kéo giữa hai ô, để kéo nhanh không bị sót.
export function line(size, a, b) {
  const ax = a % size, ay = Math.floor(a / size), dx = b % size - ax, dy = Math.floor(b / size) - ay, n = Math.max(Math.abs(dx), Math.abs(dy))
  return Array.from({ length: n }, (_, k) => Math.round(ay + dy * (k + 1) / n) * size + Math.round(ax + dx * (k + 1) / n))
}
// Ô nên tô tiếp: gần tâm vùng đang nhìn nhất.
export function hint(pic, board, color, near = pic.cells.length / 2) {
  let best = -1, far = Infinity
  const { size } = pic, nx = near % size, ny = Math.floor(near / size)
  for (let i = 0; i < board.length; i++) if (board[i] === '.' && colorAt(pic, i) === color) {
    const d = (i % size - nx) ** 2 + (Math.floor(i / size) - ny) ** 2
    if (d < far) { far = d; best = i }
  }
  return best
}

export const HEARTS = 3, MISS_TIME = 3000
export const timeLimit = pic => Math.round((total(pic) * .22 + pic.palette.length * 5) / 5) * 5000
export const botLevels = [['easy', 'Dễ', 1.5], ['medium', 'Vừa', 1.05], ['hard', 'Khó', .7]]
// Máy tô đều tay, xong tranh sau một phần của thời gian chuẩn.
export const botPainted = (pic, level, ms) =>
  Math.min(total(pic), Math.floor(total(pic) * Math.max(0, ms) / (timeLimit(pic) * botLevels.find(l => l[0] === level)[2])))
export const stars = (pic, ms, misses) => 1 + Number(ms <= timeLimit(pic)) + Number(misses === 0)

// Tranh mỗi ngày: cả nước cùng một tranh, đổi lúc 0 giờ Việt Nam, đi hết bộ rồi mới lặp lại.
export const dayOf = now => Math.floor((now + 7 * 3600000) / 86400000)
export const dailyPicture = now => pictures[dayOf(now) * 7 % pictures.length]

// Bản lưu tranh đang tô dở.
export function validSave(save, pic) {
  return Boolean(save && typeof save.board === 'string' && save.board.length === pic.cells.length &&
    [...save.board].every((c, i) => c === '.' || c === '0' && pic.cells[i] !== '.') &&
    Number.isSafeInteger(save.ms) && save.ms >= 0 && Number.isSafeInteger(save.misses) && save.misses >= 0)
}

// Cùng máy: mỗi lượt tô tối đa TURN_CELLS ô trong TURN_TIME, tô sai là mất lượt.
export const TURN_CELLS = 12, TURN_TIME = 15000
export const createParty = (pic, n) => ({ n, board: empty(pic), turn: 0, used: 0, scores: Array(n).fill(0), end: false })
export const passTurn = g => ({ ...g, turn: (g.turn + 1) % g.n, used: 0 })
export function partyPaint(pic, g, i, color) {
  if (g.end || g.used >= TURN_CELLS) return { status: 'skip', game: g }
  const { status, board } = paint(pic, g.board, i, color, g.turn)
  if (status !== 'ok') return { status, game: g }
  return { status, game: { ...g, board, used: g.used + 1, scores: g.scores.map((s, k) => s + (k === g.turn)), end: isDone(pic, board) } }
}
// Người dẫn đầu duy nhất, hoặc -1 khi hòa.
export function leader(scores) {
  const top = Math.max(...scores)
  return scores.filter(s => s === top).length > 1 ? -1 : scores.indexOf(top)
}

// Phòng online. race: mỗi người một bàn, claim: tranh ô trên bàn chung, coop: cùng tô bàn chung.
export const styles = [
  ['claim', 'Tranh ô', 'Chung một tranh, ai tô trước được ô đó'],
  ['race', 'Đua tranh', 'Mỗi người một tranh, xong trước thắng'],
  ['coop', 'Hợp tác', 'Cùng tô xong trước khi hết giờ']
]
export const COUNTDOWN = 3000, FREEZE = 1500, BATCH = 90
// Mức trần để chặn gửi cả tranh trong một lần: kéo tay nhanh nhất cũng không tới 60 ô mỗi giây.
const RATE = .06, HOLD = 1000
export const matchTime = (pic, style) => Math.round(timeLimit(pic) * (style === 'race' ? 1.5 : 1) / 5000) * 5000
export function startMatch(style, pic, n, now, match = 1) {
  const start = now + COUNTDOWN
  return { style, pic: pic.id, match, phase: 'play', start, until: start + matchTime(pic, style), winner: -1, done: false,
    boards: Array(style === 'race' ? n : 1).fill(empty(pic)), hold: Array(n).fill(0), misses: Array(n).fill(0) }
}
export const boardOf = (g, seat) => g.boards[g.style === 'race' ? seat : 0]
export const scoresOf = g => g.hold.map((_, seat) => count(boardOf(g, seat), seat))
export function finishMatch(g, winner, done = false) { Object.assign(g, { phase: 'end', winner, done }) }
// ops: danh sách [ô, màu]. Trả về true nếu bàn đổi.
export function applyOps(g, seat, ops, now) {
  if (g.phase !== 'play' || now < g.start || now >= g.until || now < g.hold[seat] || !Array.isArray(ops)) return false
  const pic = picture(g.pic), at = g.style === 'race' ? seat : 0
  let allowed = Math.floor((now - g.start) * RATE) + 30 - count(g.boards[at], seat), changed = false
  for (const op of ops.slice(0, BATCH)) {
    if (!Array.isArray(op) || allowed <= 0) continue
    const { status, board } = paint(pic, g.boards[at], op[0], op[1], seat)
    if (status === 'ok') { g.boards[at] = board; allowed--; changed = true }
    if (status === 'miss') { g.misses[seat]++; g.hold[seat] = now + HOLD; changed = true; break }
  }
  if (isDone(pic, g.boards[at])) finishMatch(g, g.style === 'coop' ? -1 : g.style === 'race' ? seat : leader(scoresOf(g)), true)
  return changed
}
export function tickMatch(g, now) {
  if (g.phase !== 'play' || now < g.until) return false
  finishMatch(g, g.style === 'coop' ? -1 : leader(scoresOf(g)))
  return true
}

// Ảnh của người chơi: gom màu bằng k-means trên các điểm ảnh, trả về tranh cùng dạng với bộ có sẵn.
export function fromPixels(rgb, size, colors) {
  const n = size * size, at = i => [rgb[i * 4], rgb[i * 4 + 1], rgb[i * 4 + 2]]
  const far = (a, b) => (a[0] - b[0]) ** 2 * 2 + (a[1] - b[1]) ** 2 * 4 + (a[2] - b[2]) ** 2 * 3
  const px = Array.from({ length: n }, (_, i) => at(i))
  let centers = [px[0]]
  while (centers.length < colors) {
    let best = null, d = 200
    for (const p of px) { const v = Math.min(...centers.map(c => far(c, p))); if (v > d) { d = v; best = p } }
    if (!best) break
    centers.push(best)
  }
  let near = []
  for (let round = 0; round < 12; round++) {
    near = px.map(p => centers.reduce((b, c, k) => far(c, p) < far(centers[b], p) ? k : b, 0))
    centers = centers.map((c, k) => {
      const mine = px.filter((_, i) => near[i] === k)
      return mine.length ? [0, 1, 2].map(j => mine.reduce((s, p) => s + p[j], 0) / mine.length) : c
    })
  }
  const used = centers.map((_, k) => k).filter(k => near.includes(k))
  return { size, palette: used.map(k => '#' + centers[k].map(v => Math.round(v).toString(16).padStart(2, '0')).join('')),
    cells: near.map(k => (used.indexOf(k) + 1).toString(36)).join('') }
}
export const validPhoto = p => Boolean(p && [24, 32, 48].includes(p.size) && Array.isArray(p.palette) && p.palette.length > 0 && p.palette.length <= 20 &&
  p.palette.every(c => /^#[0-9a-f]{6}$/.test(c)) && typeof p.cells === 'string' && p.cells.length === p.size ** 2 &&
  [...p.cells].every(c => parseInt(c, 36) >= 1 && parseInt(c, 36) <= p.palette.length))
