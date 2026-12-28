const test = require('node:test')
const assert = require('node:assert/strict')
const password = require('node:crypto').randomUUID() // Mật khẩu thử, sinh mới mỗi lần chạy.
const http = require('node:http')
const { DatabaseSync } = require('node:sqlite')
const { execFileSync } = require('node:child_process')
const { join } = require('node:path')
const { Remote } = require('./db')
const startTurso = require('./turso.fixture')

let turso
test.before(async () => { turso = await startTurso() })
test.after(() => turso.stop())

test('Turso cho cùng kết quả với tệp SQLite', () => {
  const work = db => {
    db.exec('PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS a(id INTEGER PRIMARY KEY,n INTEGER,t TEXT,b BLOB)')
    db.exec("CREATE TEMP VIEW IF NOT EXISTS big(id,half) AS SELECT id,n/2 FROM a WHERE n>1")
    const add = db.prepare('INSERT OR IGNORE INTO a VALUES(?,?,?,?)')
    const out = [add.run(1, 7, 'Đạt', Buffer.from([1, 2, 255])).changes, add.run(1, 7, 'x', null).changes, add.run(2, 1.5, null, null).changes]
    out.push(db.prepare('SELECT * FROM a ORDER BY id').all(), db.prepare('SELECT 7/? AS q').get(2), db.prepare('SELECT 1 FROM a WHERE id=9').get())
    out.push(db.prepare('SELECT * FROM big').all(), db.prepare('WITH w AS (SELECT * FROM big) SELECT count(*) AS n FROM w WHERE id=$id').get({ id: 1 }))
    return out
  }
  const local = new DatabaseSync(':memory:')
  assert.deepEqual(work(new Remote(turso.url + '/same')), work(local))
  local.close()
})

test('giao dịch: hủy thì không còn gì, người khác phải chờ, mất kết nối thì không ghi lẻ', () => {
  const one = new Remote(turso.url + '/tx'), two = new Remote(turso.url + '/tx')
  one.exec('CREATE TABLE a(n)')
  const count = () => two.prepare('SELECT count(*) AS n FROM a').get().n
  one.exec('BEGIN IMMEDIATE')
  one.prepare('INSERT INTO a VALUES(?)').run(1)
  assert.equal(count(), 0)
  assert.throws(() => two.exec('BEGIN IMMEDIATE'), /locked/)
  one.exec('ROLLBACK')
  assert.equal(count(), 0)
  two.exec('BEGIN IMMEDIATE')
  two.prepare('INSERT INTO a VALUES(?)').run(1)
  two.exec('COMMIT')
  assert.equal(count(), 1)
  one.exec('BEGIN IMMEDIATE')
  one.baton = null
  assert.throws(() => one.prepare('INSERT INTO a VALUES(?)').run(2), /bị hủy/)
  assert.throws(() => one.exec('COMMIT'), /bị hủy/)
  assert.equal(count(), 1)
  assert.throws(() => one.prepare('SELECT * FROM khong_co').all(), /khong_co/)
  assert.throws(() => new Remote('http://127.0.0.1:1').prepare('SELECT 1').get(), /Không nối được Turso/)
})

test('bản gộp cho Vercel chạy được khi require() tệp .mjs bị cấm', () => {
  const root = join(__dirname, '../..')
  execFileSync(process.execPath, ['backend/bundle.mjs'], { cwd: root })
  execFileSync(process.execPath, ['--no-experimental-require-module', '-e', "require('./backend/dist/api');process.exit()"],
    { cwd: root, env: { ...process.env, TURSO_DATABASE_URL: '', VERCEL: '', DB_PATH: ':memory:' }, stdio: 'pipe' })
})

test('hàm Vercel: tài khoản còn sau khi đổi máy, cookie Secure, chặn thử mật khẩu', async t => {
  process.env.TURSO_DATABASE_URL = turso.url + '/site'
  process.env.VERCEL = '1'
  // Nạp lại mã từ đầu giống như Vercel vừa mở một máy mới.
  const boot = () => {
    for (const key of Object.keys(require.cache)) if (/[\\/](backend|api)[\\/].+\.js$/.test(key) && !/test|fixture/.test(key)) delete require.cache[key]
    return require('../../api/index.js')
  }
  let handler = boot()
  const server = http.createServer((req, res) => handler(req, res))
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  t.after(() => { server.close(); server.closeAllConnections() })
  const call = (path, body, headers) => fetch(`http://127.0.0.1:${server.address().port}/api/${path}`, {
    method: body ? 'POST' : 'GET', headers: { ...body && { 'Content-Type': 'application/json' }, ...headers }, body: body && JSON.stringify(body)
  })
  const made = await call('register', { name: 'Đạt thử', password })
  assert.equal(made.status, 200)
  assert.match(made.headers.get('set-cookie'), /; Secure$/)
  const cookie = made.headers.get('set-cookie').split(';')[0]
  const { id, deck } = await (await call('memory/start', { size: 4, name: 'Đạt thử', type: 'user' }, { cookie })).json()
  const room = await (await call('chess/create', { minutes: 10, type: 'user' }, { cookie })).json()
  assert.ok(room.code, JSON.stringify(room))

  handler = boot()
  assert.equal((await (await call('me', null, { cookie })).json()).name, 'Đạt thử')
  assert.equal((await call('login', { name: 'đạt thử', password })).status, 200)
  assert.equal((await (await call('chess/state', { code: room.code, token: room.token }, { cookie })).json()).code, room.code)
  // Trang cá nhân dùng bảng nhìn tạm lồng nhau.
  const profile = await call('profile/view', { name: 'Đạt thử', type: 'user' }, { cookie })
  assert.equal(profile.status, 200)
  assert.deepEqual((await profile.json()).games, [])
  const moves = [0, 1, 2, 3].flatMap(i => [deck.indexOf(i), deck.lastIndexOf(i)])
  assert.equal((await call('memory/finish', { id, moves }, { cookie })).status, 200)
  assert.equal((await call('memory/finish', { id, moves }, { cookie })).status, 409)
  let status
  for (let i = 0; i < 21; i++) status = (await call('login', { name: 'x' }, { 'x-forwarded-for': '9.9.9.9' })).status
  assert.equal(status, 429)
  assert.equal((await call('login', { name: 'x' }, { 'x-forwarded-for': '8.8.8.8' })).status, 400)

  // Quên cài biến môi trường thì báo lỗi, không lén ghi vào tệp tạm.
  delete process.env.TURSO_DATABASE_URL
  handler = boot()
  assert.equal((await call('me')).status, 503)
  delete process.env.VERCEL
})
