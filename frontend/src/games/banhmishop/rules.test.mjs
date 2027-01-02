import test from 'node:test'
import assert from 'node:assert/strict'
import { createShift, emptyBread, isBreadComplete, checkOrder, serveBread, tickShift } from './rules.mjs'

test('createShift khởi tạo đúng chế độ Ca sáng và Vô tận', () => {
  const shift = createShift('shift', 42)
  assert.equal(shift.mode, 'shift')
  assert.equal(shift.timeLeft, 90)
  assert.equal(shift.lives, Infinity)
  assert.ok(shift.order.sauce && shift.order.filling && shift.order.veggie && shift.order.chili)

  const endless = createShift('endless', 42)
  assert.equal(endless.mode, 'endless')
  assert.equal(endless.lives, 3)
  assert.equal(endless.timeLeft, Infinity)
})

test('isBreadComplete và checkOrder hoạt động chính xác', () => {
  const shift = createShift('shift', 10)
  const empty = emptyBread()
  assert.equal(isBreadComplete(empty), false)

  const exact = {
    sauce: shift.order.sauce,
    filling: shift.order.filling,
    veggie: shift.order.veggie,
    chili: shift.order.chili,
  }
  assert.equal(isBreadComplete(exact), true)
  assert.equal(checkOrder(shift.order, exact).ok, true)

  const wrong = { ...exact, chili: exact.chili === 'cay' ? 'khong-cay' : 'cay' }
  const res = checkOrder(shift.order, wrong)
  assert.equal(res.ok, false)
  assert.deepEqual(res.mismatches, ['chili'])
})

test('serveBread cộng điểm khi đúng và phạt khi sai', () => {
  const shift = createShift('endless', 5)
  const exact = {
    sauce: shift.order.sauce,
    filling: shift.order.filling,
    veggie: shift.order.veggie,
    chili: shift.order.chili,
  }
  const good = serveBread(shift, exact)
  assert.equal(good.ok, true)
  assert.ok(good.gain >= 100)
  assert.equal(good.state.served, 1)
  assert.equal(good.state.streak, 1)

  const bad = serveBread(good.state, { sauce: 'bo', filling: 'op-la', veggie: 'du', chili: 'cay' })
  if (!bad.ok) {
    assert.equal(bad.state.lives, 2)
    assert.equal(bad.state.streak, 0)
  }
})

test('tickShift kết thúc ca khi hết giờ và trừ tim khi khách hết kiên nhẫn', () => {
  let s = createShift('shift', 3)
  s = { ...s, timeLeft: 0.1 }
  s = tickShift(s, 0.2)
  assert.equal(s.status, 'over')
  assert.equal(s.timeLeft, 0)

  let e = createShift('endless', 3)
  e = { ...e, lives: 1, order: { ...e.order, patience: 0.1 } }
  e = tickShift(e, 0.2)
  assert.equal(e.status, 'over')
  assert.equal(e.lives, 0)
})
