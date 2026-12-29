const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')

function setup() {
  const db = new DatabaseSync(':memory:'), time = { now: Date.UTC(2026, 0, 7, 5) }
  const api = require('./archery')(db, () => time.now)
  const call = (action, name, body = {}) => {
    let out
    api(action, { ...name && { type: 'guest', name }, ...body }, null, (data, status = 200) => { out = { ...data, status } }, 'cookie-' + name)
    return out
  }
  const scores = () => db.prepare('SELECT name,outcome FROM archery_scores ORDER BY rowid').all().map(r => [r.name, r.outcome])
  const pair = (opts = { range: 'r18' }) => { const a = call('create', 'An', opts); return [a, call('join', 'Bo', { code: a.code })] }
  const seatOf = ({ code, token }) => ({ code, token })
  const shoot = (seat, n, shot) => call('shoot', '', { ...seatOf(seat), n, shot })
  return { db, time, call, scores, pair, seatOf, shoot }
}
const bull = { x: 0, y: 0, power: 1, t: 0 }, miss = { x: 3, y: 0, power: 1, t: 0 }

test('đúng lượt, đúng số mũi, máy chủ tự chấm điểm', () => {
  const { call, pair, shoot } = setup(), seats = pair()
  assert.equal(seats[1].phase, 'play')
  assert.equal(call('join', 'Chi', { code: seats[0].code }).status, 409)
  assert.equal(call('state', '', { code: seats[0].code, token: 'sai' }).status, 403)
  assert.equal(shoot(seats[1], 0, bull).status, 409)
  assert.equal(shoot(seats[0], 1, bull).status, 409)
  for (const bad of [undefined, {}, { ...bull, power: 0.1 }, { ...bull, x: 'a' }]) assert.equal(shoot(seats[0], 0, bad).status, 400)
  const next = shoot(seats[0], 0, { ...bull, score: 99, x: 0.25 })
  assert.equal(next.game.ends[0].hits[0][0].score, 8)
  assert.deepEqual(next.log, [{ n: 0, by: 0, shot: { ...bull, x: 0.25 } }])
  assert.equal(shoot(seats[0], 0, bull).status, 409)
  assert.ok(!JSON.stringify(next).includes(seats[1].token) && !JSON.stringify(next).includes('cookie-'))
})

test('hết trận thì ghi kết quả một lần, chơi lại đổi người bắn trước', () => {
  const { call, pair, shoot, seatOf, scores } = setup(), seats = pair()
  let view = seats[1]
  while (!view.game.done) view = shoot(seats[view.game.turn], view.game.n, view.game.turn ? miss : bull)
  assert.deepEqual([view.game.points, view.game.winner, view.counted, view.phase], [[6, 0], 0, true, 'end'])
  assert.deepEqual(scores(), [['An', 1], ['Bo', -1]])
  call('again', '', seatOf(seats[0]))
  view = call('again', '', seatOf(seats[1]))
  assert.deepEqual([view.game.n, view.game.turn, view.phase], [0, 1, 'play'])
  call('leave', '', seatOf(seats[0]))
  assert.equal(scores().length, 2)
})

test('hết giờ mất mũi, bỏ lỡ 3 mũi liền thì thua', () => {
  const { time, call, pair, shoot, seatOf, scores } = setup(), seats = pair()
  const poll = () => call('state', '', seatOf(seats[1]))
  time.now += 34000
  assert.equal(poll().game.n, 0)
  let view
  for (let i = 0; i < 3; i++) {
    time.now += 36000
    view = poll()
    assert.equal(view.game.ends[0].hits[0].length, i + 1)
    if (i < 2) view = shoot(seats[1], view.game.n, bull)
  }
  assert.deepEqual([view.left, view.phase], [0, 'end'])
  assert.deepEqual(scores(), [['An', -1], ['Bo', 1]])
  assert.equal(shoot(seats[1], view.game.n, bull).status, 409)
})

test('rời giữa trận thì thua, tự đấu với mình thì không tính', () => {
  const one = setup(), seats = one.pair()
  one.shoot(seats[0], 0, bull); one.shoot(seats[1], 1, bull)
  one.call('leave', '', one.seatOf(seats[1]))
  assert.deepEqual(one.scores(), [['An', 1], ['Bo', -1]])
  const two = setup(), a = two.call('create', 'An', { range: 'r18' }), b = two.call('join', 'An', { code: a.code })
  two.shoot(a, 0, bull); two.shoot(b, 1, bull); two.call('leave', '', two.seatOf(a))
  assert.equal(two.scores().length, 0)
})

test('tìm trận ghép với người đang chờ, thiết lập lạ thì dùng mặc định', () => {
  const { call } = setup(), a = call('quick', 'An', { range: 'xa', rule: 1 }), b = call('quick', 'Bo', { range: 'r50' })
  assert.equal(a.code, b.code)
  assert.deepEqual([b.game.range, b.game.rule], ['r70', 'set'])
})

const four = (opts = {}) => {
  const t = setup(), a = t.call('create', 'An', { range: 'r18', team: true, ...opts })
  return { ...t, seats: [a, ...['Bo', 'Chi', 'Du'].map(name => t.call('join', name, { code: a.code }))] }
}
test('đấu đội: đổi chỗ, chủ phòng bắt đầu, mỗi người bắn đúng lượt, cả đội cùng thắng', () => {
  const { call, seats, seatOf, shoot, scores } = four()
  assert.deepEqual(seats.map(s => [s.seat, s.side, s.phase]), [[0, 0, 'lobby'], [1, 1, 'lobby'], [2, 0, 'lobby'], [3, 1, 'lobby']])
  assert.equal(call('join', 'Em', { code: seats[0].code }).status, 409)
  assert.equal(call('swap', '', { ...seatOf(seats[1]), to: 2 }).status, 409)
  assert.equal(call('start', '', seatOf(seats[1])).status, 409)
  assert.equal(shoot(seats[0], 0, bull).status, 409)
  let view = call('start', '', seatOf(seats[0]))
  assert.deepEqual([view.phase, view.host, view.ranked, view.size], ['play', true, true, 2])
  assert.equal(shoot(seats[2], 0, bull).status, 409)
  const order = []
  while (!view.game.done) {
    const seat = view.game.turn + 2 * (view.game.ends.at(-1).hits[view.game.turn].length % 2)
    order.push(seat)
    view = shoot(seats[seat], view.game.n, seat % 2 ? miss : bull)
  }
  assert.deepEqual(order.slice(0, 8), [0, 1, 2, 3, 0, 1, 2, 3])
  assert.deepEqual([view.game.points, view.counted], [[6, 0], true])
  assert.deepEqual(scores(), [['An', 1], ['Bo', -1], ['Chi', 1], ['Du', -1]])
})

test('đấu đội: máy lấp chỗ trống và tự bắn, một bên toàn máy thì không tính', () => {
  const { time, call, seatOf, shoot, scores } = setup(), a = call('create', 'An', { range: 'r18', team: true })
  let view = call('swap', '', { ...seatOf(a), to: 3 })
  assert.deepEqual([view.seat, view.side, view.host, view.names], [3, 1, true, [null, null, null, 'An']])
  view = call('start', '', seatOf(a))
  assert.deepEqual([view.bots, view.ranked], [[true, true, true, false], false])
  assert.equal(call('state', '', { code: a.code, token: null }).status, 403)
  assert.equal(call('state', '', { code: a.code }).status, 403)
  while (!view.game.done) {
    time.now += 4000
    const before = view.game.n, mine = view.game.turn === 1 && view.game.ends.at(-1).hits[1].length % 2 === 1
    view = mine ? shoot(a, before, bull) : call('state', '', seatOf(a))
    assert.equal(view.game.n, before + 1)
  }
  assert.deepEqual([view.counted, scores().length], [false, 0])
  assert.equal(call('again', '', seatOf(a)).phase, 'play')
  call('leave', '', seatOf(a))
  assert.equal(call('state', '', seatOf(a)).status, 404)
})

test('đấu đội: người rời tính thua và có máy thay, cả bên rời thì bên kia thắng', () => {
  const { call, seats, seatOf, shoot, scores } = four()
  call('start', '', seatOf(seats[0]))
  shoot(seats[0], 0, bull); shoot(seats[1], 1, bull)
  call('leave', '', seatOf(seats[3]))
  let view = call('state', '', seatOf(seats[0]))
  assert.deepEqual([view.phase, view.bots, scores()], ['play', [false, false, false, true], [['Du', -1]]])
  assert.equal(call('state', '', seatOf(seats[3])).status, 403)
  call('leave', '', seatOf(seats[1]))
  view = call('state', '', seatOf(seats[0]))
  assert.deepEqual([view.phase, view.left], ['end', 1])
  assert.deepEqual(scores(), [['Du', -1], ['An', 1], ['Bo', -1], ['Chi', 1]])
})

test('đấu đội: tìm trận chỉ ghép cùng thể thức, đủ bốn người thì tự bắt đầu', () => {
  const { call, seatOf } = setup(), solo = call('quick', 'Em', {}), a = call('quick', 'An', { team: true })
  assert.notEqual(solo.code, a.code)
  call('quick', 'Bo', { team: true })
  const gone = call('quick', 'Chi', { team: true })
  call('leave', '', seatOf(gone))
  call('quick', 'Du', { team: true })
  const last = call('quick', 'Chi', { team: true })
  assert.deepEqual([last.code, last.phase, last.names], [a.code, 'play', ['An', 'Bo', 'Du', 'Chi']])
})

test('đấu đội: bỏ lỡ 3 mũi liền thì mất ghế, máy bắn thay', () => {
  const { time, call, seats, seatOf } = four()
  let view = call('start', '', seatOf(seats[0]))
  for (let i = 0; i < 40 && !view.error; i++) { time.now += 36000; view = call('state', '', seatOf(seats[0])) }
  assert.equal(view.status, 403)
  assert.equal(call('state', '', seatOf(seats[2])).bots[0], true)
})

test('kỷ lục một mình: máy chủ chấm lại từng mũi, giữ lượt tốt nhất, mỗi lượt chỉ nộp một lần', () => {
  const { db, time, call } = setup(), { newMatch, windOf, rangeOf } = require('../../../frontend/src/games/archery/rules.mjs')
  const play = (name, x, range = 'r70', wait = 60000) => {
    const { id, seed } = call('solo', name, { range })
    time.now += wait
    const shots = Array.from({ length: 15 }, (_, n) => ({ x: x - windOf({ ...newMatch({ range, seed, rule: 'solo' }), n }) * rangeOf(range).drift, y: 0, power: 1, t: 0 }))
    return { id, shots, reply: call('score', name, { id, shots, score: 150 }) }
  }
  const one = play('An', 0.25)
  assert.deepEqual([one.reply.score, one.reply.best, one.reply.position], [120, 120, 1])
  assert.equal(call('score', 'An', { id: one.id, shots: one.shots }).status, 409)
  assert.deepEqual([play('Bo', 0.15).reply.position, play('An', 0.35).reply.best], [1, 120])
  assert.equal(play('An', 0.15).reply.position, 1)
  const { reply } = play('An', 0)
  assert.deepEqual([reply.best, reply.position], [150, 1])
  assert.equal(play('Chi', 0, 'r18', 5000).reply.status, 400)
  assert.equal(call('solo', 'Chi', { range: 'xa' }).status, 400)
  const { id } = call('solo', 'Chi', { range: 'r18' })
  time.now += 60000
  assert.equal(call('score', 'Bo', { id, shots: one.shots }).status, 409)
  for (const shots of [undefined, [], one.shots.slice(1), [...one.shots.slice(1), null], [...one.shots, one.shots[0]]]) assert.equal(call('score', 'Chi', { id, shots }).status, 400)
  assert.deepEqual(db.prepare('SELECT name,range,score,inners FROM archery_records ORDER BY score DESC').all().map(r => Object.values(r)), [['An', 'r70', 150, 15], ['Bo', 'r70', 135, 0]])
})

test('mẫu cung tên đã mua hiện cho cả phòng', () => {
  const { db, call } = setup(), shop = require('../../site/shop')(db)
  const visit = (action, item, slot) => shop.visit('guest:cookie-An', { current: {} }, 30, action, item, slot)[0]
  assert.deepEqual(call('gear', 'An'), { status: 200 })
  visit('buy', 'leaf')
  visit('buy', 'bow-ice')
  const data = visit('buy', 'arrow-fire')
  assert.deepEqual([data.balance, data.wearing.id, data.gear], [8, 'leaf', { bow: 'bow-ice', arrow: 'arrow-fire' }])
  assert.ok(visit('buy', 'bow-gold').error)
  assert.ok(visit('equip', 'bow-lava').error)
  const a = call('create', 'An', {}), b = call('join', 'Bo', { code: a.code })
  assert.deepEqual(b.skins, [{ bow: 'bow-ice', arrow: 'arrow-fire' }, {}])
  assert.deepEqual(visit('equip', '', 'bow').gear, { arrow: 'arrow-fire' })
  assert.equal(visit('equip', '', 'arrow').wearing.id, 'leaf')
  assert.deepEqual(call('gear', 'An'), { status: 200 })
})
