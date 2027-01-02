import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createGame,
  evaluateStrike,
  getBeepInterval,
  getCompassSignal,
  getPotX,
  getProximity,
  isGameOver,
  makePot,
  movePlayer,
  nextRound,
} from './rules.mjs'

test('Khởi tạo game ở 2 chế độ Lễ hội và Vô tận', () => {
  const f = createGame('festival', () => 0.5)
  assert.equal(f.mode, 'festival')
  assert.equal(f.round, 1)
  assert.equal(f.maxRounds, 10)
  assert.equal(f.lives, null)
  assert.equal(f.phase, 'peek')

  const e = createGame('endless', () => 0.2)
  assert.equal(e.mode, 'endless')
  assert.equal(e.maxRounds, null)
  assert.equal(e.lives, 3)
})

test('Di chuyển người chơi bị kẹp trong biên sân', () => {
  let g = createGame('festival', () => 0.5)
  g = movePlayer(g, -200)
  assert.equal(g.playerX, 6)
  g = movePlayer(g, 200)
  assert.equal(g.playerX, 94)
})

test('Niêu đung đưa từ vòng 4 trở đi', () => {
  const p1 = makePot(1, () => 0.5)
  assert.equal(p1.swayAmp, 0)
  assert.equal(getPotX(p1, 1000), p1.baseX)

  const p5 = makePot(5, () => 0.5)
  assert.ok(p5.swayAmp > 0)
  const x0 = getPotX(p5, 0)
  const x1 = getPotX(p5, 700)
  assert.notEqual(x0, x1)
})

test('Tín hiệu la bàn và nhịp âm thanh gần thì dồn dập hơn', () => {
  const near = getProximity(50, 51)
  const far = getProximity(10, 80)
  assert.ok(near > far)
  assert.ok(getBeepInterval(near) < getBeepInterval(far))

  assert.equal(getCompassSignal(50, 52).direction, 'center')
  assert.equal(getCompassSignal(60, 40).direction, 'left')
  assert.equal(getCompassSignal(30, 55).direction, 'right')
})

test('Đập trúng niêu thường, trúng hoàn hảo, và niêu vàng x2 điểm', () => {
  const base = createGame('festival', () => 0.5)
  const gNormal = { ...base, playerX: 50, pot: { baseX: 50, gold: false, swayAmp: 0, swaySpeed: 0, swayPhase: 0 } }
  const resPerfect = evaluateStrike(gNormal, 50, 68)
  assert.equal(resPerfect.lastResult.hit, true)
  assert.equal(resPerfect.lastResult.perfect, true)
  assert.equal(resPerfect.score, 150)
  assert.equal(resPerfect.streak, 1)

  const gGold = { ...gNormal, pot: { ...gNormal.pot, gold: true } }
  const resGold = evaluateStrike(gGold, 50, 68)
  assert.equal(resGold.lastResult.gold, true)
  assert.equal(resGold.score, 300)
  assert.equal(resGold.goldHits, 1)
})

test('Đập hụt trừ mạng ở chế độ Vô tận và kết thúc khi hết mạng', () => {
  let g = createGame('endless', () => 0.5)
  g = { ...g, playerX: 10 }
  g = evaluateStrike(g, 80, 70)
  assert.equal(g.lastResult.hit, false)
  assert.equal(g.lives, 2)
  assert.equal(isGameOver(g), false)

  g = { ...g, lives: 1 }
  g = evaluateStrike(g, 80, 70)
  assert.equal(g.lives, 0)
  assert.equal(isGameOver(g), true)
  assert.equal(nextRound(g).phase, 'over')
})

test('Chế độ Lễ hội kết thúc sau vòng 10', () => {
  let g = createGame('festival', () => 0.5)
  g = { ...g, round: 10 }
  assert.equal(isGameOver(g), true)
  assert.equal(nextRound(g).phase, 'over')
})

test('Chế độ 2 người chuyền máy luân phiên cộng điểm riêng cho từng người', () => {
  let g = createGame('versus', () => 0.5)
  assert.equal(g.turnPlayer, 0)
  assert.equal(g.maxRounds, 10)

  g = { ...g, playerX: 50, pot: { baseX: 50, gold: false, swayAmp: 0, swaySpeed: 0, swayPhase: 0, wind: 0 } }
  g = evaluateStrike(g, 50, 70)
  assert.equal(g.scores[0], 150)
  assert.equal(g.scores[1], 0)

  g = nextRound(g, () => 0.5)
  assert.equal(g.turnPlayer, 1)
  g = { ...g, playerX: 50, pot: { baseX: 50, gold: false, swayAmp: 0, swaySpeed: 0, swayPhase: 0, wind: 0 } }
  g = evaluateStrike(g, 50, 70)
  assert.equal(g.scores[1], 150)
})

test('Hiệu ứng gió thổi xuất hiện từ vòng 3 trở đi và làm lệch vị trí niêu', () => {
  const p1 = makePot(1, () => 0.5)
  assert.equal(p1.wind, 0)

  const p3 = makePot(3, () => 0.6)
  assert.notEqual(p3.wind, 0)
  assert.notEqual(getPotX(p3, 500), p3.baseX)
})
