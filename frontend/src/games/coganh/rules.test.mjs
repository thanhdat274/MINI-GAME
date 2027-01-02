import test from 'node:test'
import assert from 'node:assert/strict'
import {
  RED,
  BLUE,
  POINTS,
  MAX_QUIET_MOVES,
  NEIGHBORS,
  EDGES,
  indexOf,
  hasDiagonals,
  createInitialState,
  countPieces,
  getLegalMoves,
  getTurnMoves,
  applyMove,
  chooseBotMove,
} from './rules.mjs'

function makeState(pieces, turn = RED, extra = {}) {
  const board = Array(POINTS).fill(null)
  for (const [r, c, side] of pieces) {
    board[indexOf(r, c)] = side
  }
  return {
    board,
    turn,
    lastMove: null,
    quietMoves: 0,
    movesCount: 0,
    done: false,
    winner: null,
    ...extra,
  }
}

test('board connectivity follows 5x5 Cờ gánh geometry', () => {
  // Trung tâm (2,2) có (2+2)%2===0 -> 8 hàng xóm (4 thẳng + 4 chéo)
  const center = indexOf(2, 2)
  assert.equal(hasDiagonals(center), true)
  assert.equal(NEIGHBORS[center].length, 8)

  // Điểm (0,1) có (0+1)%2===1 -> chỉ 3 hàng xóm thẳng, không chéo
  const topEdgeOdd = indexOf(0, 1)
  assert.equal(hasDiagonals(topEdgeOdd), false)
  assert.deepEqual(
    [...NEIGHBORS[topEdgeOdd]].sort((a, b) => a - b),
    [indexOf(0, 0), indexOf(0, 2), indexOf(1, 1)].sort((a, b) => a - b)
  )

  // Góc (0,0) có (0+0)%2===0 -> 3 hàng xóm: (0,1), (1,0), (1,1)
  const corner = indexOf(0, 0)
  assert.deepEqual(
    [...NEIGHBORS[corner]].sort((a, b) => a - b),
    [indexOf(0, 1), indexOf(1, 0), indexOf(1, 1)].sort((a, b) => a - b)
  )

  // Quan hệ kề phải đối xứng và tổng cạnh = 20 ngang + 20 dọc + 16 chéo = 56
  assert.equal(EDGES.length, 56)
  for (let a = 0; a < POINTS; a++) {
    for (const b of NEIGHBORS[a]) {
      assert.ok(NEIGHBORS[b].includes(a), `edge ${a}-${b} should be symmetric`)
    }
  }
})

test('initial setup has symmetric 8v8 pieces', () => {
  const state = createInitialState()
  assert.deepEqual(countPieces(state.board), { R: 8, B: 8 })
  assert.equal(state.turn, RED)
  assert.equal(state.done, false)

  // Đỏ ở hàng 4 (0..4), hàng 3 (0,4), hàng 2 (4)
  for (const idx of [20, 21, 22, 23, 24, 15, 19, 14]) {
    assert.equal(state.board[idx], RED)
  }
  // Xanh ở hàng 0 (0..4), hàng 1 (0,4), hàng 2 (0)
  for (const idx of [0, 1, 2, 3, 4, 5, 9, 10]) {
    assert.equal(state.board[idx], BLUE)
  }
})

test('illegal moves are rejected', () => {
  const state = createInitialState()
  // Đi quân đối phương
  assert.equal(applyMove(state, indexOf(0, 0), indexOf(1, 1)), null)
  // Đi vào ô đã có quân
  assert.equal(applyMove(state, indexOf(4, 0), indexOf(4, 1)), null)
  // Đi chéo từ điểm lẻ (4,1) lên (3,2) không được phép
  assert.equal(applyMove(state, indexOf(4, 1), indexOf(3, 2)), null)
  // Đi quá 1 bước
  assert.equal(applyMove(state, indexOf(4, 2), indexOf(2, 2)), null)
})

test('Gánh capture along orthogonal axis (horizontal & vertical)', () => {
  // Đỏ đi từ (3,2) vào (2,2), kẹp hai quân Xanh ở (2,1) và (2,3) -> lật cả 2
  const state = makeState([
    [3, 2, RED],
    [2, 1, BLUE],
    [2, 3, BLUE],
    [0, 0, BLUE], // giữ lại 1 quân xanh để chưa kết thúc ngay
  ], RED)

  const next = applyMove(state, indexOf(3, 2), indexOf(2, 2))
  assert.ok(next)
  assert.equal(next.board[indexOf(2, 1)], RED)
  assert.equal(next.board[indexOf(2, 3)], RED)
  assert.deepEqual(
    [...next.lastMove.ganh].sort((a, b) => a - b),
    [indexOf(2, 1), indexOf(2, 3)].sort((a, b) => a - b)
  )
  assert.equal(next.quietMoves, 0)
})

test('Gánh capture along diagonal axes only on even-parity intersections', () => {
  // Đỏ đi từ (2,1) vào (2,2) (chẵn) -> Gánh cùng lúc cả 2 đường chéo (1,1)-(3,3) và (1,3)-(3,1)!
  const state = makeState([
    [2, 1, RED],
    [1, 1, BLUE],
    [3, 3, BLUE],
    [1, 3, BLUE],
    [3, 1, BLUE],
    [0, 0, BLUE],
  ], RED)

  const next = applyMove(state, indexOf(2, 1), indexOf(2, 2))
  assert.ok(next)
  for (const [r, c] of [[1, 1], [3, 3], [1, 3], [3, 1]]) {
    assert.equal(next.board[indexOf(r, c)], RED)
  }
  assert.equal(next.lastMove.ganh.length, 4)

  // Ở điểm lẻ (2,1), đường chéo không nối nên KHÔNG gánh chéo (1,0)-(3,2)
  const oddState = makeState([
    [2, 2, RED],
    [1, 0, BLUE],
    [3, 2, BLUE],
    [0, 4, BLUE],
  ], RED)
  const oddNext = applyMove(oddState, indexOf(2, 2), indexOf(2, 1))
  assert.ok(oddNext)
  assert.equal(oddNext.board[indexOf(1, 0)], BLUE)
  assert.equal(oddNext.board[indexOf(3, 2)], BLUE)
  assert.equal(oddNext.lastMove.ganh.length, 0)
})

test('Vây / Chẹt capture flips surrounded enemy component with zero liberties', () => {
  // Xanh ở góc (0,0) có 3 hàng xóm: (0,1), (1,0), (1,1).
  // Đỏ đã chặn (0,1) và (1,0), nay đi từ (2,2) vào (1,1) -> vây kín (0,0)!
  const state = makeState([
    [0, 0, BLUE],
    [0, 1, RED],
    [1, 0, RED],
    [2, 2, RED],
    [4, 4, BLUE], // quân xanh khác vẫn còn đất thở
  ], RED)

  const next = applyMove(state, indexOf(2, 2), indexOf(1, 1))
  assert.ok(next)
  assert.equal(next.board[indexOf(0, 0)], RED)
  assert.deepEqual(next.lastMove.vay, [indexOf(0, 0)])
  assert.equal(next.board[indexOf(4, 4)], BLUE)
})

test('Vây capture flips multi-piece enemy component when entire group is boxed in', () => {
  // Hai quân Xanh liên thông ở (0,0) và (0,1).
  // Các hàng xóm ngoài cụm là (1,0), (1,1), (0,2).
  // Đỏ đã chặn (1,0) và (0,2), nay đi từ (2,1) vào (1,1) -> cả cụm (0,0)-(0,1) hết nước đi!
  const state = makeState([
    [0, 0, BLUE],
    [0, 1, BLUE],
    [1, 0, RED],
    [0, 2, RED],
    [2, 1, RED],
    [4, 4, BLUE],
  ], RED)

  const next = applyMove(state, indexOf(2, 1), indexOf(1, 1))
  assert.ok(next)
  assert.equal(next.board[indexOf(0, 0)], RED)
  assert.equal(next.board[indexOf(0, 1)], RED)
  assert.deepEqual(
    [...next.lastMove.vay].sort((a, b) => a - b),
    [indexOf(0, 0), indexOf(0, 1)].sort((a, b) => a - b)
  )
})

test('win condition triggers when opponent loses last pieces', () => {
  const state = makeState([
    [3, 2, RED],
    [2, 1, BLUE],
    [2, 3, BLUE],
  ], RED)

  const next = applyMove(state, indexOf(3, 2), indexOf(2, 2))
  assert.ok(next)
  assert.equal(next.done, true)
  assert.equal(next.winner, RED)
  assert.deepEqual(countPieces(next.board), { R: 3, B: 0 })
})

test('draw condition triggers after 100 quiet moves without capture', () => {
  const state = makeState([
    [0, 0, BLUE],
    [4, 4, RED],
  ], RED, { quietMoves: MAX_QUIET_MOVES - 1, movesCount: MAX_QUIET_MOVES - 1 })

  const next = applyMove(state, indexOf(4, 4), indexOf(4, 3))
  assert.ok(next)
  assert.equal(next.done, true)
  assert.equal(next.winner, null)
  assert.equal(next.quietMoves, MAX_QUIET_MOVES)
})

test('bot returns valid legal moves across all difficulty levels and spots winning Gánh', () => {
  const initial = createInitialState()
  for (const level of ['de', 'vua', 'kho']) {
    const move = chooseBotMove(initial, level)
    assert.ok(move, `level ${level} should return a move`)
    const legal = getLegalMoves(initial.board, initial.turn)
    assert.ok(
      legal.some(m => m.from === move.from && m.to === move.to),
      `level ${level} move must be legal`
    )
    assert.ok(applyMove(initial, move.from, move.to))
  }

  // Thế thắng ngay bằng nước Gánh cho máy (BLUE)
  const winningForBlue = makeState([
    [1, 2, BLUE],
    [2, 1, RED],
    [2, 3, RED],
  ], BLUE)

  for (const level of ['vua', 'kho']) {
    const move = chooseBotMove(winningForBlue, level)
    assert.deepEqual(move, { from: indexOf(1, 2), to: indexOf(2, 2) })
  }
})

// Đỏ dời quân giữa (2,2) ra (3,2), để lại khe giữa hai quân Đỏ (2,1) và (2,3).
const gap = [[2, 1, RED], [2, 2, RED], [2, 3, RED], [1, 2, BLUE], [0, 0, BLUE], [4, 4, RED]]

test('thế mở: dời quân ra để lại khe gánh thì đối phương bắt buộc phải gánh', () => {
  const next = applyMove(makeState(gap, RED, { open: true }), indexOf(2, 2), indexOf(3, 2))
  assert.deepEqual(next.forced, [{ from: indexOf(1, 2), to: indexOf(2, 2) }])
  assert.deepEqual(getTurnMoves(next), next.forced)
  assert.equal(applyMove(next, indexOf(0, 0), indexOf(0, 1)), null)
  for (const level of ['de', 'vua', 'kho']) assert.deepEqual(chooseBotMove(next, level), next.forced[0])

  const after = applyMove(next, indexOf(1, 2), indexOf(2, 2))
  assert.equal(after.lastMove.ganh.length, 2)
  assert.deepEqual(after.forced, [])
  assert.equal(after.open, true)
})

test('tắt thế mở thì được đi tự do', () => {
  const next = applyMove(makeState(gap), indexOf(2, 2), indexOf(3, 2))
  assert.deepEqual(next.forced, [])
  assert.ok(applyMove(next, indexOf(0, 0), indexOf(0, 1)))
})

test('nước vừa ăn quân không phải thế mở', () => {
  // Đỏ vào (3,2) gánh luôn (3,1) và (3,3).
  const state = makeState([...gap, [3, 1, BLUE], [3, 3, BLUE]], RED, { open: true })
  const next = applyMove(state, indexOf(2, 2), indexOf(3, 2))
  assert.ok(next.lastMove.captured.length > 0)
  assert.deepEqual(next.forced, [])
})

test('máy đấu máy với thế mở luôn có nước đi hợp lệ', () => {
  for (let game = 0; game < 20; game++) {
    let state = createInitialState(RED, true)
    for (let i = 0; i < 300 && !state.done; i++) {
      const move = chooseBotMove(state, i % 2 ? 'vua' : 'de')
      state = applyMove(state, move.from, move.to)
      assert.ok(state)
    }
  }
})
