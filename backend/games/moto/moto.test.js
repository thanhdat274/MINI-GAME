const { test } = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const { matchOf, rider, statsOf, step, runBot, TPS, GAS, BACK, ONLINE } = require('../../../frontend/src/games/moto/rules.mjs')

function open(run) {
  const db = new DatabaseSync(':memory:'), api = require('./moto')(db), saved = Date.now
  const o = { db, now: saved(), code: '' }
  Date.now = () => o.now
  o.call = (i, op, d = {}, status = 200) => {
    let result
    api(op, { code: o.code, name: 'P' + i, ...d }, String(i), (r, s = 200) => { assert.equal(s, status, op + ' ' + JSON.stringify(r)); result = JSON.parse(JSON.stringify(r)) })
    return result
  }
  o.results = () => Object.fromEntries(db.prepare('SELECT player,res FROM game_results').all().map(r => [r.player.slice(6), r.res]))
  o.finish = ids => {
    for (let k = 0; k < 400; k++) {
      const s = ids.map(i => o.call(i, 'sync')).at(-1)
      if (s.phase === 'end') return s
      o.now += 5000
    }
    assert.fail('Ván không kết thúc')
  }
  try { run(o) } finally { Date.now = saved; db.close() }
}

test('đủ 12 người, từ chối người thứ 13, chơi lại', () => open(o => {
  o.code = o.call(0, 'create', { mode: 'coins' }).code
  for (let i = 1; i < 12; i++) o.call(i, 'join', { bike: i % 5 })
  o.call(12, 'join', {}, 409)
  o.call(1, 'start', {}, 409)
  const s = o.call(0, 'start')
  assert.equal(s.riders.length, 12); assert.equal(s.mode, 'coins'); assert.equal(s.ids, undefined)
  assert.deepEqual(s.bikes.slice(0, 6), [0, 1, 2, 3, 4, 0])
  o.finish([...Array(12).keys()])
  assert.equal(o.db.prepare("SELECT count(*) n FROM game_results WHERE src='moto'").get().n, 12)
  assert.equal(o.call(0, 'start').match, 2)
}))
test('máy chủ chạy đúng như trình duyệt, không cho chạy trước giờ hay gửi vị trí giả', () => open(o => {
  o.code = o.call(0, 'create').code; o.call(1, 'join')
  const s = o.call(0, 'start'), m = matchOf(s), mine = rider(m), log = []
  let mask = 0
  for (let t = 0; t < 400; t++) {
    const next = t % 60 < 50 ? GAS : BACK
    if (next !== mask) log.push([t, mask = next])
    step(m, statsOf(0), mine, mask)
  }
  o.now = s.begin + 5000
  let r = o.call(0, 'sync', { match: 1, to: 200, log: log.filter(e => e[0] <= 200) })
  assert.equal(r.riders[0].t, 200)
  o.now = s.begin + 10000
  r = o.call(0, 'sync', { match: 1, to: 400, log: log.filter(e => e[0] >= 200), x: 9999, coins: 500 })
  assert.deepEqual(r.riders[0], { ...mine })
  // Xin chạy tới tương lai chỉ được tới giờ thật.
  assert.ok(o.call(0, 'sync', { match: 1, to: 6000, log: [] }).riders[0].t <= 410)
  o.call(0, 'sync', { match: 1, to: 500, log: [[9, 1], [3, 1]] }, 400)
  o.call(0, 'sync', { match: 1, to: 'x', log: [] }, 400)
  // Ván cũ không ảnh hưởng ván này.
  assert.ok(o.call(0, 'sync', { match: 7, to: 405, log: [] }).riders[0].t <= 410)
}))
test('mọi chế độ online đều kết thúc và có người thắng', () => {
  for (const mode of ONLINE) open(o => {
    o.code = o.call(0, 'create', { mode }).code; o.call(1, 'join'); o.call(2, 'join')
    const s = o.call(0, 'start')
    assert.equal(s.riders.length, 4)
    // Người 0 đua thật, hai người kia đứng yên nhưng vẫn mở trang.
    const m = matchOf(s), log = [], me = rider(m)
    let last = 0
    const { think } = require('../../../frontend/src/games/moto/rules.mjs')
    while (!me.done) { const k = think(m, statsOf(0), me, 0, .9); if (k !== last) log.push([me.t, last = k]); step(m, statsOf(0), me, k) }
    let r
    for (let to = 40; ; to += 40) {
      o.now = s.begin + to * 1000 / TPS
      const from = r?.riders[0].t || 0
      r = o.call(0, 'sync', { match: 1, to, log: log.filter(e => e[0] >= from && e[0] <= to) })
      if (to % 400 === 0) { o.call(1, 'sync'); o.call(2, 'sync') }
      if (r.phase === 'end') break
      assert.ok(to < 12000, mode)
    }
    assert.ok(r.riders[0].x > r.riders[1].x, mode)
    assert.equal(r.riders[0].x, me.x, mode)
    assert.equal(r.order.length, 4)
    if (mode === 'team') assert.equal(r.teams[0] + r.teams[1], 10)
    // Máy của trình duyệt và máy chủ chạy y hệt nhau.
    if (mode !== 'race' && mode !== 'team') assert.equal(runBot(m, 3, s.level).x, r.riders[3].x)
    const got = o.results()
    assert.equal(Object.keys(got).length, 3)
    assert.equal(got[1], mode === 'team' && r.winner === 1 ? 1 : -1)
  })
})
test('chủ phòng đổi chế độ, người khác thì không', () => open(o => {
  o.code = o.call(0, 'create').code; o.call(1, 'join')
  assert.equal(o.call(1, 'setup', { mode: 'team', bike: 3 }).mode, 'race')
  const s = o.call(0, 'setup', { mode: 'team' })
  assert.equal(s.mode, 'team'); assert.deepEqual(s.bikes, [0, 3])
}))
test('bỏ trận, chủ phòng vắng và vào lại sau khi xong ván', () => open(o => {
  const clear = () => o.db.exec('DELETE FROM game_results')
  o.code = o.call(0, 'create', { mode: 'survival' }).code; o.call(1, 'join'); o.call(0, 'start')
  o.call(0, 'leave'); o.finish([1])
  assert.deepEqual(o.results(), { 0: -1, 1: 1 })
  assert.equal(o.call(1, 'sync').host, 1)
  let s = o.call(2, 'join')
  assert.equal(s.phase, 'lobby'); assert.deepEqual(s.names, ['P1', 'P2']); assert.equal(s.host, 0)
  assert.equal(o.call(1, 'start').match, 2)
  clear(); o.call(2, 'leave'); o.call(1, 'leave')
  assert.deepEqual(o.results(), { 1: 1, 2: -1 })
  o.call(1, 'sync', {}, 404); clear()
  // Chủ phòng đóng trang giữa ván: chuyển quyền, chủ cũ thua.
  o.code = o.call(0, 'create').code; o.call(1, 'join'); o.call(0, 'start')
  s = o.finish([1])
  assert.equal(s.host, 1); assert.deepEqual(o.results(), { 0: -1, 1: 1 })
}))
