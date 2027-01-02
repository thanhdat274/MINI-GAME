import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MIN_WIDTH,
  MAX_WIDTH,
  clampWidth,
  calcShapeMatch,
  generatePotteryOrder,
  evaluatePottery,
  buildVasePath,
} from './rules.mjs'

test('clampWidth giới hạn đúng trong [MIN_WIDTH, MAX_WIDTH]', () => {
  assert.equal(clampWidth(5), MIN_WIDTH)
  assert.equal(clampWidth(120), MAX_WIDTH)
  assert.equal(clampWidth(45.6), 46)
})

test('calcShapeMatch trả về 100 khi giống hệt và giảm khi lệch', () => {
  const s = [24, 34, 68, 56, 36]
  assert.equal(calcShapeMatch(s, s), 100)
  const diff = calcShapeMatch([30, 34, 68, 56, 36], s)
  assert.ok(diff > 90 && diff < 100)
})

test('evaluatePottery chấm đạt khi khớp >= 85%, đúng men và đúng hoa văn', () => {
  const order = generatePotteryOrder(0, () => 0.2)
  const okRes = evaluatePottery(order, {
    shape: [...order.shape],
    glaze: order.glaze,
    pattern: order.pattern,
  })
  assert.equal(okRes.passed, true)
  assert.equal(okRes.match, 100)
  assert.ok(okRes.score >= 100)

  const wrongGlaze = evaluatePottery(order, {
    shape: [...order.shape],
    glaze: order.glaze === 'lam' ? 'ngoc' : 'lam',
    pattern: order.pattern,
  })
  assert.equal(wrongGlaze.passed, false)
  assert.equal(wrongGlaze.glazeOk, false)
})

test('buildVasePath sinh chuỗi SVG path hợp lệ', () => {
  const d = buildVasePath([24, 34, 68, 56, 36])
  assert.ok(d.startsWith('M '))
  assert.ok(d.endsWith(' Z'))
})
