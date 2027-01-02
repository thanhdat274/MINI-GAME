const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const { emptyPicks } = require('../../../frontend/src/games/baucua/rules.mjs')

test('phòng Bầu cua: vào phòng, đổi luật, đặt, mở bát, hết ván, chơi lại và rời phòng', () => {
  const db = new DatabaseSync(':memory:'), api = require('./baucua')(db), real = Date.now
  let now = 1e12, code
  Date.now = () => now
  const call = (op, id, data = {}) => { let out; api(op, { code, name: id, ...data }, id, (body, status) => { out = status || body }); return out }
  try {
    assert.equal(call('create', ''), 403)
    code = call('create', 'a', { rounds: 6, size: 3 }).code
    assert.equal(call('start', 'a'), 409)
    assert.equal(call('sync', 'x'), 403)
    assert.deepEqual(call('join', 'b').names, ['a', 'b'])
    assert.equal(call('start', 'b'), 409)
    call('configure', 'b', { rounds: 15 })
    assert.equal(call('sync', 'b').rounds, 6)
    assert.equal(call('configure', 'a', { size: 3, rounds: 999 }).rounds, 6)
    let g = call('start', 'a')
    assert.deepEqual([g.players.length, g.bots, g.phase, g.rounds], [3, [2], 'pick', 6])
    assert.equal(call('join', 'c'), 409)
    const picks = { ...emptyPicks(), cua: 3 }
    assert.equal(call('play', 'a', { match: 99, round: g.round, picks, done: true }).players[0].done, false)
    assert.equal(call('play', 'a', { match: g.match, round: 0, picks, done: true }).players[0].done, false)
    call('play', 'a', { match: g.match, round: g.round, picks, done: true })
    g = call('play', 'b', { match: g.match, round: g.round, done: true })
    assert.equal(g.phase, 'show')
    assert.equal(g.dice.length, 3)
    for (let n = 0; n < 40 && g.phase !== 'end'; n++) { now += 10000; call('sync', 'b'); g = call('sync', 'a') }
    assert.equal(g.phase, 'end')
    const rows = db.prepare("SELECT player,res,online FROM game_results WHERE src='baucua' ORDER BY player").all()
    assert.deepEqual(rows.map(r => [r.player, r.online]), [['guest:a', 1], ['guest:b', 1]])
    assert.equal(call('start', 'a').match, 2)
    // Bỏ giữa ván tính thua, người ở lại một mình thắng.
    assert.deepEqual(call('leave', 'b'), { left: true })
    assert.deepEqual(call('sync', 'a').bots, [1, 2])
    now += 1000
    assert.deepEqual(call('leave', 'a'), { left: true })
    assert.deepEqual(db.prepare("SELECT player,res FROM game_results WHERE src='baucua' AND finished=? ORDER BY player").all(now).map(r => r.res), [1, -1])
    assert.equal(call('sync', 'a'), 404)
  } finally { Date.now = real; db.close() }
})
