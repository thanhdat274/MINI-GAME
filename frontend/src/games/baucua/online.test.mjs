import test from 'node:test'
import assert from 'node:assert/strict'
import { PICKS, emptyPicks, totalPicks } from './rules.mjs'
import { PICK_TIME, SHOW_TIME, play, start, tick, winners } from './online.mjs'

const picks = patch => ({ ...emptyPicks(), ...patch })
const faces = (...n) => { let i = 0; return () => (n[i++ % n.length] + .5) / 6 } // 0 bầu, 1 cua, 2 tôm, 3 cá, 4 gà, 5 nai
const game = (bots = [], count = 2) => start(count, { rounds: 2 }, bots, 0)

test('chốt đủ người thì mở bát, cộng điểm theo số mặt trùng', () => {
  const g = game()
  assert.ok(play(g, 0, { picks: picks({ bau: 2, cua: 1 }), done: true }))
  assert.equal(tick(g, 1), false)
  assert.ok(play(g, 1, { picks: picks({ nai: 3 }), done: true }))
  assert.ok(tick(g, 2, faces(0, 0, 1)))
  assert.deepEqual(g.players.map(p => [p.net, p.score]), [[5, 5], [0, 0]])
})

test('chặn lượt đoán sai và đoán sau khi đã chốt', () => {
  const g = game()
  for (const bad of [{ bau: -1 }, { bau: 4 }, { bau: 1.5 }, { bau: '1' }, { bau: 2, cua: 2 }]) assert.equal(play(g, 0, { picks: picks(bad) }), false)
  assert.ok(play(g, 0, { picks: picks({ bau: 1 }), done: true }))
  assert.equal(play(g, 0, { picks: picks({ bau: 3 }) }), false)
})

test('hết giờ tự mở bát, hết số ván thì người nhiều điểm nhất thắng', () => {
  const g = game()
  play(g, 1, { picks: picks({ cua: 3 }) })
  assert.equal(tick(g, PICK_TIME - 1), false)
  tick(g, PICK_TIME, faces(1, 1, 1))
  tick(g, PICK_TIME + SHOW_TIME)
  assert.deepEqual([g.round, g.players[1].score, totalPicks(g.players[1].picks)], [2, 9, 0])
  tick(g, 2 * PICK_TIME + SHOW_TIME, faces(2))
  tick(g, 2 * PICK_TIME + 2 * SHOW_TIME)
  assert.equal(g.phase, 'end')
  assert.deepEqual(winners(g), [1])
})

test('máy tự đoán đủ lượt, cả bàn bằng điểm là hòa', () => {
  assert.equal(totalPicks(game([1]).players[1].picks), PICKS)
  assert.deepEqual(winners(game()), [])
})
