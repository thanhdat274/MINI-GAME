import test from 'node:test'
import assert from 'node:assert/strict'
import {
  THEMES,
  checkSelection,
  generatePuzzle,
  getHintCell,
  getLineCells,
  isSolved,
  normalizeWord,
} from './rules.mjs'

test('Chuẩn hóa từ tiếng Việt sang chữ cái in hoa không dấu', () => {
  assert.equal(normalizeWord('Đà Nẵng'), 'DANANG')
  assert.equal(normalizeWord('Phở bò'), 'PHOBO')
  assert.equal(normalizeWord('Bánh chưng'), 'BANHCHUNG')
})

test('Sinh bảng 9x9 và 11x11 hợp lệ cho tất cả chủ đề', () => {
  for (const themeId of Object.keys(THEMES)) {
    const p9 = generatePuzzle(themeId, 9)
    assert.equal(p9.grid.length, 81)
    assert.ok(p9.placements.length >= 5)
    for (const pl of p9.placements) {
      const spelled = pl.cells.map(i => p9.grid[i]).join('')
      assert.equal(spelled, pl.key)
    }
  }
  const p11 = generatePuzzle('dongvat', 11)
  assert.equal(p11.grid.length, 121)
  assert.ok(p11.placements.length >= 7)
})

test('Lấy danh sách ô theo 8 hướng thẳng/chéo', () => {
  assert.deepEqual(getLineCells(9, 0, 3), [0, 1, 2, 3]) // ngang
  assert.deepEqual(getLineCells(9, 0, 27), [0, 9, 18, 27]) // dọc
  assert.deepEqual(getLineCells(9, 0, 30), [0, 10, 20, 30]) // chéo
  assert.equal(getLineCells(9, 0, 11), null) // không thẳng hàng
})

test('Kiểm tra khoanh từ xuôi/ngược, gợi ý và hoàn thành', () => {
  let p = generatePuzzle('amthuc', 9)
  const first = p.placements[0]
  assert.equal(getHintCell(p), first.cells[0])

  // Test reverse selection
  const revCells = first.cells.slice().reverse()
  const res = checkSelection(p, revCells)
  assert.ok(res.matched)
  assert.equal(res.matched.key, first.key)
  p = res.puzzle
  assert.equal(p.found.length, 1)

  // Solve remaining words
  for (const pl of p.placements.slice(1)) {
    p = checkSelection(p, pl.cells).puzzle
  }
  assert.equal(isSolved(p), true)
  assert.equal(getHintCell(p), null)
})
