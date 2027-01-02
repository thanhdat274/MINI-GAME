import test from 'node:test'
import assert from 'node:assert/strict'
import {
  TEAS,
  TOPPINGS,
  generateOrder,
  createEmptyCup,
  evaluateDrink,
  calculateOrderReward,
  createInitialState,
  isRushHour,
} from './rules.mjs'

test('generateOrder produces valid tea, sugar, ice, and toppings', () => {
  const order = generateOrder(5, () => 0.5)
  assert.ok(TEAS.some(t => t.id === order.tea))
  assert.ok([0, 50, 100].includes(order.sugar))
  assert.ok([0, 50, 100].includes(order.ice))
  assert.ok(order.toppings.length >= 1 && order.toppings.length <= 2)
  assert.ok(order.toppings.every(id => TOPPINGS.some(t => t.id === id)))
})

test('evaluateDrink checks exact match and reports missing parts', () => {
  const order = { tea: 'matcha', sugar: 50, ice: 100, toppings: ['boba', 'cheese'] }
  const goodCup = { tea: 'matcha', sugar: 50, ice: 100, toppings: ['cheese', 'boba'] }
  assert.deepEqual(evaluateDrink(order, goodCup), { exact: true, missing: [] })

  const badCup = { tea: 'taro', sugar: 0, ice: 100, toppings: ['boba'] }
  const res = evaluateDrink(order, badCup)
  assert.equal(res.exact, false)
  assert.deepEqual(res.missing, ['cốt trà', 'mức đường', 'topping'])
})

test('calculateOrderReward includes base, tip, and combo bonus', () => {
  const r = calculateOrderReward({ patienceRatio: 0.8, combo: 3 })
  assert.equal(r.base, 100)
  assert.equal(r.tip, 40)
  assert.equal(r.comboBonus, 60)
  assert.equal(r.total, 200)
})

test('createInitialState configures shift and endless modes', () => {
  const shift = createInitialState('shift')
  assert.equal(shift.timeLeft, 90)
  assert.equal(shift.lives, null)

  const endless = createInitialState('endless')
  assert.equal(endless.timeLeft, null)
  assert.equal(endless.lives, 3)
  assert.deepEqual(endless.cup, createEmptyCup())
})

test('VIP customer orders 2 toppings and gets 3x tip; Rush Hour multiplies total by 1.5x', () => {
  const vipOrder = generateOrder(0, () => 0.5, { forceVip: true })
  assert.equal(vipOrder.vip, true)
  assert.ok(vipOrder.customer.startsWith('👑'))
  assert.equal(vipOrder.toppings.length, 2)

  const vipReward = calculateOrderReward({ patienceRatio: 0.8, combo: 2, vip: true, rushHour: false })
  assert.equal(vipReward.tip, 40 * 3)
  assert.equal(vipReward.total, 100 + 120 + 40)

  const rushReward = calculateOrderReward({ patienceRatio: 0.8, combo: 2, vip: false, rushHour: true })
  assert.equal(rushReward.total, Math.round((100 + 40 + 40) * 1.5))

  assert.equal(isRushHour({ mode: 'shift', timeLeft: 40, served: 0 }), false)
  assert.equal(isRushHour({ mode: 'shift', timeLeft: 30, served: 0 }), true)
  assert.equal(isRushHour({ mode: 'endless', timeLeft: null, served: 5 }), false)
  assert.equal(isRushHour({ mode: 'endless', timeLeft: null, served: 6 }), true)
})
