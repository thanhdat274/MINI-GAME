import test from 'node:test'
import assert from 'node:assert/strict'
import { createRun } from './engine.mjs'
import { GAS, BACK, matchOf, replay, rider, statsOf } from './rules.mjs'
const config = { mode: 'race', seed: 12 }
const make = o => createRun({ config, names: ['A', 'B', 'C'], bikes: [0, 1, 2], humans: [0, 1], begin: () => 0, ...o })
const keys = t => t % 1700 < 1500 ? GAS : BACK

test('gói tin gửi máy chủ chạy lại ra đúng xe của mình, dù có gói bị mất', () => {
  const run = make(), m = matchOf(config), server = rider(m)
  for (let now = 0, k = 0; now < 25000; now += 16.7, k++) {
    run.frame(now, keys(now))
    if (k % 30 === 29) {
      const p = JSON.parse(JSON.stringify(run.packet()))
      if (k % 90 === 89) continue // Gói này không tới nơi.
      replay(m, statsOf(0), server, p.log, p.to)
      if (k % 60 === 59) run.accept([JSON.parse(JSON.stringify(server)), null, null])
    }
  }
  assert.equal(run.rejected, 0)
  const p = run.packet()
  replay(m, statsOf(0), server, p.log, p.to)
  assert.deepEqual(server, run.riders[0].s)
  assert.ok(run.log.length < 10)
})
test('máy chủ đã chạy thay lúc mất mạng thì theo máy chủ', () => {
  const run = make(), m = matchOf(config), server = rider(m)
  for (let now = 0; now < 5000; now += 16) run.frame(now, GAS)
  replay(m, statsOf(0), server, [[0, 0]], 150)
  run.accept([server, null, null])
  assert.equal(run.rejected, 1)
  assert.ok(run.riders[0].s.t >= 199)
  const p = run.packet()
  replay(m, statsOf(0), server, p.log.filter(e => e[0] >= server.t), p.to)
  assert.equal(server.x, run.riders[0].s.x)
})
test('xe người khác được đoán tiếp tới hiện tại', () => {
  const run = make(), other = rider(matchOf(config))
  run.frame(3000, 0)
  replay(matchOf(config), statsOf(1), other, [[0, GAS]], 80)
  run.accept([null, other, null])
  assert.equal(run.riders[1].s.t, 120)
  assert.ok(run.riders[1].s.x > other.x)
})
test('chơi một mình: máy chạy nốt rồi xếp hạng đủ người', () => {
  const run = make({ humans: [0] })
  run.frame(1000, GAS)
  assert.ok(run.settle().slice(1).every(s => s.done))
  assert.equal(run.order().length, 3)
})
