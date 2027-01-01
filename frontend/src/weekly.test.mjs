import test from 'node:test'
import assert from 'node:assert/strict'
import { ruleOf, weekOf } from './weekly.mjs'

test('tuần đổi đúng 0 giờ thứ Hai giờ Việt Nam', () => {
  const monday = Date.parse('2027-01-04T00:00:00+07:00')
  assert.equal(weekOf(monday), weekOf(monday - 1) + 1)
  assert.equal(weekOf(monday + 7 * 86400000 - 1), weekOf(monday))
  assert.equal(ruleOf([0, 0, 0], 7), 1)
})
