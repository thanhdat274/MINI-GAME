import test from 'node:test'
import assert from 'node:assert/strict'
import { K, A, E, R, N, P, DARK, RED, BLACK, applyMove, canWin, checked, createGame, current, inCheck, legalMoves, play, replay, result, setup, shuffleDeal, validDeal } from './rules.mjs'
import { chooseDark, guessDark } from './dark.mjs'

const at = (r, c) => r * 9 + c
const swap = (a, b) => { const deal = setup(); [deal[a], deal[b]] = [deal[b], deal[a]]; return deal }
const place = (list, dark = {}) => {
  const board = Array(90).fill(0), hidden = Array(90).fill(0)
  for (const [piece, r, c] of list) board[at(r, c)] = piece
  for (const [sq, piece] of Object.entries(dark)) hidden[sq] = piece
  return { board, dark: hidden, turn: RED, quiet: 0 }
}
const goes = (pos, from) => legalMoves(pos).filter(m => m.from === from).map(m => m.to)

test('chia quân úp đủ bộ, tướng đứng yên', () => {
  const deal = shuffleDeal()
  assert.ok(validDeal(deal))
  assert.equal(deal[at(9, 4)], K)
  assert.equal(validDeal(setup().with(at(9, 0), P)), false)
  assert.equal(validDeal(swap(at(9, 4), at(9, 0))), false)
  assert.equal(validDeal(null), false)
})
test('quân úp đi theo chỗ đứng rồi lật mặt thật', () => {
  const game = createGame({ deal: swap(at(9, 1), at(6, 0)) }) // Chỗ mã là tốt, chỗ tốt là mã.
  assert.deepEqual(goes(current(game), at(9, 1)).sort((a, b) => a - b), [at(7, 0), at(7, 2)])
  const next = play(game, { from: at(9, 1), to: at(7, 2) })
  assert.equal(current(next).board[at(7, 2)], P)
  assert.equal(current(next).dark[at(7, 2)], 0)
  assert.equal(current(next).quiet, 0)
  assert.equal(next.moves[0].shown, P)
})
test('ăn quân úp thì biết mặt thật và đánh dấu là quân úp', () => {
  let game = createGame({ deal: swap(at(0, 1), at(0, 0)) })
  game = play(game, { from: at(7, 1), to: at(0, 1) }) // Pháo ăn mã úp, thật ra là xe.
  assert.equal(game.moves[0].captured, -R)
  assert.equal(game.moves[0].hidden, true)
})
test('sĩ và tượng đã lật ra khỏi cung, qua sông và chiếu được tướng', () => {
  const pos = place([[K, 9, 4], [-K, 0, 4], [P, 5, 4], [A, 7, 3], [E, 5, 2]])
  assert.ok(goes(pos, at(7, 3)).includes(at(6, 2)))
  assert.ok(goes(pos, at(5, 2)).includes(at(3, 4)))
  const near = place([[K, 9, 4], [-K, 0, 3], [A, 1, 2]])
  assert.equal(checked({ ...near, turn: BLACK }), true)
  assert.equal(inCheck(near.board, BLACK), false)
  assert.equal(checked({ ...place([[K, 9, 4], [-K, 0, 3], [E, 2, 1]]), turn: BLACK }), true)
  assert.equal(checked({ ...place([[K, 9, 4], [-K, 0, 3], [E, 2, 1], [P, 1, 2]]), turn: BLACK }), false)
})
test('sĩ úp vẫn chỉ đi trong cung', () => {
  assert.deepEqual(goes(place([[K, 9, 4], [-K, 0, 3], [A, 9, 3]], { [at(9, 3)]: R }), at(9, 3)), [at(8, 4)])
})
test('chỉ còn sĩ vẫn thắng được, chỉ còn hai tướng thì hòa', () => {
  assert.equal(canWin(place([[K, 9, 4], [A, 9, 3]]).board, RED, true), true)
  const pos = place([[K, 9, 4], [-K, 0, 3]])
  assert.equal(result({ ...createGame({ deal: shuffleDeal() }), positions: [pos], moves: [] }).reason, 'material')
})
test('dựng lại được ván khi chưa biết mặt quân chưa đi', () => {
  const deal = shuffleDeal(), real = replay([[at(9, 1), at(7, 2)], [at(0, 1), at(2, 2)]], { deal })
  const mask = deal.map((piece, sq) => Math.abs(piece) === K || [at(9, 1), at(0, 1)].includes(sq) ? piece : Math.sign(piece) * DARK)
  const seen = replay(real.moves.map(m => [m.from, m.to]), { deal: mask })
  assert.deepEqual(current(seen).board, current(real).board)
  assert.deepEqual(legalMoves(current(seen)), legalMoves(current(real)))
})
test('máy đoán quân úp chứ không nhìn trộm', () => {
  const a = createGame({ deal: shuffleDeal() }), b = createGame({ deal: shuffleDeal() })
  const steady = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
  assert.equal(guessDark(a).dark.filter(Boolean).length, 30)
  // Đoán dựa trên cùng một bộ quân, nên hai ván xếp khác nhau có cùng tập hợp quân để đoán.
  const bag = g => guessDark(g, steady()).dark.filter(Boolean).sort((x, y) => x - y).join()
  assert.equal(bag(a), bag(b))
})
test('máy thấy chiếu hết và luôn đi hợp lệ khi tự đấu', () => {
  const mate = { ...createGame({ deal: shuffleDeal() }), positions: [place([[K, 9, 5], [-K, 0, 3], [R, 1, 0], [R, 5, 8]])], moves: [] }
  assert.equal(result(play(mate, chooseDark(mate, { level: 'hard' }))).winner, RED)
  let game = createGame({ deal: shuffleDeal() })
  for (let i = 0; i < 60 && !result(game); i++) {
    const next = play(game, chooseDark(game, { level: i % 2 ? 'easy' : 'medium' }))
    assert.notEqual(next, game)
    game = next
  }
  const start = performance.now()
  chooseDark(createGame({ deal: shuffleDeal() }), { level: 'master' })
  assert.ok(performance.now() - start < 9000)
})
