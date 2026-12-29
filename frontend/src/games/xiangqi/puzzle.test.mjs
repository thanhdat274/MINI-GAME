import test from 'node:test'
import assert from 'node:assert/strict'
import { BLACK, RED, applyMove, current, inCheck, legalMoves, play, result } from './rules.mjs'
import { createPuzzle, defend, readBoard, refute, samePlace, solutions, wins, writeBoard } from './puzzle.mjs'
import { PUZZLES } from './puzzles.mjs'

const at = ([from, to]) => ({ from, to })

test('ghi và đọc lại bàn cờ không đổi, không có thế trùng', () => {
  for (const { fen } of PUZZLES) assert.equal(writeBoard(readBoard(fen)), fen)
  assert.equal(new Set(PUZZLES.map(p => p.fen)).size, PUZZLES.length)
  for (const n of [2, 3]) assert.ok(PUZZLES.filter(p => p.moves === n).length >= 10)
})

for (const [i, puzzle] of PUZZLES.entries()) test(`thế ${i + 1} (${puzzle.moves} nước) đúng và chỉ có một nước đầu`, () => {
  const { moves, key, reply } = puzzle
  let game = createPuzzle(puzzle), pos = current(game)
  assert.equal(pos.turn, RED)
  assert.ok(!inCheck(pos.board, RED) && !inCheck(pos.board, BLACK))
  assert.ok(!wins(pos.board, RED, moves - 1), 'không được thắng sớm hơn')
  assert.deepEqual(solutions(pos, moves).map(m => [m.from, m.to]), [key])
  assert.equal(refute(pos, at(key), moves), null)
  const wrong = legalMoves(pos).find(m => !samePlace(m, at(key)))
  assert.ok(legalMoves(applyMove(pos, wrong)).some(m => samePlace(m, refute(pos, wrong, moves))))

  // Đi theo lời giải với mọi nước đỡ mà trò chơi chọn thì phải chiếu hết đúng hạn.
  game = play(game, at(key))
  if (moves === 3) assert.ok(reply && legalMoves(current(game)).some(m => samePlace(m, at(reply))))
  for (let left = moves - 1; left > 0 && !result(game); left--) {
    game = play(game, left === 2 ? at(reply) : defend(current(game), left))
    game = play(game, solutions(current(game), left)[0])
  }
  assert.equal(game.moves.length, moves * 2 - 1)
  assert.equal(result(game).winner, RED)
  assert.equal(result(game).reason, 'mate')
})
