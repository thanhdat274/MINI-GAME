import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as r from './rules.mjs'

const { ALL } = r
const best = (standing, keep) => r.simulate(standing, r.botShot(standing, 'hard', () => 0.5), keep)
const wide = { x: 0.42, a: 0.06, p: 0.8, s: 0 }
// Dựng bảng điểm từ danh sách số ky mỗi lần ném.
function sheetOf(rolls, frames = 10) {
  const sheet = []
  for (const n of rolls) {
    const at = sheet.at(-1)
    if (!at || r.frameDone(at, sheet.length === frames)) sheet.push([n]); else at.push(n)
  }
  return sheet
}

test('tính điểm đúng luật mười ky', () => {
  const total = rolls => r.totalOf(sheetOf(rolls)), last = rolls => r.runningScores(sheetOf(rolls), 10).at(-1)
  for (const [rolls, score] of [
    [Array(12).fill(10), 300], [Array(21).fill(5), 150], [Array(20).fill(0), 0], [Array(20).fill(4), 80],
    [[10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1], 167]
  ]) assert.deepEqual([total(rolls), last(rolls)], [score, score])
  assert.deepEqual(r.runningScores(sheetOf([10, 3]), 10), [null, null])
  assert.deepEqual(r.runningScores(sheetOf([10, 3, 4, 5, 5]), 10), [17, 24, null])
  assert.equal(r.totalOf(sheetOf([10, 3])), 16)
  assert.equal(r.totalOf(sheetOf([10, 10, 10, 10, 10], 3)), 90)
})

test('ký hiệu X, / và – ở cả lượt cuối', () => {
  for (const [frame, marks] of [[[10], 'X'], [[7, 3], '7/'], [[0, 10], '–/'], [[4, 0], '4–'], [[10, 10, 10], 'XXX'], [[10, 3, 7], 'X3/'], [[10, 0, 10], 'X–/'], [[7, 3, 10], '7/X'], [[10, 10, 4], 'XX4']])
    assert.equal(r.marksOf(frame).join(''), marks)
  assert.deepEqual([r.strikesOf([[10], [10, 10, 10]]), r.sparesOf([[7, 3], [5, 5, 1]])], [4, 2])
})

test('mô phỏng luôn ra cùng kết quả và không đổi giữa các bản', () => {
  const shot = r.cleanShot({ x: 0.2, a: -0.0123, p: 0.8, s: -0.5 })
  const a = r.simulate(ALL, shot, true), b = r.simulate(ALL, shot, true)
  assert.deepEqual(a, b)
  assert.equal(r.simulate(ALL, shot).left, a.left)
  assert.ok(a.frames.length < 9 * 60 && a.frames.every(f => f.length === 22 && f.every(Number.isFinite)))
  // Hàm lượng giác và lũy thừa có thể lệch nhau giữa các trình duyệt.
  assert.ok(!/Math\.(?!sqrt|max|min|round|floor|random)/.test(readFileSync(new URL('./rules.mjs', import.meta.url), 'utf8')))
})

test('bóng rơi rãnh thì không đổ ky, ném thẳng góc đẹp thì đổ hết', () => {
  const out = r.simulate(ALL, wide)
  assert.deepEqual([out.gutter, out.left], [true, ALL])
  assert.equal(best(ALL).left, 0)
  // Đối xứng hai bên.
  const left = r.simulate(ALL, { x: 0.1, a: -0.002, p: 0.8, s: -0.3 }), right = r.simulate(ALL, { x: -0.1, a: 0.002, p: 0.8, s: 0.3 })
  assert.ok(Math.abs(r.countOf(left.left) - r.countOf(right.left)) <= 2)
})

test('cú ném sai bị từ chối, hết giờ thì mất lần ném', () => {
  const m = r.newMatch()
  for (const bad of [undefined, {}, { ...wide, p: 0.1 }, { ...wide, p: 2 }, { ...wide, x: 'a' }, { ...wide, s: NaN }]) assert.equal(r.bowl(m, bad), null)
  assert.deepEqual([r.cleanShot({ x: 9, a: -9, p: 1, s: 5 }).x, r.cleanShot({ x: 9, a: 0, p: 1, s: 5 }).s], [r.MOVE, 1])
  const late = r.bowl(m, null)
  assert.deepEqual([late.kind, late.down, late.match.sheet[0], late.match.standing], ['late', 0, [[0]], ALL])
})

test('nhiều người: ném hết lượt mới đổi người, đủ lượt thì chọn người thắng', () => {
  let m = r.newMatch({ players: 3, frames: 3, first: 1 })
  const order = []
  while (!m.done) { order.push(m.turn); m = r.bowl(m, m.turn === 2 ? r.botShot(m.standing, 'hard', () => 0.5) : wide).match }
  assert.deepEqual(order.filter((p, i) => p !== order[i - 1]), [1, 2, 0, 1, 2, 0, 1, 2, 0])
  assert.deepEqual([m.winners, m.sheet.map(s => s.length), r.totalOf(m.sheet[0])], [[2], [3, 3, 3], 0])
  let tie = r.newMatch({ players: 2, frames: 3 })
  while (!tie.done) tie = r.bowl(tie, null).match
  assert.deepEqual(tie.winners, [0, 1])
})

test('một ván toàn strike có 12 lần ném, dựng lại ky ở lượt cuối', () => {
  let m = r.newMatch()
  while (!m.done) { assert.equal(m.standing, ALL); m = r.bowl(m, r.botShot(m.standing, 'hard', () => 0.5)).match }
  assert.deepEqual([m.n, r.totalOf(m.sheet[0])], [12, 300])
})

test('có người rời thì bỏ qua lượt, còn một người thì xong ván', () => {
  let m = r.bowl(r.newMatch({ players: 3, frames: 3 }), wide).match
  m = r.dropOut(m, 0)
  assert.deepEqual([m.turn, m.standing, m.done], [1, ALL, false])
  m = r.dropOut(m, 2)
  assert.deepEqual([m.done, m.winners], [true, [1]])
})

test('nhận ra ky tách đôi', () => {
  // Bóng đầu trượt hết, bóng sau đổ cả 10 ky là spare.
  const good = { x: 0, a: 0, p: 0.8, s: 0 }
  let strike
  for (let a = -0.02; a < 0.02 && !strike; a += 0.0005) if (!r.simulate(r.ALL, r.cleanShot({ ...good, a })).left) strike = { ...good, a }
  assert.equal(r.bowl(r.newMatch(), strike).kind, 'strike')
  assert.equal(r.bowl(r.bowl(r.newMatch(), null).match, strike).kind, 'spare')
  const split = pins => r.isSplit(r.maskOf(pins))
  assert.deepEqual([[7, 10], [3, 10], [5, 7]].map(split), [true, true, true])
  assert.deepEqual([[10], [1, 7, 10], [2, 4, 5], [6, 10]].map(split), [false, false, false, false])
})

test('chặng thử thách nào cũng dọn sạch được', () => {
  assert.equal(new Set(r.STAGES.map(s => s.id)).size, r.STAGES.length)
  for (const { name, pins } of r.STAGES) {
    let ok = 0
    for (const s of [-1, -0.5, 0, 0.5, 1]) for (const p of [0.8, 1]) for (const x of [-0.35, 0, 0.35]) for (let a = -0.06; a <= 0.06; a += 0.002)
      if (!r.simulate(r.maskOf(pins), r.cleanShot({ x, a, p, s })).left) ok++
    assert.ok(ok >= 8, name + ' ' + ok)
  }
  assert.deepEqual([1, 2, 3].map(r.stageStars), [3, 2, 1])
})

test('máy khó ném hơn máy vừa, máy vừa hơn máy dễ', () => {
  let seed = 7
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const [easy, medium, hard] = r.LEVELS.map(({ id }) => {
    let points = 0
    for (let g = 0; g < 25; g++) { let m = r.newMatch(); while (!m.done) m = r.bowl(m, r.botShot(m.standing, id, random)).match; points += r.totalOf(m.sheet[0]) }
    return points / 25
  })
  assert.ok(easy < medium - 15 && medium < hard - 15, [easy, medium, hard].join())
  assert.ok(easy > 50 && hard < 240, [easy, medium, hard].join())
})

test('dọn ky lẻ: thế ky khó dần, không lặp liền nhau, thế nào cũng dọn được', async () => {
  const { spareRack, sparePoints, maskOf, simulate, cleanShot, SPOTS } = await import('./rules.mjs')
  let last = null
  const seen = new Map()
  for (let n = 0; n < 600; n++) {
    const pins = spareRack(Math.floor(n / 30), Math.random, last)
    assert.notEqual(String(pins), String(last))
    seen.set(String(pins), pins)
    last = pins
  }
  assert.ok(sparePoints(spareRack(0, () => 0.5), 0) < sparePoints(spareRack(30, () => 0.5), 0))
  for (const pins of seen.values()) {
    let ok = false
    for (const p of [0.6, 0.8, 1]) for (const x of [-0.4, -0.2, 0, 0.2, 0.4]) for (let t = -0.62; t <= 0.62 && !ok; t += 0.01)
      ok = !simulate(maskOf(pins), cleanShot({ x, a: (t - x) / SPOTS[0][1], p, s: 0 })).left
    assert.ok(ok, 'Không dọn được ky ' + pins)
  }
})
