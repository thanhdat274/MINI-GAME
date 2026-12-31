import test from 'node:test'
import assert from 'node:assert/strict'
import { botPick, deal, flip, minds, over, settle, winner } from './duelRules.mjs'

const table = (deck, extra) => ({ ...deal(2, false), deck, owner: deck.map(() => null), ...extra })

test('Trúng cặp được đi tiếp, trượt thì đổi lượt', () => {
  let g = table([0, 0, 1, 1])
  g = flip(flip(g, 0), 1)
  assert.deepEqual([g.turn, g.scores, g.owner], [0, [1, 0], [0, 0, null, null]])
  assert.equal(flip(g, 0), g)
  let miss = flip(flip(table([0, 1, 0, 1]), 0), 1)
  assert.equal(flip(miss, 2), miss)
  miss = settle(miss)
  assert.deepEqual([miss.turn, miss.open], [1, []])
  g = flip(flip(g, 2), 3)
  assert.deepEqual([over(g), winner(g)], [true, 0])
})

test('Thẻ đặc biệt: sao vàng, mắt thần, lốc xoáy', () => {
  const gold = flip(flip(flip(table(['gold', 0, 0, 1, 1]), 0), 1), 2)
  assert.deepEqual([gold.scores, gold.gold], [[2, 0], false])
  const eye = flip(table(['eye', 0, 0, 1, 1]), 0, 1)
  assert.deepEqual([eye.peek.length, Object.keys(eye.memory).length, eye.turn], [4, 4, 0])
  assert.equal(flip(eye, 1), eye)
  assert.deepEqual([settle(eye).peek, settle(eye).turn], [[], 0])
  const open = flip(table([0, 'mix', 0, 1, 1]), 0, 1)
  const mixed = flip(open, 1, 1)
  assert.deepEqual([mixed.deck[0], mixed.open, mixed.memory], [0, [0], {}])
  assert.deepEqual([...mixed.deck].sort(), [...open.deck].sort())
})

test('Bộ ba: đủ ba thẻ giống nhau mới được điểm', () => {
  let g = { ...deal(2, false, 0, Math.random, 3), deck: [0, 0, 0, 1, 1, 1] }
  assert.equal(g.owner.length, 6)
  const two = flip(flip(g, 0), 1)
  assert.deepEqual([two.open, two.event, settle(two)], [[0, 1], 'flip', two])
  const miss = flip(two, 3)
  assert.deepEqual([miss.event, miss.scores, settle(miss).turn], ['miss', [0, 0], 1])
  g = flip(two, 2)
  assert.deepEqual([g.event, g.scores, g.turn, g.owner], ['match', [1, 0], 0, [0, 0, 0, null, null, null]])
  assert.equal(botPick({ ...two, memory: { 2: 0 } }), 2)
})

for (const group of [2, 3]) test('Máy đấu tới cùng, máy nhớ tốt thắng máy hay quên · bộ ' + group, () => {
  let strong = 0
  for (let n = 0; n < 200; n++) {
    let g = deal(12, n % 2 === 0, n % 4 < 2 ? 0 : 1, Math.random, group), steps = 0
    const minded = [minds[0].keep, minds[2].keep], memory = [{}, {}]
    while (!over(g)) {
      assert.ok(steps++ < 2000)
      if (g.open.length === group || g.peek.length) { g = settle(g); continue }
      const turn = g.turn
      // Hai trí nhớ riêng: mỗi máy nhìn cùng một lần lật với khả năng nhớ khác nhau.
      const pick = botPick({ ...g, memory: memory[turn] })
      const next = flip(g, pick)
      if (next.event === 'mix') memory.fill({})
      else for (const t of [0, 1]) for (const i of [pick, ...next.peek]) if (Math.random() < minded[t]) memory[t] = { ...memory[t], [i]: g.deck[i] }
      g = next
    }
    if (winner(g) === 1) strong++
  }
  assert.ok(strong > 130, strong + '/200')
})
