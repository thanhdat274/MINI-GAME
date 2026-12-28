const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const { CX, CY, LAUNCH_R } = require('../../../frontend/src/games/marbles/rules.mjs')
const { chooseShot } = require('../../../frontend/src/games/marbles/ai.mjs')

function setup(db = new DatabaseSync(':memory:')) {
  const time = { now: Date.UTC(2026, 0, 7, 5) }
  const api = require('./marbles')(db, () => time.now)
  const call = (action, name, body = {}) => {
    let out
    api(action, { type: 'guest', name, ...body }, null, (data, status = 200) => { out = { ...data, status } }, 'cookie-' + name)
    return out
  }
  const scores = () => db.prepare('SELECT name,outcome,best_combo FROM marbles_scores ORDER BY rowid').all()
  const pair = (opts = {}) => {
    const a = call('create', 'An', opts)
    return [a, call('join', 'Bo', { code: a.code })]
  }
  return { db, time, call, scores, pair }
}

test('phòng bắn bi: kiểm soát lượt, phiên bản, và bắn hợp lệ', () => {
  const { call, pair } = setup()
  const [a, b] = pair()
  assert.deepEqual([a.seat, b.seat, b.names, b.ranked], [0, 1, ['An', 'Bo'], true])
  assert.equal(call('join', 'Chi', { code: a.code }).status, 409)
  assert.equal(call('state', 'Chi', { code: a.code, token: 'bad' }).status, 403)

  // Sai lượt
  assert.equal(call('shoot', '', { code: a.code, token: b.token, x: CX, y: CY - LAUNCH_R, angle: Math.PI / 2, power: 0.7, version: b.version }).status, 409)
  // Sai lực
  assert.equal(call('shoot', '', { code: a.code, token: a.token, x: CX, y: CY + LAUNCH_R, angle: -Math.PI / 2, power: 0.01, version: b.version }).status, 400)

  // Bắn hợp lệ
  const next = call('shoot', '', { code: a.code, token: a.token, x: CX, y: CY + LAUNCH_R, angle: -Math.PI / 2, power: 0.95, version: b.version })
  assert.equal(next.status, 200)
  assert.equal(next.moves.length, 1)
  assert.equal(JSON.stringify(next).includes(b.token), false)
})

test('tìm trận nhanh ghép hai người chơi khác nhau', () => {
  const { call } = setup()
  const a = call('quick', 'An')
  const b = call('quick', 'Bo')
  assert.equal(a.code, b.code)
  assert.deepEqual(b.names, ['An', 'Bo'])
})

test('đấu hết ván lưu điểm và hỗ trợ chơi lại đổi lượt', () => {
  const { call, pair, scores } = setup()
  const seats = pair({ count: 9 })
  let room = seats[1]
  for (let n = 0; n < 40 && !room.game.done; n++) {
    const shot = chooseShot(room.game, 'hard', () => 0.5)
    const seat = seats[room.game.turn]
    room = call('shoot', '', { code: seat.code, token: seat.token, ...shot, version: room.version })
    assert.equal(room.status, 200)
  }
  assert.equal(room.game.done, true)
  assert.equal(room.counted, true)
  assert.equal(scores().length, 2)

  call('again', '', seats[0])
  const rematch = call('again', '', seats[1])
  assert.equal(rematch.game.done, false)
  assert.equal(rematch.game.turn, 1)
  assert.notEqual(rematch.round, room.round)
})

test('đối thủ im lặng quá 2 phút thì được nhận thắng', () => {
  const { call, pair, time, scores } = setup()
  const [a, b] = pair()
  // Đi 2 lượt (trượt) để turns > 1
  let room = call('shoot', '', { code: a.code, token: a.token, x: CX, y: CY + LAUNCH_R, angle: Math.PI, power: 0.3, version: b.version })
  room = call('shoot', '', { code: b.code, token: b.token, x: CX, y: CY - LAUNCH_R, angle: 0, power: 0.3, version: room.version })
  assert.equal(call('claim', '', { code: b.code, token: b.token }).status, 409)
  time.now += 125000
  const claimed = call('claim', '', { code: b.code, token: b.token })
  assert.equal(claimed.status, 200)
  assert.equal(claimed.left, 0)
  assert.equal(scores().length, 2)
})

test('gửi biểu cảm nhanh trong phòng online có giới hạn tần suất', () => {
  const { call, pair, time } = setup()
  const [a] = pair()
  const ok = call('emote', '', { code: a.code, token: a.token, icon: '🎯' })
  assert.equal(ok.status, 200)
  assert.equal(ok.emote.icon, '🎯')
  assert.equal(call('emote', '', { code: a.code, token: a.token, icon: '🔥' }).status, 409)
  time.now += 2000
  assert.equal(call('emote', '', { code: a.code, token: a.token, icon: '🔥' }).status, 200)
})
