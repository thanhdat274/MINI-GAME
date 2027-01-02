import test from 'node:test'
import assert from 'node:assert/strict'
import { SIZE, WORDS, dailyCrossword, enough, lettersOf } from './daily.mjs'
import { buildGrid } from './puzzles.mjs'

const shuffle = (list, text) => {
  let a = [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261)
  for (let i = list.length - 1; i > 0; i--) { a = Math.imul(a ^ a >>> 15, 1 | a) + 0x6d2b79f5 | 0; const j = (a >>> 0) % (i + 1); [list[i], list[j]] = [list[j], list[i]] }
  return list
}
test('kho từ hợp lệ', () => {
  assert.ok(WORDS.length >= 150)
  for (const w of WORDS) { assert.match(w.answer, /^[A-Z]{2,9}$/, w.display); assert.ok(w.clue, w.display) }
})
test('một năm ô chữ đều đủ từ, khớp chữ, không có chữ dính nhau ngoài câu hỏi', () => {
  for (let day = 20000; day < 20365; day++) {
    const p = dailyCrossword(day, shuffle)
    assert.ok(enough(p), 'ngày ' + day + ' có ' + p.entries.length)
    buildGrid(p)
    const s = lettersOf(p), rows = []
    for (let i = 0; i < SIZE; i++) { rows.push(s.slice(i * SIZE, (i + 1) * SIZE)); rows.push([...Array(SIZE)].map((_, r) => s[r * SIZE + i]).join('')) }
    const runs = rows.flatMap(r => r.split('.').filter(x => x.length > 1)).sort()
    assert.deepEqual(runs, p.entries.map(e => e.answer).sort())
  }
})
test('năm ngày liền trong một vòng không trùng từ', () => {
  const words = [0, 1, 2, 3, 4].flatMap(d => dailyCrossword(20000 + d, shuffle).entries.map(e => e.answer))
  assert.equal(new Set(words).size, words.length)
})
