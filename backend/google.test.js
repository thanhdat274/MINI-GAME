const test = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const { generateKeyPairSync, sign } = require('node:crypto')
const { DatabaseSync } = require('node:sqlite')

const ours = generateKeyPairSync('rsa', { modulusLength: 2048 })
const other = generateKeyPairSync('rsa', { modulusLength: 2048 })
const part = value => Buffer.from(JSON.stringify(value)).toString('base64url')
function token(change = {}, { key = ours.privateKey, head = {} } = {}) {
  const body = part({ alg: 'RS256', kid: 'k1', ...head }) + '.' + part({
    iss: 'https://accounts.google.com', aud: 'app-cua-minh', sub: '111', email_verified: true,
    given_name: 'Đạt', exp: Date.now() / 1000 + 600, ...change
  })
  return body + '.' + sign('RSA-SHA256', Buffer.from(body), key).toString('base64url')
}

test('đăng nhập bằng Google', async t => {
  const real = globalThis.fetch
  let loads = 0
  t.mock.method(globalThis, 'fetch', (url, options) => {
    if (!String(url).includes('googleapis.com')) return real(url, options)
    loads++
    return Promise.resolve(Response.json({ keys: [{ ...ours.publicKey.export({ format: 'jwk' }), kid: 'k1' }] }, { headers: { 'Cache-Control': 'public, max-age=600' } }))
  })
  const db = new DatabaseSync(':memory:')
  const server = http.createServer(require('./request')(db))
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  t.after(() => { server.close(); server.closeAllConnections(); delete process.env.GOOGLE_CLIENT_ID })
  const base = 'http://127.0.0.1:' + server.address().port
  const post = async (path, body, cookie) => {
    const res = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...cookie && { cookie } }, body: JSON.stringify(body) })
    return { status: res.status, cookie: res.headers.get('set-cookie')?.split(';')[0], ...await res.json() }
  }
  const google = (credential, name) => post('/google', { credential, name })

  delete process.env.GOOGLE_CLIENT_ID
  assert.equal((await (await fetch(base + '/google')).json()).clientId, null)
  assert.equal((await google(token())).status, 503)
  process.env.GOOGLE_CLIENT_ID = 'app-cua-minh'
  assert.equal((await (await fetch(base + '/google')).json()).clientId, 'app-cua-minh')

  // Token giả, của ứng dụng khác, hết hạn hoặc email chưa xác minh đều bị từ chối.
  const [head, , tail] = token().split('.')
  for (const bad of [undefined, 'a.b.c', token({}, { key: other.privateKey }), token({}, { head: { alg: 'none' } }), token({}, { head: { kid: 'la' } }),
    [head, token({ sub: '999' }).split('.')[1], tail].join('.'),
    token({ aud: 'app-khac' }), token({ iss: 'https://evil.example' }), token({ exp: Date.now() / 1000 - 1 }), token({ exp: undefined }), token({ email_verified: false })]) {
    const reply = await google(bad, 'Kẻ gian')
    assert.deepEqual([reply.status, reply.cookie], [401, undefined])
  }

  await post('/register', { name: 'Có Chủ', password: 'mat-khau-thu' })
  const first = await google(token())
  assert.deepEqual([first.status, first.needName, first.suggest, first.cookie], [200, true, 'Đạt', undefined])
  assert.equal((await google(token(), 'ab')).status, 400)
  assert.equal((await google(token(), 'có chủ')).status, 409)
  const made = await google(token(), 'Đạt Google')
  assert.equal(made.name, 'Đạt Google')
  assert.equal((await (await fetch(base + '/me', { headers: { cookie: made.cookie } })).json()).name, 'Đạt Google')
  // Lần sau vào thẳng, không đổi tên được bằng cách gửi tên khác.
  assert.equal((await google(token())).name, 'Đạt Google')
  assert.equal((await google(token(), 'Tên Khác')).name, 'Đạt Google')
  assert.equal((await google(token({ sub: '222' }), 'đạt google')).status, 409)

  // Mật khẩu không mở được và không chiếm được tài khoản Google.
  assert.equal((await post('/login', { name: 'Đạt Google', password: 'mat-khau-thu' })).status, 401)
  assert.equal((await post('/register', { name: 'Đạt Google', password: 'mat-khau-thu' })).status, 409)
  assert.equal((await post('/login', { name: 'Có Chủ', password: 'mat-khau-thu' })).status, 200)

  // Liên kết Google vào tài khoản mật khẩu.
  const { cookie } = await post('/login', { name: 'Có Chủ', password: 'mat-khau-thu' })
  const info = async cookie => (await fetch(base + '/google', { headers: { cookie } })).json()
  const link = (credential, name = 'Có Chủ', as = cookie) => post('/google/link', { credential, name }, as)
  assert.deepEqual(await info(cookie), { clientId: 'app-cua-minh', linked: false, password: true })
  assert.deepEqual(await info(made.cookie), { clientId: 'app-cua-minh', linked: true, password: false })
  assert.equal((await post('/google/link', { credential: token({ sub: '333' }), name: 'Có Chủ' })).status, 401)
  assert.equal((await link(token({ sub: '333' }), 'Người Khác')).status, 409)
  assert.equal((await link(token({ sub: '333' }, { key: other.privateKey }))).status, 401)
  assert.equal((await link(token())).status, 409) // Đã thuộc Đạt Google.
  assert.equal((await info(cookie)).linked, false)
  assert.equal((await link(token({ sub: '333' }))).linked, true)
  assert.equal((await link(token({ sub: '333' }))).status, 200)
  assert.equal((await link(token({ sub: '444' }))).status, 409)
  assert.equal((await google(token({ sub: '333' }))).name, 'Có Chủ')
  assert.equal((await post('/login', { name: 'Có Chủ', password: 'mat-khau-thu' })).status, 200)

  // Hủy liên kết: chỉ khi còn mật khẩu để vào lại.
  assert.equal((await post('/google/unlink', { name: 'Có Chủ' })).status, 401)
  assert.equal((await post('/google/unlink', { name: 'Đạt Google' }, made.cookie)).status, 409)
  assert.equal((await google(token())).name, 'Đạt Google')
  assert.equal((await post('/google/unlink', { name: 'Có Chủ' }, cookie)).linked, false)
  assert.equal((await google(token({ sub: '333' }))).needName, true)
  assert.equal(loads, 1)
})
