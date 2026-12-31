import test from 'node:test'
import assert from 'node:assert/strict'
import { emptyGame, place, legal, replay, countOf, computerMove, hint, turningPoint, cellName, cleanSize, flipsOf, SIZES, sizeOf } from './rules.mjs'

const position = (rows, turn = 'B') => ({ ...emptyGame(), turn, cells: [...rows.join('')].map(c => c === '.' ? '' : c) })
const blank = '........'
// Số nước đi hợp lệ ở mọi thế cờ sâu n nước, theo số liệu chuẩn của Othello.
const perft = (game, n) => !n ? 1 : legal(game).reduce((sum, i) => sum + perft(place(game, i), n - 1), 0)

test('thế đầu có 4 nước và đếm đúng số thế cờ chuẩn', () => {
  const game = emptyGame()
  assert.deepEqual(legal(game).map(i => cellName(i)), ['d3', 'c4', 'f5', 'e6'])
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(n => perft(game, n)), [4, 12, 56, 244, 1396, 8200])
})

test('đi một nước lật đúng quân, không sửa thế cờ cũ, từ chối nước sai', () => {
  const game = emptyGame(), next = place(game, 19)
  assert.deepEqual(next.flips, [27])
  assert.equal(next.turn, 'W')
  assert.deepEqual([countOf(next, 'B'), countOf(next, 'W')], [4, 1])
  assert.equal(game.cells[19], '')
  for (const bad of [0, 27, -1, 64, 1.5, '19', null, undefined]) assert.equal(place(game, bad), null)
})

test('lật cùng lúc cả 8 hướng, không vòng qua mép bàn', () => {
  const game = position([blank, '.B.B.B..', '..WWW...', '.BW.WB..', '..WWW...', '.B.B.B..', blank, blank])
  assert.equal(place(game, 27).flips.length, 8)
  assert.deepEqual(flipsOf(position(['......BW', 'W.......', blank, blank, blank, blank, blank, blank]).cells, 9, 'B'), [])
})

test('bên không có nước đi bị mất lượt, hai bên cùng hết nước thì hết ván', () => {
  const pass = place(position(['BW......', blank, blank, blank, blank, blank, blank, 'BW......']), 58)
  assert.equal(pass.done, false)
  assert.equal(pass.passed, 'W')
  assert.equal(pass.turn, 'B')
  const end = place(pass, 2)
  assert.deepEqual([end.done, end.winner, end.turn, legal(end)], [true, 'B', 'W', []])
  assert.equal(place(end, 5), null)
})

test('bằng quân thì hòa', () => {
  const end = place(position(['.WB.....', blank, blank, blank, blank, blank, blank, 'WWW.....']), 0)
  assert.deepEqual([end.done, end.winner], [true, ''])
})

test('replay dựng lại ván và bỏ danh sách nước sai', () => {
  assert.equal(replay([19, 18]).length, 3)
  for (const bad of [[19, 19], [0], null, Array(61).fill(19)]) assert.equal(replay(bad), null)
})

test('bàn 6 × 6 và 10 × 10 xếp đúng quân giữa, lật tới mép, từ chối ô ngoài bàn', () => {
  assert.deepEqual([6, '10', 7, null, undefined, 'x'].map(cleanSize), [6, 10, 8, 8, 8, 8])
  for (const size of SIZES) {
    const game = emptyGame(size), mid = size / 2
    assert.equal(sizeOf(game.cells), size)
    assert.deepEqual(['W', 'B', 'B', 'W'], [[mid - 1, mid - 1], [mid - 1, mid], [mid, mid - 1], [mid, mid]].map(([y, x]) => game.cells[y * size + x]))
    assert.deepEqual([1, 2, 3, 4].map(n => perft(game, n)), [4, 12, 56, 244])
    assert.equal(place(game, size * size), null)
    const row = Array(size * size).fill('')
    row.fill('W', 1, size)
    row[0] = 'B'
    assert.deepEqual(flipsOf(row, size, 'B'), [])
    row[size - 1] = ''
    assert.equal(flipsOf(row, size - 1, 'B').length, size - 2)
  }
  assert.equal(cellName(99, 10), 'j10')
})

test('máy và tìm nước thua chạy được ở mọi cỡ bàn', () => {
  for (const size of [6, 10]) {
    const history = match('easy', 'hard', 'c'.repeat(32), size), end = history.at(-1)
    assert.equal(end.winner, 'W')
    assert.equal(replay(history.slice(1).map(g => g.last), size).at(-1).winner, 'W')
    assert.ok(legal(history[0]).includes(hint(history[0])))
    const found = turningPoint(history)
    if (found) assert.ok(legal(history[found.at - 1]).includes(found.better))
  }
})

const match = (black, white, seed, size = 8) => {
  const history = [emptyGame(size)]
  while (!history.at(-1).done) {
    const game = history.at(-1)
    history.push(place(game, computerMove(game, game.turn === 'B' ? black : white, seed)))
  }
  return history
}

test('máy luôn đi đúng luật, lặp lại được theo seed, mức cao thắng mức thấp', () => {
  const score = { hard: 0, medium: 0 }
  for (let n = 0; n < 6; n++) {
    const seed = String(n + 1).repeat(32)
    const [a, b] = n % 2 ? ['W', 'B'] : ['B', 'W']
    if (match(...(a === 'B' ? ['hard', 'medium'] : ['medium', 'hard']), seed).at(-1).winner === a) score.hard++
    if (match(...(b === 'B' ? ['medium', 'easy'] : ['easy', 'medium']), seed).at(-1).winner === b) score.medium++
  }
  assert.ok(score.hard >= 5, 'Khó thắng ' + score.hard + '/6')
  assert.ok(score.medium >= 5, 'Trung bình thắng ' + score.medium + '/6')
  const moves = () => match('hard', 'easy', 'a'.repeat(32)).map(g => g.last)
  assert.deepEqual(moves(), moves())
})

test('gợi ý chiếm góc, nước thua được chỉ ra kèm nước nên đi', () => {
  const corners = [0, 7, 56, 63]
  let open = 0, taken = 0
  for (const game of [1, 2, 3].flatMap(n => match('easy', 'medium', String(n).repeat(32)))) {
    if (!legal(game).some(i => corners.includes(i))) continue
    open++
    if (corners.includes(hint(game))) taken++
  }
  assert.ok(open > 5 && taken / open > 0.6, taken + '/' + open)
  assert.equal(turningPoint(replay([19])), null)
  let found
  for (let n = 1; n < 6 && !found; n++) {
    const history = match('easy', 'hard', String(n).repeat(32))
    found = turningPoint(history)
    if (!found) continue
    assert.equal(history[found.at - 1].turn, 'B')
    assert.ok(legal(history[found.at - 1]).includes(found.better))
    assert.notEqual(history[found.at].last, found.better)
  }
  assert.ok(found)
})
