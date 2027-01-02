import test from 'node:test'
import assert from 'node:assert/strict'
import {
  countLit,
  createGame,
  getHint,
  isSolved,
  pressCell,
  resetGame,
  undoPress,
} from './rules.mjs'

test('màn sinh ra cho 4x4, 5x5, 6x6 luôn có ít nhất 1 đèn sáng và 100% giải được bằng solution', () => {
  for (const size of [4, 5, 6]) {
    let g = createGame(size)
    assert.equal(g.board.length, size * size)
    assert.ok(countLit(g.board) > 0)
    assert.equal(isSolved(g.board), false)

    // Bấm lần lượt theo gợi ý getHint phải giải xong 100%
    let guard = 0
    while (g.status !== 'won' && guard < 100) {
      const hint = getHint(g)
      assert.notEqual(hint, null)
      g = pressCell(g, hint)
      guard++
    }
    assert.equal(g.status, 'won')
    assert.equal(isSolved(g.board), true)
  }
})

test('ngay cả sau khi người chơi bấm ngẫu nhiên, solution vẫn giải chính xác', () => {
  let g = createGame(5)
  g = pressCell(g, 0)
  g = pressCell(g, 12)
  g = pressCell(g, 24)
  g = pressCell(g, 7)

  let guard = 0
  while (g.status !== 'won' && guard < 100) {
    const hint = getHint(g)
    assert.notEqual(hint, null)
    g = pressCell(g, hint)
    guard++
  }
  assert.equal(g.status, 'won')
})

test('hoàn tác và làm lại khôi phục đúng trạng thái', () => {
  let g = createGame(4)
  const initial = [...g.board]
  g = pressCell(g, 5)
  g = pressCell(g, 10)
  assert.equal(g.moves, 2)

  g = undoPress(g)
  assert.equal(g.moves, 1)

  g = resetGame(g)
  assert.equal(g.moves, 0)
  assert.deepEqual(g.board, initial)
})
