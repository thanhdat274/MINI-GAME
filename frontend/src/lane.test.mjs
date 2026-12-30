import test from 'node:test'
import assert from 'node:assert/strict'
import { openLane } from './lane.js'

const box = (start = {}) => ({ data: start, getItem(k) { return this.data[k] ?? null }, setItem(k, v) { this.data[k] = v }, removeItem(k) { delete this.data[k] } })
const reply = (status = 200, pass) => new Response('{}', { status, headers: pass ? { 'X-Pass': pass } : {} })
function setup(answer, store = box()) {
  const calls = []
  const go = openLane(async (url, init = {}) => {
    const call = { url, omit: init.credentials === 'omit', pass: init.headers instanceof Headers ? init.headers.get('x-pass') : null, body: init.body }
    calls.push(call)
    return answer(call, calls.length)
  }, store)
  return { go, calls, store }
}

test('xin thẻ một lần rồi mọi API đi không kèm cookie', async () => {
  const { go, calls, store } = setup(c => reply(200, c.url === '/api/me' ? 'A' : null))
  await Promise.all([go('/api/me'), go('/api/hub/home', { method: 'POST', body: '1', headers: { 'Content-Type': 'application/json' } })])
  assert.deepEqual(calls.map(c => [c.url, c.omit, c.pass]), [['/api/me', false, null], ['/api/hub/home', true, 'A']])
  assert.equal(store.data.cvPass, 'A')
  await go('/assets/a.js')
  assert.equal(calls.at(-1).omit, false)
})

test('thẻ hết hạn thì xin lại và gửi lại đúng một lần', async () => {
  const { go, calls } = setup(c => c.url === '/api/me' ? reply(200, 'B') : c.pass === 'B' ? reply() : reply(401, 'stale'), box({ cvPass: 'A' }))
  const all = await Promise.all([go('/api/x', { body: '1' }), go('/api/y', { body: '2' })])
  assert.deepEqual(all.map(r => r.status), [200, 200])
  assert.equal(calls.filter(c => c.url === '/api/me').length, 1)
  assert.deepEqual(calls.filter(c => c.pass === 'B').map(c => c.body).sort(), ['1', '2'])
})

test('lỗi mạng không tự gửi lại, lỗi 401 của trò chơi giữ nguyên', async () => {
  const down = setup(() => { throw new TypeError('mất mạng') }, box({ cvPass: 'A' }))
  await assert.rejects(down.go('/api/x'))
  assert.equal(down.calls.length, 1)
  const game = setup(() => reply(401), box({ cvPass: 'A' }))
  assert.equal((await game.go('/api/x')).status, 401)
  assert.equal(game.calls.length, 1)
})

test('không xin được thẻ hoặc đang đóng trang thì vẫn gọi bằng cookie', async () => {
  const { go, calls } = setup(c => { if (c.url === '/api/me') throw new TypeError('hỏng'); return reply() }, undefined)
  await assert.rejects(go('/api/me'))
  assert.equal((await go('/api/x')).status, 200)
  assert.deepEqual([calls[1].omit, calls[1].pass], [false, null])
  const slow = setup(c => c.url === '/api/me' ? new Promise(() => {}) : reply())
  slow.go('/api/me')
  slow.go('/api/leave', { keepalive: true })
  assert.equal(slow.calls.length, 2)
})
