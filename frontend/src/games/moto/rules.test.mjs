import test from 'node:test'
import assert from 'node:assert/strict'
import { MODES, ONLINE, STAGES, BIKES, TPS, CHUNK, GAS, BRAKE, BACK, NITRO, sin, wrap, matchOf, rider, step, statsOf, runBot, replay, validLog, rank, compare, starsOf, coinTotal, stormAt, upgradeCost } from './rules.mjs'

test('có đủ bảy chế độ, năm chế độ chơi online', () => {
  assert.equal(Object.keys(MODES).length, 7)
  assert.deepEqual(ONLINE, ['race', 'survival', 'team', 'coins', 'tricks'])
  assert.equal(STAGES.length, 12)
})
test('hàm sin tự viết khớp với hàm chuẩn', () => {
  for (let x = -20; x < 20; x += .13) assert.ok(Math.abs(sin(x) - Math.sin(x)) < 1e-5)
  assert.ok(Math.abs(wrap(7) - (7 - Math.PI * 2)) < 1e-9)
})
test('mặt đường liền mạch giữa các đoạn', () => {
  const { track } = matchOf({ mode: 'survival', seed: 3 })
  for (let k = 1; k < 80; k++) assert.ok(Math.abs(track.height(k * CHUNK - 1e-6) - track.height(k * CHUNK)) < .001)
})
test('đứng yên thì không trôi, giữ ga thì chạy tới, phanh thì dừng', () => {
  const m = matchOf({ mode: 'free', seed: 1 }), s = rider(m), st = statsOf()
  for (let i = 0; i < 80; i++) step(m, st, s, 0)
  assert.ok(Math.abs(s.x - 6) < .3 && !s.crash)
  for (let i = 0; i < 80; i++) step(m, st, s, GAS)
  assert.ok(s.x > 15)
  const n = s.n
  step(m, st, s, GAS | NITRO)
  assert.ok(s.n < n)
  for (let i = 0; i < 160; i++) step(m, st, s, BRAKE)
  assert.ok(s.vx < 1)
})
test('mọi màn đều về đích được và lấy được sao', () => {
  STAGES.forEach((_, stage) => {
    const m = matchOf({ mode: 'adventure', stage }), s = runBot(m, 0, .8)
    assert.ok(!s.out && s.done, 'màn ' + stage)
    assert.ok(starsOf(stage, s, m.track) >= 1)
    assert.ok(s.coins <= coinTotal(m.track))
  })
})
test('lộn trọn vòng được điểm và nitro, cắm đầu thì ngã rồi chạy tiếp', () => {
  const m = matchOf({ mode: 'tricks', seed: 4 }), s = runBot(m, 0, 1)
  assert.ok(s.score > 300)
  const f = rider(m)
  for (let i = 0; i < 1600 && !f.falls; i++) step(m, statsOf(), f, f.ground ? GAS : BACK)
  assert.equal(f.falls, 1)
  for (let i = 0; i < 60; i++) step(m, statsOf(), f, GAS)
  assert.ok(!f.crash && f.vx > 0)
})
test('bão bắt kịp người đứng yên, và ngày càng nhanh', () => {
  const m = matchOf({ mode: 'survival', seed: 2 }), s = rider(m)
  while (!s.done) step(m, statsOf(), s, 0)
  assert.ok(s.out && s.t < 10 * TPS)
  assert.ok(stormAt(4000) - stormAt(3960) > stormAt(400) - stormAt(360))
})
test('chạy lại chuỗi phím theo nhiều đợt ra đúng kết quả của trình duyệt', () => {
  const m = matchOf({ mode: 'race', seed: 9 }), st = statsOf(1), a = rider(m), log = []
  let mask = 0
  for (let t = 0; t < 1200; t++) {
    const next = t % 90 < 70 ? GAS : t % 90 < 80 ? BACK : BRAKE
    if (next !== mask) log.push([t, mask = next])
    step(m, st, a, mask)
  }
  let b = rider(m)
  for (let to = 37; to < 1237; to += 37) b = JSON.parse(JSON.stringify(replay(matchOf({ mode: 'race', seed: 9 }), st, b, log.filter(e => e[0] >= b.t), Math.min(1200, to))))
  replay(m, st, b, log.filter(e => e[0] >= b.t), 1200)
  assert.deepEqual(b, a)
})
test('từ chối chuỗi phím sai', () => {
  assert.ok(validLog([[1, 1], [4, 0]]))
  for (const bad of [null, [[4, 1], [1, 1]], [[1, 32]], [[1.5, 1]], [[-1, 1]], Array.from({ length: 91 }, (_, i) => [i, 1])]) assert.ok(!validLog(bad))
})
test('xếp hạng theo từng chế độ', () => {
  const r = (o) => ({ done: 0, out: false, far: 0, coins: 0, score: 0, ...o })
  assert.deepEqual(rank('race', [r({ far: 900 }), r({ done: 90 }), r({ done: 80 })]).order, [2, 1, 0])
  assert.equal(rank('coins', [r({ coins: 3 }), r({ coins: 5 })]).winner, 1)
  assert.equal(rank('tricks', [r({ score: 3 }), r({ score: 3 })]).winner, -1)
  assert.ok(compare('survival', r({ far: 9 }), r({ far: 4 })) < 0)
  // Ghế chẵn là đội 0. Hai đội bằng điểm thì đội có người về nhất thắng.
  assert.deepEqual(rank('team', [r({ done: 5 }), r({ done: 6 }), r({ done: 8 }), r({ done: 7 })]), { order: [0, 1, 3, 2], teams: [5, 5], winner: 0 })
})
test('máy chạy lại luôn giống nhau và nâng cấp có tác dụng', () => {
  const run = () => runBot(matchOf({ mode: 'coins', seed: 77 }), 3, .5)
  assert.deepEqual(run(), run())
  assert.ok(statsOf(0, [5]).top > BIKES[0].top)
  assert.ok(upgradeCost(4) > upgradeCost(0))
})
