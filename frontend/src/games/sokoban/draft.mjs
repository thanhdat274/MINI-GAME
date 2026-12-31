// Tự vẽ màn Đẩy thùng: bản vẽ, kiểm tra và đóng gói vào link. Hàm thuần, không đụng React hay DOM.
// Bản vẽ: { cols, rows, cells } với `cells` là chuỗi ký tự như bản đồ trong rules.mjs. Viền ngoài luôn là tường.
import { MAX_MOVES, mapOf } from './rules.mjs'

export const sizes = [[7, 7, 'Nhỏ'], [9, 7, 'Vừa'], [9, 9, 'Lớn']]
export const MAX_BOXES = 8
const kinds = ' #.$@*+'
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

export const isEdge = ({ cols, rows }, i) => i % cols === 0 || i % cols === cols - 1 || i < cols || i >= cols * (rows - 1)
export function blank(cols, rows) {
  const draft = { cols, rows }
  return { ...draft, cells: Array.from({ length: cols * rows }, (_, i) => isEdge(draft, i) ? '#' : ' ').join('') }
}
export const sample = () => ({ cols: 7, rows: 7, cells: '#######' + '#  .  #' + '# #$# #' + '#  @  #' + '# #$# #' + '#  .  #' + '#######' })

const goalAt = c => '.*+'.includes(c)
export const has = (c, tool) => tool === 'wall' ? c === '#' : tool === 'goal' ? goalAt(c) : tool === 'box' ? '$*'.includes(c) : tool === 'man' ? '@+'.includes(c) : c === ' '
// Đặt hoặc gỡ một món ở ô `i`. Thùng và người đứng được trên chỗ đặt, và chỉ có một người.
export function put(draft, i, tool, on = true) {
  if (!Number.isInteger(i) || i < 0 || i >= draft.cells.length || isEdge(draft, i)) return draft
  const cells = [...draft.cells], c = cells[i]
  if (tool === 'wall') cells[i] = on ? '#' : ' '
  else if (tool === 'floor') cells[i] = ' '
  else if (tool === 'goal') cells[i] = has(c, 'box') ? on ? '*' : '$' : has(c, 'man') ? on ? '+' : '@' : on ? '.' : ' '
  else if (tool === 'box') cells[i] = on ? goalAt(c) ? '*' : '$' : goalAt(c) ? '.' : ' '
  else if (tool === 'man') {
    if (on) {
      const old = cells.findIndex(c => has(c, 'man'))
      if (old >= 0) cells[old] = goalAt(cells[old]) ? '.' : ' '
    }
    cells[i] = on ? goalAt(c) ? '+' : '@' : goalAt(c) ? '.' : ' '
  }
  const next = cells.join('')
  return next === draft.cells ? draft : { ...draft, cells: next }
}

// Màn chơi được dựng từ bản vẽ. `par` là số bước người ra đề đã đi, 0 khi chưa giải.
export function toLevel(draft, par = 0) {
  const rows = Array.from({ length: draft.rows }, (_, y) => draft.cells.slice(y * draft.cols, (y + 1) * draft.cols))
  return { id: 'own:' + draft.cols + ':' + draft.cells + ':' + par, tier: 'own', number: 0, par, rows }
}

// Câu nhắc khi bản vẽ chưa chơi được, hoặc null khi đã ổn.
export function problem(draft) {
  const count = tool => [...draft.cells].filter(c => has(c, tool)).length
  const boxes = count('box'), goals = count('goal')
  if (!count('man')) return 'Đặt người đẩy vào một ô.'
  if (!boxes) return 'Đặt ít nhất một thùng.'
  if (boxes > MAX_BOXES) return 'Nhiều nhất ' + MAX_BOXES + ' thùng.'
  if (boxes !== goals) return 'Có ' + boxes + ' thùng nhưng ' + goals + ' chỗ đặt. Hai số phải bằng nhau.'
  if (!/[$]/.test(draft.cells)) return 'Thùng đã nằm sẵn hết trong chỗ đặt.'
  const map = mapOf(toLevel(draft))
  if ([...map.goals, ...map.boxes].some(cell => !map.floor.has(cell))) return 'Có thùng hoặc chỗ đặt bị tường bít kín, người không tới được.'
  if (map.boxes.some(cell => !map.alive.has(cell))) return 'Có thùng nằm ở ô không thể đẩy tới chỗ đặt.'
  return null
}

// Mã trong link: cỡ bàn, số bước của người ra đề (3 ký tự), rồi mỗi ký tự là hai ô.
export function encode(draft, par) {
  const size = sizes.findIndex(([cols, rows]) => cols === draft.cols && rows === draft.rows)
  let text = String(size) + par.toString(36).padStart(3, '0')
  for (let i = 0; i < draft.cells.length; i += 2) text += alphabet[kinds.indexOf(draft.cells[i]) * 7 + Math.max(0, kinds.indexOf(draft.cells[i + 1] ?? ' '))]
  return text
}
export function decode(text) {
  if (typeof text !== 'string' || !/^[0-2][0-9a-z]{3}[\w-]+$/.test(text)) return null
  const [cols, rows] = sizes[text[0]], total = cols * rows, par = parseInt(text.slice(1, 4), 36)
  if (text.length !== 4 + Math.ceil(total / 2) || par < 1 || par > MAX_MOVES) return null
  let cells = ''
  for (const c of text.slice(4)) {
    const n = alphabet.indexOf(c)
    if (n >= 49) return null
    cells += kinds[Math.floor(n / 7)] + kinds[n % 7]
  }
  const draft = { cols, rows, cells: cells.slice(0, total) }
  if ([...draft.cells].some((c, i) => isEdge(draft, i) && c !== '#') || [...draft.cells].filter(c => has(c, 'man')).length !== 1 || problem(draft)) return null
  return { draft, level: toLevel(draft, par) }
}
export function readDraft(text) {
  try {
    const { cols, rows, cells } = JSON.parse(text)
    if (!sizes.some(([c, r]) => c === cols && r === rows) || typeof cells !== 'string' || cells.length !== cols * rows) return null
    const draft = { cols, rows, cells }
    return [...cells].every((c, i) => kinds.includes(c) && (!isEdge(draft, i) || c === '#')) && [...cells].filter(c => has(c, 'man')).length < 2 ? draft : null
  } catch { return null }
}
