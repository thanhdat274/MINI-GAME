import test from 'node:test'
import assert from 'node:assert/strict'
import { UNITS, TRAITS, getUnitStats } from './units.mjs'
import {
  BENCH_SIZE,
  CAMPAIGN_ROUNDS,
  REROLL_COST,
  XP_COST,
  createGame,
  createRng,
  buyUnit,
  sellUnit,
  moveUnit,
  rerollShop,
  buyXp,
  computeSynergies,
  calcRoundIncome,
  simulateBattle,
  resolveRound,
  getMaxUnits,
  getSellValue,
} from './rules.mjs'

test('roster has 12 distinct units and every trait appears on 4 units', () => {
  assert.equal(UNITS.length, 12)
  const counts = {}
  for (const u of UNITS) {
    assert.equal(u.traits.length, 2)
    assert.notEqual(u.traits[0], u.traits[1])
    for (const t of u.traits) {
      assert.ok(TRAITS[t], `trait ${t} exists`)
      counts[t] = (counts[t] || 0) + 1
    }
  }
  for (const t of Object.keys(TRAITS)) {
    assert.equal(counts[t], 4, `trait ${t} should have 4 units`)
  }
})

test('buying and selling units updates gold and bench', () => {
  const state = createGame({ seed: 42 })
  state.gold = 10
  state.shop = [
    { unitId: 'gau-giap', bought: false },
    { unitId: 'meo-bong-dem', bought: false },
    { unitId: 'phuong-hoang', bought: false },
    { unitId: 'tho-san', bought: false },
  ]

  const res1 = buyUnit(state, 0)
  assert.equal(res1.ok, true)
  assert.equal(state.gold, 9)
  assert.equal(state.shop[0].bought, true)
  assert.equal(state.bench[0].unitId, 'gau-giap')

  // Cannot buy already bought slot
  assert.equal(buyUnit(state, 0).ok, false)

  // Sell back for cost
  const sell = sellUnit(state, { zone: 'bench', index: 0 })
  assert.equal(sell.ok, true)
  assert.equal(sell.refund, 1)
  assert.equal(state.gold, 10)
  assert.equal(state.bench[0], null)
})

test('auto-merge upgrades 3x1★ -> 2★ (1.8x) and 3x2★ -> 3★ (3.2x) and keeps board anchor', () => {
  const state = createGame({ seed: 7 })
  state.gold = 20
  // Put one 1★ Gấu Giáp on the board
  state.board.push({ uid: 'p-anchor', unitId: 'gau-giap', star: 1, row: 2, col: 2 })
  state.shop = [
    { unitId: 'gau-giap', bought: false },
    { unitId: 'gau-giap', bought: false },
    { unitId: 'tho-san', bought: false },
    { unitId: 'tho-san', bought: false },
  ]

  buyUnit(state, 0)
  assert.equal(state.board[0].star, 1)
  const r2 = buyUnit(state, 1)
  assert.equal(r2.ok, true)
  assert.equal(r2.merged.length, 1)
  assert.equal(r2.merged[0].star, 2)
  assert.equal(state.board.length, 1)
  assert.equal(state.board[0].uid, 'p-anchor')
  assert.equal(state.board[0].star, 2)
  assert.equal(state.bench.filter(Boolean).length, 0)

  // Verify 2★ stat scaling (1.8x)
  const s1 = getUnitStats('gau-giap', 1)
  const s2 = getUnitStats('gau-giap', 2)
  assert.equal(s2.maxHp, Math.round(s1.hp * 1.8))
  assert.equal(s2.atk, Math.round(s1.atk * 1.8))

  // Chain merge to 3★ even when bench is full!
  state.bench = [
    { uid: 'p-b1', unitId: 'gau-giap', star: 2 },
    { uid: 'p-b2', unitId: 'gau-giap', star: 1 },
    { uid: 'p-b3', unitId: 'gau-giap', star: 1 },
    { uid: 'p-b4', unitId: 'tho-san', star: 1 },
    { uid: 'p-b5', unitId: 'cao-xa-thu', star: 1 },
  ]
  state.shop = [{ unitId: 'gau-giap', bought: false }, null, null, null]
  const r3 = buyUnit(state, 0)
  assert.equal(r3.ok, true)
  assert.equal(r3.merged.length, 2)
  assert.equal(state.board[0].star, 3)
  assert.equal(state.bench.length, BENCH_SIZE)

  const s3 = getUnitStats('gau-giap', 3)
  assert.equal(s3.maxHp, Math.round(s1.hp * 3.2))
  assert.equal(s3.atk, Math.round(s1.atk * 3.2))
  assert.equal(getSellValue('gau-giap', 2), 2)
  assert.equal(getSellValue('gau-giap', 3), 6)
})

test('synergy calculation counts unique units only and activates tier 1 (2) & tier 2 (4)', () => {
  const dupes = [
    { unitId: 'gau-giap', star: 1 },
    { unitId: 'gau-giap', star: 2 },
  ]
  const synDupes = computeSynergies(dupes)
  const thuDupe = synDupes.list.find(t => t.id === 'Thú tộc')
  assert.equal(thuDupe.count, 1)
  assert.equal(thuDupe.tier, 0)
  assert.equal(synDupes.bonuses.maxHpPct, 0)

  const fourBeasts = [
    { unitId: 'gau-giap', star: 1 },
    { unitId: 'cao-xa-thu', star: 1 },
    { unitId: 'meo-bong-dem', star: 1 },
    { unitId: 'cu-tinh-linh', star: 1 },
  ]
  const syn4 = computeSynergies(fourBeasts)
  const thu4 = syn4.list.find(t => t.id === 'Thú tộc')
  assert.equal(thu4.count, 4)
  assert.equal(thu4.tier, 2)
  assert.equal(syn4.bonuses.maxHpPct, 0.45)
})

test('board placement enforces player rows (2..3) and level squad cap, allows swap when full', () => {
  const state = createGame({ seed: 9 })
  assert.equal(getMaxUnits(state.level), 3)

  state.bench[0] = { uid: 'u1', unitId: 'gau-giap', star: 1 }
  state.bench[1] = { uid: 'u2', unitId: 'cao-xa-thu', star: 1 }
  state.bench[2] = { uid: 'u3', unitId: 'tho-san', star: 1 }
  state.bench[3] = { uid: 'u4', unitId: 'ky-si-anh-sang', star: 1 }

  // Cannot place on enemy row 0 or 1
  assert.equal(moveUnit(state, { zone: 'bench', index: 0 }, { zone: 'board', row: 1, col: 0 }).ok, false)

  // Place 3 units on rows 2..3
  assert.equal(moveUnit(state, { zone: 'bench', index: 0 }, { zone: 'board', row: 2, col: 0 }).ok, true)
  assert.equal(moveUnit(state, { zone: 'bench', index: 1 }, { zone: 'board', row: 2, col: 1 }).ok, true)
  assert.equal(moveUnit(state, { zone: 'bench', index: 2 }, { zone: 'board', row: 3, col: 2 }).ok, true)

  // 4th unit onto empty tile blocked at level 1
  const blocked = moveUnit(state, { zone: 'bench', index: 3 }, { zone: 'board', row: 3, col: 3 })
  assert.equal(blocked.ok, false)
  assert.equal(blocked.reason, 'board-full')

  // Swapping 4th unit with occupied board tile succeeds
  const swap = moveUnit(state, { zone: 'bench', index: 3 }, { zone: 'board', row: 2, col: 0 })
  assert.equal(swap.ok, true)
  assert.equal(state.board.length, 3)
  assert.equal(state.bench[3].uid, 'u1')

  // Level up increases max units to 4
  state.gold = XP_COST
  const xpRes = buyXp(state)
  assert.equal(xpRes.ok, true)
  assert.equal(xpRes.leveled, true)
  assert.equal(state.level, 2)
  assert.equal(getMaxUnits(state.level), 4)
  assert.equal(moveUnit(state, { zone: 'bench', index: 3 }, { zone: 'board', row: 3, col: 3 }).ok, true)
})

test('economy calculates interest (cap +3), streak bonus, win bonus, and reroll cost', () => {
  const state = createGame({ seed: 11 })
  state.gold = 35 // interest should cap at 3
  state.streak = 3 // winning makes streak 4 -> +2 streak bonus

  const winInc = calcRoundIncome(state, true)
  assert.equal(winInc.base, 5)
  assert.equal(winInc.interest, 3)
  assert.equal(winInc.streakBonus, 2)
  assert.equal(winInc.winBonus, 1)
  assert.equal(winInc.total, 11)
  assert.equal(winInc.nextStreak, 4)

  const lossInc = calcRoundIncome({ gold: 12, streak: -1 }, false)
  assert.equal(lossInc.interest, 1)
  assert.equal(lossInc.streakBonus, 1) // streak becomes -2
  assert.equal(lossInc.winBonus, 0)
  assert.equal(lossInc.total, 7)

  const beforeGold = state.gold
  const r = rerollShop(state, createRng(99))
  assert.equal(r.ok, true)
  assert.equal(state.gold, beforeGold - REROLL_COST)
})

test('deterministic battle simulation replays identically and settles damage correctly', () => {
  const playerUnits = [
    { uid: 'p-1', unitId: 'rong-ho-ve', star: 2, row: 2, col: 2 },
    { uid: 'p-2', unitId: 'phuong-hoang', star: 2, row: 3, col: 2 },
  ]
  const enemyUnits = [
    { uid: 'e-1', unitId: 'gau-giap', star: 1, row: 1, col: 2 },
  ]

  const simA = simulateBattle(playerUnits, enemyUnits, 2027)
  const simB = simulateBattle(playerUnits, enemyUnits, 2027)

  assert.deepEqual(simA, simB)
  assert.equal(simA.winner, 'player')
  assert.ok(simA.events.some(e => e.type === 'attack'))
  assert.ok(simA.events.some(e => e.type === 'death' && e.unitId === 'e-1'))
  assert.ok(simA.damage >= 4)

  // Resolve final campaign round win ends game with won=true
  const state = createGame({ mode: 'campaign', seed: 5 })
  state.round = CAMPAIGN_ROUNDS
  const res = resolveRound(state, simA, createRng(5))
  assert.equal(res.over, true)
  assert.equal(res.won, true)
  assert.equal(state.phase, 'over')
})
