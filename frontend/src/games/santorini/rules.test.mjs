import test from 'node:test'
import assert from 'node:assert/strict'
import {
  P1,
  P2,
  DOME,
  createInitialState,
  placeWorker,
  moveWorker,
  buildAt,
  skipExtra,
  getValidMoves,
  getValidBuilds,
  chooseBotPlace,
  chooseBotTurn,
} from './rules.mjs'

test('đặt đủ 4 thợ xây rồi chuyển sang pha di chuyển', () => {
  let s = createInitialState()
  assert.equal(s.phase, 'place')
  assert.equal(s.turn, P1)

  s = placeWorker(s, 6)
  assert.equal(s.turn, P2)
  s = placeWorker(s, 18)
  assert.equal(s.turn, P1)
  s = placeWorker(s, 8)
  assert.equal(s.turn, P2)
  s = placeWorker(s, 16)

  assert.equal(s.phase, 'move')
  assert.equal(s.turn, P1)
  assert.equal(s.workers[6], P1)
  assert.equal(s.workers[8], P1)
  assert.equal(s.workers[18], P2)
  assert.equal(s.workers[16], P2)
})

test('chỉ được leo tối đa +1 tầng, xuống bao nhiêu cũng được, không đi vào mái vòm', () => {
  let s = createInitialState()
  s.phase = 'move'
  s.turn = P1
  s.workers[12] = P1
  s.levels[12] = 0
  s.levels[7] = 1   // hợp lệ (+1)
  s.levels[13] = 2  // không hợp lệ (+2)
  s.levels[11] = DOME // không hợp lệ (mái vòm)

  const moves = getValidMoves(s, 12)
  assert.ok(moves.includes(7))
  assert.ok(!moves.includes(13))
  assert.ok(!moves.includes(11))

  // Xuống từ tầng 2 về tầng 0 hợp lệ
  s.levels[12] = 2
  s.levels[17] = 0
  assert.ok(getValidMoves(s, 12).includes(17))
})

test('leo lên tầng 3 thắng ngay lập tức', () => {
  let s = createInitialState()
  s.phase = 'move'
  s.turn = P1
  s.workers[12] = P1
  s.workers[0] = P1
  s.workers[24] = P2
  s.workers[20] = P2
  s.levels[12] = 2
  s.levels[7] = 3

  s = moveWorker(s, 12, 7)
  assert.equal(s.done, true)
  assert.equal(s.winner, P1)
  assert.equal(s.winReason, 'tower')
})

test('xây tầng hợp lệ và đổi lượt, xây lên tầng 4 thành mái vòm', () => {
  let s = createInitialState()
  s.phase = 'move'
  s.turn = P1
  s.workers[12] = P1
  s.workers[0] = P1
  s.workers[24] = P2
  s.workers[20] = P2
  s.levels[6] = 3

  s = moveWorker(s, 12, 7)
  assert.equal(s.phase, 'build')
  assert.ok(getValidBuilds(s).includes(6))

  s = buildAt(s, 6)
  assert.equal(s.levels[6], DOME)
  assert.equal(s.phase, 'move')
  assert.equal(s.turn, P2)
})

test('đối thủ hết nước đi thì người vừa đi thắng', () => {
  let s = createInitialState()
  s.phase = 'build'
  s.turn = P1
  s.movedTo = 12
  s.workers[12] = P1
  s.workers[24] = P1
  s.workers[0] = P2
  s.workers[1] = P2
  // Bao vây 2 thợ P2 ở góc trên trái (0, 1) bằng mái vòm tại 2, 5, 6, và sắp xây mái vòm tại 7
  s.levels[2] = DOME
  s.levels[5] = DOME
  s.levels[6] = DOME
  s.levels[7] = 3

  s = buildAt(s, 7)
  assert.equal(s.done, true)
  assert.equal(s.winner, P1)
  assert.equal(s.winReason, 'trapped')
})

test('bot đặt quân và chọn nước thắng ngay khi có thể', () => {
  let s = createInitialState()
  const pos = chooseBotPlace(s, 'kho')
  assert.ok(pos >= 0 && pos < 25)

  s.phase = 'move'
  s.turn = P2
  s.workers[12] = P2
  s.workers[24] = P2
  s.workers[0] = P1
  s.workers[4] = P1
  s.levels[12] = 2
  s.levels[13] = 3

  const act = chooseBotTurn(s, 'kho')
  assert.equal(act.from, 12)
  assert.equal(act.to, 13)
})


test('Thần Xây Đôi cho phép xây 2 lần mỗi lượt và không cho xây vượt tầng 3 ở cùng ô', () => {
  let s = createInitialState('double_build')
  s.phase = 'move'
  s.turn = P1
  s.workers[12] = P1
  s.workers[0] = P1
  s.workers[24] = P2
  s.workers[20] = P2
  s.levels[6] = 2

  s = moveWorker(s, 12, 7)
  assert.equal(s.phase, 'build')

  // Xây lần 1 lên ô 6 -> tầng 3, chuyển sang build2
  s = buildAt(s, 6)
  assert.equal(s.levels[6], 3)
  assert.equal(s.phase, 'build2')
  assert.equal(s.turn, P1)
  // Không được xây tiếp lên chính ô 6 vì đã đạt tầng 3
  assert.ok(!getValidBuilds(s).includes(6))
  assert.ok(getValidBuilds(s).includes(8))

  // Xây lần 2 ở ô 8 -> kết thúc lượt
  s = buildAt(s, 8)
  assert.equal(s.levels[8], 1)
  assert.equal(s.phase, 'move')
  assert.equal(s.turn, P2)
})

test('Thần Bước Đôi cho phép bước 2 lần liên tiếp hoặc bỏ qua để xây ngay', () => {
  let s = createInitialState('double_move')
  s.phase = 'move'
  s.turn = P1
  s.workers[12] = P1
  s.workers[0] = P1
  s.workers[24] = P2
  s.workers[20] = P2

  s = moveWorker(s, 12, 7)
  assert.equal(s.phase, 'move2')
  assert.equal(s.movedTo, 7)

  // Bước lần 2 từ 7 sang 8 -> chuyển sang pha build
  const stepped = moveWorker(s, 7, 8)
  assert.equal(stepped.phase, 'build')
  assert.equal(stepped.movedTo, 8)
  assert.equal(stepped.workers[8], P1)

  // Hoặc bỏ qua bước 2 để xây ngay
  const skipped = skipExtra(s)
  assert.equal(skipped.phase, 'build')
  assert.equal(skipped.movedTo, 7)
})
