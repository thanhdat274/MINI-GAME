import test from 'node:test'
import assert from 'node:assert/strict'
import { CELLS, NEAR, createGame, place, LEVELS } from './rules.mjs'

test('bàn 19 ô, ô giữa có 6 ô kề', () => {
  assert.equal(CELLS.length, 19)
  assert.equal(NEAR[9].length, 6)
})
test('cùng màu kề nhau thì dồn, đủ 10 thì nổ và được điểm', () => {
  const game = createGame('easy')
  game.board[9] = [0, 0, 0, 0, 0, 0]
  game.offer = [[1, 0, 0, 0, 0], [2], [3]]
  const next = place(game, 0, NEAR[9][0])
  assert.equal(next.score, 10)
  assert.equal(next.board.flat().filter(c => c === 0).length, 0)
  assert.equal(next.offer[0], null)
})
test('đầy bàn thì thua, đủ điểm thì thắng', () => {
  const game = createGame('easy')
  game.board = game.board.map((_, i) => i ? [i % 2 ? 1 : 2] : [])
  game.offer = [[3], null, null]
  assert.equal(place(game, 0, 0).status, 'lost')
  const rich = createGame('easy')
  rich.score = LEVELS.easy.goal
  assert.equal(place(rich, 0, 0).status, 'won')
})
