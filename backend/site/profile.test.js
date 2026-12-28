const test = require('node:test')
const assert = require('node:assert/strict')
const password = require('node:crypto').randomUUID() // Mật khẩu thử, sinh mới mỗi lần chạy.
const http = require('node:http')
const { DatabaseSync } = require('node:sqlite')

async function setup(t) {
  const db = new DatabaseSync(':memory:')
  const server = http.createServer(require('../request')(db))
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  t.after(() => { server.close(); server.closeAllConnections() })
  const base = 'http://127.0.0.1:' + server.address().port
  const post = async (path, body = {}, cookie) => {
    const res = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...cookie && { cookie } }, body: JSON.stringify(body) })
    return { status: res.status, cookie: res.headers.get('set-cookie')?.split(';')[0], ...await res.json() }
  }
  const join = async name => {
    const { cookie } = await post('/register', { name, password })
    return (path, body) => post(path, { name, type: 'user', ...body }, cookie)
  }
  const me = async cookie => (await fetch(base + '/me', { headers: { cookie } })).json()
  return { db, post, join, me }
}
const save = (newName, more) => ({ newName, avatar: '3-1', bio: '', ...more })

test('đổi tên hiển thị: giữ điểm, đổi tên ở phòng và bảng xếp hạng', async t => {
  const { db, join, post } = await setup(t), an = await join('An Nam')
  db.prepare("INSERT INTO tug_scores VALUES('v1','user:An Nam','An Nam',1,1000),('v1','guest:x','Khách',-1,1000)").run()
  const saved = await an('/profile/save', save('Sóc Nâu', { bio: ' Chào ' }))
  assert.deepEqual([saved.status, saved.name, saved.login, saved.bio, saved.avatar], [200, 'Sóc Nâu', 'An Nam', 'Chào', '3-1'])
  assert.deepEqual([saved.joined, saved.games[0].game, saved.games[0].wins], [1000, 'tug', 1])
  assert.deepEqual(db.prepare('SELECT name FROM tug_scores ORDER BY name').all().map(r => r.name), ['Khách', 'Sóc Nâu'])
  const { code } = await an('/caro/create', { open: true })
  assert.match(db.prepare('SELECT state FROM caro_rooms WHERE code=?').get(code).state, /"Sóc Nâu"/)
  const { cookie } = await post('/login', { name: 'An Nam', password })
  assert.ok(cookie) // Vẫn đăng nhập bằng tên cũ.
  const back = await an('/profile/save', save('An Nam'))
  assert.equal(back.name, 'An Nam')
  assert.equal(db.prepare('SELECT nick FROM profiles').get().nick, null)
})

test('không lấy được tên của người khác', async t => {
  const { join, post } = await setup(t), an = await join('An Nam'), bo = await join('Bo Bo')
  assert.equal((await an('/profile/save', save('BO BO'))).status, 409)
  assert.equal((await an('/profile/save', save('Sóc Nâu'))).status, 200)
  assert.equal((await bo('/profile/save', save('sóc nâu'))).status, 409)
  assert.equal((await post('/register', { name: 'SÓC NÂU', password })).status, 409)
  for (const bad of [save('ab'), save('a'.repeat(21)), save('An\u200bNam'), save('Tên Mới', { avatar: '99-1' }), save('Tên Mới', { bio: 'a'.repeat(121) })])
    assert.equal((await an('/profile/save', bad)).status, 400)
  // Tên hiển thị do trình duyệt tự gửi bị bỏ qua.
  assert.equal((await bo('/profile/view', { nick: 'Sóc Nâu' })).name, 'Bo Bo')
})

test('xem người khác, thích, kết bạn và lịch sử', async t => {
  const { db, join, post } = await setup(t), an = await join('An Nam'), bo = await join('Bo Bo')
  const mine = await an('/profile/view')
  await bo('/profile/view')
  await an('/profile/save', save('Sóc Nâu'))
  db.prepare("INSERT INTO tug_scores VALUES('v1','user:An Nam','Sóc Nâu',-1,1000),('v1','user:Bo Bo','Bo Bo',1,1000)").run()
  const seen = await bo('/profile/view', { code: mine.code })
  assert.deepEqual([seen.mine, seen.name, seen.login, seen.likes, seen.tie], [false, 'Sóc Nâu', undefined, 0, null])
  assert.ok(!JSON.stringify(seen).includes('An Nam')) // Không lộ tên đăng nhập.
  await bo('/profile/like', { code: mine.code, on: true })
  assert.deepEqual((({ likes, liked }) => [likes, liked])(await bo('/profile/like', { code: mine.code, on: true })), [1, true])
  assert.equal((await an('/profile/like', { code: mine.code, on: true })).status, 409)
  assert.equal((await bo('/hub/add', { friend: 'sóc nâu' })).status, 200)
  assert.equal((await an('/profile/view')).friends, 0)
  await an('/hub/accept', { friend: (await bo('/profile/view')).code })
  const people = await an('/profile/people')
  assert.deepEqual([people.friends[0].name, people.fans[0].name], ['Bo Bo', 'Bo Bo'])
  assert.deepEqual((await an('/profile/history', { game: 'tug' })).list, [{ res: -1, online: 1, finished: 1000, rivals: 'Bo Bo' }])
  assert.equal((await bo('/profile/history', { game: 'tug', code: mine.code })).list[0].rivals, '')
  assert.equal((await bo('/profile/like', { code: mine.code, on: false })).likes, 0)
  assert.equal((await bo('/profile/view', { code: '1' })).status, 404)
  const guest = await post('/profile/view', { name: 'Gấu Mây 123', type: 'guest' })
  assert.deepEqual([guest.status, guest.guest, guest.name], [200, true, 'Gấu Mây 123'])
  assert.equal((await post('/profile/save', { name: 'Gấu Mây 123', type: 'guest', ...save('Tên Mới') }, guest.cookie)).status, 401)
})
