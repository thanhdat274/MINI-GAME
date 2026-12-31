const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const { createGame, current, play, result } = require('../../../frontend/src/games/xiangqi/rules.mjs')
const { chooseMove } = require('../../../frontend/src/games/xiangqi/ai.mjs')

// Pháo đầu, mã phải, mã trái, tốt biên. Bốn nước đều hợp lệ.
const OPENING = [[70, 67], [7, 24], [88, 69], [1, 20]]

function table(t) {
  t.mock.timers.enable({ apis: ['Date'], now: 1e12 })
  const api = require('./xiangqi')(new DatabaseSync(':memory:'))
  const call = (action, body, guest) => {
    let out
    api(action, body, null, (data, status = 200) => { out = Array.isArray(data) ? data : { ...data, status } }, guest)
    return out
  }
  const seat = {}
  // Ghế Đỏ và Đen, vì màu quân được bốc ngẫu nhiên.
  const sit = (a, b) => {
    const [x, y] = [a, b].map(({ code, token }) => call('state', { code, token }))
    assert.equal(x.color, -y.color)
    return Object.assign(seat, x.color === 1 ? { r: x, b: y } : { r: y, b: x })
  }
  const open = (minutes = 10, guests = ['a', 'b']) => {
    const first = call('create', { name: 'An', type: 'guest', minutes }, guests[0])
    const second = call('join', { name: 'Bình', type: 'guest', code: first.code }, guests[1])
    assert.equal(second.status, 200)
    return sit(first, second)
  }
  const act = (who, action, extra) => call(action, { code: seat[who].code, token: seat[who].token, round: seat[who].round, ...extra })
  const move = (who, [from, to]) => act(who, 'move', { ply: act(who, 'state').moves.length, from, to })
  const line = list => list.map((m, i) => move(i % 2 ? 'b' : 'r', m)).at(-1)
  return { call, open, sit, seat, act, move, line, rank: guest => call('ranking', {}, guest), wait: ms => t.mock.timers.tick(ms) }
}

test('hai ghế, đúng lượt, không nhận nước cũ hay sai luật', t => {
  const { call, open, seat, act, move } = table(t)
  assert.equal(call('create', { name: 'An', minutes: 7 }, 'a').status, 400)
  const alone = call('create', { name: 'An', minutes: 5 }, 'a')
  assert.equal(call('move', { ...alone, ply: 0, from: 70, to: 67 }, 'a').status, 409)
  open()
  assert.equal(call('join', { name: 'Chi', code: seat.r.code }, 'c').status, 409)
  assert.equal(call('state', { code: seat.r.code, token: 'x' }).status, 403)
  assert.equal(call('join', { name: 'Chi', code: '000000' }, 'c').status, 404)
  assert.equal(move('b', OPENING[1]).status, 409)
  assert.equal(move('r', [70, 60]).status, 409)
  assert.equal(move('r', ['x', null]).status, 409)
  assert.deepEqual(move('r', OPENING[0]).moves, [[70, 67]])
  assert.equal(act('r', 'move', { ply: 0, from: 70, to: 67 }).status, 409)
  assert.equal(act('b', 'move', { ply: 1, round: 'cũ', from: 7, to: 24 }).status, 409)
})

test('chơi hết một ván: ghi điểm một lần, đấu lại thì đổi bên', t => {
  const { open, seat, act, move, rank, sit } = table(t)
  open()
  // Đỏ dùng máy, Đen đi bừa cho tới khi thua.
  let game = createGame(), n = 0, last
  while (!result(game)) {
    const red = current(game).turn === 1
    const m = chooseMove(game, { level: red ? 'medium' : 'easy', random: () => (n = (n * 7 + 3) % 101) / 101 })
    last = move(red ? 'r' : 'b', [m.from, m.to])
    game = play(game, m)
    assert.equal(last.status, 200)
  }
  assert.deepEqual(last.over, result(game))
  act('r', 'state')
  assert.equal(act('r', 'resign').status, 409)
  const rows = rank('a')
  assert.equal(rows.length, 2)
  assert.equal(rows.reduce((sum, r) => sum + r.games, 0), 2)
  assert.equal(rows.reduce((sum, r) => sum + r.rating, 0), 2400)
  const old = { ...seat }
  act('r', 'again')
  const next = act('b', 'again')
  assert.equal(next.color, 1)
  assert.equal(next.over, null)
  sit(old.r, old.b)
  assert.equal(move('r', OPENING[0]).status, 200)
})

test('đồng hồ trừ giờ, cộng giây, xử thua khi hết giờ', t => {
  const { open, act, move, rank, wait } = table(t)
  open(5)
  wait(10000)
  assert.deepEqual(move('r', OPENING[0]).clock, [293000, 300000])
  move('b', OPENING[1])
  wait(292999)
  assert.equal(act('b', 'state').over, null)
  wait(1)
  assert.deepEqual(act('b', 'state').over, { winner: -1, reason: 'time' })
  assert.equal(move('r', OPENING[2]).status, 409)
  assert.equal(rank('a').length, 2)
})

test('xin đi lại: khóa ở ván tính Elo, cho phép ở ván giao hữu', t => {
  const { open, act, move, line } = table(t)
  // Ván tính Elo (hai người khác nhau) không cho xin đi lại.
  open(10, ['a', 'b'])
  line(OPENING.slice(0, 1))
  assert.equal(act('r', 'back').status, 409)
  // Ván giao hữu (cùng hồ sơ) vẫn cho xin đi lại nếu đối thủ đồng ý.
  open(10, ['a', 'a'])
  assert.equal(act('r', 'back').status, 409)
  line(OPENING.slice(0, 1))
  assert.equal(act('b', 'back').status, 409)
  assert.equal(act('r', 'back').back, 1)
  assert.equal(act('r', 'back').moves.length, 1)
  assert.deepEqual(act('b', 'back').moves, []) // Lùi một nước, lại tới lượt Đỏ.
  line(OPENING.slice(0, 2))
  act('r', 'back')
  assert.deepEqual(act('b', 'back').moves, []) // Đen đã đáp nên lùi hai nước.
  line(OPENING.slice(0, 2))
  act('b', 'back')
  assert.equal(move('r', OPENING[2]).back, 0)
  assert.equal(act('r', 'state').moves.length, 3)
})

test('xin hòa: đồng ý, hoặc đi tiếp để từ chối', t => {
  const { open, act, move, line, rank } = table(t)
  open()
  assert.equal(act('r', 'draw').status, 409)
  line(OPENING.slice(0, 2))
  assert.equal(act('r', 'draw').offer, 1)
  assert.equal(move('r', OPENING[2]).offer, 1)
  assert.equal(move('b', OPENING[3]).offer, 0)
  act('b', 'draw')
  assert.deepEqual(act('r', 'draw').over, { winner: 0, reason: 'agreed' })
  assert.deepEqual(rank('a').map(r => [r.draws, r.rating]), [[1, 1200], [1, 1200]])
})

test('rời phòng: hủy ván chưa bắt đầu, thua khi đã chơi', t => {
  const { call, open, seat, act, line, rank } = table(t)
  open()
  act('r', 'leave')
  assert.deepEqual(act('b', 'state').over, { winner: 0, reason: 'cancel' })
  assert.deepEqual(rank('a'), [])
  assert.equal(act('b', 'again').status, 409)
  act('b', 'leave')
  assert.equal(act('b', 'state').status, 404)
  open()
  line(OPENING.slice(0, 2))
  act('b', 'leave')
  const end = act('r', 'state')
  assert.deepEqual([end.over, end.left], [{ winner: 1, reason: 'left' }, true])
  assert.equal(call('state', { code: seat.r.code, token: null }).status, 403)
})

test('cùng một hồ sơ ở hai ghế thì không tính điểm', t => {
  const { open, act, line, rank } = table(t)
  assert.equal(open(10, ['a', 'a']).r.ranked, false)
  line(OPENING)
  act('r', 'resign')
  assert.deepEqual(rank('a'), [])
})

test('chơi nhanh ghép người đang chờ, bỏ qua người đã đi và phòng riêng', t => {
  const { call, wait } = table(t)
  const quick = (name, guest, minutes = 10) => call('quick', { name, type: 'guest', minutes }, guest)
  call('create', { name: 'Riêng', minutes: 10 }, 'p')
  const first = quick('An', 'a')
  assert.deepEqual([first.open, first.names.filter(Boolean)], [true, ['An']])
  wait(9000)
  call('state', first)
  wait(9000)
  const second = quick('Bình', 'b', 5)
  assert.deepEqual([second.code, second.minutes, second.open], [first.code, 10, false])
  wait(11000)
  assert.equal(quick('Dũng', 'd').names.filter(Boolean).length, 1)
})

test('cờ úp online: không lộ mặt quân úp, không tính Elo, không ghép với cờ tướng', t => {
  const { call, sit, act, move } = table(t)
  const waiting = call('quick', { name: 'An', minutes: 10, dark: true }, 'a')
  assert.notEqual(call('quick', { name: 'Chi', minutes: 10 }, 'c').code, waiting.code)
  const second = call('quick', { name: 'Bình', minutes: 10, dark: true }, 'b')
  assert.equal(second.code, waiting.code)
  sit(waiting, second)
  const secret = view => view.deal.filter(piece => Math.abs(piece) === 8).length
  assert.equal(secret(act('r', 'state')), 30)
  assert.equal(secret(move('r', [64, 1])), 28) // Pháo úp ăn mã úp: bên ăn biết cả hai quân.
  assert.equal(secret(act('b', 'state')), 29) // Bên mất quân không biết mình mất quân gì.
  assert.equal(act('r', 'back').status, 409)
  assert.equal(move('b', [0, 1]).status, 200)
  const end = act('r', 'resign')
  assert.equal(end.over.reason, 'resign')
  assert.equal(end.ranked, false)
  assert.equal(secret(end), 0)
})
