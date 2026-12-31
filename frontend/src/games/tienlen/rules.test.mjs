import test from 'node:test'
import assert from 'node:assert/strict'
import { beats, callSam, chops, comboOf, combosOf, deal, instantOf, nextRound, pass, play, priceOf, rotten, seatView, viewOf, whyNot, INSTANT } from './rules.mjs'
import { botCall, botMove } from './bot.mjs'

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

const tally = { calls: 0, wins: 0, fouls: 0 }
function match(levels, rounds, seed, rules) {
  const random = seeded(seed)
  let game = deal(levels.length, rules, { random }), seen = []
  for (let steps = 0; ; steps++) {
    assert.ok(steps < 400 * rounds, 'ván không dừng')
    if (game.phase === 'over') {
      if (game.result.sam?.win) tally.wins++
      if (game.result.foul) tally.fouls++
      assert.equal(game.scores.reduce((a, b) => a + b, 0), 0)
      if (game.round === rounds) return game.scores
      game = nextRound(game, { random }); seen = []
      continue
    }
    if (game.asking !== null) { game = botCall(viewOf(game, game.turn, seen), levels[game.turn]) ? (tally.calls++, callSam(game)) : pass(game); continue }
    const cards = botMove(viewOf(game, game.turn, seen), levels[game.turn], random)
    assert.ok(cards || game.top, 'mở vòng phải ra bài')
    const next = cards ? play(game, cards) : pass(game)
    assert.notEqual(next, game, 'nước không hợp lệ')
    if (cards) seen.push(...cards)
    game = next
    if (game.phase === 'play') assert.equal(game.hands.flat().length + seen.length, (rules?.law === 'sam' ? 10 : 13) * levels.length)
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

const bac = text => comboOf(c(text), 'bac'), sam = text => comboOf(c(text), 'sam')
const bacTable = (hands, state) => table(hands, { rules: { law: 'bac' }, state })
const samTable = (hands, state) => table(hands, { rules: { law: 'sam' }, state: { asking: null, ...state } })
test('miền Bắc: đôi cùng màu, sảnh cùng chất, không có đôi thông', () => {
  assert.equal(bac('6b 6c').kind, 'pair'); assert.equal(bac('6b 6r'), null)
  assert.equal(bac('5c 6c 7c').kind, 'run'); assert.equal(bac('5c 6c 7r'), null)
  assert.equal(bac('Kc Ac 2c'), null); assert.equal(bac('3b 3c 4b 4c 5b 5c'), null)
  assert.ok(beats(bac('6r'), bac('4r')) && !beats(bac('6o'), bac('4r')))
  assert.ok(beats(bac('2b'), bac('Ao')) && beats(bac('2o'), bac('2b')) && !beats(bac('2b'), bac('2c')))
  assert.ok(beats(bac('9r 9o'), bac('6r 6o')) && !beats(bac('9b 9c'), bac('6r 6o')) && beats(bac('2b 2c'), bac('6r 6o')))
  assert.ok(beats(bac('9c Tc Jc'), bac('5c 6c 7c')) && !beats(bac('9b Tb Jb'), bac('5c 6c 7c')))
  assert.ok(chops(bac('6b 6c 6r 6o'), bac('2r 2o')) && chops(bac('6b 6c 6r 6o'), bac('2o')))
  assert.match(whyNot(bacTable(['6b 6r 9c', '3b']), c('6b 6r')), /cùng màu/)
})
test('miền Bắc: về bằng heo thì xếp chót', () => {
  let game = bacTable(['2o', '4b 5b', '6b 7b'])
  game = go(game, '2o'); assert.deepEqual(game.foul, [0])
  game = pass(pass(game)); game = go(game, '4b'); game = go(game, '6b'); game = pass(game); game = go(game, '7b')
  assert.deepEqual(game.result.order, [2, 1, 0]); assert.deepEqual(game.result.gain, [-2, 0, 2])
  const two = go(bacTable(['2o', '2b 5b']), '2o')
  assert.deepEqual(two.result.order, [1, 0]); assert.deepEqual(two.result.gain, [-2, 2])
})
test('Sâm: không so chất, sảnh có A-2-3, tứ quý chặt heo', () => {
  assert.ok(!beats(sam('6o'), sam('6b')) && beats(sam('7b'), sam('6o')))
  assert.equal(sam('Ab 2c 3r').kind, 'run'); assert.equal(sam('Kb Ab 2c'), null); assert.equal(sam('3b 3c 4b 4c 5b 5c'), null)
  assert.ok(beats(sam('2b 3b 4c'), sam('Ab 2c 3r')) && beats(sam('Qb Kb Ac'), sam('2b 3b 4c')))
  assert.ok(chops(sam('6b 6c 6r 6o'), sam('2o')) && !chops(sam('6b 6c 6r 6o'), sam('2r 2o')) && !beats(sam('6b 6c 6r 6o'), sam('Ab 2c 3r')))
  for (const [hand, kind] of [['3b 4c 5b 6r 7b 8b 9b Tb Jb Qb', 'dragon'], ['Ab 2c 3b 4r 5b 6b 7b 8b 9b Tb', 'dragon'], ['2b 2c 2r 2o 3b 5b 7b 8b 9b Tb', 'pigs'], ['3b 3c 5b 6c 7b 8b 9b Tb Jb Kb', 'color'], ['3b 3c 3r 5b 5c 5r 7b 7c 7r Tb', 'triples'], ['3b 3c 5b 5r 7b 7c 9b 9c Jb Jr', 'fives'], ['3b 3c 5b 5r 7b 7c 9b 9c Jb Kr', null]])
    assert.equal(instantOf(c(hand), 'sam'), kind, hand)
})
test('Sâm: hỏi báo lần lượt, báo được thì đánh trước, bị chặn thì đền', () => {
  const start = deal(3, { law: 'sam', instant: false }, { random: seeded(4), leader: 1 })
  assert.deepEqual([start.hands[0].length, start.asking, start.turn, start.need], [10, 1, 1, null])
  assert.match(whyNot(start, [start.hands[1][0]]), /báo sâm/)
  const calm = pass(pass(pass(start)))
  assert.deepEqual([calm.asking, calm.turn, calm.sam], [null, 1, null])
  const called = callSam(pass(start))
  assert.deepEqual([called.asking, called.turn, called.sam], [null, 2, 2]); assert.equal(callSam(called), called)
  let game = samTable(['Ab 4b', '5b 6b', '2b 7b'], { sam: 0 })
  const lost = go(pass(go(game, 'Ab')), '2b')
  assert.deepEqual(lost.result.gain, [-40, 0, 40]); assert.deepEqual(lost.result.sam, { seat: 0, win: false })
  game = go(pass(pass(go(game, 'Ab'))), '4b')
  assert.deepEqual(game.result.gain, [40, -20, -20]); assert.equal(game.result.sam.win, true)
})
test('Sâm: đếm lá, cóng 15, thối heo 5, về bằng heo bị phạt, chặn người còn một lá', () => {
  let game = go(samTable(['Ab', '4b 5b', '2o 3b 7c'], { played: [true, true, false] }), 'Ab')
  assert.deepEqual(game.result.gain, [22, -2, -20]); assert.deepEqual(game.result.frozen, [2])
  game = go(samTable(['2b', '4b 5b', '3b']), '2b')
  assert.deepEqual(game.result.order, [2, 1, 0]); assert.deepEqual(game.result.gain, [-20, 10, 10])
  game = samTable(['5b 9b 9c Kb', '4b', '3b 6b'])
  assert.match(whyNot(game, c('5b')), /lớn nhất/); assert.equal(whyNot(game, c('Kb')), ''); assert.equal(whyNot(game, c('9b 9c')), '')
})
test('miền Bắc và Sâm: máy chơi trọn ván, mức cao thắng mức thấp', () => {
  for (const law of ['bac', 'sam']) {
    for (let n = 2; n <= 4; n++) match(Array.from({ length: n }, (_, i) => i % 3), 20, n, { law })
    const duel = (a, b) => [1, 2, 3].reduce((sum, seed) => { const s = match([a, b, a, b], 150, seed, { law }); return sum + s[0] + s[2] }, 0)
    const easy = duel(1, 0), hard = duel(2, 1)
    console.log(law, tally, 'vừa hơn dễ', easy, '· khó hơn vừa', hard)
    assert.ok(easy > 0); assert.ok(hard > 0)
  }
})
test('góc nhìn từng ghế có đủ báo sâm và về phạm luật', () => {
  const v = seatView(callSam(pass(deal(3, { law: 'sam', instant: false }, { random: seeded(4), leader: 1 }))), 1)
  assert.deepEqual([v.sam, v.asking, v.turn, v.last.seat], [1, null, 1, 1])
})
