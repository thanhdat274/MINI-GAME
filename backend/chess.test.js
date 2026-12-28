const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const { squareIndex } = require('../frontend/src/games/chess/rules.mjs')

function table(t) {
  t.mock.timers.enable({ apis: ['Date'], now: 1e12 })
  const api = require('./chess')(new DatabaseSync(':memory:'))
  const call = (action, body, guest) => {
    let out
    api(action, body, null, (data, status = 200) => { out = Array.isArray(data) ? data : { ...data, status } }, guest)
    return out
  }
  const seat = {}
  const open = (minutes = 10, guests = ['a', 'b']) => {
    const first = call('create', { name: 'An', type: 'guest', minutes }, guests[0])
    const second = call('join', { name: 'Bình', type: 'guest', code: first.code }, guests[1])
    assert.equal(second.status, 200)
    return sit(first, second)
  }
  // Ghế Trắng và Đen, vì màu quân được bốc ngẫu nhiên.
  const sit = (a, b) => {
    const [x, y] = [a, b].map(({ code, token }) => call('state', { code, token }))
    assert.equal(x.color, -y.color)
    Object.assign(seat, x.color === 1 ? { w: x, b: y } : { w: y, b: x })
    return seat
  }
  const act = (who, action, extra) => call(action, { code: seat[who].code, token: seat[who].token, round: seat[who].round, ...extra })
  const move = (who, text, promo) => {
    const ply = act(who, 'state').moves.length
    return act(who, 'move', { ply, from: squareIndex(text.slice(0, 2)), to: squareIndex(text.slice(2)), promo })
  }
  const line = text => text.split(' ').map((m, i) => move(i % 2 ? 'b' : 'w', m)).at(-1)
  const rank = guest => call('ranking', {}, guest)
  return { call, open, sit, seat, act, move, line, rank, wait: ms => t.mock.timers.tick(ms) }
}

test('hai ghế, đúng lượt, không nhận nước cũ hay sai luật', t => {
  const { call, open, seat, act, move } = table(t)
  assert.equal(call('create', { name: 'An', minutes: 7 }, 'a').status, 400)
  const alone = call('create', { name: 'An', minutes: 5 }, 'a')
  assert.equal(call('move', { ...alone, ply: 0, from: 52, to: 36 }, 'a').status, 409)
  open()
  assert.equal(call('join', { name: 'Chi', code: seat.w.code }, 'c').status, 409)
  assert.equal(call('state', { code: seat.w.code, token: 'x' }).status, 403)
  assert.equal(call('state', { code: seat.w.code }).status, 403)
  assert.equal(call('join', { name: 'Chi', code: '000000' }, 'c').status, 404)
  assert.equal(move('b', 'e7e5').status, 409)
  assert.equal(move('w', 'e2e5').status, 409)
  assert.deepEqual(move('w', 'e2e4').moves, [[52, 36, 0]])
  assert.equal(act('w', 'move', { ply: 0, from: 52, to: 36 }).status, 409)
  assert.equal(act('b', 'move', { ply: 1, round: 'cũ', from: 12, to: 28 }).status, 409)
})

test('chiếu hết ghi điểm một lần, đấu lại thì đổi màu', t => {
  const { open, seat, act, line, rank, sit } = table(t)
  open()
  const white = act('w', 'state').names[0] === 'An' ? 'a' : 'b'
  assert.deepEqual(line('f2f3 e7e5 g2g4 d8h4').over, { winner: -1, reason: 'mate' })
  act('w', 'state'); act('b', 'state')
  assert.equal(act('w', 'resign').status, 409)
  assert.deepEqual(rank(white).map(r => [r.wins, r.losses, r.points, r.mine]), [[1, 0, 3, 0], [0, 1, 0, 1]])
  const old = { ...seat }
  act('w', 'again')
  const next = act('b', 'again')
  assert.equal(next.color, 1)
  assert.equal(next.over, null)
  assert.notEqual(next.round, old.b.round)
  sit(old.w, old.b)
  line('f2f3 e7e5 g2g4 d8h4')
  assert.deepEqual(rank('a').map(r => [r.games, r.points]), [[2, 3], [2, 3]])
})

test('đồng hồ trừ giờ, cộng giây, xử thua khi hết giờ', t => {
  const { open, act, move, line, rank, wait } = table(t)
  open(5)
  wait(10000)
  assert.deepEqual(move('w', 'e2e4').clock, [293000, 300000])
  move('b', 'e7e5')
  wait(292999)
  assert.equal(act('b', 'state').over, null)
  wait(1)
  assert.deepEqual(act('b', 'state').over, { winner: -1, reason: 'time' })
  const late = move('w', 'g1f3')
  assert.equal(late.status, 409)
  assert.equal(rank('a').length, 2)
})

test('nước gửi khi đã hết giờ không được tính', t => {
  const { open, act, line, wait } = table(t)
  open(5)
  line('e2e4 e7e5')
  wait(400000)
  const late = act('w', 'move', { ply: 2, from: 62, to: 45 })
  assert.equal(late.moves.length, 2)
  assert.equal(late.over.reason, 'time')
})

test('xin hòa: đồng ý, hoặc đi tiếp để từ chối', t => {
  const { open, act, move, line, rank } = table(t)
  open()
  assert.equal(act('w', 'draw').status, 409)
  line('e2e4 e7e5')
  assert.equal(act('w', 'draw').offer, 1)
  assert.equal(act('w', 'draw').over, null)
  assert.equal(move('w', 'g1f3').offer, 1)
  assert.equal(move('b', 'b8c6').offer, 0)
  act('b', 'draw')
  assert.deepEqual(act('w', 'draw').over, { winner: 0, reason: 'agreed' })
  assert.deepEqual(rank('a').map(r => [r.draws, r.points]), [[1, 1], [1, 1]])
})

test('rời phòng: hủy ván chưa bắt đầu, thua khi đã chơi, người ở lại vẫn xem được', t => {
  const { call, open, seat, act, line, rank } = table(t)
  open()
  act('w', 'leave')
  assert.deepEqual(act('b', 'state').over, { winner: 0, reason: 'cancel' })
  assert.deepEqual(rank('a'), [])
  assert.equal(act('w', 'state').status, 403)
  assert.equal(act('b', 'again').status, 409)
  act('b', 'leave')
  assert.equal(act('b', 'state').status, 404)
  open()
  line('e2e4 e7e5')
  act('b', 'leave')
  const end = act('w', 'state')
  assert.deepEqual([end.over, end.left], [{ winner: 1, reason: 'left' }, true])
  assert.equal(call('state', { code: seat.w.code, token: null }).status, 403)
  assert.equal(rank('a').length, 2)
})

test('cùng một hồ sơ ở hai ghế thì không tính điểm', t => {
  const { open, line, rank } = table(t)
  assert.equal(open(10, ['a', 'a']).w.ranked, false)
  line('f2f3 e7e5 g2g4 d8h4')
  assert.deepEqual(rank('a'), [])
})
