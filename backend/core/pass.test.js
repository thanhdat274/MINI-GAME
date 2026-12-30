const test = require('node:test')
const assert = require('node:assert/strict')
const { once } = require('node:events')
process.env.DB_PATH = ':memory:'
const pass = require('./pass')
const server = require('../server')

const guest = '01234567-89ab-cdef-0123-456789abcdef'
test('thẻ giấu mã khách, hết hạn và không sửa được', () => {
  const card = pass.issue(guest, 1000)
  assert.equal(pass.open(card, 2000), guest)
  assert.equal(pass.open(card, 1000 + 25 * 3600e3), undefined)
  assert.ok(!Buffer.from(card, 'base64url').toString('latin1').includes(guest))
  const bad = Buffer.from(card, 'base64url')
  bad[30] ^= 1
  for (const wrong of [bad.toString('base64url'), '', 'abc', guest]) assert.equal(pass.open(wrong, 2000), undefined)
})

test('gọi API bằng thẻ được nhận là đúng người có cookie', async t => {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close(); server.closeAllConnections() })
  const base = 'http://127.0.0.1:' + server.address().port
  const first = await fetch(base + '/me')
  const cookie = first.headers.get('set-cookie').split(';')[0], card = first.headers.get('x-pass')
  const post = headers => fetch(base + '/profile/save', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ name: 'Gấu Mây 123', type: 'guest', newName: 'Thử thẻ', avatar: '3-1', bio: '' }) })
  assert.equal((await post({ 'X-Pass': card })).status, 200)
  assert.equal((await (await fetch(base + '/me', { headers: { cookie } })).json()).nick, 'Thử thẻ')
  // Thẻ hỏng phải bị từ chối trước khi làm gì, không được tạo khách mới.
  const refused = await post({ 'X-Pass': 'hong' })
  assert.equal(refused.status, 401)
  assert.equal(refused.headers.get('x-pass'), 'stale')
  assert.equal(refused.headers.get('set-cookie'), null)
})
