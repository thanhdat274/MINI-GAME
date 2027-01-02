import test from 'node:test'
import assert from 'node:assert/strict'
import { scoreHit, createMatch, applyThrow, botChooseAim } from './rules.mjs'

test('scoreHit tính đúng điểm tâm 50, vòng 25, Triple 20, Double 20 và ra ngoài', () => {
  assert.equal(scoreHit(0, 0).points, 50)
  assert.equal(scoreHit(0.1, 0).points, 25)
  assert.equal(scoreHit(0, -0.58).points, 60) // Triple 20
  assert.equal(scoreHit(0, -0.95).points, 40) // Double 20
  assert.equal(scoreHit(0, -0.35).points, 20) // Single 20
  assert.equal(scoreHit(1.2, 0).points, 0) // Miss
})

test('applyThrow trừ điểm đúng và đổi lượt sau 3 phi tiêu', () => {
  let st = createMatch(301, 'pvp', ['An', 'Bình'])
  st = applyThrow(st, scoreHit(0, -0.35), 0, -0.35) // 20
  assert.equal(st.players[0].score, 281)
  assert.equal(st.dartsLeft, 2)
  assert.equal(st.turn, 0)

  st = applyThrow(st, scoreHit(0, -0.35), 0, -0.35) // 20
  st = applyThrow(st, scoreHit(0, -0.35), 0, -0.35) // 20
  assert.equal(st.players[0].score, 241)
  assert.equal(st.turn, 1)
  assert.equal(st.dartsLeft, 3)
})

test('applyThrow xử lý Bust hoàn điểm về đầu lượt và thắng khi về đúng 0', () => {
  let st = createMatch(301, 'bot')
  st.players[0].score = 30
  st.turnStartScore = 30

  // Ném 50 -> quá điểm (Bust), hoàn về 30 và đổi lượt sang máy
  const busted = applyThrow(st, scoreHit(0, 0), 0, 0)
  assert.equal(busted.busted, true)
  assert.equal(busted.players[0].score, 30)
  assert.equal(busted.turn, 1)

  // Ném đúng 20 + 10 -> về 0 thắng ngay
  st.players[0].score = 20
  st.turnStartScore = 20
  const won = applyThrow(st, scoreHit(0, -0.35), 0, -0.35)
  assert.equal(won.winner, 0)
  assert.equal(won.players[0].score, 0)
})

test('botChooseAim trả về tọa độ hợp lệ', () => {
  const aim = botChooseAim(120, () => 0.5)
  assert.ok(Number.isFinite(aim.nx) && Number.isFinite(aim.ny))
})
