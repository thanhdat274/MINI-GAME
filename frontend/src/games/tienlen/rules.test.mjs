import test from 'node:test'
import assert from 'node:assert/strict'
import { beats, chops, comboOf, combosOf, deal, instantOf, nextRound, pass, play, priceOf, rotten, viewOf, whyNot, INSTANT } from './rules.mjs'
import { botMove } from './bot.mjs'

const RANK = { 3:0,4:1,5:2,6:3,7:4,8:5,9:6,T:7,J:8,Q:9,K:10,A:11,2:12 }, SUIT = { b:0,c:1,r:2,o:3 }
// 'Tb' là 10 bích, '2o' là heo cơ.
const c = text => text.split(' ').filter(Boolean).map(s => RANK[s[0]] * 4 + SUIT[s[1]])
const combo = text => comboOf(c(text))
function seeded(n) { return () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296 } }
function table(hands, more = {}) {
  const game = deal(hands.length, { instant: false, ...more.rules })
  return { ...game, hands: hands.map(c), turn: 0, need: null, ...more.state }
}
const go = (game, text) => { const cards = c(text); assert.equal(whyNot(game, cards), ''); return play(game, cards) }

test('nhận dạng bộ bài', () => {
  assert.equal(combo('3b').kind, 'single')
  assert.equal(combo('3b 3o').kind, 'pair')
  assert.equal(combo('Ab Ac Ar').kind, 'triple')
  assert.equal(combo('5b 5c 5r 5o').kind, 'quad')
  assert.deepEqual([combo('Qb Kc Ar').kind, combo('Qb Kc Ar').size], ['run', 3])
  assert.deepEqual([combo('3b 3c 4b 4c 5b 5c').kind, combo('3b 3c 4b 4c 5b 5c').size], ['pairs', 3])
  for (const bad of ['Kb Ac 2r', 'Ab 2c 3r', '3b 4b', '3b 3c 4b 4c', '3b 4c 6r', 'Kb Kc Ab Ac 2b 2c', '3b 3c 4b']) assert.equal(combo(bad), null, bad)
})
test('so lớn nhỏ theo hạng rồi chất, cùng loại cùng số lá', () => {
  assert.ok(beats(combo('3o'), combo('3r')))
  assert.ok(!beats(combo('3o'), combo('4b')))
  assert.ok(beats(combo('8c 8o'), combo('8b 8r')))
  assert.ok(beats(combo('4b 5b 6o'), combo('4c 5c 6r')))
  assert.ok(!beats(combo('4b 5b 6b 7b'), combo('3c 4c 5r')))
  assert.ok(!beats(combo('2o'), combo('3b 3c')))
})
test('chặt heo và chặt hàng', () => {
  const three = combo('3b 3c 4b 4c 5b 5c'), quad = combo('6b 6c 6r 6o'), four = combo('3b 3c 4b 4c 5b 5c 6b 6c')
  for (const bomb of [three, quad, four]) assert.ok(chops(bomb, combo('2o')))
  assert.ok(!chops(three, combo('2b 2o')))
  assert.ok(chops(quad, combo('2b 2o')) && chops(four, combo('2b 2o')))
  for (const bomb of [three, quad, four]) { assert.ok(!chops(bomb, combo('2b 2c 2o'))); assert.ok(!chops(bomb, combo('Ab'))) }
  assert.ok(chops(quad, three) && !chops(three, quad) && chops(four, quad) && !chops(quad, four))
  assert.ok(chops(combo('7b 7c 7r 7o'), quad) && !chops(quad, combo('7b 7c 7r 7o')))
})
test('giá heo và hàng, thối không tính trùng lá', () => {
  assert.equal(priceOf(combo('2b 2o')), 3)
  assert.deepEqual(rotten(c('2b 6b 6c 6r 6o 7b 7c 8b 8c')).map(priceOf), [1, 4])
  assert.deepEqual(rotten(c('3b 4c 9r')), [])
})
test('ván đầu người giữ lá nhỏ nhất đánh trước và phải có lá đó', () => {
  for (let n = 2; n <= 4; n++) {
    const game = deal(n, { instant: false }, { random: seeded(n) })
    assert.equal(game.need, Math.min(...game.hands.flat()))
    assert.ok(game.hands[game.turn].includes(game.need))
    assert.match(whyNot(game, [game.hands[game.turn].at(-1)]), /Lượt đầu/)
    assert.equal(pass(game), game, 'mở vòng thì không được bỏ lượt')
  }
})
test('bỏ lượt là hết vòng, thắng vòng được ra bài mới', () => {
  let game = table(['3b 9b Kb', '4b 5b Ab', '6b 7b 8b'])
  game = go(game, '3b'); game = go(game, '4b'); game = go(game, '6b')
  game = pass(game); game = go(game, 'Ab')
  game = pass(game)
  assert.equal(game.turn, 1); assert.equal(game.top, null); assert.deepEqual(game.passed, [false, false, false])
})
test('về nhất thì người kế được ra bài khi không ai chặn', () => {
  let game = table(['Ab', '4b 5b', '6b 7b'])
  game = go(game, 'Ab'); assert.deepEqual(game.out, [0])
  game = pass(game); game = pass(game)
  assert.equal(game.turn, 1); assert.equal(game.top, null)
})
test('bốn đôi thông được chặt dù đã bỏ lượt, bộ khác thì không', () => {
  let game = table(['8b 9b 9c', '3b 3c 4b 4c 5b 5c 6b 6c', '2o 7b Tb'])
  game = go(game, '8b'); game = pass(game); game = go(game, '2o')
  game = pass(game)
  assert.equal(game.turn, 1)
  assert.match(whyNot(game, c('3b 3c 4b 4c 5b 5c')), /bốn đôi thông/)
  game = go(game, '3b 3c 4b 4c 5b 5c 6b 6c')
  assert.equal(game.last.type, 'chop')
  let other = table(['8b 9b 9c', '3b 3c 4b 4c 5b 5c Jb', '2o 7b Tb'])
  other = pass(pass(go(pass(go(other, '8b')), '2o')))
  assert.equal(other.turn, 2)
})
test('chặt chồng: người bị chặt cuối trả hết, tắt luật thì trả từng lần', () => {
  const hands = ['2o 8b 8c', '3b 3c 4b 4c 5b 5c Jb', '6b 6c 6r 6o Qb']
  const run = stack => pass(pass(go(go(go(table(hands, { rules: { stack } }), '2o'), '3b 3c 4b 4c 5b 5c'), '6b 6c 6r 6o')))
  assert.deepEqual(run(true).gain, [0, -5, 5])
  assert.deepEqual(run(false).gain, [-2, -1, 3])
})
test('nhất nhì ba bét và thối heo', () => {
  let game = table(['Ab', '4b', '2o 3b'], { state: { scores: [1, 0, -1] } })
  game = go(game, 'Ab'); game = pass(game); game = pass(game); game = go(game, '4b')
  assert.equal(game.phase, 'over')
  assert.deepEqual(game.result.order, [0, 1, 2])
  assert.deepEqual(game.result.gain, [2, 2, -4])
  assert.deepEqual(game.scores, [3, 2, -5])
  const next = nextRound(game, { random: seeded(5) })
  assert.equal(next.round, 2)
  if (next.phase === 'play') { assert.equal(next.turn, 0); assert.equal(next.need, null) }
})
test('đếm lá: tính lá còn lại, cóng 26, thối heo nhân ba', () => {
  let game = table(['Ab', '4b 5b', '2o 3b 7c'], { rules: { mode: 'count' }, state: { played: [true, true, false] } })
  game = go(game, 'Ab')
  assert.deepEqual(game.result.gain, [2 + 26 + 6, -2, -32])
  assert.deepEqual(game.result.frozen, [2])
})
test('tới trắng', () => {
  assert.equal(instantOf(c('3b 4b 5b 6b 7b 8b 9b Tb Jb Qb Kb Ab 2b')), 'dragon')
  assert.equal(instantOf(c('3b 4b 5b 6b 7b 8b 9b Tb Jb 2c 2r 2o 2b')), 'pigs')
  assert.equal(instantOf(c('3b 3c 4b 4c 5b 5c 6b 6c 7b 7c 9b Tb Qb')), 'pairs5')
  assert.equal(instantOf(c('3b 3c 5b 5c 7b 7c 9b 9c Jb Jc Kb Kc Ab')), 'pairs6')
  assert.equal(instantOf(c('3b 3c 5b 5c 7b 7c 9b 9c Jb Jc Kb Qc Ab')), null)
  const dragon = c('3b 4b 5b 6b 7b 8b 9b Tb Jb Qb Kb Ab 2b')
  const deck = [...dragon, ...Array.from({ length: 52 }, (_, i) => i).filter(x => !dragon.includes(x))]
  assert.deepEqual(deal(3, {}, { deck }).result.gain, [8, -4, -4])
  assert.equal(deal(3, { instant: false }, { deck }).phase, 'play')
  assert.ok(Object.keys(INSTANT).length === 4)
})
test('combosOf chỉ trả bộ hợp lệ', () => {
  for (let i = 0; i < 30; i++) for (const m of combosOf(deal(2, {}, { random: seeded(i) }).hands[0])) assert.ok(m)
})

function match(levels, rounds, seed, rules) {
  const random = seeded(seed)
  let game = deal(levels.length, rules, { random }), seen = []
  for (let steps = 0; ; steps++) {
    assert.ok(steps < 400 * rounds, 'ván không dừng')
    if (game.phase === 'over') {
      assert.equal(game.scores.reduce((a, b) => a + b, 0), 0)
      if (game.round === rounds) return game.scores
      game = nextRound(game, { random }); seen = []
      continue
    }
    const cards = botMove(viewOf(game, game.turn, seen), levels[game.turn], random)
    assert.ok(cards || game.top, 'mở vòng phải ra bài')
    const next = cards ? play(game, cards) : pass(game)
    assert.notEqual(next, game, 'nước không hợp lệ')
    if (cards) seen.push(...cards)
    game = next
    if (game.phase === 'play') assert.equal(game.hands.flat().length + seen.length, 13 * levels.length)
  }
}
test('máy chơi trọn ván ở mọi số người, mọi kiểu tính', () => {
  for (const mode of ['rank', 'count']) for (let n = 2; n <= 4; n++) match(Array.from({ length: n }, (_, i) => i % 3), 15, n, { mode })
})
test('mức cao thắng mức thấp', () => {
  const duel = (a, b) => [1, 2].reduce((sum, seed) => { const s = match([a, b, a, b], 150, seed); return sum + s[0] + s[2] }, 0)
  const easy = duel(1, 0), hard = duel(2, 1)
  console.log('vừa hơn dễ', easy, '· khó hơn vừa', hard)
  assert.ok(easy > 0); assert.ok(hard > 0)
})
