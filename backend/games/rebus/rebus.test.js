const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const { byId } = require('../../../frontend/src/games/rebus/rules.mjs')

function setup() {
  const time = { now: Date.UTC(2026, 0, 7, 5) }, db = new DatabaseSync(':memory:')
  const handle = require('./rebus')(db, () => time.now)
  const call = (action, name, body = {}) => {
    let out
    handle(action, { type: 'guest', name, ...body }, null, (data, status = 200) => { out = { ...data, status } }, 'cookie-' + name)
    return out
  }
  const secret = code => { const r = JSON.parse(db.prepare('SELECT state FROM rebus_rooms WHERE code=?').get(code).state); return byId.get(r.queue[r.round]) }
  const open = (settings = {}, ...names) => {
    const { code } = call('create', 'An', { settings: { rounds: 5, ...settings } })
    for (const name of names) assert.equal(call('join', name, { code }).status, 200)
    return code
  }
  const answer = (name, code, value) => { const { match, round } = call('state', name, { code }); return call('answer', name, { code, match, round, value }) }
  const scores = () => db.prepare('SELECT name,outcome,points,correct FROM rebus_scores ORDER BY name').all().map(r => Object.values(r))
  return { db, time, call, secret, open, answer, scores }
}

test('tạo, vào, giới hạn người, cài đặt và quyền chủ phòng', () => {
  const { call, open } = setup()
  assert.equal(call('create', 'An', { settings: { rounds: 99 } }).status, 400)
  const code = open({}, 'Bo')
  assert.match(code, /^\d{6}$/)
  assert.equal(call('settings', 'Bo', { code, settings: { rounds: 10 } }).status, 400)
  assert.equal(call('settings', 'An', { code, settings: { rounds: 10 } }).settings.rounds, 10)
  assert.equal(call('start', 'Bo', { code }).status, 400)
  for (const name of ['C', 'D', 'E', 'F', 'G', 'H']) assert.equal(call('join', name, { code }).status, 200)
  assert.equal(call('join', 'I', { code }).status, 409)
  assert.equal(call('state', 'I', { code }).status, 403)
  assert.equal(call('state', 'An', { code: '000000' }).status, 404)
  assert.equal(call('nope', 'An', { code }).status, 400)
  const alone = open()
  assert.equal(call('start', 'An', { code: alone }).status, 400)
})

test('không lộ đáp án trước khi giải hoặc hết giờ', () => {
  const { call, open, secret, time, answer } = setup(), code = open({ seconds: 20 }, 'Bo')
  const started = call('start', 'An', { code }), puzzle = secret(code)
  assert.equal(started.phase, 'play')
  assert.deepEqual([started.answer, started.words, started.hint, started.open], [undefined, undefined, null, []])
  assert.ok(!JSON.stringify(started).includes(puzzle.answer) && !JSON.stringify(started).includes(puzzle.id))
  time.now += 5000
  assert.equal(call('state', 'Bo', { code }).hint, puzzle.hint)
  time.now += 5000
  assert.equal(call('state', 'Bo', { code }).open.length, 1)
  assert.equal(answer('An', code, puzzle.answer).answer, puzzle.answer)
  const other = call('state', 'Bo', { code })
  assert.equal(other.answer, undefined)
  assert.equal(other.players.find(p => p.name === 'An').got, 8)
  time.now += 10000
  assert.deepEqual([call('state', 'Bo', { code }).phase, call('state', 'Bo', { code }).answer], ['show', puzzle.answer])
})

test('đúng sớm nhiều điểm hơn, sai không mất điểm, mọi người đúng thì sang đáp án ngay', () => {
  const { call, open, secret, time, answer } = setup(), code = open({ seconds: 30 }, 'Bo')
  call('start', 'An', { code })
  assert.equal(answer('Bo', code, 'sai bét').wrong, true)
  assert.equal(answer('Bo', code, '').status, 400)
  answer('An', code, secret(code).answer)
  assert.equal(answer('An', code, secret(code).answer).players.find(p => p.me).points, 10)
  time.now += 15000
  const last = answer('Bo', code, secret(code).answer)
  assert.equal(last.phase, 'show')
  assert.equal(last.players.find(p => p.me).points, 8)
  time.now += 5000
  const next = call('state', 'An', { code })
  assert.deepEqual([next.phase, next.round, next.left], ['play', 1, 30000])
  assert.equal(call('answer', 'An', { code, match: 1, round: 0, value: secret(code).answer }).late, true)
})

test('hết ván ghi điểm một lần, chơi lại là ván mới', () => {
  const { call, open, secret, time, answer, scores } = setup(), code = open({ seconds: 20 }, 'Bo')
  const play = () => { for (let n = 0; n < 5; n++) {
    answer('An', code, secret(code).answer)
    for (const ms of [20000, 5000]) { time.now += ms; call('state', 'An', { code }); call('state', 'Bo', { code }) }
  } }
  call('start', 'An', { code }); play()
  assert.equal(call('state', 'Bo', { code }).phase, 'over')
  assert.deepEqual(scores(), [['An', 1, 50, 5], ['Bo', -1, 0, 0]])
  assert.equal(call('start', 'An', { code }).match, 2)
  assert.equal(call('state', 'An', { code }).players[0].points, 0)
  play()
  assert.equal(scores().length, 4)
  assert.equal(call('lobby', 'An', { code }).phase, 'lobby')
  assert.equal(call('join', 'Ce', { code }).status, 200)
})

test('rời giữa ván tính thua, chủ phòng được chuyển', () => {
  const { call, open, secret, answer, scores } = setup(), code = open({}, 'Bo', 'Ce')
  call('start', 'An', { code })
  assert.equal(call('join', 'De', { code }).status, 409)
  answer('Bo', code, secret(code).answer)
  call('leave', 'An', { code })
  assert.equal(call('state', 'Bo', { code }).host, true)
  assert.equal(call('state', 'An', { code }).status, 403)
  call('leave', 'Ce', { code })
  assert.equal(call('state', 'Bo', { code }).phase, 'over')
  assert.deepEqual(scores().map(r => r.slice(0, 2)), [['An', -1], ['Bo', 1], ['Ce', -1]])
})

test('người mất mạng không giữ chân phòng, mọi người mất mạng thì không trôi câu', () => {
  const { call, open, secret, time, answer } = setup(), code = open({ seconds: 45 }, 'Bo')
  call('start', 'An', { code })
  time.now += 41000
  assert.equal(answer('An', code, secret(code).answer).phase, 'show')
  time.now += 600000
  const back = call('state', 'An', { code })
  assert.deepEqual([back.phase, back.round, back.left], ['play', 1, 45000])
})

test('tìm trận chỉ vào phòng công khai đang chờ', () => {
  const { call, open } = setup()
  open({ open: false })
  const mine = call('quick', 'Bo')
  assert.equal(mine.settings.open, true)
  assert.equal(call('quick', 'Ce').code, mine.code)
  call('start', 'Bo', { code: mine.code })
  assert.notEqual(call('quick', 'De').code, mine.code)
})

test('hai người ghi cùng lúc thì không mất điểm của ai', () => {
  const { db, call, open, secret } = setup(), code = open({}, 'Bo', 'Ce')
  call('start', 'An', { code })
  // Một máy chủ khác chen vào giữa lúc đọc và ghi.
  const real = db.prepare.bind(db)
  let cut = true
  db.prepare = sql => { const s = real(sql); return !sql.startsWith('UPDATE rebus_rooms') ? s : { run: (...args) => {
    if (cut) { cut = false; assert.equal(call('answer', 'Bo', { code, match: 1, round: 0, value: secret(code).answer }).status, 200) }
    return s.run(...args) } } }
  let out
  const now = Date.UTC(2026, 0, 7, 5)
  require('./rebus')(db, () => now)('answer', { type: 'guest', name: 'An', code, match: 1, round: 0, value: secret(code).answer }, null, data => { out = data }, 'cookie-An')
  assert.deepEqual(out.players.map(p => p.points), [10, 10, 0])
})

test('phòng và điểm hiện ở sảnh, bảng xếp hạng và kinh nghiệm chung', () => {
  const { DatabaseSync } = require('node:sqlite'), db = new DatabaseSync(':memory:'), mods = {}
  for (const name of ['memory', 'caro', 'ship', 'chain', 'chess', 'ludo', 'mandarin', 'snake', 'sudoku', 'wordshow', 'rebus']) mods[name] = require(`../${name}/${name}`)(db)
  for (const name of ['daily', 'hub', 'lounge']) mods[name] = require('../../site/' + name)(db)
  const call = (mod, action, name, body) => { let out; mods[mod](action, { type: 'guest', name, ...body }, null, data => { out = data }, 'cookie-' + name); return out }
  const { code } = call('rebus', 'quick', 'An')
  assert.equal(call('lounge', 'code', 'Bo', { code }).game, 'rebus')
  assert.ok(call('lounge', 'rooms', 'Bo').waiting.some(r => r.game === 'rebus' && r.code === code && r.capacity === 8 && r.count === 1))
  db.prepare("INSERT INTO rebus_scores VALUES('g1','user:An','An',1,42,5,?)").run(Date.now())
  let points
  require('../../site/hall')(db)('points/week', 'An', data => { points = data.boards.find(b => b.board === 'rebus').rows })
  assert.deepEqual([points[0].name, points[0].value, points[0].wins], ['An', 42, 1])
  assert.ok(require('../../site/plays')(db).xp('user:An') > 0)
})
