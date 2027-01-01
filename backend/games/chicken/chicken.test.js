const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')

function setup() {
  const db = new DatabaseSync(':memory:'), t = { now: 1e12 }
  const chicken = require('./chicken')(db, () => t.now)
  const call = (action, name, body = {}) => {
    let out
    chicken(action, { type: 'guest', name, ...body }, null, (data, status = 200) => { out = { ...data, status } }, 'cookie-' + name)
    return out
  }
  const scores = () => db.prepare('SELECT name,mode,level,online,score,cleared,kills,outcome FROM chicken_scores ORDER BY name').all().map(r => ({ ...r }))
  return { t, call, scores }
}
const seat = r => ({ code: r.code, token: r.token })

test('phòng chỉ có 2 ghế, mã sai báo không tìm thấy, không lộ khóa ghế', () => {
  const { call } = setup(), a = call('create', 'An')
  assert.equal(call('join', 'Bo', { code: a.code }).status, 200)
  assert.deepEqual([call('join', 'Cu', { code: a.code }).status, call('join', 'Cu', { code: '000000' }).status], [409, 404])
  const s = call('sync', 'An', seat(a))
  assert.deepEqual(s.slots.map(p => p.name), ['An', 'Bo'])
  assert.equal(JSON.stringify(s.slots).includes('token'), false)
})

test('chỉ chủ phòng chỉnh và bắt đầu, phải đủ 2 người', () => {
  const { call } = setup(), a = call('create', 'An', { settings: { mode: 'endless', level: 'constructor' } })
  assert.deepEqual(a.settings, { mode: 'endless', level: 'easy' })
  assert.equal(call('start', 'An', seat(a)).status, 409)
  const b = call('join', 'Bo', { code: a.code })
  assert.equal(call('start', 'Bo', seat(b)).status, 403)
  assert.deepEqual(call('settings', 'An', { ...seat(a), settings: { level: 'hard' } }).settings, { mode: 'endless', level: 'hard' })
  assert.deepEqual(call('start', 'An', seat(a)).roster.map(p => p.name), ['An', 'Bo'])
  assert.equal(call('settings', 'An', { ...seat(a), settings: {} }).status, 409)
  assert.equal(call('tidy', 'An', seat(a)).status, 400)
})

test('hết trận online ghi điểm cho cả hai đúng một lần', () => {
  const { t, call, scores } = setup(), a = call('create', 'An'), b = call('join', 'Bo', { code: a.code })
  call('start', 'An', seat(a))
  t.now += 300000
  const end = { match: 1, score: 50000, cleared: 25, kills: 300 }
  assert.equal(call('finish', 'Bo', { ...seat(b), ...end }).status, 403)
  assert.equal(call('finish', 'An', { ...seat(a), ...end, match: 7 }).phase, 'play')
  const done = call('finish', 'An', { ...seat(a), ...end })
  assert.deepEqual([done.phase, done.last], ['lobby', { score: 50000, cleared: 25, kills: 300, mode: 'campaign', level: 'easy', scored: true }])
  call('finish', 'An', { ...seat(a), ...end })
  const row = { mode: 'campaign', level: 'easy', online: 1, score: 50000, cleared: 25, kills: 300, outcome: 1 }
  assert.deepEqual(scores(), [{ name: 'An', ...row }, { name: 'Bo', ...row }])
  assert.equal(call('start', 'An', seat(a)).match, 2)
})

test('rời giữa trận thì không được tính, người còn lại vẫn được', () => {
  const { t, call, scores } = setup(), a = call('create', 'An'), b = call('join', 'Bo', { code: a.code })
  call('start', 'An', seat(a))
  t.now += 60000
  call('leave', 'Bo', seat(b))
  call('finish', 'An', { ...seat(a), match: 1, score: 900, cleared: 3, kills: 30 })
  assert.deepEqual(scores().map(r => [r.name, r.online, r.outcome]), [['An', 0, -1]])
})

test('kết quả vô lý không được ghi', () => {
  const { t, call, scores } = setup(), a = call('create', 'An')
  call('join', 'Bo', { code: a.code }); call('start', 'An', seat(a))
  t.now += 5000
  assert.equal(call('finish', 'An', { ...seat(a), match: 1, score: 10, cleared: 25, kills: 1 }).last, null)
  for (const bad of [{ score: 1e12 }, { score: -1 }, { cleared: 26 }, { cleared: 0 }, { kills: 1.5 }, { score: '9' }]) {
    const { run } = call('begin', 'An', { mode: 'campaign', level: 'hard' })
    t.now += 600000
    assert.equal(call('score', 'An', { run, score: 100, cleared: 3, kills: 20, ...bad }).status, 400, JSON.stringify(bad))
  }
  assert.deepEqual(scores(), [])
})

test('ván một mình ghi một lần, đúng người đã bắt đầu', () => {
  const { t, call, scores } = setup(), { run } = call('begin', 'An', { mode: 'endless', level: 'medium' })
  t.now += 90000
  const end = { run, score: 4000, cleared: 10, kills: 90 }
  assert.equal(call('score', 'Bo', end).status, 409)
  assert.equal(call('score', 'An', end).saved, true)
  assert.equal(call('score', 'An', end).status, 409)
  assert.deepEqual(scores(), [{ name: 'An', mode: 'endless', level: 'medium', online: 0, score: 4000, cleared: 10, kills: 90, outcome: 1 }])
})

test('chủ phòng mất kết nối thì trận dừng, người kia lên thay', () => {
  const { t, call, scores } = setup(), a = call('create', 'An'), b = call('join', 'Bo', { code: a.code })
  call('start', 'An', seat(a))
  t.now += 8000; assert.equal(call('sync', 'Bo', seat(b)).phase, 'play')
  t.now += 6000
  const s = call('sync', 'Bo', seat(b))
  assert.deepEqual([s.phase, s.host, s.last], ['lobby', b.me, null])
  assert.equal(call('sync', 'An', seat(a)).host, b.me)
  assert.deepEqual(scores(), [])
})

test('mời ra, lấy lại ghế cũ, tìm trận ghép phòng công khai', () => {
  const { t, call } = setup(), a = call('create', 'An'), b = call('join', 'Bo', { code: a.code })
  call('kick', 'An', { ...seat(a), pid: b.me })
  assert.equal(call('sync', 'Bo', seat(b)).status, 403)
  const again = call('join', 'Bo', { code: a.code })
  t.now += 11000
  assert.equal(call('join', 'Bo', { code: a.code }).me, again.me)
  const q = call('quick', 'Cu')
  assert.notEqual(q.code, a.code)
  assert.equal(call('quick', 'Di').code, q.code)
})

test('thư chỉ tới đúng người', () => {
  const { call } = setup(), a = call('create', 'An'), b = call('join', 'Bo', { code: a.code })
  call('sync', 'Bo', { ...seat(b), mail: [{ kind: 'sig', dst: a.me, data: 'chào' }, { kind: 'net', dst: '*', data: 'x' }, { kind: 'net', dst: a.me, data: 'y'.repeat(20000) }] })
  assert.deepEqual(call('sync', 'An', seat(a)).mail, [{ kind: 'sig', src: b.me, data: 'chào' }])
  assert.deepEqual(call('sync', 'Bo', seat(b)).mail, [])
})

test('phòng thử thách tuần: tuần do máy chủ chốt, không vào bảng xếp hạng', () => {
  const { weekOf } = require('../../../frontend/src/weekly.mjs')
  const { t, call, scores } = setup(), a = call('create', 'An', { settings: { mode: 'weekly', week: 5 } }), b = call('join', 'Bo', { code: a.code })
  assert.equal(a.settings.mode, 'weekly')
  const s = call('start', 'An', seat(a))
  assert.equal(s.settings.week, weekOf(t.now))
  t.now += 600e3
  const end = call('finish', 'An', { ...seat(a), match: s.match, score: 900, cleared: 2, kills: 5 })
  assert.equal(end.status, 200)
  assert.equal(end.last.scored, false)
  assert.equal(scores().length, 0)
  assert.equal(b.status, 200)
})
