const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const { dayOf } = require('../../../frontend/src/games/ship/progress.mjs')
const { newGame, play, moves, winner } = require('../../../frontend/src/games/mandarin/rules.mjs')
const { puzzle, gain } = require('../../../frontend/src/games/mandarin/challenges.mjs')

function setup() {
  const db = new DatabaseSync(':memory:')
  let now = Date.UTC(2026, 1, 1)
  const api = require('./mandarin')(db, () => now)
  function call(event, member = 'Lan', name = member) {
    let reply
    api('progress', { name, type:'user', event }, member, (state, status = 200) => { reply = { ...state, status } })
    return reply
  }
  return { db, call, day: dayOf(now), tomorrow() { now += 86400000 } }
}

test('Cách ly tài khoản và khách, giữ tiến độ cao hơn khi nhập từ máy thứ hai', () => {
  const { call, day } = setup()
  const event = { id:'123456789abc', kind:'import', proof:{ day, stars:8, streak:2, best:4, style:'river', done:['win'] } }
  assert.equal(call(event, null).status, 401)
  assert.equal(call(event, 'Lan', 'Mai').status, 401)
  assert.equal(call(event).stars, 8)
  assert.equal(call(undefined, 'Mai').stars, 0)
  const result = call({ ...event, id:'123456789def', proof:{ stars:3, best:7 } })
  assert.deepEqual([result.stars, result.best, result.streak, result.style], [8,7,2,'river'])
  assert.equal(call({ id:'123456789xyz', kind:'style', day, proof:'gold' }).status, 422)
})

test('Phát lại ván máy, gửi trùng không tăng chuỗi, hai ván chỉ nhận sao một lần', () => {
  const { call, day } = setup()
  let game = newGame(), replay = ''
  while (!game.done) {
    const options = moves(game)
    const [at, dir] = options[game.turns % options.length]
    replay += String.fromCharCode(97 + at * 2 + Number(dir === 1))
    game = play(game, at, dir)
  }
  const first = winner(game) > 0 ? 0 : 1
  if (first) replay = [...replay].map(c => String.fromCharCode(97 + (c.charCodeAt(0) - 97 + 12) % 24)).join('')
  const event = { id:'123456789abc', kind:'win', day, proof:{ moves:replay, first, protect:true } }
  assert.equal(call({ ...event, proof:{ ...event.proof, moves:'a' } }).status, 422)
  assert.equal(call(event).streak, 1)
  assert.equal(call(event).streak, 1)
  assert.equal(call({ ...event, id:'123456789def' }).streak, 2)
  assert.equal(call().stars, 3)
})

test('Đồng bộ trễ qua ngày, bảo toàn nhiệm vụ mới và kiểm tra điểm online', () => {
  const { call, db, day, tomorrow } = setup()
  const { game, target } = puzzle(day)
  const [at, dir] = moves(game).find(move => { const frames = []; play(game, ...move, frames); return gain(frames) === target })
  const event = { id:'123456789abc', kind:'puzzle', day, proof:{ at, dir } }
  tomorrow()
  assert.equal(call(event).stars, 2)
  assert.deepEqual(call().done, [])
  assert.equal(call({ ...event, id:'123456789def' }).stars, 2)
  const online = { id:'123456789xyz', kind:'online', round:'test', day:day+1 }
  assert.equal(call(online).status, 422)
  db.prepare('INSERT INTO mandarin_scores VALUES(?,?,?,?,?)').run('test','user:Lan','Lan',1,Date.UTC(2026,1,2))
  assert.equal(call(online).stars, 4)
})
