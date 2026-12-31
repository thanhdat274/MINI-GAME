import test from 'node:test'
import assert from 'node:assert/strict'
import { readSwing } from './swing.mjs'

// Kéo xuống 60px, có thể giữ yên, rồi vung lên. side(k): lệch ngang khi đã vung được k phần.
function swing({ ms = 200, rise = 200, side = () => 0, wait = 0 } = {}) {
  const list = [{ x: 0, y: 0, t: 0 }, { x: 0, y: 60, t: 200 }], n = Math.max(2, Math.round(ms / 10))
  for (let i = 1; i <= n; i++) list.push({ x: side(i / n), y: 60 - rise * i / n, t: 200 + wait + ms * i / n })
  return list
}
const read = (more, heading) => readSwing(swing(more), 480, heading)

test('vung càng nhanh lực càng mạnh, giữ yên lấy đà không làm giảm lực', () => {
  assert.ok(read({ ms: 120 }).p > read({ ms: 250 }).p)
  assert.ok(Math.abs(read({ wait: 2000 }).p - read().p) < 0.05)
  assert.equal(read({ ms: 20 }).p, 1)
})
test('vung thẳng theo vạch thì đúng hướng, lệch bên nào bóng đi bên đó', () => {
  assert.equal(read().a, 0)
  assert.ok(read({ side: k => 30 * k }).a > 0)
  assert.ok(read({ side: k => -30 * k }).a < 0)
  assert.ok(Math.abs(read({ side: k => 20 * k }, 0.1).a) < 1e-9)
})
test('đường tay cong thì bóng xoáy', () => {
  assert.equal(read({ side: k => 30 * k }).s, 0)
  assert.ok(read({ side: k => 60 * k * k }).s > 0)
  assert.ok(read({ side: k => -60 * k * k }).s < 0)
})
test('máy khựng khi đang kéo chậm thì bóng không tự bay', () => {
  for (const stall of [60, 80, 150, 300]) for (const at of [0.2, 0.5, 0.9]) {
    const list = swing({ ms: 2500 }), cut = Math.round(list.length * at)
    // Mất tín hiệu trong lúc khựng, tay vẫn đi với tốc độ cũ.
    const seen = list.filter((p, i) => i <= cut || p.t >= list[cut].t + stall)
    for (let n = 2; n <= seen.length; n++) assert.equal(readSwing(seen.slice(0, n), 480), null, stall + 'ms')
  }
})
test('kéo chậm, kéo ngang, chỉ kéo lùi hoặc dừng tay trước khi buông thì không ném', () => {
  assert.equal(read({ ms: 3000 }), null)
  assert.equal(read({ side: k => 400 * k }), null)
  assert.equal(readSwing([{ x: 0, y: 0, t: 0 }, { x: 0, y: 60, t: 200 }], 480), null)
  assert.equal(readSwing([], 480), null)
  const list = swing()
  assert.equal(readSwing([...list, { ...list.at(-1), t: 900 }], 480), null)
})
