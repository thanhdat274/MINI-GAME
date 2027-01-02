const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')

const { Remote } = require('../core/db')
const startTurso = require('../core/turso.fixture')

let turso
test.before(async () => { turso = await startTurso() })
test.after(() => turso.stop())

const setup = (db = new DatabaseSync(':memory:')) => {
  const mods = {}
  for (const name of ['caro', 'ludo', 'ship', 'chain', 'chess', 'mandarin', 'snake']) mods[name] = require(`../games/${name}/${name}`)(db)
  for (const name of ['hub', 'lounge']) mods[name] = require('./' + name)(db)
  const call = (mod, action, who, body = {}) => {
    let out
    mods[mod](action, { type: 'guest', name: who, ...body }, null, (data, status = 200) => { out = { ...data, status } }, 'cookie-' + who)
    return out
  }
  const meet = (...names) => names.forEach(n => call('hub', 'pulse', n))
  const caro = (game, player) => {
    const cols = db.prepare('PRAGMA table_info(caro_scores)').all().map(c => c.name)
    db.prepare(`INSERT INTO caro_scores(${cols}) VALUES(${cols.map(() => '?')})`)
      .run(...cols.map(c => ({ game, player: 'guest:cookie-' + player, name: player, outcome: 1, mode: 'room', finished: Date.now() })[c] ?? 0))
  }
  return { db, call, meet, caro }
}
const names = out => out.people.map(p => p.name)

test('tìm trận caro: ghép hai người khác nhau, không tự ghép, không ghép phòng riêng', () => {
  const { call, db } = setup()
  call('caro', 'create', 'Kín', { open: true })
  const first = call('caro', 'quick', 'An')
  assert.equal(call('caro', 'quick', 'An').names.length, 1)
  const second = call('caro', 'quick', 'Bo')
  assert.deepEqual([second.names, second.mark, second.ranked], [['An', 'Bo'], 'O', true])
  assert.equal(second.code, first.code)
  db.prepare('UPDATE caro_rooms SET updated=?').run(Date.now() - 25000)
  assert.equal(call('caro', 'quick', 'Chi').names.length, 1) // Người chờ đã đóng trang.
})

test('sảnh: phòng chờ, trận đang diễn ra, phòng riêng không lộ mã và tên', () => {
  const { call } = setup()
  const open = call('caro', 'quick', 'An')
  const secret = call('caro', 'create', 'Bí mật')
  let { waiting, playing } = call('lounge', 'rooms', 'Xem')
  assert.equal(playing.length, 0)
  assert.deepEqual(waiting.map(r => [r.game, r.locked, r.count, r.code]), [['caro', false, 1, open.code], ['caro', true, 1, undefined]])
  assert.ok(!JSON.stringify(waiting).includes(secret.code) && !JSON.stringify(waiting).includes('Bí mật'))
  assert.equal(call('lounge', 'rooms', 'Bí mật').waiting.find(r => r.mine).code, secret.code)
  call('caro', 'quick', 'Bo')
  ;({ waiting, playing } = call('lounge', 'rooms', 'Xem'))
  assert.deepEqual([waiting.length, playing.length, playing[0].host, playing[0].watch], [1, 1, 'An', false])
})

test('sảnh đọc được phòng của cả năm trò và trận nối từ cho xem', () => {
  const { call } = setup()
  const { DEFAULT_ROOM } = require('../../frontend/src/games/ludo/online.mjs')
  const { defaults } = require('../../frontend/src/games/ship/rules.mjs')
  call('caro', 'quick', 'An')
  call('chess', 'quick', 'An', { minutes: 10 })
  call('mandarin', 'quick', 'An')
  call('ship', 'quick', 'An', { rules: defaults })
  call('ludo', 'quick', 'An', { settings: DEFAULT_ROOM })
  const room = call('chain', 'create', 'An', { capacity: 4, limit: 20, language: 'vi', privateRoom: false })
  assert.equal(room.status, 200)
  assert.deepEqual(call('lounge', 'rooms', 'Xem').waiting.map(r => r.game).sort(), ['caro', 'chain', 'chess', 'ludo', 'mandarin', 'ship'])
  assert.ok(call('lounge', 'rooms', 'Xem').waiting.every(r => !r.locked && r.host === 'An'))
  const join = call('chain', 'join', 'Bo', { code: room.code })
  const start = call('chain', 'start', 'An', { code: room.code, token: room.token, version: join.version })
  assert.equal(start.status, 200)
  call('chain', 'watch', 'Chi', { code: room.code })
  const [live] = call('lounge', 'rooms', 'Xem').playing
  assert.deepEqual([live.game, live.watch, live.viewers, live.count], ['chain', true, 1, 2])
  call('chess', 'quick', 'Bo', { minutes: 10 })
  assert.deepEqual(call('lounge', 'rooms', 'Xem').playing.map(r => [r.game, r.locked]).sort(), [['chain', false], ['chess', false]])
})

test('mã phòng tìm đúng trò', () => {
  const { call } = setup(), { code } = call('chess', 'create', 'An', { minutes: 10 })
  assert.equal(call('lounge', 'code', 'Bo', { code }).game, 'chess')
  const snakeRoom = call('snake', 'create', 'An', { mode: 'endless', public: true })
  assert.equal(call('lounge', 'code', 'Bo', { code: snakeRoom.code }).game, 'snake')
  assert.ok(call('lounge', 'rooms', 'Bo').waiting.some(r => r.game === 'snake' && r.code === snakeRoom.code && r.capacity === 8))
  assert.equal(call('lounge', 'code', 'Bo', { code: 'ZZZZZZ' }).status, 404)
  assert.equal(call('lounge', 'code', 'Bo', { code: 5 }).status, 404)
})

test('gợi ý kết bạn: người đã chơi cùng đứng đầu, bỏ bạn bè và người đã mời', () => {
  const { call, meet, caro } = setup()
  meet('An', 'Bo', 'Chi', 'Dũng')
  caro('g1', 'An'); caro('g1', 'Bo'); caro('g2', 'Chi')
  let out = call('lounge', 'suggest', 'An')
  assert.deepEqual(out.people.map(p => [p.name, p.reason]), [['Bo', 'Đã chơi cùng 1 ván'], ['Chi', 'Cũng hay chơi Cờ caro'], ['Dũng', 'Đang online']])
  assert.ok(!JSON.stringify(out).includes('cookie'))
  assert.equal(call('hub', 'add', 'An', { friend: out.people[0].code }).status, 200)
  assert.deepEqual(names(call('lounge', 'suggest', 'An')), ['Chi', 'Dũng'])
  assert.deepEqual(names(call('lounge', 'suggest', 'Bo')), ['Chi', 'Dũng'])
  out = call('lounge', 'search', 'An', { text: '@dung' })
  assert.deepEqual([names(out), out.people[0].status], [['Dũng'], null])
  assert.equal(call('lounge', 'search', 'An', { text: 'bo' }).people[0].status, 'sent')
  assert.equal(call('lounge', 'search', 'Bo', { text: 'an' }).people[0].status, 'asked')
  assert.equal(call('lounge', 'search', 'An', { text: 'a' }).status, 400)
})

test('chạy được trên Turso, mỗi lần tải sảnh chỉ một câu SQL', () => {
  const db = new Remote(turso.url + '/lounge'), { call, meet } = setup(db)
  meet('An', 'Bo')
  const { code } = call('caro', 'quick', 'An'), send = db.send
  let sent = 0
  db.send = function (...args) { sent++; return send.apply(this, args) }
  const out = call('lounge', 'rooms', 'Bo')
  assert.deepEqual([sent, out.online, out.waiting.map(r => r.code)], [1, 2, [code]])
  assert.equal(call('lounge', 'code', 'Bo', { code }).game, 'caro')
  assert.equal(call('lounge','code','Bo',{code,game:'caro'}).game,'caro')
  assert.equal(call('lounge','code','Bo',{code,game:'ship'}).status,404)
  assert.equal(call('lounge', 'code', 'Bo', { code: 'ZZZZZZ' }).status, 404)
  assert.deepEqual(names(call('lounge', 'suggest', 'Bo')), ['An'])
  assert.deepEqual(names(call('lounge', 'search', 'Bo', { text: 'an' })), ['An'])
  assert.equal(call('caro', 'quick', 'Bo').code, code)
})

test('Ghép theo RP bỏ qua phòng riêng, phòng của mình và giới hạn chênh lệch',()=>{
  const {call,caro}=setup()
  const room=call('caro','quick','An')
  const match=(name,strict)=>call('lounge','match',name,{game:'caro',strict})
  assert.equal(match('An',false).code,undefined)
  assert.equal(match('Bo',true).code,room.code)
  for(let i=0;i<4;i++) caro('rp'+i,'An')
  assert.equal(match('Bo',true).code,undefined)
  assert.equal(match('Bo',false).gap,100)
  for(let i=0;i<3;i++) caro('bo'+i,'Bo')
  assert.equal(match('Bo',true).gap,25)
})

test('Một phòng hoặc một bảng hỏng không làm sập sảnh', () => {
  const db = new DatabaseSync(':memory:'), { call, meet } = setup(db)
  db.exec('CREATE TABLE typhu_rooms (code TEXT PRIMARY KEY, updated INTEGER)') // Thiếu cột: câu gộp sẽ lỗi.
  delete require.cache[require.resolve('./lounge')]
  const lounge = require('./lounge')(db)
  meet('An')
  const { code } = call('caro', 'quick', 'An')
  db.prepare("INSERT INTO caro_rooms VALUES('HONG01','{',?)").run(Date.now())
  let out
  const quiet = console.error; console.error = () => {}
  try { lounge('rooms', { type: 'guest', name: 'Bo' }, null, data => { out = data }, 'cookie-Bo') } finally { console.error = quiet }
  assert.deepEqual([out.online, out.waiting.map(r => r.code)], [1, [code]])
  assert.equal(out.places.home, undefined)
})

test('Nhiều trò: không câu nào gộp quá nhiều SELECT như Turso từ chối', () => {
  const db = new DatabaseSync(':memory:'), { call, meet } = setup(db)
  const source = require('node:fs').readFileSync(__dirname + '/lounge.js', 'utf8')
  for (const [, game] of source.matchAll(/^  (\w+): \{ /gm))
    db.exec(`CREATE TABLE IF NOT EXISTS ${game}_rooms (code TEXT PRIMARY KEY, state TEXT, data TEXT, updated INTEGER, touched INTEGER, rev INTEGER)`)
  const prepare = db.prepare.bind(db)
  db.prepare = sql => { assert.ok(sql.split(' UNION ALL ').length <= 25, 'gộp quá lớn'); return prepare(sql) }
  delete require.cache[require.resolve('./lounge')]
  const lounge = require('./lounge')(db)
  meet('An')
  const { code } = call('caro', 'quick', 'An')
  const ask = (action, body) => { let out; lounge(action, { type: 'guest', name: 'Bo', ...body }, null, data => { out = data }, 'cookie-Bo'); return out }
  assert.deepEqual(ask('rooms').waiting.map(r => r.code), [code])
  assert.equal(ask('code', { code }).game, 'caro')
})
