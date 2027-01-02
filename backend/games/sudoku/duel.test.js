const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const duel = require('./duel')

test('đua cùng đề: giấu đáp án, ai đúng trước thì thắng', () => {
  const db = new DatabaseSync(':memory:'), room = duel(db)
  let out
  const call = (op, who, data = {}) => { room(op, data, { id: who, name: who }, (body, status = 200) => { out = { ...body, status } }); return out }
  const { code } = call('create', 'a', { difficulty: 'easy' })
  assert.equal(call('go', 'a', { code }).status, 400)
  assert.equal(call('join', 'b', { code }).me, 1)
  assert.equal(call('join', 'c', { code }).status, 409)
  const started = call('go', 'a', { code })
  assert.equal(started.game.puzzle.length, 81)
  assert.equal(started.game.solution, undefined)
  const solution = JSON.parse(db.prepare('SELECT data FROM sudoku_rooms').get().data).game.solution
  assert.equal(call('sync', 'b', { code, match: 1, board: solution }).game.winner, 1)
  assert.equal(call('sync', 'a', { code, match: 1, board: solution }).game.winner, 1)
  assert.equal(call('go', 'a', { code }).game.match, 2)
})
