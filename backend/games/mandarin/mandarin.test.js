const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const { Remote } = require('../../core/db')
const { moves, winner } = require('../../../frontend/src/games/mandarin/rules.mjs')
const startTurso = require('../../core/turso.fixture')

function setup(db = new DatabaseSync(':memory:')) {
  const time = { now: Date.UTC(2026, 0, 7, 5) }
  const api = require('./mandarin')(db, () => time.now)
  const call = (action, name, body = {}) => {
    let out
    api(action, { type: 'guest', name, ...body }, null, (data, status = 200) => { out = { ...data, status } }, 'cookie-' + name)
    return out
  }
  const scores = () => db.prepare('SELECT name,outcome FROM mandarin_scores ORDER BY rowid').all().map(r => [r.name, r.outcome])
  const pair = () => { const a = call('create', 'An'); return [a, call('join', 'Bo', { code: a.code })] }
  // Đi nước hợp lệ đầu tiên cho tới khi xong hoặc đủ số nước.
  const roll = (seats, room, limit = Infinity) => {
    for (let n = 0; n < limit && !room.game.done; n++) {
      const [from, dir] = moves(room.game)[n % moves(room.game).length], { code, token } = seats[room.game.turn]
      room = call('move', '', { code, token, from, dir, version: room.version })
      assert.equal(room.status, 200)
    }
    return room
  }
  return { db, time, call, scores, pair, roll }
}

test('phòng hai ghế: đúng lượt, đúng phiên bản, đúng hàng nhà', () => {
  const { call, pair } = setup(), [a, b] = pair()
  assert.deepEqual([a.seat, b.seat, b.names, b.ranked], [0, 1, ['An', 'Bo'], true])
  assert.equal(call('join', 'Chi', { code: a.code }).status, 409)
  assert.equal(call('state', 'Chi', { code: a.code, token: 'x' }).status, 403)
  const go = (seat, more) => call('move', '', { code: a.code, token: seat.token, from: 3, dir: 1, version: b.version, ...more })
  assert.equal(go(b, { from: 8 }).status, 409)
  assert.equal(go(a, { version: b.version - 1 }).status, 409)
  for (const bad of [{ from: 8 }, { from: 0 }, { dir: 5 }, { from: '3' }, { from: undefined }]) assert.equal(go(a, bad).status, 400)
  const next = go(a)
  assert.deepEqual([next.game.turn, next.moves], [1, [[3, 1]]])
  assert.equal(go(a).status, 409)
  assert.equal(JSON.stringify(next).includes(b.token), false)
  assert.equal(JSON.stringify(next).includes('cookie'), false)
})

test('hết ván thì lưu một lần cho cả hai, ván sau đổi người đi trước', () => {
  const { call, pair, roll, scores } = setup(), seats = pair()
  const end = roll(seats, seats[1]), won = winner(end.game)
  assert.deepEqual(scores(), [['An', won], ['Bo', -won || 0]])
  assert.equal(end.counted, true)
  call('again', '', seats[0])
  const next = call('again', '', seats[1])
  assert.deepEqual([next.game.turn, next.game.turns, next.game.done, next.round !== end.round], [1, 0, false, true])
  roll(seats, next)
  assert.equal(scores().length, 4)
})

test('rời giữa ván thì thua, rời trước khi hai bên đi thì không tính', () => {
  const { call, pair, roll, scores } = setup()
  let seats = pair()
  roll(seats, seats[1], 1)
  call('leave', '', seats[0])
  assert.deepEqual([call('state', '', seats[1]).left, scores().length], [0, 0])
  call('leave', '', seats[1])
  assert.equal(call('state', '', seats[1]).status, 404)
  seats = pair()
  roll(seats, seats[1], 2)
  call('leave', '', seats[0])
  const seen = call('state', '', seats[1])
  assert.deepEqual([seen.left, seen.counted, scores()], [0, true, [['An', -1], ['Bo', 1]]])
  assert.equal(call('again', '', seats[1]).status, 409)
  call('leave', '', seats[1])
  assert.equal(scores().length, 2)
})

test('đối thủ im lặng quá hai phút thì được nhận thắng', () => {
  const { call, pair, roll, scores, time } = setup(), seats = pair()
  const room = roll(seats, seats[1], 2), other = seats[1 - room.game.turn]
  time.now += 119000
  assert.equal(call('claim', '', other).status, 409)
  time.now += 1000
  assert.equal(call('claim', '', seats[room.game.turn]).status, 409)
  assert.equal(call('claim', '', other).left, room.game.turn)
  assert.deepEqual(scores().map(([, res]) => res), room.game.turn ? [1, -1] : [-1, 1])
})

test('tự chơi hai ghế là ván giao hữu', () => {
  const { call, roll, scores } = setup(), a = call('create', 'An'), b = call('join', 'An', { code: a.code })
  assert.equal(b.ranked, false)
  assert.equal(roll([a, b], b).counted, false)
  assert.equal(scores().length, 0)
})

test('tìm trận: ghép hai người khác nhau, bỏ phòng riêng và người đã đóng trang', () => {
  const { call, time } = setup()
  call('create', 'Kín', { open: true })
  const first = call('quick', 'An')
  assert.equal(call('quick', 'An').names.length, 1)
  assert.equal(call('quick', 'Bo').code, first.code)
  time.now += 25000
  assert.equal(call('quick', 'Chi').names.length, 1)
})

test('luật quan non theo người tạo phòng', () => {
  const { call } = setup()
  assert.equal(call('create', 'An').game.protect, true)
  assert.equal(call('create', 'An', { protect: false }).game.protect, false)
})

test('bàn bốn người: chờ đủ ghế, bỏ ván thì máy đi thay, xong ván ghi đủ bốn kết quả', () => {
  const { call, roll, scores, time } = setup(), a = call('create', 'An', { size: 4 })
  assert.equal(call('create', 'Xa', { size: 9 }).size, 2)
  const seats = [a, ...['Bo', 'Chi', 'Du'].map(name => call('join', name, { code: a.code }))]
  assert.deepEqual([seats[1].names.length, seats[3].names.length, seats[3].game.taken.length], [2, 4, 4])
  assert.equal(call('join', 'Em', { code: a.code }).status, 409)
  let room = roll(seats, seats[3], 5)
  assert.equal(room.game.turn, 1)
  call('leave', '', seats[1])
  room = call('state', '', seats[0])
  assert.deepEqual([room.out, room.game.turn, room.left, room.game.turns], [[1], 2, null, 6])
  time.now += 121000
  room = call('claim', '', seats[0])
  assert.deepEqual([room.out, room.game.turn], [[1, 2], 3])
  room = roll(seats, room)
  assert.equal(room.game.done, true)
  const rows = Object.fromEntries(scores())
  assert.deepEqual([rows.Bo, rows.Chi, rows.An, rows.Du], [-1, -1, winner(room.game, 0, [1, 2]), winner(room.game, 3, [1, 2])])
  // Hai người ở lại đồng ý thì phòng trở về chờ thêm người.
  call('again', '', seats[0])
  room = call('again', '', seats[3])
  assert.deepEqual([room.names, room.seat, room.game.turns, room.again], [['An', 'Du'], 1, 0, []])
})

test('bàn ba người: còn một người thì người đó thắng, chủ phòng đổi luật khi chờ', () => {
  const { call, scores, time } = setup(), a = call('create', 'An', { size: 3 }), b = call('join', 'Bo', { code: a.code })
  assert.equal(call('configure', '', { ...b, size: 4 }).status, 409)
  let room = call('configure', '', { code: a.code, token: a.token, size: 4, protect: false })
  assert.deepEqual([room.size, room.protect, room.game.taken.length, room.game.protect], [4, false, 4, false])
  assert.equal(call('configure', '', { code: a.code, token: a.token, size: 1 }).size, 4)
  call('configure', '', { code: a.code, token: a.token, size: 3 })
  const c = call('join', 'Chi', { code: a.code })
  assert.equal(call('configure', '', { code: a.code, token: a.token, size: 4 }).status, 409)
  call('leave', '', a)
  room = call('leave', '', b)
  room = call('state', '', c)
  assert.deepEqual([room.left, room.results], [1, [-1, -1, 1]])
  assert.deepEqual(scores(), [['An', -1], ['Bo', -1], ['Chi', 1]])
  // Ở phòng chờ, ai đóng trang lâu thì nhường ghế.
  const x = call('create', 'An', { size: 3 }), y = call('join', 'Bo', { code: x.code })
  for (let n = 0; n < 5; n++) { time.now += 16000; room = call('state', '', y) }
  assert.deepEqual([room.names, room.seat], [['Bo'], 0])
  assert.equal(call('state', '', x).status, 403)
})

test('chạy được trên Turso, kết quả vào cấp độ và bảng xếp hạng chung', async () => {
  const turso = await startTurso()
  try {
    const db = new Remote(turso.url + '/mandarin')
    for (const name of ['memory', 'caro', 'ship', 'chain', 'chess', 'ludo']) require(`../${name}/${name}`)(db)
    const { pair, roll } = setup(db), seats = pair()
    roll(seats, seats[1])
    for (const path of ['games/sudoku/sudoku','games/wordshow/wordshow','site/daily']) require('../../'+path)(db)
    const hall = require('../../site/hall')(db, () => Date.UTC(2026, 0, 7, 6))
    let board
    hall('points/week', null, data => { board = data.boards.find(b => b.board === 'mandarin') }, 'cookie-An')
    assert.ok(board.rows.length >= 1)
    assert.ok(require('../../site/plays')(db).xp('guest:cookie-An') > 0)
  } finally { turso.stop() }
})
