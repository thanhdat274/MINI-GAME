const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const { bowl, newMatch, totalOf } = require('../../../frontend/src/games/bowling/rules.mjs')

function setup() {
  const db = new DatabaseSync(':memory:'), time = { now: Date.UTC(2026, 0, 7, 5) }
  const api = require('./bowling')(db, () => time.now)
  const call = (action, name, body = {}) => {
    let out
    api(action, { ...name && { type: 'guest', name }, ...body }, null, (data, status = 200) => { out = { ...data, status } }, 'cookie-' + name)
    return out
  }
  const scores = () => db.prepare('SELECT name,outcome FROM bowling_scores ORDER BY rowid').all().map(r => [r.name, r.outcome])
  const names = ['An', 'Bo', 'Chi', 'Dung']
  const table = (size, frames = 3) => {
    const seats = [call('create', 'An', { size, frames })]
    for (let i = 1; i < size; i++) seats.push(call('join', names[i], { code: seats[0].code }))
    return seats
  }
  const seatOf = ({ code, token }) => ({ code, token })
  const roll = (seat, n, shot) => call('throw', '', { ...seatOf(seat), n, shot })
  const poll = seat => call('state', '', seatOf(seat))
  const play = (seats, until, shots) => {
    let view = poll(seats[0])
    while (view.phase === 'play' && view.game.n < until) view = roll(seats[view.game.turn], view.game.n, shots[view.game.turn])
    return view
  }
  return { db, time, call, scores, table, seatOf, roll, poll, play }
}
const good = { x: 0, a: 0, p: 0.8, s: 0 }, gutter = { x: 0.42, a: 0.06, p: 0.8, s: 0 }

test('đúng lượt, máy chủ tự tính điểm, không lộ mã ghế', () => {
  const { call, table, roll, poll } = setup(), seats = table(2)
  assert.deepEqual([poll(seats[0]).phase, seats[1].phase], ['play', 'play'])
  assert.equal(call('join', 'Chi', { code: seats[0].code }).status, 409)
  assert.equal(call('state', '', { code: seats[0].code, token: 'sai' }).status, 403)
  assert.equal(roll(seats[1], 0, good).status, 409)
  assert.equal(roll(seats[0], 1, good).status, 409)
  for (const bad of [undefined, {}, { ...good, p: 'a' }, 5]) assert.equal(roll(seats[0], 0, bad).status, 400)
  const next = roll(seats[0], 0, { ...good, score: 300 })
  assert.deepEqual(next.game, JSON.parse(JSON.stringify(bowl(newMatch({ players: 2, frames: 3 }), good).match)))
  assert.deepEqual(next.log, [{ n: 0, by: 0, out: [], shot: good }])
  assert.equal(roll(seats[0], 0, good).status, 409)
  assert.ok(!JSON.stringify(next).includes(seats[1].token) && !JSON.stringify(next).includes('cookie-'))
})

test('hết ván thì ghi kết quả một lần, chơi lại đổi người ném trước', () => {
  const { call, table, play, seatOf, scores } = setup(), seats = table(2)
  const view = play(seats, 99, [good, gutter])
  assert.deepEqual([view.phase, view.game.winners, view.counted], ['end', [0], true])
  assert.deepEqual(scores(), [['An', 1], ['Bo', -1]])
  call('again', '', seatOf(seats[0]))
  const next = call('again', '', seatOf(seats[1]))
  assert.deepEqual([next.game.n, next.game.turn, next.phase], [0, 1, 'play'])
  call('leave', '', seatOf(seats[0]))
  assert.equal(scores().length, 2)
})

test('bằng điểm ở vị trí đầu là hòa, người thấp hơn thua', () => {
  const { table, play, scores } = setup()
  play(table(3), 99, [good, gutter, good])
  assert.deepEqual(scores(), [['An', 0], ['Bo', -1], ['Chi', 0]])
})

test('rời giữa ván thì thua, những người khác chơi tiếp', () => {
  const { call, table, play, poll, roll, seatOf, scores } = setup(), seats = table(3)
  const before = play(seats, 2, [gutter, gutter, gutter])
  assert.equal(before.game.turn, 1)
  call('leave', '', seatOf(seats[1]))
  let view = poll(seats[0])
  assert.deepEqual([view.phase, view.game.turn, view.game.out, view.present], ['play', 2, [false, true, false], 2])
  view = roll(seats[2], view.game.n, good)
  assert.deepEqual(view.log.at(-1).out, [1])
  call('leave', '', seatOf(seats[0]))
  view = poll(seats[2])
  assert.deepEqual([view.phase, view.game.winners], ['end', [2]])
  assert.deepEqual(scores(), [['Bo', -1], ['An', -1], ['Chi', 1]])
})

test('hết giờ mất lần ném, bỏ lỡ 3 lần liền thì mất ghế', () => {
  const { time, table, poll, roll, scores } = setup(), seats = table(2)
  time.now += 44000
  assert.equal(poll(seats[1]).game.n, 0)
  let view
  while ((view = poll(seats[1])).phase === 'play') {
    if (view.game.turn) roll(seats[1], view.game.n, good)
    else time.now += 46000
  }
  assert.deepEqual([view.game.out, view.game.winners], [[true, false], [1]])
  assert.equal(poll(seats[0]).status, 403)
  assert.deepEqual(scores(), [['An', -1], ['Bo', 1]])
})

test('chủ phòng bắt đầu sớm thì bỏ ghế trống', () => {
  const { call, seatOf, poll } = setup()
  const a = call('create', 'An', { size: 4, frames: 5 })
  assert.equal(call('start', '', seatOf(a)).status, 409)
  const b = call('join', 'Bo', { code: a.code }), c = call('join', 'Chi', { code: a.code })
  assert.equal(call('start', '', seatOf(b)).status, 409)
  call('leave', '', seatOf(b))
  const view = call('start', '', seatOf(a))
  assert.deepEqual([view.phase, view.names, view.game.players, view.game.frames], ['play', ['An', 'Chi'], 2, 5])
  assert.equal(poll(c).seat, 1)
})

test('một người ngồi hai ghế thì không tính xếp hạng', () => {
  const { call, play, scores } = setup()
  const a = call('create', 'An', { size: 2, frames: 3 }), b = call('join', 'An', { code: a.code })
  assert.equal(play([a, b], 99, [good, gutter]).counted, false)
  assert.deepEqual(scores(), [])
})

test('tìm trận ghép đúng số người, phòng riêng không bị ghép', () => {
  const { call, time } = setup()
  call('create', 'An', { size: 2, frames: 5 })
  const b = call('quick', 'Bo', { size: 2, frames: 5 }), c = call('quick', 'Chi', { size: 3, frames: 5 })
  assert.deepEqual([b.phase, c.phase], ['lobby', 'lobby'])
  assert.notEqual(b.code, c.code)
  assert.equal(call('quick', 'Dung', { size: 2, frames: 10 }).code, b.code)
  time.now += 21000
  assert.notEqual(call('quick', 'Em', { size: 3, frames: 5 }).code, c.code)
})

test('kỷ lục một mình do máy chủ chấm lại', () => {
  const { call, db, time } = setup()
  assert.equal(call('solo', 'An', { frames: 7 }).status, 400)
  let match = newMatch({ frames: 3 }), shots = []
  while (!match.done) { const res = bowl(match, good); match = res.match; shots.push([good.x, good.a, good.p, good.s]) }
  const { id } = call('solo', 'An', { frames: 3 })
  assert.equal(call('score', 'An', { id, shots }).status, 400)
  time.now += 60000
  assert.equal(call('score', 'An', { id, shots: shots.slice(1) }).status, 400)
  assert.equal(call('score', 'An', { id, shots: [...shots, shots[0]] }).status, 400)
  assert.equal(call('score', 'Bo', { id, shots }).status, 409)
  const done = call('score', 'An', { id, shots }), points = totalOf(match.sheet[0])
  assert.deepEqual([done.score, done.best, done.position], [points, points, 1])
  assert.equal(call('score', 'An', { id, shots }).status, 409)
  assert.equal(db.prepare('SELECT count(*) AS n FROM bowling_records').get().n, 1)
})
