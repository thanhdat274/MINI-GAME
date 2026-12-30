import test from 'node:test'
import assert from 'node:assert/strict'
import { makeCard, columnOf, check, missing, waiting, finish, start, advance, claim, swap, ready, replace, view, called, clean, drawOrder, speeds, CHECK, LOCK, TOTAL } from './rules.mjs'
import { words, rhyme, callText } from './calls.mjs'

const T = 1000000
const at = (g, count) => g.begin + (count - 1) * speeds[g.speed][1]

test('vé đúng kiểu: hàng năm số, cột năm số, không lặp, tăng dần trong mỗi vé', () => {
  for (let k = 0; k < 300; k++) {
    const card = makeCard(3), all = card.flat()
    assert.equal(card.length, 9)
    assert.equal(new Set(all).size, 45)
    assert.ok(all.every(n => n >= 1 && n <= 90))
    for (const row of card) {
      assert.equal(row.length, 5)
      assert.equal(new Set(row.map(columnOf)).size, 5)
    }
    for (let c = 0; c < 9; c++) assert.equal(all.filter(n => columnOf(n) === c).length, 5)
    for (let t = 0; t < 9; t += 3) for (let c = 0; c < 9; c++) {
      const own = card.slice(t, t + 3).flat().filter(n => columnOf(n) === c)
      assert.deepEqual(own, [...own].sort((a, b) => a - b))
    }
  }
  assert.equal(makeCard(1).length, 3)
  assert.equal(new Set(drawOrder()).size, 90)
})
test('đếm hàng kín, số đang chờ và lúc đủ điều kiện', () => {
  const card = makeCard(2), row = card[4]
  assert.equal(missing(card, 1, row.slice(1)), 1)
  assert.deepEqual(waiting(card, 1, row.slice(1)), [row[0]])
  assert.deepEqual(check(card, 1, row)[1].rows, [4])
  // Hai hàng phải nằm trong cùng một vé.
  assert.notEqual(missing(card, 2, [...card[0], ...card[3]]), 0)
  assert.equal(missing(card, 2, [...card[3], ...card[5]]), 0)
  assert.equal(missing(card, 3, card.slice(0, 3).flat()), 0)
  for (let goal = 1; goal < 4; goal++) {
    const order = drawOrder(), n = finish(card, goal, order)
    assert.equal(missing(card, goal, order.slice(0, n)), 0)
    assert.notEqual(missing(card, goal, order.slice(0, n - 1)), 0)
  }
})
test('hô đúng thì dò vé rồi thắng, người cùng đủ ở số đó cũng được tính', () => {
  const g = start(3, { auto: true }, [], T)
  g.cards[1] = g.cards[0]; g.done[1] = g.done[0]
  while (g.done[2] <= g.done[0]) { g.cards[2] = makeCard(2); g.done[2] = finish(g.cards[2], 1, g.order) }
  const now = at(g, g.done[0]) + 900
  assert.equal(claim(g, 0, null, now), 'win')
  assert.equal(claim(g, 0, null, now), '')
  assert.equal(claim(g, 1, null, now + 1000), 'win')
  assert.equal(claim(g, 2, null, now + 1000), '')
  assert.equal(called(g, now + 60000), g.done[0])
  assert.equal(advance(g, now + CHECK - 1), false)
  assert.ok(advance(g, now + CHECK))
  assert.equal(g.phase, 'end')
  assert.deepEqual(g.winners, [0, 1])
  const v = view(g, 2, now + CHECK)
  assert.equal(v.shown[0].rows.length >= 1, true)
  assert.equal(v.left[2] > 0, true)
})
test('hô nhầm bị khóa ba số, sót số chưa đánh dấu chỉ được nhắc', () => {
  const g = start(1, { auto: false }, [], T)
  assert.equal(claim(g, 0, [], g.begin - 1), '')
  assert.equal(claim(g, 0, g.cards[0].flat(), at(g, 1)), 'false')
  assert.equal(claim(g, 0, [], at(g, 2)), '')
  assert.equal(view(g, 0, at(g, 2)).lock, LOCK - 1)
  const now = at(g, Math.max(g.done[0], 1 + LOCK))
  assert.equal(claim(g, 0, [], now), 'miss')
  assert.equal(claim(g, 0, 'x', now), 'miss')
  assert.equal(claim(g, 0, g.cards[0].flat(), now), 'win')
})
test('máy tự hô sau khi đủ hàng, không ai hô thì ván hòa', () => {
  const g = start(30, { speed: 2 }, Array.from({ length: 29 }, (_, i) => i + 1), T)
  const best = Math.min(...g.done.slice(1))
  assert.equal(advance(g, at(g, best)), false)
  // Gọi lại sau rất lâu cũng cho kết quả như gọi đều đặn.
  assert.ok(advance(g, at(g, 90) + 60000))
  assert.equal(g.phase, 'end')
  assert.ok(g.winners.length && g.winners.every(i => g.done[i] <= g.stop))
  assert.ok(g.stop >= best && g.stop <= best + 2)
  const solo = start(1, {}, [], T)
  assert.equal(advance(solo, at(solo, 90) + 1000), false)
  assert.ok(advance(solo, at(solo, 90) + 60000))
  assert.deepEqual([solo.phase, solo.stop, solo.winners.length], ['end', TOTAL, 0])
})
test('đổi vé, sẵn sàng và máy ngồi thay', () => {
  const g = start(3, {}, [2], T), old = g.cards[0]
  assert.ok(swap(g, 0, T + 100))
  assert.notDeepEqual(g.cards[0], old)
  assert.equal(g.done[0], finish(g.cards[0], 1, g.order))
  assert.ok(ready(g, 0, T + 200))
  assert.equal(swap(g, 0, T + 300), false)
  assert.equal(ready(g, 0, T + 300), false)
  assert.ok(g.begin > T + 9000)
  assert.ok(ready(g, 1, T + 400))
  assert.equal(g.begin, T + 1900)
  assert.equal(swap(g, 1, g.begin + 1), false)
  const late = at(g, 80)
  g.bots = []
  replace(g, 1, late)
  assert.equal(advance(g, late + 2000), false)
  assert.ok(advance(g, late + 2600))
  assert.deepEqual(g.winners, [1])
})
test('không lộ số sắp gọi và vé người khác', () => {
  const g = start(4, {}, [], T), v = view(g, 0, at(g, 5))
  assert.deepEqual(v.called, g.order.slice(0, 5))
  for (const k of ['order', 'cards', 'done', 'react']) assert.equal(v[k], undefined)
  assert.equal(v.left, null)
  assert.equal(view(g, 0, T).phase, 'ready')
  assert.deepEqual(view(g, 0, T).called, [])
  assert.deepEqual(clean({ tickets: 9, goal: 'a', speed: -1, auto: 1 }), { tickets: 2, goal: 1, speed: 1, auto: false })
})
test('đọc số tiếng Việt', () => {
  assert.deepEqual([1, 5, 10, 11, 14, 15, 20, 21, 35, 44, 90].map(words),
    ['một', 'năm', 'mười', 'mười một', 'mười bốn', 'mười lăm', 'hai mươi', 'hai mươi mốt', 'ba mươi lăm', 'bốn mươi bốn', 'chín mươi'])
  for (let n = 1; n <= 90; n++) assert.ok(rhyme(n) && callText(n, true).endsWith(words(n)))
})
