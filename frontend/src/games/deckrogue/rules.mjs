// Động cơ Roguelike Deckbuilder thuần JS (không phụ thuộc React/DOM)
import { CARDS, CARD_BY_ID, STARTER_DECKS, ENEMIES, ENEMY_BY_ID } from './cards.mjs'

export const MAX_FLOORS = 6
export const BASE_MAX_HP = 60
export const BASE_ENERGY = 3
export const HAND_SIZE = 5
export const SKIP_HEAL = 8
export const CAMPFIRE_HEAL = 20
export const CAMPFIRE_STRENGTH = 2

// PRNG thuần túy (LCG 32-bit) để giữ state hoàn toàn bất biến & có thể tái lập
export function nextRng(rng) {
  const next = (Math.imul(rng | 0, 1664525) + 1013904223) >>> 0
  return { rng: next, value: next / 4294967296 }
}

function shuffleWithRng(list, rng) {
  const arr = list.slice()
  let cur = rng
  for (let i = arr.length - 1; i > 0; i--) {
    const step = nextRng(cur)
    cur = step.rng
    const j = Math.floor(step.value * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return { list: arr, rng: cur }
}

function makeCardInstance(cardId, uid) {
  return { uid, cardId }
}

// Tính sát thương 1 đòn đánh (có tính Sức mạnh và Yếu)
export function calcAttackDamage(baseDamage, attackerStrength = 0, attackerWeak = 0) {
  let dmg = Math.max(0, baseDamage + attackerStrength)
  if (attackerWeak > 0) {
    dmg = Math.floor(dmg * 0.75)
  }
  return dmg
}

// Tính sát thương hiển thị của 1 lá bài đối với người chơi hiện tại
export function getCardDamage(card, player) {
  if (!card) return 0
  let base = card.damage || 0
  if (card.damageFromBlock) {
    base += player.block || 0
  }
  if (base <= 0) return 0
  return calcAttackDamage(base, player.strength || 0, player.weak || 0)
}

// Tính sát thương thực tế của ý định quái vật
export function getEnemyIntentDamage(intent, enemy) {
  if (!intent) return 0
  if (intent.type === 'attack' || intent.type === 'attack_block' || intent.type === 'multi_attack' || intent.type === 'weaken') {
    return calcAttackDamage(intent.value || 0, enemy.strength || 0, enemy.weak || 0)
  }
  return 0
}

// Chuỗi hiển thị ý định tiếp theo của quái vật
export function formatIntent(intent, enemy) {
  if (!intent) return ''
  const dmg = getEnemyIntentDamage(intent, enemy)
  switch (intent.type) {
    case 'attack':
      return `⚔️ ${intent.label || 'Tấn công'} ${dmg}`
    case 'multi_attack':
      return `⚔️ ${intent.label || 'Liên kích'} ${dmg}×${intent.hits || 2}`
    case 'block':
      return `🛡️ ${intent.label || 'Thủ'} ${intent.value}`
    case 'poison':
      return `☠️ ${intent.label || 'Phun độc'} ${intent.value}`
    case 'attack_block':
      return `⚔️ ${dmg} · 🛡️ ${intent.block}`
    case 'buff':
      return `🔥 ${intent.label || 'Tăng lực'} +${intent.value}`
    case 'weaken':
      return `🕸️ ${dmg} + Yếu ${intent.weak}`
    default:
      return `${intent.label || 'Hành động'}`
  }
}

// Chọn quái vật cho tầng 1..6 (có điều chỉnh độ khó)
function spawnEnemy(floor, difficulty, rng, defeatedIds = []) {
  let pool = ENEMIES.filter(e => e.floors.includes(floor))
  // Tránh lặp lại quái vừa gặp nếu có lựa chọn khác
  const fresh = pool.filter(e => !defeatedIds.includes(e.id))
  if (fresh.length > 0) pool = fresh
  if (pool.length === 0) pool = [ENEMY_BY_ID.dragon_boss]

  const step = nextRng(rng)
  const template = pool[Math.floor(step.value * pool.length)]
  const hpMult = difficulty === 'kho' ? 1.25 : 1
  const atkBonus = difficulty === 'kho' ? 2 : 0
  const maxHp = Math.round(template.maxHp * hpMult)

  const intents = template.intents.map(it => {
    if (it.type === 'attack' || it.type === 'attack_block' || it.type === 'weaken') {
      return { ...it, value: it.value + atkBonus }
    }
    if (it.type === 'multi_attack') {
      return { ...it, value: it.value + (difficulty === 'kho' ? 1 : 0) }
    }
    if (it.type === 'poison' && difficulty === 'kho') {
      return { ...it, value: it.value + 1 }
    }
    return { ...it }
  })

  return {
    rng: step.rng,
    enemy: {
      id: template.id,
      name: template.name,
      icon: template.icon,
      isBoss: Boolean(template.isBoss),
      hp: maxHp,
      maxHp,
      block: 0,
      poison: 0,
      strength: 0,
      weak: 0,
      intents,
      intentIndex: 0,
      intent: intents[0],
    },
  }
}

// Tạo 3 lá bài phần thưởng không trùng nhau, ưu tiên theo lớp nhân vật
function rollRewards(mode, rng) {
  const candidates = CARDS.filter(c => c.pool !== 'starter')
  const weighted = []
  for (const c of candidates) {
    const weight = c.pool === mode ? 3 : c.pool === 'common' ? 2 : 1
    for (let i = 0; i < weight; i++) weighted.push(c.id)
  }

  const chosen = []
  let cur = rng
  let guard = 0
  while (chosen.length < 3 && guard < 100) {
    guard++
    const step = nextRng(cur)
    cur = step.rng
    const pick = weighted[Math.floor(step.value * weighted.length)]
    if (!chosen.includes(pick)) chosen.push(pick)
  }
  return { rewards: chosen, rng: cur }
}

// Rút `count` lá từ chồng rút lên tay, tự xáo chồng bỏ khi hết bài rút
export function drawCards(state, count) {
  let drawPile = state.drawPile.slice()
  let discardPile = state.discardPile.slice()
  let hand = state.hand.slice()
  let rng = state.rng
  let reshuffled = false

  for (let i = 0; i < count; i++) {
    if (drawPile.length === 0) {
      if (discardPile.length === 0) break
      const sh = shuffleWithRng(discardPile, rng)
      drawPile = sh.list
      discardPile = []
      rng = sh.rng
      reshuffled = true
    }
    const top = drawPile.pop()
    if (top) hand.push(top)
  }

  return {
    ...state,
    drawPile,
    discardPile,
    hand,
    rng,
    reshuffled,
  }
}

// Bắt đầu trận chiến của một tầng mới
function startFloorCombat(state, floor) {
  const spawned = spawnEnemy(floor, state.difficulty, state.rng, state.defeatedEnemies)
  let nextUid = state.nextUid
  const deckInstances = state.deck.map(cardId => makeCardInstance(cardId, nextUid++))
  const shuffled = shuffleWithRng(deckInstances, spawned.rng)

  const baseState = {
    ...state,
    floor,
    turn: 1,
    phase: 'combat',
    rng: shuffled.rng,
    nextUid,
    player: {
      ...state.player,
      block: 0,
      poison: 0,
      weak: 0,
      thorns: 0,
      strength: state.player.bonusStrength || 0,
    },
    enemy: spawned.enemy,
    energy: state.maxEnergy,
    drawPile: shuffled.list,
    hand: [],
    discardPile: [],
    exhaustPile: [],
    rewards: [],
    lastEvents: [{ type: 'floor', text: `Tầng ${floor}: Gặp ${spawned.enemy.name}!` }],
  }

  return drawCards(baseState, HAND_SIZE)
}

// Tạo lượt chơi mới
export function freshRun({ mode = 'knight', difficulty = 'thuong', seed = 1 } = {}) {
  const heroClass = mode === 'mage' ? 'mage' : 'knight'
  const diff = difficulty === 'kho' ? 'kho' : 'thuong'
  const deck = (STARTER_DECKS[heroClass] || STARTER_DECKS.knight).slice()

  const init = {
    mode: heroClass,
    difficulty: diff,
    floor: 1,
    maxFloors: MAX_FLOORS,
    turn: 1,
    phase: 'combat', // 'combat' | 'reward' | 'campfire' | 'victory' | 'defeat'
    rng: (seed >>> 0) || 1,
    nextUid: 1,
    deck,
    defeatedEnemies: [],
    maxEnergy: BASE_ENERGY,
    energy: BASE_ENERGY,
    player: {
      hp: BASE_MAX_HP,
      maxHp: BASE_MAX_HP,
      block: 0,
      poison: 0,
      strength: 0,
      bonusStrength: 0,
      weak: 0,
      thorns: 0,
    },
    enemy: null,
    drawPile: [],
    hand: [],
    discardPile: [],
    exhaustPile: [],
    rewards: [],
    lastEvents: [],
    lastAction: null,
  }

  return startFloorCombat(init, 1)
}

// Áp dụng sát thương có trừ Giáp trước rồi mới trừ Máu
function applyDamageWithBlock(target, amount) {
  const blocked = Math.min(target.block, amount)
  const hpLoss = Math.max(0, amount - blocked)
  return {
    target: {
      ...target,
      block: target.block - blocked,
      hp: Math.max(0, target.hp - hpLoss),
    },
    blocked,
    hpLoss,
  }
}

// Xử lý khi quái vật bị hạ gục
function handleEnemyDefeated(state, events) {
  const defeatedEnemies = [...state.defeatedEnemies, state.enemy.id]
  if (state.floor >= state.maxFloors) {
    return {
      ...state,
      defeatedEnemies,
      phase: 'victory',
      rewards: [],
      lastEvents: [...events, { type: 'victory', text: `🏆 Bạn đã hạ gục ${state.enemy.name}!` }],
    }
  }
  const rolled = rollRewards(state.mode, state.rng)
  return {
    ...state,
    rng: rolled.rng,
    defeatedEnemies,
    phase: 'reward',
    rewards: rolled.rewards,
    lastEvents: [...events, { type: 'win_floor', text: `✅ Hạ gục ${state.enemy.name}! Chọn phần thưởng.` }],
  }
}

// Đánh 1 lá bài trên tay (theo vị trí handIndex)
export function playCard(state, handIndex) {
  if (state.phase !== 'combat') {
    return { ...state, lastAction: { ok: false, reason: 'not-combat' } }
  }
  if (handIndex < 0 || handIndex >= state.hand.length) {
    return { ...state, lastAction: { ok: false, reason: 'invalid-index' } }
  }

  const inst = state.hand[handIndex]
  const card = CARD_BY_ID[inst.cardId]
  if (!card) {
    return { ...state, lastAction: { ok: false, reason: 'unknown-card' } }
  }
  if (state.energy < card.cost) {
    return { ...state, lastAction: { ok: false, reason: 'no-energy' } }
  }

  const events = []
  let player = { ...state.player }
  let enemy = { ...state.enemy }
  let energy = state.energy - card.cost

  // Bỏ lá bài khỏi tay sang chồng bỏ hoặc tiêu hao
  const hand = state.hand.filter((_, i) => i !== handIndex)
  const discardPile = card.exhaust ? state.discardPile.slice() : [...state.discardPile, inst]
  const exhaustPile = card.exhaust ? [...state.exhaustPile, inst] : state.exhaustPile.slice()

  // 1. Sát thương tấn công
  const perHit = getCardDamage(card, player)
  const hits = card.hits || (perHit > 0 ? 1 : 0)
  let totalHpLoss = 0
  let totalBlocked = 0
  for (let h = 0; h < hits; h++) {
    const res = applyDamageWithBlock(enemy, perHit)
    enemy = res.target
    totalHpLoss += res.hpLoss
    totalBlocked += res.blocked
  }
  if (hits > 0) {
    events.push({
      type: 'player_attack',
      cardId: card.id,
      damage: totalHpLoss,
      blocked: totalBlocked,
      text: `${card.icon} ${card.name} gây ${totalHpLoss + totalBlocked} sát thương${totalBlocked > 0 ? ` (${totalBlocked} bị chặn)` : ''}.`,
    })
  }

  // 2. Giáp
  if (card.block) {
    player.block += card.block
    events.push({ type: 'player_block', amount: card.block, text: `🛡️ +${card.block} Giáp.` })
  }

  // 3. Độc lên địch
  if (card.poison) {
    enemy.poison += card.poison
    events.push({ type: 'apply_poison', amount: card.poison, text: `☠️ Gây +${card.poison} Độc.` })
  }

  // 4. Làm yếu địch
  if (card.weak) {
    enemy.weak += card.weak
    events.push({ type: 'apply_weak', amount: card.weak, text: `🕸️ Địch bị Yếu ${card.weak} lượt.` })
  }

  // 5. Sức mạnh
  if (card.strength) {
    player.strength += card.strength
    events.push({ type: 'player_buff', amount: card.strength, text: `💪 +${card.strength} Sức mạnh.` })
  }

  // 6. Gai phản đòn
  if (card.thorns) {
    player.thorns += card.thorns
    events.push({ type: 'player_thorns', amount: card.thorns, text: `🌵 +${card.thorns} Gai phản đòn.` })
  }

  // 7. Hồi máu
  if (card.heal) {
    const before = player.hp
    player.hp = Math.min(player.maxHp, player.hp + card.heal)
    const gained = player.hp - before
    events.push({ type: 'player_heal', amount: gained, text: `💚 Hồi ${gained} HP.` })
  }

  // 8. Tự chịu sát thương (ví dụ Xung Phong)
  if (card.selfDamage) {
    player.hp = Math.max(0, player.hp - card.selfDamage)
    events.push({ type: 'self_damage', amount: card.selfDamage, text: `💢 Tự mất ${card.selfDamage} HP.` })
  }

  // 9. Tăng năng lượng
  if (card.gainEnergy) {
    energy += card.gainEnergy
    events.push({ type: 'gain_energy', amount: card.gainEnergy, text: `⚡ +${card.gainEnergy} Năng lượng.` })
  }

  let next = {
    ...state,
    player,
    enemy,
    energy,
    hand,
    discardPile,
    exhaustPile,
    lastEvents: events,
    lastAction: { ok: true, cardId: card.id },
  }

  // 10. Rút bài nếu lá có hiệu ứng rút
  if (card.draw && enemy.hp > 0 && player.hp > 0) {
    next = drawCards(next, card.draw)
    next = {
      ...next,
      lastEvents: [...next.lastEvents, { type: 'draw', amount: card.draw, text: `🃏 Rút ${card.draw} lá.` }],
    }
  }

  // Kiểm tra thắng/thua
  if (next.enemy.hp <= 0) {
    return handleEnemyDefeated(next, next.lastEvents)
  }
  if (next.player.hp <= 0) {
    return {
      ...next,
      phase: 'defeat',
      lastEvents: [...next.lastEvents, { type: 'defeat', text: '💀 Bạn đã gục ngã!' }],
    }
  }

  return next
}

// Kết thúc lượt người chơi -> chạy lượt quái vật -> bắt đầu lượt người chơi mới
export function endPlayerTurn(state) {
  if (state.phase !== 'combat') {
    return { ...state, lastAction: { ok: false, reason: 'not-combat' } }
  }

  const events = []
  let player = { ...state.player }
  let enemy = { ...state.enemy }

  // Bỏ hết bài còn trên tay vào chồng bỏ
  const discardPile = [...state.discardPile, ...state.hand]

  // Giảm Yếu của người chơi khi hết lượt
  if (player.weak > 0) player.weak -= 1

  // --- Bắt đầu lượt quái vật ---
  enemy.block = 0

  // Độc trên quái vật phát tác đầu lượt (xuyên Giáp) và giảm 1
  if (enemy.poison > 0) {
    const poisonDmg = enemy.poison
    enemy.hp = Math.max(0, enemy.hp - poisonDmg)
    enemy.poison = Math.max(0, enemy.poison - 1)
    events.push({
      type: 'enemy_poison',
      damage: poisonDmg,
      text: `☠️ Độc rút ${poisonDmg} HP của ${enemy.name}!`,
    })
    if (enemy.hp <= 0) {
      const deadState = {
        ...state,
        player,
        enemy,
        hand: [],
        discardPile,
        lastAction: { ok: true, endedTurn: true },
      }
      return handleEnemyDefeated(deadState, events)
    }
  }

  // Quái vật thực hiện ý định đã báo trước
  const intent = enemy.intent
  if (intent) {
    if (intent.type === 'attack' || intent.type === 'multi_attack' || intent.type === 'attack_block' || intent.type === 'weaken') {
      const perHit = getEnemyIntentDamage(intent, enemy)
      const hits = intent.type === 'multi_attack' ? (intent.hits || 2) : 1
      let totalLoss = 0
      let totalBlocked = 0

      for (let h = 0; h < hits; h++) {
        const res = applyDamageWithBlock(player, perHit)
        player = res.target
        totalLoss += res.hpLoss
        totalBlocked += res.blocked
        // Gai phản đòn
        if (player.thorns > 0 && enemy.hp > 0) {
          enemy.hp = Math.max(0, enemy.hp - player.thorns)
          events.push({
            type: 'thorns_hit',
            damage: player.thorns,
            text: `🌵 Giáp gai phản ${player.thorns} sát thương!`,
          })
        }
      }

      events.push({
        type: 'enemy_attack',
        damage: totalLoss,
        blocked: totalBlocked,
        text: `${enemy.icon} ${enemy.name} đánh gây ${totalLoss} HP${totalBlocked > 0 ? ` (chặn ${totalBlocked})` : ''}.`,
      })

      if (intent.type === 'attack_block' && intent.block) {
        enemy.block += intent.block
        events.push({ type: 'enemy_block', amount: intent.block, text: `🛡️ ${enemy.name} nhận ${intent.block} Giáp.` })
      }
      if (intent.type === 'weaken' && intent.weak) {
        player.weak += intent.weak
        events.push({ type: 'player_weaken', amount: intent.weak, text: `🕸️ Bạn bị Yếu ${intent.weak} lượt!` })
      }
    } else if (intent.type === 'block') {
      enemy.block += intent.value
      events.push({ type: 'enemy_block', amount: intent.value, text: `🛡️ ${enemy.name} dựng ${intent.value} Giáp.` })
    } else if (intent.type === 'poison') {
      player.poison += intent.value
      events.push({ type: 'player_poisoned', amount: intent.value, text: `☠️ ${enemy.name} phun ${intent.value} Độc lên bạn!` })
    } else if (intent.type === 'buff') {
      enemy.strength += intent.value
      events.push({ type: 'enemy_buff', amount: intent.value, text: `🔥 ${enemy.name} tăng +${intent.value} Sức mạnh!` })
    }
  }

  // Giảm Yếu của quái sau khi hành động
  if (enemy.weak > 0) enemy.weak -= 1

  // Chuyển sang ý định tiếp theo
  const nextIntentIndex = (enemy.intentIndex + 1) % enemy.intents.length
  enemy.intentIndex = nextIntentIndex
  enemy.intent = enemy.intents[nextIntentIndex]

  // Kiểm tra nếu quái chết do Giáp gai
  if (enemy.hp <= 0) {
    const deadState = {
      ...state,
      player,
      enemy,
      hand: [],
      discardPile,
      lastAction: { ok: true, endedTurn: true },
    }
    return handleEnemyDefeated(deadState, events)
  }

  // Kiểm tra nếu người chơi gục ngã
  if (player.hp <= 0) {
    return {
      ...state,
      player,
      enemy,
      hand: [],
      discardPile,
      phase: 'defeat',
      lastEvents: [...events, { type: 'defeat', text: '💀 Bạn đã gục ngã!' }],
      lastAction: { ok: true, endedTurn: true },
    }
  }

  // --- Bắt đầu lượt mới của người chơi ---
  player.block = 0

  // Độc trên người chơi phát tác đầu lượt
  if (player.poison > 0) {
    const pDmg = player.poison
    player.hp = Math.max(0, player.hp - pDmg)
    player.poison = Math.max(0, player.poison - 1)
    events.push({ type: 'player_poison_tick', damage: pDmg, text: `☠️ Độc rút ${pDmg} HP của bạn!` })
    if (player.hp <= 0) {
      return {
        ...state,
        player,
        enemy,
        hand: [],
        discardPile,
        phase: 'defeat',
        lastEvents: [...events, { type: 'defeat', text: '💀 Bạn đã gục ngã vì trúng độc!' }],
        lastAction: { ok: true, endedTurn: true },
      }
    }
  }

  const nextTurnState = {
    ...state,
    turn: state.turn + 1,
    energy: state.maxEnergy,
    player,
    enemy,
    hand: [],
    discardPile,
    lastEvents: events,
    lastAction: { ok: true, endedTurn: true },
  }

  return drawCards(nextTurnState, HAND_SIZE)
}

// Sau khi chọn/bỏ qua phần thưởng: trước Boss tầng 6 có Trại Lửa nghỉ ngơi
function advanceAfterReward(state) {
  if (state.floor === state.maxFloors - 1) {
    return {
      ...state,
      phase: 'campfire',
      rewards: [],
      lastEvents: [{ type: 'campfire', text: '🔥 Trại Lửa trước cửa hang Rồng! Hãy nghỉ ngơi hoặc rèn luyện.' }],
    }
  }
  return startFloorCombat(state, state.floor + 1)
}

// Chọn 1 trong 3 lá phần thưởng để thêm vào bộ bài
export function pickReward(state, rewardIndex) {
  if (state.phase !== 'reward') {
    return { ...state, lastAction: { ok: false, reason: 'not-reward' } }
  }
  if (rewardIndex < 0 || rewardIndex >= state.rewards.length) {
    return { ...state, lastAction: { ok: false, reason: 'invalid-reward' } }
  }
  const cardId = state.rewards[rewardIndex]
  const next = {
    ...state,
    deck: [...state.deck, cardId],
    lastAction: { ok: true, picked: cardId },
  }
  return advanceAfterReward(next)
}

// Bỏ qua phần thưởng và hồi 8 HP
export function skipReward(state) {
  if (state.phase !== 'reward') {
    return { ...state, lastAction: { ok: false, reason: 'not-reward' } }
  }
  const hp = Math.min(state.player.maxHp, state.player.hp + SKIP_HEAL)
  const next = {
    ...state,
    player: { ...state.player, hp },
    lastAction: { ok: true, skipped: true, healed: hp - state.player.hp },
  }
  return advanceAfterReward(next)
}

// Trại lửa trước Boss: Nghỉ ngơi hồi 20 HP
export function campfireRest(state) {
  if (state.phase !== 'campfire') {
    return { ...state, lastAction: { ok: false, reason: 'not-campfire' } }
  }
  const hp = Math.min(state.player.maxHp, state.player.hp + CAMPFIRE_HEAL)
  const next = {
    ...state,
    player: { ...state.player, hp },
    lastAction: { ok: true, campfire: 'rest' },
  }
  return startFloorCombat(next, state.floor + 1)
}

// Trại lửa trước Boss: Rèn luyện +2 Sức mạnh cho trận Boss
export function campfireTrain(state) {
  if (state.phase !== 'campfire') {
    return { ...state, lastAction: { ok: false, reason: 'not-campfire' } }
  }
  const next = {
    ...state,
    player: {
      ...state.player,
      bonusStrength: (state.player.bonusStrength || 0) + CAMPFIRE_STRENGTH,
    },
    lastAction: { ok: true, campfire: 'train' },
  }
  return startFloorCombat(next, state.floor + 1)
}
