import test from 'node:test'
import assert from 'node:assert/strict'
import * as r from './rules.mjs'
const solve = (pic, g, seat, now) => {
  while (g.phase === 'play') {
    const board = r.boardOf(g, seat), ops = []
    for (let i = 0; i < board.length && ops.length < 60; i++) if (board[i] === '.' && r.colorAt(pic, i)) ops.push([i, r.colorAt(pic, i)])
    r.applyOps(g, seat, ops, now += 2000)
  }
  return now
}
test('Bộ tranh đúng cỡ, mã không trùng, số nào cũng có ô để tô', () => {
  assert.equal(r.pictures.length, 24)
  assert.equal(new Set(r.pictures.map(p => p.id)).size, 24)
  for (const p of r.pictures) {
    assert.equal(p.cells.length, p.size ** 2, p.id)
    assert.equal(new Set(p.palette).size, p.palette.length, p.id)
    assert.ok(r.remaining(p, r.empty(p)).every(Boolean), p.id)
    assert.ok(Math.max(...[...p.cells].map((_, i) => r.colorAt(p, i))) <= p.palette.length)
  }
  for (const l of r.levels) assert.equal(r.inLevel(l.id).length, 8)
})
test('Tô đúng, sai, ô đã tô, ô nền và ô ngoài bàn', () => {
  const pic = r.picture('tao'), i = pic.cells.indexOf('1'), blank = pic.cells.indexOf('.')
  const ok = r.paint(pic, r.empty(pic), i, 1)
  assert.equal(ok.status, 'ok'); assert.equal(r.painted(ok.board), 1)
  assert.equal(r.paint(pic, r.empty(pic), i, 2).status, 'miss')
  for (const [board, at] of [[ok.board, i], [ok.board, blank], [ok.board, -1], [ok.board, 999], [ok.board, 1.5]]) assert.equal(r.paint(pic, board, at, 1).status, 'skip')
})
test('Đổ màu, đường kéo, gợi ý và chọn màu tiếp', () => {
  for (const pic of r.pictures) {
    let board = r.empty(pic), color = 1, steps = 0
    while ((color = r.nextColor(r.remaining(pic, board), color))) {
      const at = r.hint(pic, board, color)
      for (const i of r.region(pic, board, at)) board = r.paint(pic, board, i, color).board
      assert.ok(++steps < 1000)
    }
    assert.ok(r.isDone(pic, board))
  }
  assert.deepEqual(r.line(16, 0, 34), [17, 34])
  assert.deepEqual(r.line(16, 5, 5), [])
  const pic = r.picture('hoang-hon')
  assert.ok(!r.region(pic, r.empty(pic), 31).includes(32) || pic.cells[32] === pic.cells[31])
})
test('Máy, sao, tranh mỗi ngày và bản lưu', () => {
  const pic = r.picture('meo'), limit = r.timeLimit(pic)
  assert.equal(r.botPainted(pic, 'hard', -5), 0)
  assert.equal(r.botPainted(pic, 'hard', limit), r.total(pic))
  assert.ok(r.botPainted(pic, 'easy', limit) < r.total(pic))
  assert.equal(r.stars(pic, limit, 0), 3); assert.equal(r.stars(pic, limit + 1, 2), 1)
  const midnight = Date.UTC(2026, 0, 1, 17)
  assert.notEqual(r.dailyPicture(midnight - 1), r.dailyPicture(midnight))
  assert.equal(new Set(Array.from({ length: 24 }, (_, d) => r.dailyPicture(midnight + d * 86400000).id)).size, 24)
  const save = { board: r.empty(pic), ms: 0, misses: 0 }
  assert.ok(r.validSave(save, pic))
  assert.ok(!r.validSave({ ...save, board: '0'.repeat(576) }, pic)); assert.ok(!r.validSave({ ...save, ms: -1 }, pic)); assert.ok(!r.validSave(null, pic))
})
test('Cùng máy: hết 12 ô thì dừng, điểm bằng số ô đã tô', () => {
  const pic = r.picture('tao')
  let g = r.createParty(pic, 3), turns = 0
  while (!g.end) {
    const color = r.nextColor(r.remaining(pic, g.board)), at = r.hint(pic, g.board, color), next = r.partyPaint(pic, g, at, color)
    if (next.status === 'skip') { assert.equal(g.used, r.TURN_CELLS); g = r.passTurn(g); turns++ } else g = next.game
  }
  assert.equal(turns, 12)
  assert.equal(g.scores.reduce((a, b) => a + b), r.total(pic))
  assert.equal(r.leader([3, 5, 5]), -1); assert.equal(r.leader([3, 6, 5]), 1)
})
test('Online: ba kiểu chơi kết thúc đúng', () => {
  const pic = r.picture('tao')
  const race = r.startMatch('race', pic, 3, 0)
  assert.equal(r.applyOps(race, 1, [[pic.cells.indexOf('1'), 1]], 100), false)
  solve(pic, race, 2, 3000)
  assert.deepEqual([race.phase, race.winner, race.done], ['end', 2, true])
  const coop = r.startMatch('coop', pic, 2, 0)
  solve(pic, coop, 0, 3000); assert.deepEqual([coop.winner, coop.done], [-1, true])
  const late = r.startMatch('claim', pic, 2, 0), i = pic.cells.indexOf('1')
  r.applyOps(late, 1, [[i, 1]], 4000); assert.equal(r.applyOps(late, 0, [[i, 1]], 4000), false)
  assert.equal(r.tickMatch(late, late.until - 1), false); assert.equal(r.tickMatch(late, late.until), true)
  assert.deepEqual([late.winner, late.done], [1, false])
})
test('Online: tô sai bị khựng, dữ liệu lạ và gửi dồn bị chặn', () => {
  const pic = r.picture('hoang-hon'), g = r.startMatch('claim', pic, 2, 0), all = [...pic.cells].map((_, i) => [i, r.colorAt(pic, i)])
  r.applyOps(g, 0, all, 3000)
  assert.equal(r.scoresOf(g)[0], 30)
  r.applyOps(g, 1, [[500, 99], ...all.slice(200, 210)], 4000)
  assert.deepEqual([r.scoresOf(g)[1], g.misses[1]], [0, 1])
  assert.equal(r.applyOps(g, 1, all.slice(200, 210), 4500), false)
  assert.equal(r.applyOps(g, 1, all.slice(200, 210), 5000), true)
  for (const bad of [null, 'x', [null], [['a', 1]], [[-1, 1]], [{}]]) assert.equal(r.applyOps(g, 0, bad, 9000), false)
})
test('Ảnh riêng thành tranh hợp lệ', () => {
  const rgb = Array.from({ length: 24 * 24 }, (_, i) => i % 24 < 12 ? [255, 0, 0, 255] : [0, 0, i > 300 ? 255 : 40, 255]).flat()
  const pic = r.fromPixels(rgb, 24, 12)
  assert.ok(r.validPhoto(pic)); assert.equal(pic.palette.length, 3)
  assert.equal(r.fromPixels(Array(24 * 24 * 4).fill(9), 24, 12).palette.length, 1)
  assert.ok(!r.validPhoto({ ...pic, cells: '.' })); assert.ok(!r.validPhoto(null))
})
