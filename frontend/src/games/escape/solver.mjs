// Chỉ dùng trong kiểm thử, không nằm trong bản chạy trên trình duyệt.
import { check, orders, walkOf } from './rules.mjs'

// Người chơi giả: chỉ đọc những gì `view` cho thấy, tự suy ra đáp án như người thật.
export function solve(lock, v, tried) {
  const notes = v.items.filter(i => i.kind === 'note' && i.type === lock.type)
  if (notes.length < lock.parts && lock.type !== 'door') return null
  const { face } = lock
  if (lock.type === 'key') return v.items.filter(i => i.kind === 'tool' && !i.used).map(i => i.id).find(id => !tried.has(lock.spot + id))
  if (lock.type === 'door') {
    const pieces = v.items.filter(i => i.kind === 'piece')
    return pieces.length < lock.parts ? null : face.symbols.map(s => pieces.find(p => p.shape === s).digit).join('')
  }
  if (lock.type === 'cipher') {
    const value = {}, facts = notes.flatMap(n => n.facts)
    for (let k = 0; k < facts.length; k++) for (const [s, from, n] of facts) if (!from) value[s] = n; else if (from in value) value[s] = value[from] + n
    if (!face.symbols.every(s => value[s] >= 0 && value[s] < 10)) throw Error('Thiếu giá trị ký hiệu')
    return face.symbols.map(s => value[s]).join('')
  }
  if (lock.type === 'order') {
    const all = orders(face.things, notes.flatMap(n => n.facts))
    if (all.length !== 1) throw Error('Phải có đúng một thứ tự')
    return all[0].map(s => face.things.indexOf(s)).join('')
  }
  if (lock.type === 'path') return walkOf(notes.find(n => n.map).map.dirs, notes.find(n => n.rule)?.rule)
  if (lock.type === 'clock') return String((notes.reduce((t, n) => t + (n.when ?? 0) + (n.shift ?? 0) + (n.fast ?? 0), 0) + 720) % 720)
  const n = (face.lit ?? face.weights)?.length
  if (n) {
    for (let k = 0; k < 2 ** n; k++) { const a = k.toString(2).padStart(n, '0'); if (check(lock, a)) return a }
    throw Error('Không có cách mở')
  }
  return face.symbols.map(s => v.stickers.filter(x => x[0] === s).length).join('')
}
