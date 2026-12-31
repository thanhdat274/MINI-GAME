import test from 'node:test'
import assert from 'node:assert/strict'
import { solve } from './solver.mjs'
import { act, build, check, clockText, daily, elapsed, FINE, holds, levels, linesOf, pack, press, random, start, starsOf, themes, tick, unpack, view, walkOf } from './rules.mjs'

function play(g) {
  const tried = new Set(), order = []
  for (const s of themes[g.theme].spots) if (!view(g).locks.some(l => l.spot === s.id)) assert.ok(act(g, 0, { type: 'search', spot: s.id }, 1).ok)
  for (let turn = 0; turn < 60 && g.phase === 'play'; turn++) {
    const v = view(g)
    let moved = false
    for (const lock of v.locks.filter(l => !l.open)) {
      const answer = solve(lock, v, tried)
      if (answer == null) continue
      const res = act(g, 0, { type: 'try', spot: lock.spot, answer }, 1)
      if (lock.type !== 'key') assert.ok(res.ok, lock.type + ' ' + answer)
      else if (!res.ok) tried.add(lock.spot + answer)
      if (res.ok) order.push(lock.spot)
      moved = true
      break
    }
    if (!moved) return null
  }
  return order
}

test('mọi phòng sinh ra đều giải được chỉ bằng thứ nhìn thấy', () => {
  const kinds = new Set()
  for (let theme = 0; theme < themes.length; theme++) for (const { id: level, locks } of levels) for (let i = 0; i < 250; i++) {
    const g = start({ theme, level, seed: 'thu-' + i, timed: false, now: 0 })
    const order = play(g)
    assert.ok(order, `kẹt ở phòng ${theme}, mức ${level}, hạt ${i}`)
    assert.equal(g.winner, 0)
    // Phải mở hết khóa mới ra được cửa.
    assert.equal(order.length, locks + 1)
    assert.equal(order.at(-1), 'door')
    view(g).locks.forEach(l => kinds.add(l.type))
  }
  assert.deepEqual([...kinds].sort(), ['cipher', 'clock', 'count', 'door', 'key', 'order', 'path', 'switch', 'weights'])
})

test('đáp án có sẵn luôn mở được khóa và không ổ nào mở sẵn', () => {
  for (let i = 0; i < 300; i++) {
    const room = build(i % 4, i % 3, 'x' + i)
    for (const lock of room.locks) {
      assert.ok(check(lock, lock.answer), lock.type)
      for (const bad of ['', null, undefined, 5, [], {}, 'x'.repeat(30)]) assert.equal(check(lock, bad), false)
    }
    const spots = room.items.map(x => x.at)
    assert.ok(spots.every(s => s in room.inside))
    assert.ok(room.stickers.every(([, x, y]) => x > 15 && x < 585 && y > 100 && y < 520))
  }
})

test('cùng hạt giống ra cùng phòng, khác hạt giống thì khác', () => {
  assert.deepEqual(build(1, 2, 'a'), build(1, 2, 'a'))
  const doors = new Set(Array.from({ length: 200 }, (_, i) => build(0, 2, 's' + i).locks.at(-1).answer))
  assert.ok(doors.size > 190)
  const rnd = random('phan-bo'), sum = Array.from({ length: 5000 }, rnd).reduce((a, b) => a + b)
  assert.ok(sum > 2350 && sum < 2650)
  assert.deepEqual(daily('2026-01-02'), daily('2026-01-02'))
})

test('view không để lộ hạt giống, đáp án hay manh mối chưa mở', () => {
  for (let i = 0; i < 60; i++) {
    const g = start({ theme: i % 4, level: i % 3, seed: 'bi-mat-' + i, now: 0 }), v = view(g), text = JSON.stringify(v)
    assert.ok(!text.includes('bi-mat'))
    assert.ok(!text.includes('answer') && !text.includes('needs') && !text.includes('solution'))
    assert.deepEqual(v.items, [])
    const spot = themes[g.theme].spots.find(s => !v.locks.some(l => l.spot === s.id)).id
    act(g, 0, { type: 'search', spot }, 1)
    assert.ok(view(g).items.every(x => x.at === spot && !('for' in x) && !('junk' in x)))
  }
})

test('không lục được chỗ khóa, không dùng được món chưa có', () => {
  const g = start({ theme: 0, level: 1, seed: 'k', now: 0 }), room = build(0, 1, 'k')
  const key = room.locks.find(l => l.type === 'key')
  assert.equal(act(g, 0, { type: 'search', spot: room.locks[0].spot }, 1), null)
  assert.equal(act(g, 0, { type: 'try', spot: key.spot, answer: key.answer }, 1), null)
  for (const bad of [null, {}, { type: 'search', spot: 'constructor' }, { type: 'search', spot: 3 }, { type: 'try', spot: 'khong-co' }, { type: 'hint', spot: 'khong-co' }]) assert.equal(act(g, 0, bad, 1), null)
  assert.equal(g.penalty, 0)
})

test('thử sai cộng 10 giây, hết giờ thì thua', () => {
  const g = start({ theme: 0, level: 0, seed: 'gio', now: 0 }), limit = levels[0].limit * 60000
  assert.equal(act(g, 0, { type: 'try', spot: 'door', answer: 'sai' }, 1000).ok, false)
  assert.equal(elapsed(g, 1000), 1000 + FINE)
  assert.equal(tick(g, limit - FINE - 1), false)
  assert.equal(act(g, 0, { type: 'try', spot: 'door', answer: build(0, 0, 'gio').locks.at(-1).answer }, limit - FINE), null)
  assert.equal(g.winner, 99)
  assert.equal(view(g).stars, 0)
  assert.equal(view(g).solution.length, levels[0].locks + 1)
  const free = start({ theme: 0, level: 0, seed: 'gio', timed: false, now: 0 })
  assert.equal(tick(free, limit * 10), false)
})

test('gợi ý chỉ chỗ trước, rồi cách làm, rồi đáp án, và có giới hạn', () => {
  for (let i = 0; i < 40; i++) {
    const g = start({ theme: i % 4, level: 2, seed: 'goi-y' + i, now: 0 })
    const first = act(g, 0, { type: 'hint', spot: 'door' }, 1)
    assert.match(first.text, /Hãy mở khóa/)
    act(g, 0, { type: 'hint', spot: 'door' }, 1)
    assert.equal(g.hints.length, 1, 'gợi ý trùng không tốn lượt')
  }
  const g = start({ theme: 0, level: 0, seed: 'het', now: 0 }), room = build(0, 0, 'het')
  const lock = room.locks.find(l => !l.needs.length)
  const texts = [1, 2, 3].map(() => act(g, 0, { type: 'hint', spot: lock.spot }, 1).text)
  assert.equal(new Set(texts).size, 3)
  assert.equal(act(g, 0, { type: 'hint', spot: lock.spot }, 1).text, texts[2])
  assert.equal(g.hints.length, 3)
  play(g)
  assert.equal(starsOf(g), 2)
})

test('ván lưu dở mở lại được, dữ liệu hỏng thì bỏ', () => {
  const g = start({ theme: 2, level: 1, seed: 'luu', now: 1000 }), room = build(2, 1, 'luu')
  const spot = themes[2].spots.find(s => !room.locks.some(l => l.spot === s.id)).id
  act(g, 0, { type: 'search', spot }, 2000)
  const back = unpack(pack(g, 61000), 1e9)
  assert.equal(elapsed(back, 1e9), 60000)
  assert.deepEqual(back.open, [spot])
  for (const bad of ['', 'null', '{}', '[]', pack(g, 61000).replace(spot, 'la'), pack(g, 1e9)]) assert.equal(unpack(bad, 1e9), null)
})

test('luật nhỏ: công tắc, thứ tự, giờ, lời nhắn', () => {
  assert.equal(press(5, '00000', 0), '11000')
  assert.equal(press(3, '000000000', 4), '010111010')
  assert.equal(press(3, '000000', 3), '100110')
  assert.ok(holds(['gap', 'a', 'c'], ['a', 'b', 'c']))
  assert.equal(walkOf('UUR', 'back'), 'LDD')
  assert.equal(clockText(0), '12:00')
  assert.equal(clockText(65), '1:05')
  for (let i = 0; i < 200; i++) for (const item of build(i % 4, i % 3, 'chu' + i).items) if (item.kind === 'note') {
    const lines = linesOf(item)
    assert.ok(lines.length || item.map)
    assert.ok(lines.every(l => l && !/undefined|NaN|null/.test(l)))
  }
})

test('mã đồ vật và chỗ đứng trong mỗi phòng không trùng', () => {
  for (const t of themes) {
    assert.equal(new Set(t.spots.map(s => s.id)).size, 12)
    assert.equal(new Set([...t.spots.map(s => s.at), t.host]).size, 13)
    // Cửa chiếm hàng B và C ở cột của nó.
    assert.ok(t.spots.every(s => +s.at[1] !== t.door || !'BC'.includes(s.at[0])), t.id)
    assert.ok(t.spots.filter(s => s.tool).length >= 7)
  }
})
