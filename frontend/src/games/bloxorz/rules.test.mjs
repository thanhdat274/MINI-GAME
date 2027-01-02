import test from 'node:test'
import assert from 'node:assert/strict'
import {
  LEVELS,
  createGame,
  getOccupiedCells,
  resetLevel,
  rollBlock,
  solveLevel,
  stepGame,
  undoMove,
} from './rules.mjs'

test('có đủ 12 màn chơi', () => {
  assert.equal(LEVELS.length, 12)
})

test('lăn khối hộp đúng hình học 1x1x2', () => {
  const u = { r: 2, c: 2, orient: 'U' }
  const right = rollBlock(u, 'right')
  assert.deepEqual(right, { r: 2, c: 3, orient: 'H' })
  assert.deepEqual(getOccupiedCells(right), [[2, 3], [2, 4]])

  const upFromH = rollBlock(right, 'up')
  assert.deepEqual(upFromH, { r: 1, c: 3, orient: 'H' })

  const rightFromH = rollBlock(right, 'right')
  assert.deepEqual(rightFromH, { r: 2, c: 5, orient: 'U' })

  const down = rollBlock(u, 'down')
  assert.deepEqual(down, { r: 3, c: 2, orient: 'V' })
  assert.deepEqual(getOccupiedCells(down), [[3, 2], [4, 2]])
})

test('đứng thẳng lên gạch cam yếu sẽ rơi', () => {
  let g = createGame(4) // Màn 5: Gạch cam dễ vỡ
  g = stepGame(g, 'right') // nằm ngang trên (1,2)-(1,3) — 1 ô gạch thường, 1 ô cam -> an toàn
  assert.equal(g.status, 'playing')
  g = stepGame(g, 'right') // đứng thẳng trên (1,4) là ô 'O' -> rơi
  assert.equal(g.status, 'fell')
  assert.equal(g.fellReason, 'fragile')
})

test('hoàn tác và làm lại hoạt động đúng', () => {
  let g = createGame(0)
  const initBlock = g.block
  g = stepGame(g, 'right')
  assert.equal(g.moves, 1)
  g = undoMove(g)
  assert.equal(g.moves, 0)
  assert.deepEqual(g.block, initBlock)
  g = stepGame(g, 'right')
  g = resetLevel(g)
  assert.equal(g.moves, 0)
  assert.deepEqual(g.block, initBlock)
})

test('tất cả 12 màn đều giải được bằng BFS', () => {
  for (let i = 0; i < LEVELS.length; i++) {
    const sol = solveLevel(i)
    assert.ok(sol && sol.length > 0, `Màn ${i + 1} (${LEVELS[i].name}) không có lời giải`)
    // Chạy thử lời giải để chắc chắn đạt trạng thái won
    let g = createGame(i)
    for (const dir of sol) {
      g = stepGame(g, dir)
    }
    assert.equal(g.status, 'won', `Màn ${i + 1} chạy lời giải không thắng`)
  }
})
