import test from 'node:test'
import assert from 'node:assert/strict'
import { LEVELS, createGame, move, solveLevel, undo } from './rules.mjs'

test('có đúng 15 màn và 100% màn đều giải được bằng BFS', () => {
  assert.equal(LEVELS.length, 15)
  for (const level of LEVELS) {
    const path = solveLevel(level)
    assert.ok(Array.isArray(path) && path.length > 0, `Màn ${level.id} (${level.name}) không giải được!`)
  }
})

test('trượt thẳng tới tường mới dừng và hỗ trợ hoàn tác', () => {
  let state = createGame(0)
  const startPos = { ...state.pos }
  const path = solveLevel(LEVELS[0])
  state = move(state, path[0])
  assert.equal(state.moves, 1)
  assert.notDeepEqual(state.pos, startPos)

  const undone = undo(state)
  assert.equal(undone.moves, 0)
  assert.deepEqual(undone.pos, startPos)
})

test('đi theo lời giải BFS sẽ thắng màn chơi', () => {
  for (let i = 0; i < LEVELS.length; i++) {
    const path = solveLevel(LEVELS[i])
    let state = createGame(i)
    for (const dir of path) state = move(state, dir)
    assert.equal(state.status, 'won', `Màn ${i + 1} không thắng sau khi đi theo BFS`)
  }
})
