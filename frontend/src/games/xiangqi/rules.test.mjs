import test from 'node:test'
import assert from 'node:assert/strict'
import { RED, BLACK, K, A, E, R, C, N, P, applyMove, canWin, createGame, current, inCheck, legalMoves, notation, play, repeatWarning, replay, result, setup, undo } from './rules.mjs'
import { LEVELS, acceptsDraw, chooseMove } from './ai.mjs'

const at = (r, c) => r * 9 + c
// Bàn tự xếp: [quân, hàng, cột].
const place = (pieces, turn = RED) => {
  const board = Array(90).fill(0)
  for (const [piece, r, c] of pieces) board[at(r, c)] = piece
  return { board, turn, quiet: 0 }
}
const custom = (...args) => ({ ...createGame(), positions: [place(...args)] })
const targets = (pos, r, c) => legalMoves(pos).filter(m => m.from === at(r, c)).map(m => m.to).sort((a, b) => a - b)
const go = (game, list) => list.reduce((g, [a, b, c, d]) => {
  const next = play(g, { from: at(a, b), to: at(c, d) })
  assert.notEqual(next, g, `nước ${[a, b, c, d]} phải hợp lệ`)
  return next
}, game)
const kings = [[K, 9, 4], [-K, 0, 3]]

test('số nước đi từ thế khai cuộc khớp kết quả chuẩn', () => {
  const perft = (pos, depth) => {
    const moves = legalMoves(pos)
    return depth === 1 ? moves.length : moves.reduce((sum, m) => sum + perft(applyMove(pos, m), depth - 1), 0)
  }
  const start = current(createGame())
  assert.deepEqual([1, 2, 3].map(n => perft(start, n)), [44, 1920, 79666])
})

test('mã bị cản chân, tượng bị cản mắt và không qua sông', () => {
  assert.equal(targets(place([...kings, [N, 5, 6]]), 5, 6).length, 8)
  assert.deepEqual(targets(place([...kings, [N, 5, 6], [P, 4, 6]]), 5, 6).filter(sq => sq < at(4, 0)), [])
  assert.deepEqual(targets(place([...kings, [E, 5, 2]]), 5, 2), [at(7, 0), at(7, 4)])
  assert.deepEqual(targets(place([...kings, [E, 5, 2], [P, 6, 3]]), 5, 2), [at(7, 0)])
})

test('sĩ và tướng ở trong cung, tốt qua sông mới đi ngang', () => {
  assert.deepEqual(targets(place([...kings, [A, 9, 3]]), 9, 3), [at(8, 4)])
  assert.deepEqual(targets(place([...kings, [P, 5, 0]]), 5, 0), [at(4, 0)])
  assert.deepEqual(targets(place([...kings, [P, 4, 1]]), 4, 1), [at(3, 1), at(4, 0), at(4, 2)])
  assert.deepEqual(targets(place([...kings, [P, 0, 7]]), 0, 7), [at(0, 6), at(0, 8)])
})

test('pháo cần đúng một ngòi để ăn', () => {
  const pos = place([...kings, [C, 5, 0], [P, 5, 3], [-R, 5, 5], [-N, 5, 8]])
  assert.deepEqual(targets(pos, 5, 0).filter(sq => sq >= at(5, 1) && sq <= at(5, 8)), [at(5, 1), at(5, 2), at(5, 5)])
})

test('hai tướng không được nhìn thẳng mặt nhau', () => {
  const pos = place([[K, 9, 4], [-K, 0, 4], [R, 5, 4]])
  assert.ok(targets(pos, 5, 4).every(sq => sq % 9 === 4))
  assert.ok(inCheck(place([[K, 9, 4], [-K, 0, 4]]).board, RED))
  assert.ok(!targets(place(kings), 9, 4).includes(at(9, 3)))
})

test('chiếu hết và hết nước đi đều là thua', () => {
  const mate = custom([[K, 9, 4], [-K, 0, 3], [R, 1, 0], [R, 5, 8]])
  assert.deepEqual(result(go(mate, [[5, 8, 0, 8]])), { winner: RED, reason: 'mate' })
  const stuck = custom([[K, 9, 4], [-K, 0, 3], [R, 5, 8]])
  assert.deepEqual(result(go(stuck, [[5, 8, 1, 8]])), { winner: RED, reason: 'stalemate' })
})

test('không còn quân tấn công thì hòa', () => {
  const game = custom([[K, 9, 4], [-K, 0, 3], [-P, 8, 4], [-E, 0, 2]])
  assert.deepEqual(result(go(game, [[9, 4, 8, 4]])), { winner: 0, reason: 'material' })
  assert.equal(canWin(setup(), RED), true)
})

test('lặp thế ba lần: hòa, còn chiếu mãi thì thua', () => {
  const calm = custom([[K, 9, 4], [-K, 0, 3], [R, 9, 0], [-R, 0, 8]])
  const loop = [[9, 0, 8, 0], [0, 8, 1, 8], [8, 0, 9, 0], [1, 8, 0, 8]]
  assert.deepEqual(repeatWarning(go(calm, loop)), { winner: 0, reason: 'repeat' })
  assert.deepEqual(result(go(calm, [...loop, ...loop])), { winner: 0, reason: 'repeat' })
  // Xe Đỏ chiếu qua lại, tướng Đen chỉ biết chạy.
  const nag = custom([[K, 9, 5], [-K, 0, 3], [R, 5, 4], [-R, 9, 0], [E, 9, 2]])
  const checks = [[5, 4, 5, 3], [0, 3, 0, 4], [5, 3, 5, 4], [0, 4, 0, 3]]
  assert.deepEqual(result(go(nag, [...checks, ...checks])), { winner: BLACK, reason: 'checks' })
})

test('đuổi mãi một quân không được giữ thì thua', () => {
  // Xe Đỏ đuổi pháo Đen qua lại giữa hai cột.
  const game = custom([[K, 9, 4], [-K, 0, 3], [R, 6, 1], [-C, 4, 0]])
  const hunt = [[6, 1, 6, 0], [4, 0, 4, 1], [6, 0, 6, 1], [4, 1, 4, 0]]
  assert.deepEqual(result(go(game, [...hunt, ...hunt])), { winner: BLACK, reason: 'chase' })
  // Pháo được xe giữ thì không tính là đuổi.
  const held = custom([[K, 9, 4], [-K, 0, 3], [R, 6, 1], [-C, 4, 0], [-R, 4, 8]])
  assert.deepEqual(result(go(held, [...hunt, ...hunt])), { winner: 0, reason: 'repeat' })
})

test('nhất chiếu nhất tróc, đuổi luân phiên và không tính nước chiếu vào 60 nước hòa', () => {
  // Nhất chiếu nhất tróc: Xe Đỏ 1 nước chiếu ở (5,3) + 1 nước về (5,6) đuổi Pháo Đen không được giữ ở (4,6).
  const base = custom([[K, 9, 5], [-K, 0, 3], [R, 5, 6], [-C, 4, 6]])
  const alt = [
    [5, 6, 5, 3], [0, 3, 0, 4], // chiếu tướng (0,3) -> tướng chạy (0,4)
    [5, 3, 5, 6], [0, 4, 0, 3]  // về (5,6) đuổi Pháo ở (4,6), tướng lại về (0,3)
  ]
  assert.deepEqual(result(go(base, [...alt, ...alt])), { winner: BLACK, reason: 'chase' })

  // Đếm 60 nước không ăn quân: nếu có nước chiếu thì chưa hòa ở nước 120.
  const quietGame = createGame()
  quietGame.positions[quietGame.positions.length - 1].quiet = 120
  quietGame.moves = Array.from({ length: 120 }, (_, i) => ({ check: i === 0 }))
  assert.equal(result(quietGame), null)
  const quietDraw = createGame()
  quietDraw.positions[quietDraw.positions.length - 1].quiet = 120
  quietDraw.moves = Array.from({ length: 120 }, () => ({ check: false }))
  assert.deepEqual(result(quietDraw), { winner: 0, reason: 'quiet' })
})

test('ký hiệu nước đi', () => {
  const start = current(createGame())
  const name = (pos, a, b, c, d) => notation(pos, { from: at(a, b), to: at(c, d) })
  assert.equal(name(start, 7, 7, 7, 4), 'P2-5')
  assert.equal(name(start, 9, 7, 7, 6), 'M2.3')
  assert.equal(name(start, 9, 8, 8, 8), 'X1.1')
  assert.equal(name({ ...start, turn: BLACK }, 0, 7, 2, 6), 'M8.7')
  const pair = place([...kings, [R, 3, 0], [R, 6, 0], [-C, 2, 5], [-C, 5, 5]])
  assert.equal(name(pair, 3, 0, 3, 4), 'Xt-5')
  assert.equal(name(pair, 6, 0, 8, 0), 'Xs/2')
  assert.equal(name({ ...pair, turn: BLACK }, 5, 5, 6, 5), 'Pt.1')
})

test('chấp quân, đi lại và dựng lại ván', () => {
  assert.equal(setup('horses', BLACK).filter(p => p === -N).length, 0)
  assert.equal(setup('rook').filter(p => p === R).length, 1)
  const game = go(createGame(), [[7, 7, 7, 4], [0, 7, 2, 6]])
  assert.equal(undo(game).moves.length, 1)
  assert.deepEqual(current(replay(game.moves.map(m => [m.from, m.to]))), current(game))
  for (const bad of [[[0, 9]], [[64, 64]], [null], [['a', 2]], 'x', [[64, 900]]]) assert.equal(replay(bad), null)
  assert.equal(play({ ...game, resigned: RED }, { from: at(9, 7), to: at(7, 6) }).moves.length, 2)
})

test('máy thấy chiếu hết, không bỏ phí quân và không tự lặp để thua', () => {
  const mate = custom([[K, 9, 4], [-K, 0, 3], [R, 1, 0], [R, 5, 8], [-P, 6, 2]])
  for (const level of Object.keys(LEVELS)) assert.deepEqual(chooseMove(mate, { level, random: () => 0.5, time: 200 }), { from: at(5, 8), to: at(0, 8) }, level)
  const loose = custom([[K, 9, 4], [-K, 0, 3], [R, 6, 0], [-R, 3, 0], [-N, 6, 8]])
  assert.equal(chooseMove(loose, { level: 'hard', time: 200 }).from, at(6, 0))
  const nag = custom([[K, 9, 5], [-K, 0, 3], [R, 5, 4], [-R, 9, 0], [E, 9, 2]])
  const checks = [[5, 4, 5, 3], [0, 3, 0, 4], [5, 3, 5, 4], [0, 4, 0, 3]]
  const before = go(nag, [...checks, ...checks.slice(0, 2)])
  const move = chooseMove(before, { level: 'hard', time: 200 })
  assert.notEqual(result(play(before, move))?.winner, BLACK)
})
test('máy luôn ra nước hợp lệ khi tự đấu', () => {
  let game = createGame()
  for (let i = 0; i < 60 && !result(game); i++) {
    const next = play(game, chooseMove(game, { level: i % 2 ? 'easy' : 'medium' }))
    assert.notEqual(next, game)
    game = next
  }
})
test('máy chỉ nhận hòa khi ván đã dài và máy không hơn quân', () => {
  const moves = Array(40).fill({}), even = { ...createGame(), moves }
  assert.equal(acceptsDraw(createGame(), BLACK), false)
  assert.equal(acceptsDraw(even, BLACK), true)
  assert.equal(acceptsDraw({ ...createGame({ handicap: 'rook' }), moves }, BLACK), false)
  assert.deepEqual(result({ ...createGame(), agreed: true }), { winner: 0, reason: 'agreed' })
})
