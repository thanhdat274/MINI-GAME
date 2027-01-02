import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { CENTRE, RACK, dictionary, createGame, judge, play, swap, search, choose, plain } from './rules.mjs'

const dict = dictionary(fs.readFileSync(new URL('../words/words.txt', import.meta.url), 'utf8'))
const withRack = (rack) => { const g = createGame(2); g.racks[0] = rack; return g }
test('bỏ thanh nhưng giữ mũ, móc', () => {
  assert.equal(plain('trường'), 'trương')
  assert.ok(dict.size > 500)
})
test('tiếng đầu phải qua giữa và có trong từ điển', () => {
  const game = withRack(['a', 'n', 'x', 'x', 'x', 'x', 'x'])
  assert.ok(judge(game, [[0, 'a'], [1, 'n']], dict).error)
  assert.ok(judge(game, [[CENTRE, 'x'], [CENTRE + 1, 'x']], dict).error)
  const next = play(game, [[CENTRE, 'a'], [CENTRE + 1, 'n']], dict)
  assert.equal(next.scores[0], 2)
  assert.equal(next.racks[0].length, RACK)
  assert.equal(next.turn, 1)
})
test('máy tìm được nước và ván kết thúc', () => {
  let game = createGame(2, (() => { let s = 5; return () => (s = s * 16807 % 2147483647) / 2147483647 })())
  assert.ok(search(game, dict).length > 0)
  for (let i = 0; i < 25 && !game.over; i++) {
    const move = choose(game, dict, 'hard')
    game = move ? play(game, move.placed, dict) : swap(game)
  }
  assert.equal(game.over, true)
  assert.ok(game.scores[0] > 10)
})
