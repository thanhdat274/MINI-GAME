const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const { build, levels } = require('../../../frontend/src/games/escape/rules.mjs')

function lab() {
  const db = new DatabaseSync(':memory:'), at = { now: 1e12 }, api = require('./escape')(db, () => at.now)
  let code
  function call(i, op, d = {}, status = 200) {
    let result
    api(op, { code, name: 'P' + i, ...d }, i === null ? null : 'guest' + i, (r, s = 200) => { assert.equal(s, status, r.error); result = JSON.parse(JSON.stringify(r)) })
    if (op === 'create') code = result.code
    return result
  }
  const secret = () => JSON.parse(db.prepare('SELECT data FROM escape_rooms WHERE code=?').get(code).data).game
  const results = () => db.prepare("SELECT res FROM game_results WHERE src='escape' ORDER BY res").all().map(r => r.res)
  return { db, at, call, secret, results }
}
// Hai người thay nhau mở phòng bằng đáp án đọc thẳng từ cơ sở dữ liệu.
function clear({ call, secret }, match, seats = [0, 1]) {
  const g = secret(), room = build(g.theme, g.level, g.seed), open = new Set()
  let turn = 0, last
  const go = act => { last = call(seats[turn++ % seats.length], 'act', { match, act }); assert.ok(last.result.ok, last.result.text) }
  for (const spot of Object.keys(room.inside)) if (!room.locks.some(l => l.spot === spot)) { go({ type: 'search', spot }); open.add(spot) }
  while (open.size < Object.keys(room.inside).length) {
    const lock = room.locks.find(l => !open.has(l.spot) && l.needs.every(id => open.has(room.items.find(i => i.id === id).at)))
    go({ type: 'try', spot: lock.spot, answer: lock.answer })
    open.add(lock.spot)
  }
  return last
}

test('phòng 8 người: quyền chủ phòng, giới hạn chỗ, cùng thắng và chơi lại', () => {
  const t = lab(), { call, results } = t
  call(null, 'create', {}, 403)
  call(0, 'create', { theme: 1, level: 2 })
  call(0, 'start', {}, 409)
  for (let i = 1; i < 8; i++) call(i, 'join')
  call(8, 'join', {}, 409)
  call(8, 'sync', {}, 403)
  call(1, 'start', {}, 409)
  call(1, 'configure', { theme: 0, level: 0, timed: true }, 409)
  call(0, 'configure', { theme: 9, level: 0, timed: true }, 400)
  assert.deepEqual(call(0, 'configure', { theme: 2, level: 1, timed: false }).setup, { theme: 2, level: 1, timed: false })
  const g = call(0, 'start')
  assert.equal(g.players.length, 8)
  call(8, 'join', {}, 409)
  const end = clear(t, g.match, [0, 1, 2, 3, 4, 5, 6, 7])
  assert.equal(end.winner, 0)
  assert.equal(end.stars, 3)
  assert.deepEqual(results(), Array(8).fill(1))
  assert.equal(end.players.reduce((n, p) => n + p.solved, 0), levels[1].locks + 1)
  const next = call(0, 'start')
  assert.equal(next.match, 2)
  assert.equal(next.open.length, 0)
  t.db.close()
})

test('trình duyệt không nhận được hạt giống, đáp án hay đồ chưa tìm ra', () => {
  const t = lab(), { call, secret } = t
  call(0, 'create', { theme: 0, level: 2 }); call(1, 'join')
  const g = call(0, 'start'), room = build(secret().theme, secret().level, secret().seed)
  const spots = Object.keys(room.inside).filter(s => !room.locks.some(l => l.spot === s))
  for (const spot of [null, ...spots]) {
    const now = spot ? call(1, 'act', { match: g.match, act: { type: 'search', spot } }) : call(1, 'sync')
    const text = JSON.stringify(now)
    assert.ok(!text.includes(secret().seed))
    assert.ok(!/"(seed|answer|needs|solution|for|junk)"/.test(text))
    assert.ok(now.items.every(i => now.open.includes(i.at)))
  }
  // Mọi người đều thấy đồ do bạn mình tìm ra.
  assert.deepEqual(call(0, 'sync').items, call(1, 'sync').items)
  t.db.close()
})

test('đáp án sai bị máy chủ từ chối và cộng giờ, hết giờ thì cả đội thua', () => {
  const t = lab(), { call, at, results } = t
  call(0, 'create', { theme: 3, level: 0 }); call(1, 'join')
  const { match } = call(0, 'start')
  const bad = call(1, 'act', { match, act: { type: 'try', spot: 'door', answer: 'abc' } })
  assert.equal(bad.result.ok, false)
  assert.equal(bad.penalty, 1)
  assert.equal(call(1, 'act', { match, act: { type: 'search', spot: 'door' } }).result.ok, false)
  assert.equal(call(1, 'act', { match, act: null }).result.ok, false)
  assert.equal(call(1, 'act', { match: 99, act: { type: 'hint' } }).hints.length, 0)
  const over = at.now + levels[0].limit * 60000
  while (at.now < over) { at.now += 20000; call(0, 'sync'); call(1, 'sync') }
  const end = call(0, 'sync')
  assert.equal(end.winner, 99)
  assert.ok(end.solution.length)
  assert.deepEqual(results(), [-1, -1])
  t.db.close()
})

test('tải lại vẫn đúng chỗ, chủ phòng rời đi thì chuyển quyền, người ở lại chơi tiếp', () => {
  const t = lab(), { call, results } = t
  call(0, 'create'); call(1, 'join'); call(2, 'join')
  const { match } = call(0, 'start')
  assert.equal(call(2, 'join').me, 2)
  assert.deepEqual(call(0, 'leave'), { left: true })
  const now = call(1, 'sync')
  assert.equal(now.host, 1)
  assert.deepEqual(now.gone, [true, false, false])
  assert.equal(clear(t, match, [1, 2]).winner, 0)
  assert.deepEqual(results(), [-1, 1, 1])
  assert.equal(call(1, 'start').names.length, 2)
  t.db.close()
})

test('cả đội bỏ dở thì thua và phòng được xóa', () => {
  const t = lab(), { call, results } = t
  call(0, 'create'); call(1, 'join'); call(0, 'start')
  call(1, 'leave'); call(0, 'leave')
  call(0, 'join', {}, 404)
  assert.deepEqual(results(), [-1, -1])
  t.db.close()
})
