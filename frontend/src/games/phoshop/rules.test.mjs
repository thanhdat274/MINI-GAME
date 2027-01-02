import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MEATS,
  BROTHS,
  HERBS,
  SIDES,
  createEmptyBowl,
  isBowlComplete,
  generateOrder,
  checkOrder,
  scoreServedBowl,
  isRushHour,
  patienceDecayRate,
} from './rules.mjs'

test('generateOrder tạo đơn hợp lệ và giảm kiên nhẫn dần theo số tô đã phục vụ', () => {
  const o1 = generateOrder(0, () => 0.1)
  assert.ok(MEATS.some(m => m.id === o1.meat))
  assert.ok(BROTHS.some(b => b.id === o1.broth))
  assert.ok(HERBS.some(h => h.id === o1.herbs))
  assert.ok(SIDES.some(s => s.id === o1.side))
  assert.equal(o1.patienceSec, 18)

  const o2 = generateOrder(40, () => 0.5)
  assert.equal(o2.patienceSec, 10)
})

test('isBowlComplete chỉ true khi chọn đủ 4 thành phần', () => {
  const b = createEmptyBowl()
  assert.equal(isBowlComplete(b), false)
  b.meat = 'bo-tai'
  b.broth = 'bo'
  b.herbs = 'du'
  assert.equal(isBowlComplete(b), false)
  b.side = 'quay'
  assert.equal(isBowlComplete(b), true)
})

test('checkOrder phát hiện chính xác món đúng và món sai', () => {
  const order = { meat: 'bo-tai', broth: 'bo', herbs: 'du', side: 'quay' }
  assert.deepEqual(checkOrder(order, { ...order }), { ok: true, mismatches: [] })

  const wrong = checkOrder(order, { meat: 'ga-ta', broth: 'bo', herbs: 'khong', side: 'quay' })
  assert.equal(wrong.ok, false)
  assert.deepEqual(wrong.mismatches, ['Thịt', 'Hành ngò'])
})

test('scoreServedBowl tính thưởng tốc độ và combo hợp lý', () => {
  assert.equal(scoreServedBowl(1, 0), 80)
  assert.equal(scoreServedBowl(0.5, 2), 85)
  assert.equal(scoreServedBowl(0, 10), 100)
})


test('Khách Đặc Biệt gọi tô full topping và nhận tip ×3', () => {
  const vipOrder = generateOrder(3, () => 0.05)
  assert.equal(vipOrder.vip, true)
  assert.equal(vipOrder.herbs, 'du')
  assert.notEqual(vipOrder.side, 'khong')

  // Tip = 30 * 3 = 90, base = 50, combo = 0 => 140
  assert.equal(scoreServedBowl(1, 0, { vip: true }), 140)
})

test('Giờ cao điểm kích hoạt đúng lúc, tụt kiên nhẫn nhanh hơn và nhân 1.5 điểm', () => {
  assert.equal(isRushHour('shift90', 31, 0), false)
  assert.equal(isRushHour('shift90', 30, 0), true)
  assert.equal(isRushHour('endless', 90, 5), false)
  assert.equal(isRushHour('endless', 90, 6), true)
  assert.ok(patienceDecayRate(true) > patienceDecayRate(false))

  // Base 50 + tip 30 = 80 -> ×1.5 = 120
  assert.equal(scoreServedBowl(1, 0, { rushHour: true }), 120)
})
