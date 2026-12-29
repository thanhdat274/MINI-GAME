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

test('Máy đấu tới cùng, máy nhớ tốt thắng máy hay quên', () => {
  let strong = 0
  for (let n = 0; n < 200; n++) {
    let g = deal(12, n % 2 === 0, n % 4 < 2 ? 0 : 1), steps = 0
    const minded = [minds[0].keep, minds[2].keep], memory = [{}, {}]
    while (!over(g)) {
      assert.ok(steps++ < 2000)
      if (g.open.length === 2 || g.peek.length) { g = settle(g); continue }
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
