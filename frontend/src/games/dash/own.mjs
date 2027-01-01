// Đường vượt chướng ngại tự vẽ: 10 ô liền nhau, mỗi ô một chướng ngại. Hàm thuần.
// Bản vẽ: { theme, cells } với `cells` là 10 chữ số, 0 là ô trống.
import { courses } from './rules.mjs'

export const SLOTS = 10, LEAST = 4
export const kinds = [['', '⬜', 'Xóa ô'], ['hammer', '🔨', 'Búa quay'], ['tiles', '🟪', 'Gạch sập'], ['ball', '🔴', 'Bóng lăn'], ['bridge', '🌉', 'Cầu lật']]
export const empty = ({ theme = 0 } = {}) => ({ theme, cells: '0'.repeat(SLOTS) })
export const sample = () => ({ theme: 2, cells: '1203410230' })
export const has = ({ cells }, i, kind) => kind > 0 && Number(cells[i]) === kind
export function put(draft, i, kind, on = true) {
  const next = draft.cells.slice(0, i) + (on ? kind : 0) + draft.cells.slice(i + 1)
  return next === draft.cells ? draft : { ...draft, cells: next }
}
export function problem({ cells }) {
  const n = [...cells].filter(c => c !== '0').length
  return n < LEAST ? 'Đặt ít nhất ' + LEAST + ' chướng ngại, đang có ' + n + '.' : null
}
export const toCourse = ({ theme, cells }) => ({ theme, list: [...cells.replace(/0+$/, '')].map(c => kinds[c][0]) })
// Mã trong link: cảnh, 10 ô, rồi thời gian của người vẽ (phần trăm giây).
export const encode = ({ theme, cells }, time) => theme + cells + '-' + Math.round(time * 100).toString(36)
const valid = ({ theme, cells }) => Boolean(courses[theme]) && typeof cells === 'string' && /^[0-4]{10}$/.test(cells)
export function decode(text) {
  const found = typeof text === 'string' && text.match(/^([0-6])([0-4]{10})-([0-9a-z]{2,4})$/)
  if (!found) return null
  const draft = { theme: Number(found[1]), cells: found[2] }, time = parseInt(found[3], 36) / 100
  return valid(draft) && !problem(draft) && time > 5 && time < 48 ? { draft, time, code: text } : null
}
export function readDraft(text) {
  try { const { theme, cells } = JSON.parse(text); return valid({ theme, cells }) ? { theme, cells } : null } catch { return null }
}
