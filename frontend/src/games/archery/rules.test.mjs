import assert from 'node:assert/strict'
import test from 'node:test'
import { LEVELS, RANGES, SHAFT, botShot, chance, label, land, newMatch, rangeOf, scoreAt, shoot, shooterOf, startAim, swayAt, targetAt, windOf } from './rules.mjs'

// Ngắm bù gió để tên cắm đúng (x, y).
const at = (match, x, y = 0) => ({ x: x - windOf(match) * rangeOf(match.range).drift, y, power: 1, t: 0 })
const play = (match, scores) => scores.reduce((m, s) => shoot(m, s ? at(m, (10 - s) / 10 + 0.06) : null).match, match)

test('mười vòng điểm, vòng X và luật chạm vạch', () => {
  assert.deepEqual(scoreAt(0, 0), { score: 10, inner: true })
  assert.deepEqual(scoreAt(0.09, 0), { score: 10, inner: false })
  for (let s = 1; s <= 10; s++) assert.equal(scoreAt((10 - s) / 10 + 0.06, 0).score, s)
  assert.equal(scoreAt(0.1 + SHAFT, 0).score, 10)
  assert.equal(scoreAt(0.1 + SHAFT + 0.001, 0).score, 9)
  assert.equal(scoreAt(1 + SHAFT, 0).score, 1)
  assert.equal(scoreAt(1.05, 0).score, 0)
  assert.deepEqual([label(scoreAt(0, 0)), label(scoreAt(0.09, 0)), label(scoreAt(2, 0))], ['X', '10', 'M'])
})
test('gió làm dạt, kéo thiếu lực thì rơi thấp, trong nhà không có gió', () => {
  const shot = { x: 0, y: 0, power: 1, t: 0 }
  assert.ok(land('r70', 3, shot).x > 0.2)
  assert.ok(land('r70', -3, shot).x < -0.2)
  assert.ok(land('r70', 0, { ...shot, power: 0.9 }).y < -0.2)
  assert.equal(windOf(newMatch({ range: 'r18', seed: 5 })), 0)
  for (let n = 0; n < 60; n += 2) {
    const m = { ...newMatch({ seed: 7 }), n }
    assert.ok(Math.abs(windOf(m)) <= 4)
    assert.equal(windOf(m), windOf({ ...m, n: n + 1 }))
  }
})
test('bia chạy phải bắn đón đầu', () => {
  const { flight } = rangeOf('move')
  assert.equal(land('move', 0, { x: targetAt('move', flight), y: 0, power: 1, t: 0 }).inner, true)
  assert.equal(land('move', 0, { x: 0, y: 0, power: 1, t: 0 }).inner, false)
})
test('tay vững dần rồi mỏi, ngắm lúc đầu luôn lệch tâm', () => {
  const size = held => Math.max(...Array.from({ length: 40 }, (_, i) => { const s = swayAt('r70', held, i / 40); return Math.hypot(s.x, s.y) }))
  assert.ok(size(2500) < size(300))
  assert.ok(size(8000) > size(2500) * 2)
  for (let n = 0; n < 20; n++) assert.ok(Math.hypot(...Object.values(startAim({ seed: 3, n }))) > 0.8)
})
test('đấu hiệp: thắng hiệp 2 điểm, hòa 1, chạm 6 là thắng, người kém điểm bắn trước', () => {
  let m = play(newMatch({ seed: 1 }), [10, 9, 10, 9, 10, 9])
  assert.deepEqual([m.points, m.turn, m.ends.length], [[2, 0], 1, 2])
  m = play(m, [9, 9, 9, 9, 9, 9])
  assert.deepEqual([m.points, m.turn], [[3, 1], 1])
  m = play(m, [5, 9, 5, 9, 5, 9])
  assert.equal(m.done, false)
  m = play(m, [5, 9, 5, 9, 5, 9])
  assert.deepEqual([m.points, m.done, m.winner], [[7, 1], true, 0])
  assert.equal(shoot(m, at(m, 0)), null)
})
test('hòa 5–5 thì bắn một mũi phân định, bằng điểm thì gần tâm hơn thắng', () => {
  let m = newMatch({ seed: 2, first: 1 })
  for (let i = 0; i < 5; i++) m = play(m, [9, 9, 9, 9, 9, 9])
  assert.deepEqual([m.points, m.done, m.ends.at(-1).off, m.turn], [[5, 5], false, true, 1])
  const again = play(m, [0, 0]) // Cùng trượt thì bắn lại.
  assert.deepEqual([again.done, again.ends.length, again.ends.at(-1).off], [false, 7, true])
  m = shoot(m, at(m, 0.08)).match
  m = shoot(m, at(m, 0.03)).match
  assert.deepEqual([m.done, m.winner], [true, 0])
})
test('cộng điểm: đủ 15 mũi mới phân thắng thua, bằng nhau thì bắn phân định', () => {
  let m = newMatch({ rule: 'total', seed: 3 })
  for (let i = 0; i < 4; i++) m = play(m, m.turn ? [1, 10, 1, 10, 1, 10] : [10, 1, 10, 1, 10, 1])
  assert.deepEqual([m.done, m.points], [false, [120, 12]])
  m = play(m, [9, 9, 9, 9, 9, 9])
  assert.deepEqual([m.done, m.winner, m.points], [true, 0, [147, 39]])
  m = newMatch({ rule: 'total', seed: 3 })
  for (let i = 0; i < 5; i++) m = play(m, [8, 8, 8, 8, 8, 8])
  assert.deepEqual([m.done, m.ends.at(-1).off, m.points], [false, true, [120, 120]])
})
test('tính điểm một mình: 15 mũi, tối đa 150', () => {
  let m = newMatch({ rule: 'solo', seed: 4 })
  for (let i = 0; i < 15; i++) m = shoot(m, at(m, 0)).match
  assert.deepEqual([m.done, m.points[0], m.ends.length], [true, 150, 5])
})
test('không nhận cú bắn sai, máy khó bắn giỏi hơn máy dễ ở mọi cự ly', () => {
  const m = newMatch()
  for (const bad of [{}, { x: 0, y: 0, power: 2, t: 0 }, { x: NaN, y: 0, power: 1, t: 0 }, { x: 99, y: 0, power: 1, t: 0 }, { x: 0, y: 0, power: 0.4, t: 0 }]) assert.equal(shoot(m, bad), null)
  for (const { id } of RANGES) {
    let i = 0
    const random = () => chance('máy', id, i++)
    const average = LEVELS.map(l => { let n = 0; for (let k = 0; k < 400; k++) n += shoot({ ...newMatch({ range: id, seed: k }), n: k }, botShot({ ...newMatch({ range: id, seed: k }), n: k }, l.id, random)).hit.score; return n / 400 })
    assert.ok(average[0] < average[1] && average[1] < average[2], average.join())
    assert.ok(average[0] > 6 && average[2] > 8.8 && average[2] < 9.8, average.join())
  }
})
test('đấu đội 2–2: mỗi đội 4 mũi một hiệp, hai người luân phiên, chạm 5 là thắng', () => {
  let m = newMatch({ seed: 5, size: 2 })
  const order = []
  for (let i = 0; i < 8; i++) { order.push(shooterOf(m)); m = shoot(m, at(m, m.turn ? 0.35 : 0)).match }
  assert.deepEqual(order, [0, 1, 2, 3, 0, 1, 2, 3])
  assert.deepEqual([m.points, m.ends.length, m.turn], [[2, 0], 2, 1])
  m = play(play(m, Array(8).fill(9)), Array(8).fill(9))
  assert.deepEqual([m.points, m.done], [[4, 2], false])
  m = play(m, Array(8).fill(9))
  assert.deepEqual([m.points, m.done, m.winner], [[5, 3], true, 0])
})
test('đấu đội hòa thì mỗi người một mũi phân định, tổng bằng nhau thì xét mũi gần tâm nhất', () => {
  let m = newMatch({ seed: 6, size: 2, rule: 'total' })
  for (let i = 0; i < 4; i++) m = play(m, Array(8).fill(9))
  assert.deepEqual([m.points, m.done, m.ends.at(-1).off], [[144, 144], false, true])
  for (const far of [0.08, 0.09, 0.09, 0.02]) m = shoot(m, at(m, far)).match
  assert.deepEqual([m.done, m.winner], [true, 1])
})

test('sự nghiệp: chặng sau khó hơn, sao tính theo trung bình mỗi mũi', async () => {
  const { CAREER, RANGES, RULES, careerStars, newMatch, shoot, botShot } = await import('./rules.mjs')
  assert.equal(new Set(CAREER.map(s => s.id)).size, CAREER.length)
  CAREER.forEach((s, i) => {
    assert.ok(RANGES.some(r => r.id === s.range) && RULES.some(([id]) => id === s.rule))
    if (i) assert.ok(s.spread < CAREER[i - 1].spread)
  })
  const play = (mine, foe) => {
    let match = newMatch({ range: 'r18', rule: 'total', seed: 4 })
    while (!match.done) match = shoot(match, match.turn ? botShot(match, foe, () => 0.5) : { x: mine, y: 0, power: 1, t: 0 }).match
    return careerStars(match)
  }
  assert.equal(play(0, 2), 3)
  assert.equal(play(0.25, 2), 2)
  assert.equal(play(0.5, 2), 1)
  assert.equal(play(0.9, 0.1), 0)
})
