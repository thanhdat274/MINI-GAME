import test from 'node:test'
import assert from 'node:assert/strict'
import {
  EMPTY,
  RED,
  BLUE,
  idxOf,
  createInitialState,
  findWinningPath,
  applyMove,
  chooseBotMove,
} from './rules.mjs'

test('khởi tạo bàn 7×7 và 9×9 đúng kích thước', () => {
  const s7 = createInitialState(7)
  assert.equal(s7.board.length, 49)
  assert.equal(s7.turn, RED)

  const s9 = createInitialState(9)
  assert.equal(s9.board.length, 81)
  assert.equal(s9.done, false)
})

test('phát hiện đường nối thắng trên–dưới cho phe Đỏ', () => {
  const size = 7
  const board = new Array(size * size).fill(EMPTY)
  for (let r = 0; r < size; r++) {
    board[idxOf(r, 3, size)] = RED
  }
  const path = findWinningPath(board, size, RED)
  assert.ok(path)
  assert.equal(path.length, 7)
  assert.equal(path[0], idxOf(0, 3, size))
  assert.equal(path[path.length - 1], idxOf(6, 3, size))
})

test('phát hiện đường nối thắng trái–phải cho phe Xanh', () => {
  const size = 7
  const board = new Array(size * size).fill(EMPTY)
  for (let c = 0; c < size; c++) {
    board[idxOf(2, c, size)] = BLUE
  }
  const path = findWinningPath(board, size, BLUE)
  assert.ok(path)
  assert.equal(path.length, 7)
  assert.equal(path[0], idxOf(2, 0, size))
  assert.equal(path[path.length - 1], idxOf(2, 6, size))
})

test('không báo thắng khi các quân chỉ kề chéo không liên thông trong lưới lục giác', () => {
  const size = 7
  const board = new Array(size * size).fill(EMPTY)
  // Đường chéo (r, c) -> (r+1, c+1) không kề nhau trong hệ tọa độ axial chuẩn
  for (let i = 0; i < size; i++) {
    board[idxOf(i, i, size)] = RED
  }
  assert.equal(findWinningPath(board, size, RED), null)
})

test('applyMove cập nhật lượt và kết thúc khi nối thông', () => {
  let state = createInitialState(7)
  for (let r = 0; r < 6; r++) {
    state = applyMove(state, idxOf(r, 2, 7))
    state = applyMove(state, idxOf(r, 5, 7))
  }
  state = applyMove(state, idxOf(6, 2, 7))
  assert.equal(state.done, true)
  assert.equal(state.winner, RED)
  assert.equal(state.winPath.length, 7)
})

test('AI biết chặn nước thắng ngay của đối thủ', () => {
  const size = 7
  const state = createInitialState(size)
  for (let r = 0; r < 6; r++) {
    state.board[idxOf(r, 3, size)] = RED
  }
  state.board[idxOf(6, 2, size)] = BLUE
  state.turn = BLUE
  const move = chooseBotMove(state, 'kho')
  assert.equal(move, idxOf(6, 3, size))
})
