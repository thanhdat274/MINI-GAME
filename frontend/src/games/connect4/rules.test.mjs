import test from 'node:test'
import assert from 'node:assert/strict'
import { COLS, ROWS, bestAction, bestMove, createGame, dropDisc, popDisc, validCols } from './rules.mjs'

test('thả xu rơi xuống đáy cột và đổi lượt', () => {
  let g = createGame()
  g = dropDisc(g, 3)
  assert.equal(g.board[ROWS - 1][3], 1)
  assert.equal(g.turn, 2)
  g = dropDisc(g, 3)
  assert.equal(g.board[ROWS - 2][3], 2)
  assert.equal(g.turn, 1)
})

test('không cho thả vào cột đã đầy', () => {
  let g = createGame()
  for (let i = 0; i < ROWS; i++) g = dropDisc(g, 0)
  assert.equal(validCols(g.board).includes(0), false)
  assert.equal(dropDisc(g, 0), null)
})

test('phát hiện thắng ngang, dọc và chéo', () => {
  // Thắng ngang
  let g = createGame()
  for (let c = 0; c < 4; c++) {
    g = dropDisc(g, c)
    if (c < 3) g = dropDisc(g, c)
  }
  assert.equal(g.winner, 1)
  assert.equal(g.winLine.length, 4)

  // Thắng dọc
  let v = createGame()
  for (let i = 0; i < 4; i++) {
    v = dropDisc(v, 2)
    if (i < 3) v = dropDisc(v, 3)
  }
  assert.equal(v.winner, 1)
  assert.equal(v.winLine.length, 4)

  // Thắng chéo
  let d = createGame()
  const seq = [0, 1, 1, 2, 2, 3, 2, 3, 3, 5, 3]
  for (const col of seq) d = dropDisc(d, col)
  assert.equal(d.winner, 1)
  assert.equal(d.winLine.length, 4)
})

test('AI chặn nước thắng ngay lập tức và tự ăn nước thắng', () => {
  // P1 có 3 xu liên tiếp ở đáy: 0, 1, 2 -> AI (P2) phải chặn cột 3
  let g = createGame()
  g = dropDisc(g, 0) // P1
  g = dropDisc(g, 6) // P2
  g = dropDisc(g, 1) // P1
  g = dropDisc(g, 6) // P2
  g = dropDisc(g, 2) // P1
  assert.equal(bestMove(g, 'hard'), 3)
  assert.equal(bestMove(g, 'medium'), 3)

  // AI (P2) có sẵn 3 xu ở cột 6 -> AI phải thả cột 6 để thắng
  g = dropDisc(g, 6) // P2 (cột 6 có 3 xu)
  g = dropDisc(g, 5) // P1
  assert.equal(bestMove(g, 'hard'), 6)
  assert.equal(COLS, 7)
})

test('chế độ Rút xu đáy (popout) tụt cột xuống 1 ô và phát hiện thắng/hòa', () => {
  let g = createGame('popout')
  // P1 đặt ở đáy cột 0, 1, 2; cột 3 có P2 ở đáy và P1 ở trên nó
  g.board[ROWS - 1][0] = 1
  g.board[ROWS - 1][1] = 1
  g.board[ROWS - 1][2] = 1
  g.board[ROWS - 1][3] = 2
  g.board[ROWS - 2][3] = 1
  g.turn = 2

  // P2 không được rút xu của P1 ở cột 0
  assert.equal(popDisc(g, 0), null)

  // P2 rút xu của mình ở cột 3 -> xu P1 rơi xuống đáy cột 3 -> P1 thắng!
  const next = popDisc(g, 3)
  assert.equal(next.board[ROWS - 1][3], 1)
  assert.equal(next.board[ROWS - 2][3], 0)
  assert.equal(next.winner, 1)
})

test('AI tận dụng nước rút xu đáy để thắng ngay lập tức', () => {
  const g2 = createGame('popout')
  // Hàng ROWS-2 có 3 xu P2 ở cột 0,1,2; cột 3 có đáy=2, ROWS-2=1, ROWS-3=2.
  // Hàng ROWS-1 có [2, 1, 1, 2] để khi rút cột 3 không tạo 4 xu cho P1.
  // Khi P2 rút cột 3: cột 3 tụt xuống -> hàng ROWS-2 thành [2, 2, 2, 2] -> P2 thắng ngay!
  g2.board[ROWS - 1][0] = 2
  g2.board[ROWS - 1][1] = 1
  g2.board[ROWS - 1][2] = 1
  g2.board[ROWS - 2][0] = 2
  g2.board[ROWS - 2][1] = 2
  g2.board[ROWS - 2][2] = 2
  g2.board[ROWS - 1][3] = 2
  g2.board[ROWS - 2][3] = 1
  g2.board[ROWS - 3][3] = 2
  g2.turn = 2

  const act = bestAction(g2, 'medium')
  assert.deepEqual(act, { type: 'pop', col: 3 })
})
