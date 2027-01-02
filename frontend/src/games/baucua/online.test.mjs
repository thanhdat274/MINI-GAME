import test from 'node:test'
import assert from 'node:assert/strict'
import { emptyBets, totalBet } from './rules.mjs'
import { BET_TIME, SHOW_TIME, play, scoreOf, start, tick, winners } from './online.mjs'

const bets = patch => ({ ...emptyBets(), ...patch })
const faces = (...n) => { let i = 0; return () => (n[i++ % n.length] + .5) / 6 } // 0 bầu, 1 cua, 2 tôm, 3 cá, 4 gà, 5 nai
const game = (banker = 'house', bots = [], count = 2) => start(count, { banker, table: 'thuong', rounds: 2 }, bots, 0)

test('mỗi mặt trúng trả một lần tiền đặt, trượt thì mất', () => {
  const g = game()
  assert.ok(play(g, 0, { bets: bets({ bau: 50, cua: 20 }), done: true }))
  assert.equal(tick(g, 1), false)
  assert.ok(play(g, 1, { bets: bets({ nai: 100 }), done: true }))
  assert.ok(tick(g, 2, faces(0, 0, 1)))
  assert.deepEqual(g.players.map(p => p.net), [120, -100])
  assert.deepEqual(g.players.map(p => p.coins), [620, 400])
})

test('làm cái: thu chi đối ứng với cả bàn, tổng xu không đổi', () => {
  const g = game('turn', [], 3)
  assert.equal(g.bank, 0)
  play(g, 0, { bets: bets({ bau: 10 }), done: true })
  assert.equal(totalBet(g.players[0].bets), 0)
  play(g, 1, { bets: bets({ bau: 100 }), done: true })
  play(g, 2, { bets: bets({ ca: 30 }), done: true })
  tick(g, 1, faces(0, 0, 0))
  assert.deepEqual(g.players.map(p => p.net), [-270, 300, -30])
  assert.equal(g.players.reduce((n, p) => n + p.coins, 0), 1500)
  tick(g, 1 + SHOW_TIME)
  assert.equal(g.bank, 1)
})

test('chặn tiền đặt sai và đặt sau khi đã chốt', () => {
  const g = game()
  for (const bad of [{ bau: -10 }, { bau: 501 }, { bau: 7 }, { bau: 1.5 }, { bau: '10' }, { bau: 300, cua: 300 }]) assert.equal(play(g, 0, { bets: bets(bad) }), false)
  assert.ok(play(g, 0, { bets: bets({ bau: 10 }), done: true }))
  assert.equal(play(g, 0, { bets: bets({ bau: 500 }) }), false)
})

test('hết giờ tự mở bát; hết xu được ứng và bị trừ khi xếp hạng', () => {
  const g = game()
  play(g, 0, { bets: bets({ bau: 500 }) })
  assert.equal(tick(g, BET_TIME - 1), false)
  tick(g, BET_TIME, faces(1, 1, 1))
  tick(g, BET_TIME + SHOW_TIME)
  assert.deepEqual([g.round, g.players[0].coins, scoreOf(g.players[0])], [2, 500, 0])
  tick(g, 2 * BET_TIME + SHOW_TIME, faces(2))
  tick(g, 2 * BET_TIME + 2 * SHOW_TIME)
  assert.equal(g.phase, 'end')
  assert.deepEqual(winners(g), [1])
})

test('máy tự đặt trong khả năng, cả bàn bằng điểm là hòa', () => {
  for (let n = 0; n < 200; n++) {
    const g = game('house', [1], 2), p = g.players[1]
    assert.ok(totalBet(p.bets) > 0 && totalBet(p.bets) <= p.coins)
  }
  assert.deepEqual(winners(game()), [])
})
