// Hố golf tự vẽ: bản vẽ trên lưới 16×10, kiểm tra và đóng gói vào link. Hàm thuần.
// Bản vẽ: { theme, cells } với `cells` là 160 ký tự theo bảng `kinds`.
import { BORDER, COURSE_H, COURSE_W, MAPS, MAX_STROKES } from './rules.mjs'

export const COLS = 16, ROWS = 10, MOST_SPINNERS = 6, MOST_BUMPERS = 20
const W = (COURSE_W - BORDER * 2) / COLS, H = (COURSE_H - BORDER * 2) / ROWS
export const kinds = [['#', '🧱', 'Tường'], ['t', '⛳', 'Phát bóng'], ['h', '🕳️', 'Lỗ'], ['s', '🏖️', 'Cát'], ['w', '💧', 'Nước'], ['i', '🧊', 'Băng'], ['o', '🔴', 'Trụ nảy'], ['x', '🌀', 'Cánh quay'], ['.', '⬜', 'Xóa ô']]
const names = '.#thswiox'
const count = (cells, kind) => cells.split(kind).length - 1

export const empty = ({ theme = 0 } = {}) => ({ theme, cells: '.'.repeat(COLS * ROWS) })
export const sample = () => ({ theme: 0, cells: [
  '................', '................', '.......#........', '.t.....#...ss...', '.......#...ss...',
  '...ww..#....o.h.', '...ww...........', '.......x........', '.....#.....#....', '.....#.....#....'].join('') })
export const has = ({ cells }, i, kind) => kind !== '.' && cells[i] === kind
export function put(draft, i, kind, on = true) {
  let cells = draft.cells
  // Chỉ có một chỗ phát bóng và một lỗ.
  if (on && (kind === 't' || kind === 'h')) cells = cells.replace(kind, '.')
  cells = cells.slice(0, i) + (on ? kind : '.') + cells.slice(i + 1)
  return cells === draft.cells ? draft : { ...draft, cells }
}
export function problem({ cells }) {
  const from = cells.indexOf('t'), to = cells.indexOf('h')
  if (from < 0) return 'Đặt chỗ phát bóng.'
  if (to < 0) return 'Đặt lỗ golf.'
  if (Math.hypot(from % COLS - to % COLS, Math.floor(from / COLS) - Math.floor(to / COLS)) < 4) return 'Lỗ quá gần chỗ phát bóng.'
  if (count(cells, 'x') > MOST_SPINNERS) return 'Nhiều nhất ' + MOST_SPINNERS + ' cánh quay.'
  if (count(cells, 'o') > MOST_BUMPERS) return 'Nhiều nhất ' + MOST_BUMPERS + ' trụ nảy.'
  // Phải có lối đi không vướng tường và nước.
  const seen = new Set([from]), list = [from]
  for (const c of list) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = c % COLS + dx, y = Math.floor(c / COLS) + dy, n = x + y * COLS
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS || seen.has(n) || '#wo'.includes(cells[n])) continue
    seen.add(n); list.push(n)
  }
  return seen.has(to) ? null : 'Chưa có lối đi tới lỗ. Chừa một khoảng trống.'
}

// Gộp các ô cùng loại liền nhau thành hình chữ nhật để bóng không vấp ở chỗ nối.
function rects(cells, kind) {
  const used = new Set(), out = []
  const free = (x, y) => x < COLS && y < ROWS && cells[x + y * COLS] === kind && !used.has(x + y * COLS)
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (!free(x, y)) continue
    let w = 1, h = 1
    while (free(x + w, y)) w++
    if (w === 1) while (free(x, y + h)) h++
    else while (Array.from({ length: w }, (_, i) => x + i).every(i => free(i, y + h))) h++
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used.add(x + i + (y + j) * COLS)
    out.push({ x: BORDER + x * W, y: BORDER + y * H, w: w * W, h: h * H })
  }
  return out
}
export function toCourse(draft, par = 3) {
  const { cells, theme } = draft
  const at = i => ({ x: BORDER + (i % COLS + .5) * W, y: BORDER + (Math.floor(i / COLS) + .5) * H })
  const all = kind => [...cells].flatMap((c, i) => c === kind ? [at(i)] : [])
  return {
    id: 'own-' + theme + cells, map: MAPS[theme].id, name: 'Hố tự vẽ', par, tee: at(cells.indexOf('t')), hole: at(cells.indexOf('h')), outline: null,
    walls: rects(cells, '#'), sand: rects(cells, 's'), water: rects(cells, 'w'), ice: rects(cells, 'i'),
    bumpers: all('o').map(p => ({ ...p, r: 19, bounce: 1.25 })), spinners: all('x').map((p, i) => ({ ...p, len: 52, speed: i % 2 ? -1.3 : 1.3, arms: 2 })),
    segments: [], slopes: [], boosts: [], movers: [], wells: [], portals: []
  }
}

// Mã trong link: cảnh, số gậy của người vẽ, rồi từng đoạn ô giống nhau (loại + số lần nếu hơn 1).
export const encode = ({ theme, cells }, strokes) => theme + strokes.toString(36) + cells.replace(/(.)\1*/g, run => 'abcdefghi'[names.indexOf(run[0])] + (run.length > 1 ? run.length : ''))
const valid = ({ theme, cells }) => Boolean(MAPS[theme]) && typeof cells === 'string' && cells.length === COLS * ROWS && [...cells].every(c => names.includes(c)) && count(cells, 't') < 2 && count(cells, 'h') < 2
export function decode(text) {
  const found = typeof text === 'string' && text.length < 400 && text.match(/^([0-5])([1-9a])((?:[a-i]\d{0,3})+)$/)
  if (!found) return null
  let cells = ''
  for (const [, kind, n] of found[3].matchAll(/([a-i])(\d*)/g)) {
    if (cells.length > COLS * ROWS) return null
    cells += names['abcdefghi'.indexOf(kind)].repeat(Number(n || 1))
  }
  const draft = { theme: Number(found[1]), cells }, strokes = parseInt(found[2], 36)
  return valid(draft) && !problem(draft) && strokes <= MAX_STROKES ? { draft, strokes, code: text } : null
}
export function readDraft(text) {
  try { const { theme, cells } = JSON.parse(text); return valid({ theme, cells }) ? { theme, cells } : null } catch { return null }
}
