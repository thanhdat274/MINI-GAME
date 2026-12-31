const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const { beatTime } = require('../../../frontend/src/games/tug/rules.mjs')

function setup() {
  const db = new DatabaseSync(':memory:'), t = { now: 1e12 }
  const tug = require('./tug')(db, () => t.now)
  const call = (action, name, body = {}) => {
    let out
    tug(action, { type: 'guest', name, ...body }, null, (data, status = 200) => { out = { ...data, status } }, 'cookie-' + name)
    assert.equal(JSON.stringify(out).includes('cookie-'), false, 'không lộ cookie khách')
    return out
  }
  const scores = () => Object.fromEntries(db.prepare('SELECT name,outcome FROM tug_scores').all().map(r => [r.name, r.outcome]))
  return { t, call, scores }
}
const seat = r => ({ code: r.code, token: r.token })

// Phòng có sẵn người, xen kẽ hai đội: người thứ 1, 3… đội Đỏ, thứ 2, 4… đội Xanh.
function started(names) {
  const s = setup(), first = s.call('create', names[0]), seats = { [names[0]]: seat(first) }
  for (const name of names.slice(1)) seats[name] = seat(s.call('join', name, { code: first.code }))
  let room = s.call('start', names[0], seats[names[0]])
  assert.equal(room.status, 200)
  // Tiến từng 0,5 giây; keys[tên] là ký tự người đó gửi mỗi nhịp, thiếu tên là không gọi máy chủ.
  const play = (keys, until) => {
    for (let i = 0; i < 1200 && !until(room); i++) {
      s.t.now += 500
      for (const [name, key] of Object.entries(keys)) {
        const time = s.t.now - room.start
        let hits = ''
        while (beatTime(hits.length) <= time) hits += key
        room = s.call('sync', name, { ...seats[name], turn: room.match + ':' + room.round, hits })
      }
    }
    assert.ok(until(room), 'chạy tới được điều kiện')
    return room
  }
  return { ...s, seats, room, play }
}

test('chủ phòng chọn sân, người khác thấy, máy chủ tính khăn theo sân đó', () => {
  const s = setup(), a = s.call('create', 'An'), b = s.call('join', 'Bo', { code: a.code })
  assert.equal(a.settings.ground, 'yard')
  assert.equal(s.call('settings', 'Bo', { ...seat(b), settings: { ground: 'ice' } }).status, 403)
  s.call('settings', 'An', { ...seat(a), settings: { ground: 'ice' } })
  assert.equal(s.call('settings', 'An', { ...seat(a), settings: { ground: 'toString' } }).settings.ground, 'ice')
  assert.equal(s.call('settings', 'An', { ...seat(a), settings: { level: 'hard' } }).settings.ground, 'ice')
  assert.equal(s.call('sync', 'Bo', seat(b)).settings.ground, 'ice')
  // Một hiệp An bấm Chuẩn, Bo bỏ mặc: trong bùn khăn nhích chậm nên hiệp dài hơn sân đất.
  const beats = ground => {
    const s = setup(), a = s.call('create', 'An')
    const b = s.call('join', 'Bo', { code: a.code })
    s.call('settings', 'An', { ...seat(a), settings: { ground } })
    const room = s.call('start', 'An', seat(a))
    let now = room, n = 0
    while (now.round === 1 && now.phase === 'play' && n < 200) {
      s.t.now += 500; n++
      let hits = ''
      while (beatTime(hits.length) <= s.t.now - room.start) hits += 'p'
      s.call('sync', 'Bo', { ...seat(b), turn: room.match + ':1', hits: 'm'.repeat(hits.length) })
      now = s.call('sync', 'An', { ...seat(a), turn: room.match + ':1', hits })
    }
    assert.equal(now.wins[0], 1)
    return n
  }
  assert.ok(beats('mud') > beats('yard'))
})

test('tạo phòng, vào phòng, chia đều hai đội, đủ 8 thì khóa', () => {
  const { call } = setup(), a = call('create', 'N0')
  for (let i = 1; i < 8; i++) assert.equal(call('join', 'N' + i, { code: a.code }).status, 200)
  assert.equal(call('join', 'N8', { code: a.code }).status, 409)
  assert.equal(call('join', 'N8', { code: '000000' }).status, 404)
  const s = call('sync', 'N0', seat(a))
  assert.deepEqual(s.slots.map(p => p.team), [0, 1, 0, 1, 0, 1, 0, 1])
  assert.equal(JSON.stringify(s.slots).includes('token'), false)
  assert.equal(call('team', 'N0', { ...seat(a), team: 1 }).status, 409)
})

test('chỉ chủ phòng bắt đầu, cần 2 người, đội thiếu được máy bù', () => {
  const { call } = setup(), a = call('create', 'An')
  assert.equal(call('start', 'An', seat(a)).status, 409)
  const b = call('join', 'Bo', { code: a.code })
  call('join', 'Cu', { code: a.code })
  assert.equal(call('start', 'Bo', seat(b)).status, 403)
  const s = call('start', 'An', seat(a))
  assert.deepEqual(s.roster.map(p => [p.name, p.team]), [['An', 0], ['Cu', 0], ['Bo', 1], ['Máy', 1]])
  assert.equal(call('team', 'Bo', { ...seat(b), team: 0 }).status, 409)
  assert.equal(call('settings', 'An', { ...seat(a), settings: { level: 'hard' } }).status, 409)
})

test('đội bấm đúng thắng hai hiệp, ghi điểm đúng một lần', () => {
  const g = started(['An', 'Bo'])
  const end = g.play({ An: 'm', Bo: 'p' }, r => r.phase === 'lobby')
  assert.equal(end.last.winner, 1)
  assert.deepEqual(end.last.wins, [0, 2])
  assert.deepEqual(g.scores(), { An: -1, Bo: 1 })
  g.call('sync', 'An', g.seats.An)
  assert.equal(g.call('start', 'An', g.seats.An).match, 2)
})

test('không nhận nhịp chưa tới, không sửa nhịp cũ, gửi quá trễ là lỡ', () => {
  const g = started(['An', 'Bo'])
  const send = hits => g.call('sync', 'An', { ...g.seats.An, turn: '1:1', hits }).hits[g.room.me]
  assert.equal(send('pppppppp'), '')
  g.t.now = g.room.start + beatTime(1) + 50
  assert.equal(send('pppppppp'), 'pp')
  assert.equal(send('mmm'), 'pp')
  g.t.now = g.room.start + beatTime(2) + 3500
  assert.equal(send('ppp')[2], 'm')
  assert.equal(g.call('sync', 'An', { ...g.seats.An, turn: '9:9', hits: 'p'.repeat(9) }).hits[g.room.me].length, 3)
})

test('đối thủ rời trận thì thắng luôn, người rời bị tính thua', () => {
  const g = started(['An', 'Bo'])
  g.play({ An: 'p', Bo: 'p' }, r => r.now - r.start > 6000)
  g.call('leave', 'Bo', g.seats.Bo)
  const r = g.call('sync', 'An', g.seats.An)
  assert.equal(r.phase, 'lobby')
  assert.deepEqual([r.last.winner, r.last.forfeit], [0, true])
  assert.deepEqual(g.scores(), { An: 1, Bo: -1 })
})

test('đồng đội mất mạng: máy kéo thay, hiệp vẫn xong; quay lại thì hiệp sau được kéo tiếp', () => {
  const g = started(['An', 'Bo', 'Cu'])
  g.play({ An: 'p', Bo: 'm', Cu: 'p' }, r => r.now - r.start > 5000)
  let r = g.play({ An: 'p', Bo: 'm' }, r => r.round === 2 || r.roster.some(p => p.name === 'Cu' && p.gone > 0))
  assert.ok(r.roster.find(p => p.name === 'Cu').gone > 0)
  r = g.play({ An: 'p', Bo: 'm', Cu: 'p' }, r => r.round === 2)
  assert.equal(r.roster.find(p => p.name === 'Cu').gone, null)
  assert.equal(r.prev, 0)
})

test('mất mạng quá lâu thì mất ghế và đối thủ thắng', () => {
  const g = started(['An', 'Bo'])
  g.play({ An: 'm', Bo: 'm' }, r => r.now - r.start > 4000)
  const r = g.play({ An: 'g' }, r => r.phase === 'lobby')
  assert.equal(r.last.winner, 0)
  assert.equal(g.call('sync', 'Bo', g.seats.Bo).status, 403)
})

test('không ai kéo thì dừng ở hiệp 5 với kết quả hòa', () => {
  const g = started(['An', 'Bo'])
  const r = g.play({ An: 'm', Bo: 'm' }, r => r.phase === 'lobby')
  assert.equal(r.round, 5)
  assert.equal(r.last.winner, null)
  assert.deepEqual(g.scores(), { An: 0, Bo: 0 })
})

test('chung một đội đấu máy thì không tính bảng xếp hạng', () => {
  const s = setup(), a = s.call('create', 'An'), b = s.call('join', 'Bo', { code: a.code })
  s.call('team', 'Bo', { ...seat(b), team: 0 })
  const r = s.call('start', 'An', seat(a))
  assert.equal(r.scored, false)
  assert.deepEqual(r.roster.map(p => p.name), ['An', 'Bo', 'Máy', 'Máy'])
  s.call('leave', 'Bo', seat(b))
  assert.equal(s.call('sync', 'An', seat(a)).phase, 'play')
})

test('chủ phòng rời thì chuyển quyền, người cuối rời thì phòng đóng', () => {
  const { call } = setup(), a = call('create', 'An'), b = call('join', 'Bo', { code: a.code })
  call('leave', 'An', seat(a))
  const s = call('sync', 'Bo', seat(b))
  assert.equal(s.host, s.me)
  call('leave', 'Bo', seat(b))
  assert.equal(call('sync', 'Bo', seat(b)).status, 404)
})

test('tìm trận ghép vào phòng công khai, vào giữa trận thì chờ trận sau', () => {
  const { call } = setup(), secret = call('create', 'Xu'), a = call('quick', 'An'), b = call('quick', 'Bo')
  assert.notEqual(secret.code, a.code)
  assert.equal(b.code, a.code)
  call('start', 'An', seat(a))
  const c = call('join', 'Cu', { code: a.code })
  assert.equal(c.status, 200)
  assert.equal(c.roster.some(p => p.pid === c.me), false)
})

test('mở lại bằng thẻ khác lấy lại ghế cũ và nhịp đã bấm', () => {
  const g = started(['An', 'Bo'])
  g.play({ An: 'p', Bo: 'g' }, r => r.now - r.start > 6000)
  g.t.now += 8500
  g.call('sync', 'An', g.seats.An)
  const again = g.call('join', 'Bo', { code: g.room.code })
  assert.equal(again.slots.length, 2)
  assert.ok(again.hits[again.me].startsWith('ggg'))
})
