import test from 'node:test'
import assert from 'node:assert/strict'
import {solve, answer, threats, toGame, MOVES} from './puzzle.mjs'
import {PUZZLES} from './puzzles.mjs'

test('mọi thế thắng được trong đúng 3 nước',()=>{
  for (const puzzle of PUZZLES) {
    let {cells} = toGame(puzzle)
    assert.equal(solve(cells,2),-1)
    let left = MOVES
    while (!threats(cells,'X').length) {
      const move = solve(cells,left), next = answer(cells,move,left)
      assert.ok(next)
      cells = next.cells
      left--
    }
    assert.ok(left>0)
  }
})
