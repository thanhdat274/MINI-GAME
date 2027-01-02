import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateReward,
  createEmptyBouquet,
  createInitialState,
  deliverBouquet,
  evaluateBouquet,
  isBouquetComplete,
} from './rules.mjs'

test('createInitialState khởi tạo đúng cho cả 2 chế độ', () => {
  const shift = createInitialState('shift', () => 0.2)
  assert.equal(shift.timeLeft, 90)
  assert.equal(shift.lives, null)
  assert.equal(shift.status, 'playing')

  const endless = createInitialState('endless', () => 0.2)
  assert.equal(endless.timeLeft, null)
  assert.equal(endless.lives, 3)
})

test('evaluateBouquet và isBouquetComplete kiểm tra chính xác các thành phần', () => {
  const empty = createEmptyBouquet()
  assert.equal(isBouquetComplete(empty), false)

  const order = { wrap: 'kraft', flower: 'rose', green: 'baby', ribbon: 'red', maxPatience: 20 }
  const good = { wrap: 'kraft', flower: 'rose', green: 'baby', ribbon: 'red' }
  assert.equal(isBouquetComplete(good), true)
  assert.equal(evaluateBouquet(good, order).ok, true)

  const bad = { wrap: 'mint', flower: 'rose', green: 'none', ribbon: 'red' }
  const res = evaluateBouquet(bad, order)
  assert.equal(res.ok, false)
  assert.deepEqual(res.wrong, ['giấy gói', 'lá điểm'])
})

test('deliverBouquet cộng điểm, tăng combo khi đúng và trừ tim khi sai ở chế độ Vô tận', () => {
  let s = createInitialState('endless', () => 0.1)
  const matching = {
    wrap: s.order.wrap,
    flower: s.order.flower,
    green: s.order.green,
    ribbon: s.order.ribbon,
  }
  s = deliverBouquet({ ...s, bouquet: matching }, () => 0.4)
  assert.equal(s.served, 1)
  assert.equal(s.combo, 1)
  assert.ok(s.score >= 20)

  // Giao sai 3 lần sẽ hết tim
  for (let i = 0; i < 3; i++) {
    const wrongRibbon = s.order.ribbon === 'red' ? 'yellow' : 'red'
    s = deliverBouquet({
      ...s,
      bouquet: { wrap: s.order.wrap, flower: s.order.flower, green: s.order.green, ribbon: wrongRibbon },
    }, () => 0.5)
  }
  assert.equal(s.lives, 0)
  assert.equal(s.status, 'over')
})

test('calculateReward tính thưởng tốc độ và combo', () => {
  assert.equal(calculateReward(20, 20, 1), 30)
  assert.equal(calculateReward(20, 20, 3), 40)
})
