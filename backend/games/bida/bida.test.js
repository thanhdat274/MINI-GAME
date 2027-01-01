const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const { chooseBotShot } = require('../../../frontend/src/games/bida/rules.mjs')

function setup() {
  const db = new DatabaseSync(':memory:')
  let now = Date.UTC(2026, 11, 30)
  const api = require('./bida')(db, () => now)
  const call = (who, action, body = {}) => {
    let out
    api(action, { name: who, ...body }, null, (data, status = 200) => { out = { ...data, status } }, 'k-' + who)
    return out
  }
  const rows = () => db.prepare('SELECT player,name,res,online FROM game_results ORDER BY player').all().map(r => Object.values(r).join(' '))
  return { call, rows, wait: ms => { now += ms } }
}
function pair(s) {
  const a = s.call('An', 'quick'), b = s.call('Bình', 'quick')
  return [{ code: a.code, token: a.token }, { code: b.code, token: b.token }]
}
const SHOT = { angle: 0, power: 20 }

test('tìm trận ghép hai người vào một phòng và có tên', () => {
  const s = setup(), a = s.call('An', 'quick')
  assert.notEqual(s.call('An', 'quick').code, undefined)
  const b = s.call('Bình', 'quick')
  assert.equal(b.code, a.code)
  assert.equal(b.seat, 1)
  assert.deepEqual(b.names, ['An', 'Bình'])
  assert.equal(s.call('', 'quick').status, 400)
})

test('phòng riêng không bị ghép, không lộ mã ở sảnh; mở lại link thì về ghế cũ', () => {
  const s = setup(), a = s.call('An', 'create', { callPocket: 'free' })
  assert.equal(a.lobby, false)
  assert.equal(a.game.callPocket, 'free')
  assert.notEqual(s.call('Bình', 'quick').code, a.code)
  assert.equal(s.call('An', 'join', { code: a.code }).seat, 0)
  assert.equal(s.call('Chi', 'join', { code: a.code }).seat, 1)
  assert.equal(s.call('Chi', 'join', { code: a.code }).seat, 1)
  assert.equal(s.call('Dũng', 'join', { code: a.code }).status, 409)
})

test('chỉ người tới lượt được đánh, cú đánh lạ bị từ chối', () => {
  const s = setup(), [a, b] = pair(s)
  assert.equal(s.call('Bình', 'shoot', { ...b, ...SHOT }).status, 409)
  for (const bad of [{ angle: Infinity }, { power: '9' }, { placeCue: { x: null, y: 1 } }, { calledPocket: 9 }])
    assert.equal(s.call('An', 'shoot', { ...a, ...SHOT, ...bad }).status, 400)
  assert.equal(s.call('An', 'shoot', { ...a, ...SHOT }).game.shots, 1)
  assert.equal(s.call('Bình', 'state', b).game.shots, 1)
})

test('đánh trọn ván: ghi đúng một lần cho mỗi người, chơi lại là ván mới', () => {
  const s = setup(), seats = pair(s), names = ['An', 'Bình']
  let view = s.call('An', 'state', seats[0])
  for (let i = 0; i < 400 && view.game.winner === null; i++) {
    const t = view.game.turn
    view = s.call(names[t], 'shoot', { ...seats[t], ...chooseBotShot(view.game, 'hard') })
    assert.equal(view.status, 200)
  }
  const w = view.game.winner
  assert.notEqual(w, null)
  const want = [`guest:k-An An ${w === 0 ? 1 : -1} 1`, `guest:k-Bình Bình ${w === 1 ? 1 : -1} 1`]
  assert.deepEqual(s.rows(), want)
  s.call('An', 'again', seats[0])
  const next = s.call('Bình', 'again', seats[1])
  assert.equal(next.game.winner, null)
  assert.notEqual(next.match, view.match)
  // Chưa ai đánh cú nào thì rời phòng không tính.
  s.call('An', 'leave', seats[0])
  assert.deepEqual(s.rows(), want)
  assert.equal(s.call('Bình', 'state', seats[1]).left, 0)
})

test('rời giữa ván thì thua, đối thủ mất kết nối thì người rời thắng', () => {
  for (const [silent, res] of [[false, -1], [true, 1]]) {
    const s = setup(), [a, b] = pair(s)
    s.call('An', 'shoot', { ...a, ...SHOT })
    s.wait(91000)
    if (!silent) s.call('Bình', 'state', b)
    assert.equal(s.call('An', 'state', a).away, silent)
    s.call('An', 'leave', a)
    s.call('Bình', 'leave', b)
    assert.deepEqual(s.rows(), [`guest:k-An An ${res} 1`, `guest:k-Bình Bình ${-res} 1`])
  }
})

test('9 bóng: không ghép với phòng 8 bóng, đẩy bi và chơi lại giữ luật 9 bóng', () => {
  const s = setup(), a = s.call('An', 'quick', { kind: '9' })
  assert.equal(a.game.kind, '9')
  assert.notEqual(s.call('Chi', 'quick').code, a.code)
  const b = s.call('Bình', 'quick', { kind: '9' })
  assert.equal(b.code, a.code)
  const after = s.call('An', 'shoot', { code: a.code, token: a.token, ...SHOT, push: true })
  assert.equal(after.status, 200)
  assert.notDeepEqual(after.game.choice, ['play', 'pass'])
})

test('carom: chỉ ghép phòng cùng số băng, giữ luật khi chơi lại', () => {
  const s = setup(), rules = { kind: 'carom', rails: 1, target: 3 }
  const a = s.call('An', 'quick', rules)
  assert.deepEqual([a.game.kind, a.game.rails, a.game.target, a.game.balls.length], ['carom', 1, 3, 3])
  assert.notEqual(s.call('Chi', 'quick', { ...rules, rails: 3 }).code, a.code)
  const b = s.call('Bình', 'quick', rules)
  assert.equal(b.code, a.code)
  const seats = [a, b].map(r => ({ code: r.code, token: r.token }))
  let game = b.game, n = 0
  while (game.winner === null && n++ < 400) {
    const shot = chooseBotShot(game, 'hard')
    game = s.call('x', 'shoot', { ...seats[game.turn], ...shot }).game
  }
  assert.equal(game.points[game.winner], 3)
  assert.equal(s.rows().length, 2)
  s.call('An', 'again', seats[0])
  const next = s.call('Bình', 'again', seats[1]).game
  assert.deepEqual([next.kind, next.rails, next.target, next.points], ['carom', 1, 3, [0, 0]])
})
