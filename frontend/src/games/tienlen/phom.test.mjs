import test from 'node:test'
import assert from 'node:assert/strict'
import * as p from './phom.mjs'

const S = { b: 0, c: 1, r: 2, h: 3 }
// '3b' là 3 bích, 'Kh' là K cơ.
const card = s => { const v = { A: 1, J: 11, Q: 12, K: 13 }[s.slice(0, -1)] || Number(s.slice(0, -1)); return ((v + 10) % 13) * 4 + S[s.at(-1)] }
const cards = text => text.split(' ').map(card)
const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647

test('nhận dạng phỏm, A nhỏ nhất, K không nối A', () => {
  assert.deepEqual(cards('Ab 2b 10c Kh').map(p.valueOf), [1, 2, 10, 13])
  for (const good of ['3b 3c 3r', '3b 3c 3r 3h', 'Ab 2b 3b', '9h 10h Jh Qh Kh']) assert.ok(p.isPhom(cards(good)), good)
  for (const bad of ['3b 3c', 'Qb Kb Ab', '3b 4c 5b', '3b 4b 6b', '3b 3c 4b']) assert.ok(!p.isPhom(cards(bad)), bad)
})

test('chia bài tốt nhất, lá đã ăn phải nằm trong phỏm', () => {
  const hand = cards('3b 4b 5b 5c 5r Kh 9c')
  assert.equal(p.arrange(hand).points, 13 + 9 + 7)
  assert.ok(p.arrange(hand, [card('3b')]).melds[0].includes(card('4b')))
  assert.equal(p.arrange(hand, [card('Kh')]), null)
})

test('gửi bài vào phỏm đã hạ, gửi nối tiếp được', () => {
  const laid = [{ melds: [cards('4b 5b 6b')] }, null]
  const off = p.sendOff(cards('8b 7b Kc'), laid)
  assert.deepEqual([off.sent.length, off.left], [2, cards('Kc')])
  // Móm thì không được gửi.
  assert.equal(p.arrange(cards('7b Kc'), [], laid).sent.length, 0)
})

const base = (hands, more) => ({ ...p.deal(hands.length, { random: seeded(5) }), hands: hands.map(h => p.sortPhom(cards(h))), ...more })

test('ăn lá vừa đánh: trả điểm, rút lá khỏi chỗ cũ, không được đánh lá đã ăn', () => {
  let g = base(['3b 3c 9h Kh Qc 7r 5h 10r Jc', '3r 8c 6h Kc Qb 2r 4h 9r Ac 5c'], { turn: 1, stage: 'drop' })
  g = p.drop(g, card('3r'))
  assert.ok(p.canEat(g))
  const ate = p.eat(g)
  assert.deepEqual([ate.gain, ate.thrown[1], ate.eaten[0]], [[1, -1], [], [card('3r')]])
  assert.ok(!p.canDrop(ate, card('3r')) && !p.canDrop(ate, card('3b')) && p.canDrop(ate, card('Kh')))
  assert.equal(p.drop(ate, card('3b')), ate)
})

test('ù thì thắng ngay, cho ăn ba lá thì đền', () => {
  const fed = [[0, 0, 0], [3, 0, 0], [0, 0, 0]]
  const g = base(['3b 3c 3r 5h 6h 7h Jc Jr 2b', 'Ab', 'Ac'], { turn: 0, stage: 'take', pile: card('Jb'), fed, thrown: [[], [], [card('Jb')]] })
  const over = p.eat(g)
  assert.equal(over.phase, 'over')
  assert.deepEqual([over.result.knock, over.result.feeder, over.gain], [true, 1, [11, -10, -1]])
})

test('bốn lượt rồi hạ bài: ít điểm nhất thắng, móm xếp chót', () => {
  let games = 0, knocks = 0
  for (let seed = 1; seed < 160; seed++) {
    const count = 2 + seed % 3, random = seeded(seed)
    let g = p.deal(count, { random })
    for (let guard = 0; g.phase === 'play' && guard < 60; guard++) {
      const view = p.viewOf(g), old = g
      assert.ok(view.hands.every((h, i) => i === view.seat ? Array.isArray(h) : typeof h === 'number') && typeof view.stock === 'number')
      g = g.stage === 'take' ? p[p.botTake(view, seed % 3, random)](g) : p.drop(g, p.botDrop(view, seed % 3, random))
      assert.notEqual(g, old)
    }
    assert.equal(g.phase, 'over')
    assert.equal(g.gain.reduce((a, b) => a + b), 0)
    games++
    if (g.result.knock) { knocks++; continue }
    assert.ok(g.turns.every(n => n === p.TURNS) && g.stock.length >= 0)
    const all = [...g.hands.flat(), ...g.laid.flatMap(l => l.melds.flat()), ...g.thrown.flat(), ...g.stock]
    assert.deepEqual([all.length, new Set(all).size], [count * 13, count * 13])
    assert.ok(g.laid.every(l => l.melds.every(p.isPhom)))
    const next = p.nextRound(g, { random })
    assert.deepEqual([next.round, next.hands[g.result.winner].length], [2, 10])
  }
  assert.ok(knocks < games / 2)
})

test('máy khó thắng máy dễ nhiều hơn', () => {
  const won = [0, 0]
  for (let seed = 1; seed < 240; seed++) {
    const random = seeded(seed * 77), levels = seed % 2 ? [2, 0] : [0, 2]
    let g = p.deal(2, { random, first: seed >> 1 & 1 })
    while (g.phase === 'play') {
      const view = p.viewOf(g), level = levels[g.turn]
      g = g.stage === 'take' ? p[p.botTake(view, level, random)](g) : p.drop(g, p.botDrop(view, level, random))
    }
    won[levels[g.result.winner] ? 1 : 0]++
  }
  assert.ok(won[1] > won[0] * 1.4, String(won))
})
