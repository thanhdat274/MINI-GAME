// Bản đồ tự đổi theo số người của các game online.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as penguin from './games/penguin/rules.mjs'
import * as ocean from './games/ocean/rules.mjs'
import * as pirates from './games/pirates/rules.mjs'
import * as chase from './games/chase/rules.mjs'
import * as timber from './games/timber/rules.mjs'
import * as stick from './games/stick/rules.mjs'

const rising = list => list.every((v, i) => !i || v >= list[i - 1]) && list.at(-1) > list[0]
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i)

test('Chim cánh cụt: sân lớn dần, mọi chim đứng trên băng và không chồng lên nhau', () => {
  assert.ok(rising(range(2, 16).map(n => penguin.start(n, 0).radius)))
  for (const n of range(2, 16)) for (const arena of ['classic', 'donut', 'bumper']) {
    const g = penguin.start(n, 0, 1, arena), posts = penguin.bumpers(g)
    g.pieces.forEach((p, i) => {
      const d = Math.hypot(p.x, p.y)
      assert.ok(d + penguin.size < g.radius && d - penguin.size > penguin.hole(g))
      if (arena === 'bumper') for (const [x, y] of posts) assert.ok(Math.hypot(p.x - x, p.y - y) > penguin.size + penguin.BUMPER_R - 1, n + ' chim')
      for (const q of g.pieces.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= 2 * penguin.size)
    })
  }
  const old = penguin.start(4, 0); delete old.full
  assert.equal(penguin.full(old), penguin.R)
})

test('Cá lớn: biển online rộng theo số người, chơi một mình giữ nguyên', () => {
  const users = n => Array.from({ length: n }, () => ({ name: 'A', skin: 0 }))
  assert.ok(rising([2, 8, 20].map(n => ocean.create(0, users(n), true).w)))
  assert.equal(ocean.create(0, users(1)).w, ocean.W)
  assert.equal(ocean.create(3, users(1)).w, ocean.W * 2)
  for (const map of range(0, 4)) for (const n of [2, 5, 11, 20]) {
    const g = ocean.create(map, users(n), true)
    for (const p of g.players) assert.ok(p.x > p.r && p.y > p.r && p.x < g.w - p.r && p.y < g.h - p.r)
    for (const [x, y, r] of ocean.floesOf(g)) assert.ok(x - r > 0 && y - r > 0 && x + r < g.w && y + r < g.h)
  }
})

test('Cướp biển: ít tàu thì vòng biển hẹp và ít rương hơn', () => {
  for (const n of [2, 6, 10, 20]) {
    const g = pirates.start(n, 2, 0, [], 0)
    assert.equal(g.loot.length, pirates.chestsFor(n))
    assert.ok(g.players.every(p => pirates.dist(p, { x: 90, y: 90 }) < pirates.radius(g)))
  }
  assert.ok(rising([2, 6, 10, 20].map(pirates.ring)) && rising([2, 6, 10, 20].map(pirates.chestsFor)))
  assert.equal(pirates.radius({ mode: 2, tick: 0 }), 126)
})

test('Cảnh sát bắt cướp: luôn đủ túi để gom', () => {
  for (const n of range(2, 20)) {
    const g = chase.start(n, 0, 0, [], 0)
    assert.ok(g.bags.length > g.need && g.bags.length <= 12)
  }
})

test('Rút gỗ: tháp cao dần, không trùng thanh', () => {
  for (const n of range(1, 12)) {
    const g = timber.start(n, 0, 0), ids = g.rows.flat()
    assert.equal(g.rows.length, timber.layersFor(n))
    assert.equal(new Set(ids).size, ids.length)
    assert.ok(ids.every(id => id < 63) && timber.margin(g.rows) > 0)
  }
})

test('Người que: đông người thì thêm chỗ nhặt vũ khí', () => {
  assert.equal(stick.start(4, 0, 0, [], [], 0).drops.length, 4)
  assert.equal(stick.start(8, 0, 0, [], [], 0).drops.length, 6)
})
