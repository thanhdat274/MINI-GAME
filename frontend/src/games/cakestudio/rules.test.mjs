import test from 'node:test'
import assert from 'node:assert/strict'
import { createState, matchesOrder, serveCake, setLayer, tickGame } from './rules.mjs'

test('createState initializes shift and endless modes properly', () => {
  const s1 = createState('shift', () => 0.1)
  assert.equal(s1.timeLeft, 90)
  assert.equal(s1.lives, null)

  const s2 = createState('endless', () => 0.1)
  assert.equal(s2.timeLeft, null)
  assert.equal(s2.lives, 3)
})

test('serving matching cake increases score, served, and streak', () => {
  let s = createState('shift', () => 0.2)
  const ord = s.order
  s = setLayer(s, 'base', ord.base)
  s = setLayer(s, 'frosting', ord.frosting)
  s = setLayer(s, 'topping', ord.topping)
  s = setLayer(s, 'topper', ord.topper)
  assert.equal(matchesOrder(s.draft, s.order), true)

  s = serveCake(s, () => 0.5)
  assert.equal(s.served, 1)
  assert.equal(s.streak, 1)
  assert.ok(s.score >= 100)
  assert.equal(s.draft.base, null)
})

test('serving wrong cake in endless mode costs a life and ends at 0', () => {
  let s = createState('endless', () => 0.1)
  s.lives = 1
  s = serveCake(s, () => 0.5)
  assert.equal(s.lives, 0)
  assert.equal(s.over, true)
  assert.equal(s.lastEvent, 'miss')
})

test('tickGame ends shift mode when timeLeft reaches 0', () => {
  let s = createState('shift', () => 0.1)
  s.timeLeft = 0.1
  s = tickGame(s, 0.15, () => 0.5)
  assert.equal(s.timeLeft, 0)
  assert.equal(s.over, true)
})

test('Đơn VIP bánh 2 tầng thưởng điểm ×3 khi giao đúng', () => {
  let s = createState('shift', () => 0.85) // >= 0.75 -> VIP
  assert.equal(s.order.vip, true)
  assert.ok(s.order.tier2)

  s = setLayer(s, 'base', s.order.base)
  s = setLayer(s, 'frosting', s.order.frosting)
  s = setLayer(s, 'topping', s.order.topping)
  s = setLayer(s, 'topper', s.order.topper)
  // Thiếu tầng 2 -> chưa khớp
  assert.equal(matchesOrder(s.draft, s.order), false)

  s = setLayer(s, 'tier2', s.order.tier2)
  assert.equal(matchesOrder(s.draft, s.order), true)

  const served = serveCake(s, () => 0.1)
  // (100 + 50 speedBonus) * 3 = 450
  assert.equal(served.score, 450)
  assert.equal(served.served, 1)
})

test('Chế độ Tự do sáng tạo không giới hạn thời gian hay đơn hàng', () => {
  let s = createState('free', () => 0.5)
  assert.equal(s.mode, 'free')
  assert.equal(s.timeLeft, null)
  assert.equal(s.lives, null)
  assert.equal(s.order, null)

  s = setLayer(s, 'base', 'vanilla')
  s = setLayer(s, 'tier2', 'strawberry')
  s = tickGame(s, 0.2, () => 0.5)
  assert.equal(s.over, false)
  assert.equal(s.draft.tier2, 'strawberry')
})
