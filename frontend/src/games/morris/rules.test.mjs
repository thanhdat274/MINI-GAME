import test from 'node:test'
import assert from 'node:assert/strict'
import {
  RED,
  BLUE,
  createInitialState,
  applyPlace,
  applyMove,
  applyRemove,
  getRemovableIndices,
  getValidDestinations,
  chooseBotAction,
} from './rules.mjs'

test('khởi tạo 24 giao điểm trống và 9 quân trên tay mỗi bên', () => {
  const s = createInitialState()
  assert.equal(s.board.length, 24)
  assert.equal(s.inHand[RED], 9)
  assert.equal(s.inHand[BLUE], 9)
  assert.equal(s.turn, RED)
})

test('tạo hàng 3 (Mill) kích hoạt ăn quân và ưu tiên ăn quân ngoài hàng 3', () => {
  let s = createInitialState(RED)
  // Đỏ đặt 0, 1; Xanh đặt 8, 9, 10 (1 mill) và 16 (ngoài mill)
  s.board[0] = RED
  s.board[1] = RED
  s.board[8] = BLUE
  s.board[9] = BLUE
  s.board[10] = BLUE
  s.board[16] = BLUE
  s.inHand[RED] = 7
  s.inHand[BLUE] = 5

  // Đỏ đặt vào 2 -> tạo mill [0,1,2]
  s = applyPlace(s, 2)
  assert.ok(s)
  assert.equal(s.pendingRemove, true)
  assert.equal(s.turn, RED)

  // Chỉ được phép ăn quân 16 (không nằm trong mill)
  const removable = getRemovableIndices(s.board, BLUE)
  assert.deepEqual(removable, [16])
  assert.equal(applyRemove(s, 8), null)

  s = applyRemove(s, 16)
  assert.ok(s)
  assert.equal(s.board[16], null)
  assert.equal(s.pendingRemove, false)
  assert.equal(s.turn, BLUE)
})

test('khi còn đúng 3 quân và hết quân trên tay được nhảy tự do', () => {
  const s = createInitialState(RED)
  s.inHand[RED] = 0
  s.inHand[BLUE] = 0
  s.board[0] = RED
  s.board[4] = RED
  s.board[8] = RED
  s.board[16] = BLUE
  s.board[18] = BLUE
  s.board[20] = BLUE
  s.board[22] = BLUE

  const dests = getValidDestinations(s, 0)
  // 24 - 7 quân trên bàn = 17 ô trống bất kỳ
  assert.equal(dests.length, 17)
  const next = applyMove(s, 0, 12)
  assert.ok(next)
  assert.equal(next.board[12], RED)
})

test('đối thủ còn dưới 3 quân thì thắng ngay', () => {
  const s = createInitialState(RED)
  s.inHand[RED] = 0
  s.inHand[BLUE] = 0
  s.board[0] = RED
  s.board[1] = RED
  s.board[3] = RED
  s.board[16] = BLUE
  s.board[18] = BLUE
  s.board[20] = BLUE

  // Đỏ trượt từ 3 -> 2 tạo mill [0,1,2]
  const s1 = applyMove(s, 3, 2)
  assert.equal(s1.pendingRemove, true)
  const s2 = applyRemove(s1, 16)
  assert.equal(s2.done, true)
  assert.equal(s2.winner, RED)
  assert.equal(s2.reason, 'less_than_3')
})

test('AI chọn được nước đi hợp lệ ở Dễ và Khó', () => {
  const s = createInitialState(BLUE)
  for (const lvl of ['de', 'kho']) {
    const act = chooseBotAction(s, lvl)
    assert.ok(act)
    assert.equal(act.type, 'place')
    assert.ok(applyPlace(s, act.idx))
  }
})
