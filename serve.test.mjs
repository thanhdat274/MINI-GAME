import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

process.env.DB_PATH = ':memory:'
process.env.TRUST_PROXY = '1'
const { server } = await import('./serve.mjs')
let base
before(async () => {
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  base = 'http://127.0.0.1:' + server.address().port
})
after(() => { server.close(); server.closeAllConnections() })
const post = (path, body, headers = {}) => fetch(base + '/api/' + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body)
})

test('trang, tệp tĩnh và đường dẫn lạ', async () => {
  const page = await fetch(base + '/?fbclid=1')
  const html = await page.text()
  assert.match(html, /<div id="root">/)
  assert.equal(page.headers.get('cache-control'), 'no-cache')
  const csp = page.headers.get('content-security-policy')
  assert.match(csp, /default-src 'self'; script-src 'self' 'sha256-[^']+'; frame-src 'none';/)
  // Script viết thẳng trong trang chỉ chạy khi CSP có đúng mã của nó, ở cả hai cách triển khai.
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  assert.equal(inline.length, 1)
  for (const [, code] of inline) assert.ok(csp.includes(`'sha256-${createHash('sha256').update(code).digest('base64')}'`))
  const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'))
  assert.equal(vercel.headers[0].headers.find(h => h.key === 'Content-Security-Policy').value, csp)
  const script = await fetch(base + html.match(/src="([^"]+)"/)[1])
  assert.deepEqual([script.status, script.headers.get('content-encoding')], [200, 'gzip'])
  assert.match(script.headers.get('cache-control'), /immutable/)
  for (const path of ['/players.sqlite', '/assets/..%2f..%2fpackage.json', '/backend/server.js'])
    assert.equal((await fetch(base + path)).status, 404)
})

test('cookie có Secure qua HTTPS, tên đã đổi còn sau khi mở lại trang', async () => {
  const https = { 'X-Forwarded-Proto': 'https', 'X-Forwarded-For': '1.1.1.1, 9.9.9.9' }
  const guest = await fetch(base + '/api/me', { headers: https })
  assert.match(guest.headers.get('set-cookie'), /; Secure$/)
  assert.doesNotMatch((await fetch(base + '/api/me')).headers.get('set-cookie'), /Secure/)
  const cookie = guest.headers.get('set-cookie').split(';')[0]
  const saved = await post('profile/save', { name: 'Gấu Mây 123', type: 'guest', newName: 'Thử nghiệm', avatar: '3-1', bio: '' }, { ...https, cookie })
  assert.equal(saved.status, 200)
  const again = await fetch(base + '/api/me', { headers: { ...https, cookie } })
  assert.equal((await again.json()).nick, 'Thử nghiệm')
  assert.equal(again.headers.get('set-cookie').split(';')[0], cookie)
  for (const path of ['register', 'login', 'google', 'logout', 'password']) assert.equal((await post(path, {}, { cookie })).status, 404)
})
