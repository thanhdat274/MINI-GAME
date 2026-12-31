const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')

function setup() {
  const db = new DatabaseSync(':memory:'), t = { now: 1e12 }
  const bomb = require('./bomb')(db, () => t.now)
  const call = (action, name, body = {}) => {
    let out
    bomb(action, { type: 'guest', name, ...body }, null, (data, status = 200) => { out = { ...data, status } }, 'cookie-' + name)
    return out
  }
  return { t, call }
}
const seat = r => ({ code: r.code, token: r.token })

test('tạo phòng, vào phòng, đủ 4 người thì khóa', () => {
  const { call } = setup(), a = call('create', 'An')
  for (const name of ['Bo', 'Cu', 'Di']) assert.equal(call('join', name, { code: a.code }).status, 200)
  assert.equal(call('join', 'Em', { code: a.code }).status, 409)
  assert.equal(call('join', 'Em', { code: '000000' }).status, 404)
  const s = call('sync', 'An', seat(a))
  assert.deepEqual(s.slots.map(p => p.name), ['An', 'Bo', 'Cu', 'Di'])
  assert.equal(JSON.stringify(s.slots).includes('token'), false)
})

test('chỉ chủ phòng chỉnh và bắt đầu, máy lấp ghế trống', () => {
  const { call } = setup(), a = call('create', 'An')
  assert.equal(call('start', 'An', seat(a)).status, 409)
  const b = call('join', 'Bo', { code: a.code })
  assert.equal(call('start', 'Bo', seat(b)).status, 403)
  assert.equal(call('settings', 'An', { ...seat(a), settings: { bots: 3, theme: 'x', level: 'hard' } }).settings.theme, 'garden')
  const s = call('start', 'An', seat(a))
  assert.deepEqual(s.roster.map(p => p.name), ['An', 'Bo', 'Máy Ếch', 'Máy Gấu'])
  assert.equal(call('settings', 'An', { ...seat(a), settings: {} }).status, 409)
  assert.equal(call('finish', 'An', { ...seat(a), match: 9, winner: 1 }).phase, 'play')
  assert.deepEqual(call('finish', 'An', { ...seat(a), match: 1, winner: 1 }).last, { name: 'Bo', hero: 1 })
})

test('thư chỉ tới đúng người, khách không gửi được cho tất cả', () => {
  const { call } = setup(), a = call('create', 'An'), b = call('join', 'Bo', { code: a.code }), c = call('join', 'Cu', { code: a.code })
  call('sync', 'Bo', { ...seat(b), mail: [{ kind: 'sig', dst: a.me, data: 'chào' }, { kind: 'net', dst: '*', data: 'x' }, { kind: 'net', dst: a.me, data: 'y'.repeat(20000) }] })
  assert.deepEqual(call('sync', 'An', seat(a)).mail, [{ kind: 'sig', src: b.me, data: 'chào' }])
  assert.deepEqual(call('sync', 'Cu', seat(c)).mail, [])
  call('sync', 'An', { ...seat(a), mail: [{ kind: 'net', dst: '*', data: 'ván' }] })
  assert.equal(call('sync', 'Cu', seat(c)).mail[0].data, 'ván')
  assert.deepEqual(call('sync', 'An', seat(a)).mail.map(m => m.data), ['chào'])
})

test('chủ phòng mất kết nối giữa trận thì trận dừng và người khác lên thay', () => {
  const { t, call } = setup(), a = call('create', 'An'), b = call('join', 'Bo', { code: a.code })
  call('start', 'An', seat(a))
  t.now += 8000; assert.equal(call('sync', 'Bo', seat(b)).phase, 'play')
  t.now += 6000
  const s = call('sync', 'Bo', seat(b))
  assert.equal(s.phase, 'lobby'); assert.equal(s.host, b.me); assert.equal(s.slots.length, 2)
  assert.equal(call('sync', 'An', seat(a)).host, b.me) // An quay lại vẫn còn ghế.
})

test('rời phòng, mời ra, lấy lại ghế cũ', () => {
  const { t, call } = setup(), a = call('create', 'An'), b = call('join', 'Bo', { code: a.code }), c = call('join', 'Cu', { code: a.code })
  call('kick', 'An', { ...seat(a), pid: c.me })
  assert.equal(call('sync', 'Cu', seat(c)).status, 403)
  t.now += 11000
  assert.equal(call('join', 'Bo', { code: a.code }).me, b.me)
  assert.equal(call('sync', 'Bo', seat(b)).status, 403)
  call('leave', 'An', seat(a))
  assert.equal(call('join', 'Di', { code: a.code }).host, b.me)
})

test('tìm trận ghép vào phòng công khai đang chờ', () => {
  const { t, call } = setup()
  call('create', 'Zi')
  const a = call('quick', 'An')
  assert.equal(call('quick', 'Bo').code, a.code)
  t.now += 20000
  assert.notEqual(call('quick', 'Cu').code, a.code)
})

test('rời giữa trận tính là thua, trận hai người thì người ở lại thắng', () => {
  const { t, call } = setup(), a = call('create', 'An'), b = call('join', 'Bo', { code: a.code })
  call('settings', 'An', { ...seat(a), settings: { bots: 0 } })
  assert.equal(call('start', 'An', seat(a)).phase, 'play')
  t.now += 6000
  call('leave', 'Bo', seat(b))
  const s = call('sync', 'An', seat(a))
  assert.equal(s.phase, 'lobby')
  assert.deepEqual([s.last.name, s.last.left], ['An', 'Bo'])
})

test('Đội 2–2: chia đội, đổi đội, xếp lại, máy lấp chỗ và ghi kết quả theo đội', () => {
  const { call } = setup(), a = call('create', 'An', { settings: { teams: true } })
  assert.equal(call('sync', 'An', seat(a)).settings.teams, true)
  const b = call('join', 'Bo', { code: a.code })
  assert.deepEqual(b.slots.map(p => p.team), [0, 1])
  assert.deepEqual(call('team', 'Bo', seat(b)).slots.map(p => p.team), [0, 0])
  assert.deepEqual(call('start', 'An', seat(a)).roster.map(p => p.name), ['An', 'Bo', 'Máy Ếch', 'Máy Gấu'])
  assert.equal(call('team', 'Bo', seat(b)).status, 409)
  assert.deepEqual(call('finish', 'An', { ...seat(a), match: 1, winner: 1 }).last, { name: 'Đội xanh', hero: 1 })
  const c = call('join', 'Cu', { code: a.code })
  assert.equal(c.slots[2].team, 1)
  assert.equal(call('team', 'Cu', seat(c)).status, 409)
  assert.equal(call('shuffle', 'An', seat(a)).status, 409)
  call('join', 'Di', { code: a.code })
  assert.equal(call('shuffle', 'Bo', seat(b)).status, 403)
  const mates = new Set([1, 2, 3].map(() => {
    const { slots } = call('shuffle', 'An', seat(a))
    assert.equal(slots.filter(p => p.team === 0).length, 2)
    return slots.find(p => p.name !== 'An' && p.team === slots[0].team).name
  }))
  assert.equal(mates.size, 3)
})

test('Tìm trận Đội 2–2 không ghép vào phòng ai nấy đánh', () => {
  const { call } = setup(), a = call('quick', 'An', { settings: { teams: false } })
  const b = call('quick', 'Bo', { settings: { teams: true } })
  assert.notEqual(b.code, a.code)
  assert.equal(call('quick', 'Cu', { settings: { teams: true } }).code, b.code)
})
