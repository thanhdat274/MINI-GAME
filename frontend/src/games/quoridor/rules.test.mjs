import test from 'node:test'
import assert from 'node:assert/strict'
import {
  RED,
  BLUE,
  createInitialState,
  getValidPawnMoves,
  canPlaceWall,
  applyPawnMove,
  applyWallPlacement,
  shortestPathLength,
  chooseBotMove,
} from './rules.mjs'

test('khởi tạo bàn 7×7 (6 tường) và 9×9 (10 tường)', () => {
  const s7 = createInitialState(7)
  assert.equal(s7.size, 7)
  assert.equal(s7.wallsLeft[RED], 6)
  assert.equal(s7.wallsLeft[BLUE], 6)
  assert.deepEqual(s7.pawns[RED], { r: 6, c: 3 })
  assert.deepEqual(s7.pawns[BLUE], { r: 0, c: 3 })

  const s9 = createInitialState(9)
  assert.equal(s9.size, 9)
  assert.equal(s9.wallsLeft[RED], 10)
  assert.equal(s9.wallsLeft[BLUE], 10)
})

test('nhảy qua mặt đối thủ khi đứng kề nhau', () => {
  const s = createInitialState(7)
  s.pawns[RED] = { r: 3, c: 3 }
  s.pawns[BLUE] = { r: 2, c: 3 }
  const moves = getValidPawnMoves(s, RED)
  assert.equal(moves.some(m => m.r === 1 && m.c === 3), true)

  // Đặt tường ngay sau lưng BLUE -> phải nhảy chéo
  s.walls.push({ r: 1, c: 3, dir: 'H', side: BLUE })
  const diagMoves = getValidPawnMoves(s, RED)
  assert.equal(diagMoves.some(m => m.r === 1 && m.c === 3), false)
  assert.equal(diagMoves.some(m => m.r === 2 && m.c === 2), true)
  assert.equal(diagMoves.some(m => m.r === 2 && m.c === 4), true)
})

test('BFS cấm đặt tường bít kín hoàn toàn đường về đích', () => {
  const s = createInitialState(7)
  // Dựng hàng tường ngang gần kín hàng 0: (0,0), (0,2), (0,4)
  s.walls = [
    { r: 0, c: 0, dir: 'H', side: RED },
    { r: 0, c: 2, dir: 'H', side: RED },
    { r: 0, c: 4, dir: 'H', side: RED },
  ]
  // Chặn nốt lối duy nhất ở cột 6 bằng tường dọc (0,5)
  assert.equal(canPlaceWall(s, 0, 5, 'V', RED), false)
  assert.equal(shortestPathLength(7, s.walls, s.pawns[BLUE], 6) > 0, true)
})

test('đặt tường hợp lệ giảm số tường còn lại và đổi lượt', () => {
  const s = createInitialState(7)
  const next = applyWallPlacement(s, 2, 2, 'H')
  assert.ok(next)
  assert.equal(next.walls.length, 1)
  assert.equal(next.wallsLeft[RED], 5)
  assert.equal(next.turn, BLUE)
})

test('về tới hàng đối diện thì thắng ngay', () => {
  const s = createInitialState(7)
  s.pawns[RED] = { r: 1, c: 3 }
  s.pawns[BLUE] = { r: 3, c: 3 }
  const next = applyPawnMove(s, 0, 3)
  assert.ok(next)
  assert.equal(next.done, true)
  assert.equal(next.winner, RED)
})

test('AI chọn được hành động hợp lệ ở cả Dễ và Khó', () => {
  const s = createInitialState(7, BLUE)
  for (const lvl of ['de', 'kho']) {
    const act = chooseBotMove(s, lvl)
    assert.ok(act)
    const next =
      act.type === 'move'
        ? applyPawnMove(s, act.r, act.c)
        : applyWallPlacement(s, act.r, act.c, act.dir)
    assert.ok(next)
  }
})
