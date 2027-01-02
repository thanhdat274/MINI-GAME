import test from 'node:test'
import assert from 'node:assert/strict'
import {
  checkCage,
  createGame,
  generateLatinSquare,
  getHint,
  resetBoard,
  setCell,
  validateBoard,
} from './rules.mjs'

test('sinh hình vuông Latinh hợp lệ cho 4x4, 5x5, 6x6', () => {
  for (const size of [4, 5, 6]) {
    const grid = generateLatinSquare(size)
    assert.equal(grid.length, size * size)
    for (let r = 0; r < size; r++) {
      const rowSet = new Set()
      const colSet = new Set()
      for (let c = 0; c < size; c++) {
        rowSet.add(grid[r * size + c])
        colSet.add(grid[c * size + r])
      }
      assert.equal(rowSet.size, size)
      assert.equal(colSet.size, size)
    }
  }
})

test('lời giải sinh ra luôn thỏa mãn toàn bộ cụm và thắng', () => {
  for (const size of [4, 5, 6]) {
    const game = createGame(size)
    assert.equal(game.cages.reduce((s, c) => s + c.cells.length, 0), size * size)
    for (const cage of game.cages) {
      assert.ok(cage.cells.length >= 1 && cage.cells.length <= 3)
      assert.equal(checkCage(cage, game.solution), true)
    }
    const solvedGame = { ...game, board: [...game.solution] }
    const res = validateBoard(solvedGame)
    assert.equal(res.solved, true)
    assert.equal(res.errors.size, 0)
  }
})

test('phát hiện trùng hàng/cột và gợi ý hoạt động đúng', () => {
  let g = createGame(4)
  g = setCell(g, 0, 1)
  g = setCell(g, 1, 1)
  const check = validateBoard(g)
  assert.ok(check.errors.has(0) && check.errors.has(1))
  assert.equal(check.solved, false)

  const hint = getHint(g)
  assert.ok(hint !== null)
  assert.equal(hint.value, g.solution[hint.idx])

  g = resetBoard(g)
  assert.ok(g.board.every(v => v === 0))
})
