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
