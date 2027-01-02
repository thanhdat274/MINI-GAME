import test from 'node:test'
import assert from 'node:assert/strict'
import {
  solvedBoard,
  isSolved,
  countInversions,
  isSolvable,
  shuffleBoard,
  canMove,
  createGame,
  moveTile,
  moveByDirection,
} from './rules.mjs'

function makeRng(seed = 7) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
}

test('solvedBoard và isSolved hoạt động đúng cho 3x3, 4x4, 5x5', () => {
  for (const size of [3, 4, 5]) {
    const b = solvedBoard(size)
    assert.equal(b.length, size * size)
    assert.equal(isSolved(b), true)
    assert.equal(countInversions(b), 0)
    assert.equal(isSolvable(b, size), true)
  }
})

test('isSolvable phát hiện đúng bàn vô nghiệm cho cả kích thước lẻ và chẵn', () => {
  // 3x3 đổi chỗ 1 và 2 -> 1 nghịch thế (lẻ) -> vô nghiệm
  assert.equal(isSolvable([2, 1, 3, 4, 5, 6, 7, 8, 0], 3), false)
  // 4x4 đổi chỗ 1 và 2 với ô trống ở hàng dưới cùng -> vô nghiệm
  const unsolvable4 = solvedBoard(4)
  ;[unsolvable4[0], unsolvable4[1]] = [unsolvable4[1], unsolvable4[0]]
  assert.equal(isSolvable(unsolvable4, 4), false)
})

test('shuffleBoard luôn sinh bàn giải được 100% và chưa giải sẵn', () => {
  for (const size of [3, 4, 5]) {
    for (let seed = 1; seed <= 10; seed++) {
      const b = shuffleBoard(size, makeRng(seed * 31 + size))
      assert.equal(isSolvable(b, size), true)
      assert.equal(isSolved(b), false)
    }
  }
})

test('moveTile và moveByDirection trượt ô hợp lệ và nhận diện thắng', () => {
  const almostSolved = {
    size: 3,
    board: [1, 2, 3, 4, 5, 6, 7, 0, 8],
    moves: 0,
    status: 'playing',
  }
  assert.equal(canMove(almostSolved.board, 3, 8), true)
  assert.equal(canMove(almostSolved.board, 3, 0), false)

  // Không di chuyển ô không kề
  assert.equal(moveTile(almostSolved, 0), almostSolved)

  // Bấm mũi tên trái trượt ô 8 sang trái vào ô trống -> thắng
  const won = moveByDirection(almostSolved, 'left')
  assert.equal(won.status, 'won')
  assert.equal(won.moves, 1)
  assert.equal(isSolved(won.board), true)
})

test('createGame khởi tạo đúng trạng thái ban đầu', () => {
  const g = createGame(4, makeRng(99))
  assert.equal(g.size, 4)
  assert.equal(g.moves, 0)
  assert.equal(g.status, 'playing')
  assert.equal(isSolvable(g.board, 4), true)
})
