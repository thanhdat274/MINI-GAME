// Đường đua tự vẽ: bản vẽ trên lưới 8×7, kiểm tra và đóng gói vào link. Hàm thuần.
// Bản vẽ: { theme, path: [ô theo thứ tự chạy], marks: { ô: loại vật } }. Ô cuối nằm cạnh ô đầu là đường khép kín.
import { setOwn, tracks } from './rules.mjs'

export const COLS = 8, ROWS = 7, LEAST = 10, MOST_MARKS = 12
const CELL = 44
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
export const marks = [['⚡', 'Tăng tốc'], ['🟤', 'Lún'], ['🔥', 'Dung nham'], ['🪨', 'Đá lở'], ['💨', 'Gió']]

const near = (a, b) => Math.abs(a % COLS - b % COLS) + Math.abs(Math.floor(a / COLS) - Math.floor(b / COLS)) === 1
export const closed = ({ path }) => path.length >= LEAST && near(path[0], path.at(-1))
export const empty = ({ theme = 0 } = {}) => ({ theme, path: [], marks: {} })
export const sample = () => ({ theme: 0, path: [9, 10, 11, 19, 20, 12, 13, 14, 22, 30, 38, 46, 45, 44, 36, 35, 43, 42, 41, 33, 25, 17], marks: { 13: 0, 30: 1, 44: 0, 33: 3 } })

// Bỏ vật nằm ngoài đường hoặc sát vạch xuất phát.
const tidy = draft => ({ ...draft, marks: Object.fromEntries(Object.entries(draft.marks).filter(([cell]) => draft.path.indexOf(Number(cell)) > 1)) })
export function road(draft, cell, first) {
  const { path } = draft, at = path.indexOf(cell)
  if (!path.length) return { ...draft, path: [cell] }
  if (at === 0 && closed(draft)) return draft
  // Chạm vào ô cũ thì cắt đường tới đó, kéo lùi một ô thì gỡ ô vừa vẽ.
  if (at >= 0) return first && at < path.length - 1 || at === path.length - 2 ? tidy({ ...draft, path: path.slice(0, at + 1) }) : draft
  // Kéo nhanh qua nhiều ô cùng hàng hoặc cùng cột thì nối đủ các ô ở giữa.
  const last = path.at(-1), dx = cell % COLS - last % COLS, dy = Math.floor(cell / COLS) - Math.floor(last / COLS)
  if (dx && dy) return draft
  const next = [...path], by = dx ? Math.sign(dx) : Math.sign(dy) * COLS
  for (let c = last + by; ; c += by) {
    if (path.includes(c)) return draft
    next.push(c)
    if (c === cell) return { ...draft, path: next }
  }
}
export function mark(draft, cell, kind, on = true) {
  if (draft.path.indexOf(cell) < 2) return draft
  const list = { ...draft.marks }
  if (on) list[cell] = kind
  else delete list[cell]
  return Object.keys(list).length > MOST_MARKS ? draft : { ...draft, marks: list }
}
export function problem(draft) {
  if (!draft.path.length) return 'Kéo tay qua các ô để vẽ đường chạy.'
  if (draft.path.length < LEAST) return 'Đường còn ngắn: ' + draft.path.length + '/' + LEAST + ' ô.'
  if (!closed(draft)) return 'Kéo đường về cạnh ô xuất phát để khép kín.'
  return null
}

// Đường chơi được dựng từ bản vẽ, đưa vào `setOwn` trong rules.mjs.
export function toMap(draft) {
  const at = cell => [(cell % COLS - (COLS - 1) / 2) * CELL, (Math.floor(cell / COLS) - (ROWS - 1) / 2) * CELL]
  return {
    name: 'Đường tự vẽ', theme: draft.theme, path: draft.path.map(cell => [...at(cell), CELL / 2]),
    marks: Object.entries(draft.marks).map(([cell, kind], i) => [...at(Number(cell)), kind === 0 || kind === 4 ? 0 : i % 2 ? 3 : -3, kind])
  }
}

// Mã trong link: cảnh, các ô của đường, các vật, rồi thời gian của người vẽ (phần trăm giây).
export function encode(draft, time) {
  return draft.theme + draft.path.map(c => alphabet[c]).join('') + '-' + Object.entries(draft.marks).map(([c, k]) => alphabet[c] + k).join('') + '-' + Math.round(time * 100).toString(36)
}
export function decode(text) {
  const found = typeof text === 'string' && text.match(/^([0-7])([A-Za-z0-9]{10,56})-((?:[A-Za-z0-9][0-4]){0,12})-([0-9a-z]{2,5})$/)
  if (!found) return null
  const draft = { theme: Number(found[1]), path: [...found[2]].map(c => alphabet.indexOf(c)), marks: {} }
  for (const [c, kind] of found[3].match(/../g) || []) draft.marks[alphabet.indexOf(c)] = Number(kind)
  const time = parseInt(found[4], 36) / 100
  return valid(draft) && !problem(draft) && time > 10 && time < 900 ? { draft, time, code: text } : null
}
// Dựng đường từ mã trong link, dùng ở phòng online. Trả về mã, hoặc '' nếu hỏng.
export function lay(text) {
  const found = decode(text)
  if (found) setOwn(toMap(found.draft), text)
  return found ? text : ''
}
function valid({ theme, path, marks }) {
  return Number.isInteger(theme) && Boolean(tracks[theme]) && Array.isArray(path) && new Set(path).size === path.length
    && path.every((c, i) => Number.isInteger(c) && c >= 0 && c < COLS * ROWS && (!i || near(c, path[i - 1])))
    && Object.entries(marks).every(([c, kind]) => path.indexOf(Number(c)) > 1 && [0, 1, 2, 3, 4].includes(kind)) && Object.keys(marks).length <= MOST_MARKS
}
export function readDraft(text) {
  try { const { theme, path, marks } = JSON.parse(text); return valid({ theme, path, marks }) ? { theme, path, marks } : null } catch { return null }
}
