import { UNITS, UNIT_BY_ID, TRAITS, TRAIT_ORDER, getUnitStats } from './units.mjs'

export const BOARD_ROWS = 4
export const BOARD_COLS = 5
export const PLAYER_MIN_ROW = 2
export const BENCH_SIZE = 5
export const SHOP_SIZE = 4
export const REROLL_COST = 2
export const XP_COST = 4
export const XP_PER_BUY = 4
export const PASSIVE_ROUND_XP = 2
export const START_HP = 100
export const START_GOLD = 6
export const CAMPAIGN_ROUNDS = 10
export const BASE_INCOME = 5
export const MAX_INTEREST = 3

// Cấp đội hình: cấp 1 -> tối đa 3 tướng trên bàn, cấp 4 -> tối đa 6 tướng.
export const LEVEL_TABLE = [
  null,
  { level: 1, maxUnits: 3, xpToNext: 4, odds: [0.8, 0.2, 0] },
  { level: 2, maxUnits: 4, xpToNext: 8, odds: [0.55, 0.35, 0.1] },
  { level: 3, maxUnits: 5, xpToNext: 12, odds: [0.35, 0.42, 0.23] },
  { level: 4, maxUnits: 6, xpToNext: 0, odds: [0.22, 0.4, 0.38] },
]

export const MAX_LEVEL = LEVEL_TABLE.length - 1

// Bộ sinh số ngẫu nhiên xác định (Mulberry32).
export function createRng(seed = 1) {
  let a = (seed >>> 0) || 1
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function getMaxUnits(level) {
  return (LEVEL_TABLE[Math.min(MAX_LEVEL, Math.max(1, level))] || LEVEL_TABLE[1]).maxUnits
}

export function getXpToNext(level) {
  return (LEVEL_TABLE[Math.min(MAX_LEVEL, Math.max(1, level))] || LEVEL_TABLE[1]).xpToNext
}

export function getSellValue(unitId, star = 1) {
  const base = UNIT_BY_ID[unitId]
  if (!base) return 0
  if (star === 1) return base.cost
  if (star === 2) return Math.max(2, base.cost * 3 - 1)
  return base.cost * 6
}

const UNITS_BY_COST = {
  1: UNITS.filter(u => u.cost === 1),
  2: UNITS.filter(u => u.cost === 2),
  3: UNITS.filter(u => u.cost === 3),
}

export function rollShop(level = 1, rng = Math.random) {
  const entry = LEVEL_TABLE[Math.min(MAX_LEVEL, Math.max(1, level))] || LEVEL_TABLE[1]
  const [p1, p2] = entry.odds
  const shop = []
  for (let i = 0; i < SHOP_SIZE; i++) {
    const r = rng()
    const cost = r < p1 ? 1 : r < p1 + p2 ? 2 : 3
    const pool = UNITS_BY_COST[cost]
    const pick = pool[Math.floor(rng() * pool.length)]
    shop.push({ unitId: pick.id, bought: false })
  }
  return shop
}

// Tạo đội hình địch theo vòng đấu và độ khó.
export function generateEnemyWave(round, difficulty = 'thuong', rng = Math.random) {
  const hard = difficulty === 'kho'
  const count = Math.min(6, Math.max(2, Math.floor((round + (hard ? 2 : 1)) / 2) + 1))
  const maxCost = round <= 2 ? 1 : round <= 5 ? 2 : 3
  const star2Chance = hard
    ? Math.min(0.75, Math.max(0, (round - 2) * 0.13))
    : Math.min(0.6, Math.max(0, (round - 3) * 0.1))
  const star3Chance = hard
    ? Math.min(0.3, Math.max(0, (round - 7) * 0.08))
    : Math.min(0.2, Math.max(0, (round - 9) * 0.07))

  const pool = UNITS.filter(u => u.cost <= maxCost)
  const frontSlots = [
    [1, 2],
    [1, 1],
    [1, 3],
    [1, 0],
    [1, 4],
  ]
  const backSlots = [
    [0, 2],
    [0, 1],
    [0, 3],
    [0, 0],
    [0, 4],
  ]

  const used = new Set()
  const enemies = []
  for (let i = 0; i < count; i++) {
    const unit = pool[Math.floor(rng() * pool.length)]
    const r = rng()
    let star = 1
    if (r < star3Chance) star = 3
    else if (r < star3Chance + star2Chance) star = 2

    const preferred = unit.range === 1 ? [...frontSlots, ...backSlots] : [...backSlots, ...frontSlots]
    const slot = preferred.find(([row, col]) => !used.has(`${row},${col}`))
    if (!slot) break
    used.add(`${slot[0]},${slot[1]}`)
    enemies.push({
      uid: `e-${round}-${i + 1}`,
      unitId: unit.id,
      star,
      row: slot[0],
      col: slot[1],
    })
  }
  return enemies
}

export function createGame({ mode = 'campaign', difficulty = 'thuong', seed = 1337 } = {}) {
  const rng = createRng(seed)
  const state = {
    mode,
    difficulty,
    round: 1,
    hp: START_HP,
    gold: START_GOLD,
    level: 1,
    xp: 0,
    streak: 0,
    phase: 'prep', // 'prep' | 'battle' | 'over'
    won: false,
    board: [],
    bench: Array(BENCH_SIZE).fill(null),
    shop: rollShop(1, rng),
    enemies: generateEnemyWave(1, difficulty, rng),
    nextUid: 1,
    lastBattle: null,
    lastIncome: null,
    history: [],
    seed,
  }
  return state
}

// Tính tộc/hệ kích hoạt dựa trên số tướng duy nhất (unique unitId).
export function computeSynergies(units) {
  const uniqueIds = new Set(units.map(u => u.unitId))
  const counts = {}
  for (const id of uniqueIds) {
    const def = UNIT_BY_ID[id]
    if (!def) continue
    for (const trait of def.traits) {
      counts[trait] = (counts[trait] || 0) + 1
    }
  }

  const list = []
  const bonuses = {
    armor: 0,
    attackSpeed: 0,
    spellBonus: 0,
    critChance: 0,
    critMult: 1,
    maxHpPct: 0,
    burn: 0,
  }

  for (const traitId of TRAIT_ORDER) {
    const count = counts[traitId] || 0
    if (count === 0) continue
    const meta = TRAITS[traitId]
    const tier = count >= meta.tiers[1] ? 2 : count >= meta.tiers[0] ? 1 : 0
    list.push({
      id: traitId,
      icon: meta.icon,
      short: meta.short,
      count,
      tier,
      tiers: meta.tiers,
      desc: tier > 0 ? meta.desc[tier - 1] : meta.desc[0],
    })

    if (tier > 0) {
      const val = meta.values[tier - 1]
      if (traitId === 'Hiệp sĩ') bonuses.armor = val
      else if (traitId === 'Cung thủ') bonuses.attackSpeed = val
      else if (traitId === 'Pháp sư') bonuses.spellBonus = val
      else if (traitId === 'Sát thủ') {
        bonuses.critChance = val.chance
        bonuses.critMult = val.mult
      } else if (traitId === 'Thú tộc') bonuses.maxHpPct = val
      else if (traitId === 'Hỏa tộc') bonuses.burn = val
    }
  }

  list.sort((a, b) => b.tier - a.tier || b.count - a.count)
  return { list, bonuses }
}

// Tự động ghép 3 tướng cùng loại & cùng sao thành sao cao hơn (1★ -> 2★ -> 3★).
export function autoMerge(state) {
  const merged = []
  let changed = true

  while (changed) {
    changed = false
    const groups = new Map()

    state.board.forEach((u, idx) => {
      if (u.star >= 3) return
      const key = `${u.unitId}:${u.star}`
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push({ zone: 'board', idx, unit: u })
    })

    state.bench.forEach((u, idx) => {
      if (!u || u.star >= 3) return
      const key = `${u.unitId}:${u.star}`
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push({ zone: 'bench', idx, unit: u })
    })

    for (const entries of groups.values()) {
      if (entries.length < 3) continue
      // Ưu tiên giữ vị trí tướng đang đứng trên bàn cờ.
      const [keep, drop1, drop2] = entries
      keep.unit.star += 1
      merged.push({ uid: keep.unit.uid, unitId: keep.unit.unitId, star: keep.unit.star })

      for (const drop of [drop1, drop2]) {
        if (drop.zone === 'bench') {
          state.bench[drop.idx] = null
        } else {
          const bIdx = state.board.findIndex(u => u.uid === drop.unit.uid)
          if (bIdx >= 0) state.board.splice(bIdx, 1)
        }
      }
      changed = true
      break
    }
  }

  return merged
}

function countOwnedCopies(state, unitId, star = 1) {
  let count = 0
  for (const u of state.board) if (u.unitId === unitId && u.star === star) count++
  for (const u of state.bench) if (u && u.unitId === unitId && u.star === star) count++
  return count
}

export function buyUnit(state, shopIndex) {
  if (state.phase !== 'prep') return { ok: false, reason: 'not-prep' }
  const slot = state.shop[shopIndex]
  if (!slot || slot.bought) return { ok: false, reason: 'empty-slot' }
  const def = UNIT_BY_ID[slot.unitId]
  if (!def) return { ok: false, reason: 'invalid-unit' }
  if (state.gold < def.cost) return { ok: false, reason: 'no-gold' }

  const emptyBenchIdx = state.bench.indexOf(null)
  const canInstantMerge = countOwnedCopies(state, slot.unitId, 1) >= 2
  if (emptyBenchIdx === -1 && !canInstantMerge) {
    return { ok: false, reason: 'bench-full' }
  }

  state.gold -= def.cost
  slot.bought = true

  const newUnit = {
    uid: `p-${state.nextUid++}`,
    unitId: def.id,
    star: 1,
  }

  if (emptyBenchIdx !== -1) {
    state.bench[emptyBenchIdx] = newUnit
  } else {
    // Hàng chờ đầy nhưng đủ 3 bản sao -> đặt tạm để autoMerge gộp ngay.
    state.bench.push(newUnit)
  }

  const merged = autoMerge(state)
  if (state.bench.length > BENCH_SIZE) {
    state.bench.length = BENCH_SIZE
  }

  return { ok: true, unit: newUnit, merged }
}

export function sellUnit(state, location) {
  if (state.phase !== 'prep') return { ok: false, reason: 'not-prep' }
  if (location.zone === 'bench') {
    const u = state.bench[location.index]
    if (!u) return { ok: false, reason: 'not-found' }
    const refund = getSellValue(u.unitId, u.star)
    state.bench[location.index] = null
    state.gold += refund
    return { ok: true, refund, unit: u }
  }
  if (location.zone === 'board') {
    const idx = state.board.findIndex(u => u.uid === location.uid)
    if (idx === -1) return { ok: false, reason: 'not-found' }
    const [u] = state.board.splice(idx, 1)
    const refund = getSellValue(u.unitId, u.star)
    state.gold += refund
    return { ok: true, refund, unit: u }
  }
  return { ok: false, reason: 'invalid-zone' }
}

export function moveUnit(state, from, to) {
  if (state.phase !== 'prep') return { ok: false, reason: 'not-prep' }

  const isPlayerTile = (r, c) =>
    r >= PLAYER_MIN_ROW && r < BOARD_ROWS && c >= 0 && c < BOARD_COLS

  if (to.zone === 'board' && !isPlayerTile(to.row, to.col)) {
    return { ok: false, reason: 'invalid-tile' }
  }
  if (to.zone === 'bench' && (to.index < 0 || to.index >= BENCH_SIZE)) {
    return { ok: false, reason: 'invalid-bench' }
  }

  // bench -> bench
  if (from.zone === 'bench' && to.zone === 'bench') {
    if (from.index === to.index) return { ok: true }
    const a = state.bench[from.index]
    if (!a) return { ok: false, reason: 'not-found' }
    const b = state.bench[to.index]
    state.bench[to.index] = a
    state.bench[from.index] = b
    return { ok: true }
  }

  // bench -> board
  if (from.zone === 'bench' && to.zone === 'board') {
    const unit = state.bench[from.index]
    if (!unit) return { ok: false, reason: 'not-found' }
    const targetIdx = state.board.findIndex(u => u.row === to.row && u.col === to.col)
    if (targetIdx === -1) {
      if (state.board.length >= getMaxUnits(state.level)) {
        return { ok: false, reason: 'board-full' }
      }
      state.bench[from.index] = null
      state.board.push({ ...unit, row: to.row, col: to.col })
      return { ok: true }
    }
    const existing = state.board[targetIdx]
    state.board[targetIdx] = { ...unit, row: to.row, col: to.col }
    state.bench[from.index] = { uid: existing.uid, unitId: existing.unitId, star: existing.star }
    return { ok: true }
  }

  // board -> bench
  if (from.zone === 'board' && to.zone === 'bench') {
    const boardIdx = state.board.findIndex(u => u.uid === from.uid)
    if (boardIdx === -1) return { ok: false, reason: 'not-found' }
    const unit = state.board[boardIdx]
    const benchUnit = state.bench[to.index]
    if (!benchUnit) {
      state.board.splice(boardIdx, 1)
      state.bench[to.index] = { uid: unit.uid, unitId: unit.unitId, star: unit.star }
      return { ok: true }
    }
    state.board[boardIdx] = { ...benchUnit, row: unit.row, col: unit.col }
    state.bench[to.index] = { uid: unit.uid, unitId: unit.unitId, star: unit.star }
    return { ok: true }
  }

  // board -> board
  if (from.zone === 'board' && to.zone === 'board') {
    const boardIdx = state.board.findIndex(u => u.uid === from.uid)
    if (boardIdx === -1) return { ok: false, reason: 'not-found' }
    const unit = state.board[boardIdx]
    if (unit.row === to.row && unit.col === to.col) return { ok: true }
    const target = state.board.find(u => u.row === to.row && u.col === to.col)
    if (target) {
      target.row = unit.row
      target.col = unit.col
    }
    unit.row = to.row
    unit.col = to.col
    return { ok: true }
  }

  return { ok: false, reason: 'invalid-move' }
}

// Tự động đưa tướng từ hàng chờ lên bàn nếu đội hình chưa đủ số lượng tối đa.
export function autoDeploy(state) {
  const maxUnits = getMaxUnits(state.level)
  if (state.board.length >= maxUnits) return 0
  let deployed = 0
  const used = new Set(state.board.map(u => `${u.row},${u.col}`))
  const frontSlots = [
    [2, 2],
    [2, 1],
    [2, 3],
    [2, 0],
    [2, 4],
  ]
  const backSlots = [
    [3, 2],
    [3, 1],
    [3, 3],
    [3, 0],
    [3, 4],
  ]

  for (let i = 0; i < state.bench.length && state.board.length < maxUnits; i++) {
    const u = state.bench[i]
    if (!u) continue
    const def = UNIT_BY_ID[u.unitId]
    const order = def.range === 1 ? [...frontSlots, ...backSlots] : [...backSlots, ...frontSlots]
    const slot = order.find(([r, c]) => !used.has(`${r},${c}`))
    if (!slot) break
    used.add(`${slot[0]},${slot[1]}`)
    state.board.push({ ...u, row: slot[0], col: slot[1] })
    state.bench[i] = null
    deployed++
  }
  return deployed
}

export function rerollShop(state, rng = Math.random) {
  if (state.phase !== 'prep') return { ok: false, reason: 'not-prep' }
  if (state.gold < REROLL_COST) return { ok: false, reason: 'no-gold' }
  state.gold -= REROLL_COST
  state.shop = rollShop(state.level, rng)
  return { ok: true }
}

function addXp(state, amount) {
  if (state.level >= MAX_LEVEL) return false
  state.xp += amount
  let leveled = false
  while (state.level < MAX_LEVEL) {
    const need = getXpToNext(state.level)
    if (state.xp < need) break
    state.xp -= need
    state.level += 1
    leveled = true
  }
  if (state.level >= MAX_LEVEL) state.xp = 0
  return leveled
}

export function buyXp(state) {
  if (state.phase !== 'prep') return { ok: false, reason: 'not-prep' }
  if (state.level >= MAX_LEVEL) return { ok: false, reason: 'max-level' }
  if (state.gold < XP_COST) return { ok: false, reason: 'no-gold' }
  state.gold -= XP_COST
  const leveled = addXp(state, XP_PER_BUY)
  return { ok: true, leveled }
}

export function calcRoundIncome(state, wonRound) {
  const interest = Math.min(MAX_INTEREST, Math.floor(state.gold / 10))
  const nextStreak = wonRound
    ? state.streak > 0
      ? state.streak + 1
      : 1
    : state.streak < 0
      ? state.streak - 1
      : -1
  const absStreak = Math.abs(nextStreak)
  const streakBonus = absStreak >= 4 ? 2 : absStreak >= 2 ? 1 : 0
  const winBonus = wonRound ? 1 : 0
  const total = BASE_INCOME + interest + streakBonus + winBonus
  return {
    base: BASE_INCOME,
    interest,
    streakBonus,
    winBonus,
    total,
    nextStreak,
  }
}

// Mô phỏng giao tranh tự động theo tick xác định, trả về danh sách sự kiện để phát lại.
export function simulateBattle(playerUnits, enemyUnits, seed = 1) {
  const rng = createRng(seed)
  const playerSyn = computeSynergies(playerUnits)
  const enemySyn = computeSynergies(enemyUnits)

  const makeActor = (u, side, bonuses) => {
    const stats = getUnitStats(u.unitId, u.star)
    const maxHp = Math.round(stats.maxHp * (1 + bonuses.maxHpPct))
    return {
      uid: u.uid,
      unitId: u.unitId,
      name: stats.name,
      icon: stats.icon,
      star: u.star,
      side,
      row: u.row,
      col: u.col,
      maxHp,
      hp: maxHp,
      atk: stats.atk,
      range: stats.range,
      attackSpeed: Number((stats.speed * (1 + bonuses.attackSpeed)).toFixed(3)),
      armor: bonuses.armor,
      spellBonus: bonuses.spellBonus,
      critChance: bonuses.critChance,
      critMult: bonuses.critMult,
      burn: bonuses.burn,
      cooldown: 0,
      moveCooldown: 0,
      alive: true,
    }
  }

  const actors = [
    ...playerUnits.map(u => makeActor(u, 'player', playerSyn.bonuses)),
    ...enemyUnits.map(u => makeActor(u, 'enemy', enemySyn.bonuses)),
  ]

  const initialActors = actors.map(a => ({
    uid: a.uid,
    unitId: a.unitId,
    name: a.name,
    icon: a.icon,
    star: a.star,
    side: a.side,
    row: a.row,
    col: a.col,
    maxHp: a.maxHp,
    hp: a.maxHp,
  }))

  const events = []
  const DT = 0.1
  const MAX_TICKS = 300
  const dist = (a, b) => Math.max(Math.abs(a.row - b.row), Math.abs(a.col - b.col))

  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ]

  let tick = 0
  for (tick = 1; tick <= MAX_TICKS; tick++) {
    const alivePlayers = actors.filter(a => a.alive && a.side === 'player')
    const aliveEnemies = actors.filter(a => a.alive && a.side === 'enemy')
    if (alivePlayers.length === 0 || aliveEnemies.length === 0) break

    const turnOrder = actors
      .filter(a => a.alive)
      .sort((a, b) => a.row - b.row || a.col - b.col || a.uid.localeCompare(b.uid))

    for (const actor of turnOrder) {
      if (!actor.alive) continue
      actor.cooldown = Math.max(0, actor.cooldown - DT)
      actor.moveCooldown = Math.max(0, actor.moveCooldown - DT)

      const foes = actors.filter(a => a.alive && a.side !== actor.side)
      if (foes.length === 0) break

      foes.sort(
        (a, b) =>
          dist(actor, a) - dist(actor, b) ||
          a.hp - b.hp ||
          a.row - b.row ||
          a.col - b.col ||
          a.uid.localeCompare(b.uid),
      )
      const target = foes[0]
      const d = dist(actor, target)

      if (d <= actor.range) {
        if (actor.cooldown <= 0) {
          const isCrit = actor.critChance > 0 && rng() < actor.critChance
          const raw = actor.atk * (1 + actor.spellBonus) * (isCrit ? actor.critMult : 1)
          const mitigated = Math.max(1, Math.round(raw * (1 - target.armor)))
          const burnDmg = actor.burn
          const totalDmg = mitigated + burnDmg
          target.hp = Math.max(0, target.hp - totalDmg)

          events.push({
            tick,
            type: 'attack',
            attackerId: actor.uid,
            targetId: target.uid,
            damage: totalDmg,
            crit: isCrit,
            burnDmg,
            targetHp: target.hp,
            targetMaxHp: target.maxHp,
          })

          if (target.hp <= 0) {
            target.alive = false
            events.push({
              tick,
              type: 'death',
              unitId: target.uid,
              killerId: actor.uid,
            })
          }

          actor.cooldown = 1 / actor.attackSpeed
        }
      } else if (actor.moveCooldown <= 0) {
        const occupied = new Set(actors.filter(a => a.alive && a !== actor).map(a => `${a.row},${a.col}`))
        let bestTile = null
        let bestScore = d * 100 + Math.abs(actor.row - target.row) + Math.abs(actor.col - target.col)

        for (const [dr, dc] of dirs) {
          const nr = actor.row + dr
          const nc = actor.col + dc
          if (nr < 0 || nr >= BOARD_ROWS || nc < 0 || nc >= BOARD_COLS) continue
          if (occupied.has(`${nr},${nc}`)) continue
          const nd = Math.max(Math.abs(nr - target.row), Math.abs(nc - target.col))
          const manhattan = Math.abs(nr - target.row) + Math.abs(nc - target.col)
          const score = nd * 100 + manhattan
          if (score < bestScore) {
            bestScore = score
            bestTile = [nr, nc]
          }
        }

        if (bestTile) {
          const fromRow = actor.row
          const fromCol = actor.col
          actor.row = bestTile[0]
          actor.col = bestTile[1]
          events.push({
            tick,
            type: 'move',
            unitId: actor.uid,
            fromRow,
            fromCol,
            toRow: actor.row,
            toCol: actor.col,
          })
          actor.moveCooldown = 0.45
        }
      }
    }
  }

  const playerAlive = actors.filter(a => a.alive && a.side === 'player')
  const enemyAlive = actors.filter(a => a.alive && a.side === 'enemy')

  let winner = 'draw'
  if (playerAlive.length > 0 && enemyAlive.length === 0) {
    winner = 'player'
  } else if (enemyAlive.length > 0 && playerAlive.length === 0) {
    winner = 'enemy'
  } else if (playerAlive.length !== enemyAlive.length) {
    winner = playerAlive.length > enemyAlive.length ? 'player' : 'enemy'
  } else {
    const pRatio = playerAlive.reduce((s, u) => s + u.hp / u.maxHp, 0)
    const eRatio = enemyAlive.reduce((s, u) => s + u.hp / u.maxHp, 0)
    if (pRatio > eRatio + 0.01) winner = 'player'
    else if (eRatio > pRatio + 0.01) winner = 'enemy'
  }

  const survivors = winner === 'player' ? playerAlive : winner === 'enemy' ? enemyAlive : []
  const damage =
    winner === 'draw'
      ? 5
      : 4 + survivors.reduce((sum, u) => sum + u.star * 3, 0)

  return {
    winner,
    damage,
    playerAlive: playerAlive.length,
    enemyAlive: enemyAlive.length,
    playerSynergies: playerSyn.list,
    enemySynergies: enemySyn.list,
    initialActors,
    events,
    durationTicks: tick,
  }
}

export function resolveRound(state, battleResult, rng = Math.random) {
  const wonRound = battleResult.winner === 'player'
  const hpLost = wonRound ? 0 : battleResult.damage

  state.hp = Math.max(0, state.hp - hpLost)
  state.lastBattle = battleResult
  state.history.push({
    round: state.round,
    winner: battleResult.winner,
    hpLost,
  })

  if (state.hp <= 0) {
    state.phase = 'over'
    state.won = false
    return { over: true, won: false, income: null }
  }

  if (state.mode === 'campaign' && state.round >= CAMPAIGN_ROUNDS && wonRound) {
    state.phase = 'over'
    state.won = true
    return { over: true, won: true, income: null }
  }

  const income = calcRoundIncome(state, wonRound)
  state.streak = income.nextStreak
  state.gold += income.total
  state.lastIncome = income
  addXp(state, PASSIVE_ROUND_XP)

  state.round += 1
  state.shop = rollShop(state.level, rng)
  state.enemies = generateEnemyWave(state.round, state.difficulty, rng)
  state.phase = 'prep'

  return { over: false, won: false, income }
}
