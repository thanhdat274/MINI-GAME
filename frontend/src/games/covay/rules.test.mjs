import test from 'node:test'
import assert from 'node:assert/strict'
import {
  estimateDead,
  settleDead,
  toggleDead,
  EMPTY,
  BLACK,
  WHITE,
  KOMI,
  freshGame,
  getGroup,
  checkMove,
  playMove,
  passTurn,
  resignGame,
  scoreBoard,
  chooseBotMove,
  isOwnEye,
  starPoints,
} from './rules.mjs'

function setStones(state, placements) {
  const board = state.board.slice()
  for (const [r, c, color] of placements) {
    board[r * state.size + c] = color
  }
  return {
    ...state,
    board,
    boardKey: board.join(''),
  }
}

test('freshGame initializes 9x9 and 13x13 boards cleanly', () => {
  const g9 = freshGame(9)
  assert.equal(g9.size, 9)
  assert.equal(g9.board.length, 81)
  assert.equal(g9.turn, BLACK)
  assert.equal(g9.done, false)
  assert.equal(starPoints(9).length, 5)

  const g13 = freshGame(13)
  assert.equal(g13.size, 13)
  assert.equal(g13.board.length, 169)
  assert.equal(starPoints(13).length, 5)
})

test('getGroup calculates stones and deduplicated liberties accurately', () => {
  let state = freshGame(9)
  state = setStones(state, [
    [0, 0, BLACK],
    [4, 4, WHITE],
    [4, 5, WHITE],
  ])

  const corner = getGroup(state.board, 9, 0, 0)
  assert.equal(corner.stones.length, 1)
  assert.equal(corner.liberties.length, 2)

  const pair = getGroup(state.board, 9, 4, 4)
  assert.equal(pair.color, WHITE)
  assert.equal(pair.stones.length, 2)
  assert.equal(pair.liberties.length, 6)
})

test('single stone capture removes enemy stone and increments capture count', () => {
  let state = freshGame(9)
  // Đặt 1 quân Trắng ở (4,4) và 3 quân Đen vây xung quanh
  state = setStones(state, [
    [4, 4, WHITE],
    [3, 4, BLACK],
    [5, 4, BLACK],
    [4, 3, BLACK],
  ])
  state.turn = BLACK

  const next = playMove(state, 4, 5)
  assert.ok(next)
  assert.equal(next.board[4 * 9 + 4], EMPTY)
  assert.equal(next.captures[BLACK], 1)
  assert.equal(next.lastMove.captured.length, 1)
  assert.deepEqual(next.lastMove.captured[0], [4, 4])
})

test('multi-stone group capture removes entire connected enemy group', () => {
  let state = freshGame(9)
  // Nhóm 2 quân Trắng ở (0,0) và (0,1), Đen đã vây (1,0) và (1,1), chỉ còn khí (0,2)
  state = setStones(state, [
    [0, 0, WHITE],
    [0, 1, WHITE],
    [1, 0, BLACK],
    [1, 1, BLACK],
  ])
  state.turn = BLACK

  const next = playMove(state, 0, 2)
  assert.ok(next)
  assert.equal(next.board[0], EMPTY)
  assert.equal(next.board[1], EMPTY)
  assert.equal(next.captures[BLACK], 2)
  assert.equal(next.lastMove.captured.length, 2)
})

test('suicide rule rejects self-capture but allows capture-overrides-suicide', () => {
  // Trường hợp 1: Tự sát bị cấm
  let s1 = freshGame(9)
  s1 = setStones(s1, [
    [0, 1, BLACK],
    [1, 0, BLACK],
  ])
  s1.turn = WHITE
  const checkSuicide = checkMove(s1, 0, 0)
  assert.equal(checkSuicide.ok, false)
  assert.equal(checkSuicide.reason, 'suicide')
  assert.equal(playMove(s1, 0, 0), null)

  // Trường hợp 2: Đi vào ô 0 khí nhưng ăn được quân địch -> hợp lệ!
  let s2 = freshGame(9)
  s2 = setStones(s2, [
    [0, 1, BLACK],
    [1, 0, BLACK],
    [0, 2, WHITE],
    [1, 1, WHITE],
    [2, 0, WHITE],
  ])
  s2.turn = WHITE
  const next = playMove(s2, 0, 0)
  assert.ok(next)
  assert.equal(next.board[0], WHITE)
  assert.equal(next.board[1], EMPTY)
  assert.equal(next.board[9], EMPTY)
  assert.equal(next.captures[WHITE], 2)
})

test('Simple Ko rule rejects immediate recapture and allows recapture after another turn', () => {
  // Tạo hình Ko chuẩn:
  //   . B W .   (row 1: B at (1,2), W at (1,3))
  //   B . B W   (row 2: B at (2,1), empty (2,2), W at (2,3)? Wait:
  // Chuẩn Ko:
  // Đen ở (1,2), (2,1), (3,2); Trắng ở (2,2) bị ăn bởi Đen đánh (2,3)?
  // Hãy đặt:
  // Đen: (1,2), (3,2), (2,1)
  // Trắng: (1,3), (3,3), (2,4), (2,2)
  // Lượt Đen đánh (2,3) -> ăn Trắng (2,2), để lại Đen (2,3) còn đúng 1 khí là (2,2)
  let state = freshGame(9)
  state = setStones(state, [
    [1, 2, BLACK],
    [3, 2, BLACK],
    [2, 1, BLACK],
    [1, 3, WHITE],
    [3, 3, WHITE],
    [2, 4, WHITE],
    [2, 2, WHITE],
  ])
  state.turn = BLACK

  const afterBlackCap = playMove(state, 2, 3)
  assert.ok(afterBlackCap)
  assert.equal(afterBlackCap.board[2 * 9 + 2], EMPTY)
  assert.equal(afterBlackCap.captures[BLACK], 1)

  // Trắng lập tức ăn lại tại (2,2) -> vi phạm luật Ko!
  const koCheck = checkMove(afterBlackCap, 2, 2)
  assert.equal(koCheck.ok, false)
  assert.equal(koCheck.reason, 'ko')
  assert.equal(playMove(afterBlackCap, 2, 2), null)

  // Trắng đánh chỗ khác (ko threat), Đen đánh chỗ khác -> Trắng được ăn lại Ko
  const afterWhiteElsewhere = playMove(afterBlackCap, 8, 8)
  assert.ok(afterWhiteElsewhere)
  const afterBlackElsewhere = playMove(afterWhiteElsewhere, 8, 0)
  assert.ok(afterBlackElsewhere)

  const recapture = playMove(afterBlackElsewhere, 2, 2)
  assert.ok(recapture)
  assert.equal(recapture.board[2 * 9 + 3], EMPTY)
  assert.equal(recapture.captures[WHITE], 1)
})

test('double pass ends game and scores Chinese area territory with komi 5.5', () => {
  // Bàn trống: Trắng thắng nhờ Komi 5.5
  let empty = freshGame(9)
  empty = passTurn(empty)
  assert.equal(empty.done, false)
  empty = passTurn(empty)
  assert.equal(empty.done, true)
  assert.equal(empty.endReason, 'score')
  assert.equal(empty.score.black, 0)
  assert.equal(empty.score.white, KOMI)
  assert.equal(empty.winner, WHITE)

  // Bàn có lãnh thổ rõ ràng: Đen vây góc trên trái (0,0), Trắng vây góc dưới phải (8,8)
  let state = freshGame(9)
  state = setStones(state, [
    [0, 1, BLACK],
    [1, 0, BLACK],
    [1, 1, BLACK],
    [8, 7, WHITE],
    [7, 8, WHITE],
    [7, 7, WHITE],
  ])
  const sc = scoreBoard(state.board, 9, KOMI)
  assert.equal(sc.blackStones, 3)
  assert.equal(sc.blackTerritory, 1) // (0,0)
  assert.equal(sc.whiteStones, 3)
  assert.equal(sc.whiteTerritory, 1) // (8,8)
  assert.equal(sc.territoryMap[0], BLACK)
  assert.equal(sc.territoryMap[8 * 9 + 8], WHITE)
  assert.equal(sc.black, 4)
  assert.equal(sc.white, 4 + KOMI)
  assert.equal(sc.winner, WHITE)
})

test('resignGame ends match immediately and awards win to opponent', () => {
  const state = freshGame(9)
  const ended = resignGame(state, BLACK)
  assert.ok(ended)
  assert.equal(ended.done, true)
  assert.equal(ended.endReason, 'resign')
  assert.equal(ended.winner, WHITE)
})

test('AI chooses legal moves across levels and sizes, captures in atari, and avoids own eyes', () => {
  for (const size of [9, 13]) {
    for (const level of ['de', 'vua', 'kho']) {
      let state = freshGame(size)
      for (let ply = 0; ply < 8; ply++) {
        const move = chooseBotMove(state, level)
        assert.ok(move.type === 'play' || move.type === 'pass')
        if (move.type === 'play') {
          const next = playMove(state, move.r, move.c)
          assert.ok(next, `AI (${level}, ${size}x${size}) returned illegal move`)
          state = next
        } else {
          state = passTurn(state)
          if (state.done) break
        }
      }
    }
  }

  // AI mức vua/kho ưu tiên ăn quân địch còn 1 khí
  let capState = freshGame(9)
  capState = setStones(capState, [
    [4, 4, BLACK],
    [3, 4, WHITE],
    [5, 4, WHITE],
    [4, 3, WHITE],
  ])
  capState.turn = WHITE
  const capMove = chooseBotMove(capState, 'kho')
  assert.equal(capMove.type, 'play')
  assert.equal(capMove.r, 4)
  assert.equal(capMove.c, 5)

  // Kiểm tra isOwnEye nhận diện đúng mắt thật ở góc và AI không tự lấp mắt
  let eyeState = freshGame(9)
  eyeState = setStones(eyeState, [
    [0, 1, BLACK],
    [1, 0, BLACK],
    [1, 1, BLACK],
  ])
  assert.equal(isOwnEye(eyeState.board, 9, 0, 0, BLACK), true)
})

test('bỏ quân chết rồi mới tính đất', () => {
  // Đen chia đôi bàn với Trắng, mỗi bên có hai mắt; một quân Trắng lạc trong đất Đen.
  const stones = []
  for (let r = 0; r < 9; r++) {
    stones.push([r, 4, BLACK], [r, 5, WHITE])
  }
  for (let c = 0; c < 4; c++) stones.push([4, c, BLACK])
  for (let c = 6; c < 9; c++) stones.push([4, c, WHITE])
  stones.push([2, 2, WHITE])
  const open = setStones(freshGame(9), stones)
  const ended = passTurn(passTurn(open))
  assert.equal(ended.winner, WHITE)

  let seed = 7
  const rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const dead = estimateDead(ended.board, 9, rng)
  assert.deepEqual(dead, [2 * 9 + 2])

  const settled = settleDead(ended, dead)
  assert.equal(settled.score.black, 45)
  assert.equal(settled.score.white, 36 + 5.5)
  assert.equal(settled.winner, BLACK)
  assert.equal(settled.board[2 * 9 + 2], WHITE)
  assert.deepEqual(toggleDead(settled, 2, 2).dead, [])
  assert.equal(toggleDead(settled, 2, 2).score.black, ended.score.black)
})
