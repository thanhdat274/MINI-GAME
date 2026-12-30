import test from 'node:test'
import assert from 'node:assert/strict'
import { pace, turned } from './pace.js'
test('chờ tới nhịp chậm khi không có thao tác, gọi sớm khi có', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const sleep = ms => { for (let i = 0; i < ms; i += 10) t.mock.timers.tick(10) }
  let idle = 0, busy = 0, off = 0
  pace(() => idle++, 20, 600)
  pace(() => busy++, 20, 600, () => true)
  pace(() => off++, 20)()
  sleep(250)
  assert.deepEqual([idle, busy, off], [0, 1, 0])
  sleep(900)
  assert.deepEqual([idle, busy, off], [1, 1, 0])
})
test('nhận ra đổi hướng và dừng lại', () => {
  assert.equal(turned({ x: 1, y: 0 }, { x: .95, y: 0 }), false)
  assert.equal(turned({ x: 0, y: 0 }, { x: .1, y: 0 }), true)
  assert.equal(turned({ x: 1, y: 0 }, { x: 0, y: 1 }), true)
})
