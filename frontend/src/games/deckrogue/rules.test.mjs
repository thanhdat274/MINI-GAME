import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { CARDS, CARD_BY_ID, ENEMIES, ENEMY_BY_ID } from './cards.mjs'
import {
  MAX_FLOORS,
  BASE_MAX_HP,
  BASE_ENERGY,
  HAND_SIZE,
  SKIP_HEAL,
  CAMPFIRE_HEAL,
  CAMPFIRE_STRENGTH,
  freshRun,
  drawCards,
  playCard,
  endPlayerTurn,
  pickReward,
  skipReward,
  campfireRest,
  campfireTrain,
  calcAttackDamage,
  formatIntent,
} from './rules.mjs'

describe('DeckRogue catalog', () => {
  it('có đủ 18 lá bài riêng biệt và 8 quái vật kết thúc bằng Boss Rồng', () => {
    assert.equal(CARDS.length, 18)
    assert.equal(new Set(CARDS.map(c => c.id)).size, 18)
    assert.equal(ENEMIES.length, 8)
    assert.equal(new Set(ENEMIES.map(e => e.id)).size, 8)
    assert.equal(ENEMY_BY_ID.dragon_boss.isBoss, true)
    assert.deepEqual(ENEMY_BY_ID.dragon_boss.floors, [6])
  })
})

describe('freshRun & deck initialization', () => {
  it('khởi tạo Hiệp sĩ đúng bộ bài 10 lá (5 Chém, 4 Khiên, 1 Đòn Mạnh), 60 HP, 3 Năng lượng, rút 5 lá', () => {
    const s = freshRun({ mode: 'knight', difficulty: 'thuong', seed: 42 })
    assert.equal(s.floor, 1)
    assert.equal(s.phase, 'combat')
    assert.equal(s.player.hp, BASE_MAX_HP)
    assert.equal(s.player.maxHp, BASE_MAX_HP)
    assert.equal(s.energy, BASE_ENERGY)
    assert.equal(s.deck.length, 10)
    assert.equal(s.deck.filter(id => id === 'strike').length, 5)
    assert.equal(s.deck.filter(id => id === 'defend').length, 4)
    assert.equal(s.deck.filter(id => id === 'heavy_blow').length, 1)
    assert.equal(s.hand.length, HAND_SIZE)
    assert.equal(s.drawPile.length, 5)
    assert.equal(s.discardPile.length, 0)
    assert.ok(s.enemy && s.enemy.intent)
  })

  it('khởi tạo Pháp sư và độ khó Khó tăng máu quái', () => {
    const normal = freshRun({ mode: 'mage', difficulty: 'thuong', seed: 7 })
    const hard = freshRun({ mode: 'mage', difficulty: 'kho', seed: 7 })
    assert.equal(normal.deck.length, 10)
    assert.ok(normal.deck.includes('poison_dart'))
    assert.ok(normal.deck.includes('focus_draw'))
    assert.ok(hard.enemy.maxHp > normal.enemy.maxHp)
  })
})

describe('Energy cost & playing cards', () => {
  it('trừ năng lượng khi đánh bài và chặn đánh khi không đủ năng lượng', () => {
    let s = freshRun({ mode: 'knight', seed: 10 })
    s = {
      ...s,
      energy: 2,
      hand: [
        { uid: 101, cardId: 'heavy_blow' }, // cost 2
        { uid: 102, cardId: 'strike' }, // cost 1
      ],
    }
    const enemyHpBefore = s.enemy.hp
    const after1 = playCard(s, 0)
    assert.equal(after1.lastAction.ok, true)
    assert.equal(after1.energy, 0)
    assert.equal(after1.enemy.hp, enemyHpBefore - CARD_BY_ID.heavy_blow.damage)
    assert.equal(after1.hand.length, 1)
    assert.equal(after1.discardPile.length, 1)

    // Không đủ năng lượng cho Chém (cost 1)
    const after2 = playCard(after1, 0)
    assert.equal(after2.lastAction.ok, false)
    assert.equal(after2.lastAction.reason, 'no-energy')
    assert.equal(after2.hand.length, 1)
  })
})

describe('Block absorption & enemy intent execution', () => {
  it('Giáp hấp thụ sát thương của quái và tự đặt lại về 0 vào đầu lượt sau', () => {
    let s = freshRun({ mode: 'knight', seed: 1 })
    s = {
      ...s,
      energy: 3,
      hand: [{ uid: 1, cardId: 'defend' }], // +5 block
      enemy: {
        ...s.enemy,
        intents: [{ type: 'attack', value: 12, label: 'Tấn công' }],
        intentIndex: 0,
        intent: { type: 'attack', value: 12, label: 'Tấn công' },
      },
    }

    assert.equal(formatIntent(s.enemy.intent, s.enemy), '⚔️ Tấn công 12')

    s = playCard(s, 0)
    assert.equal(s.player.block, 5)

    const next = endPlayerTurn(s)
    // Quái đánh 12 -> 5 bị giáp chặn -> mất 7 HP
    assert.equal(next.player.hp, BASE_MAX_HP - 7)
    // Đầu lượt mới của người chơi, giáp đặt lại về 0 và hồi 3 năng lượng
    assert.equal(next.player.block, 0)
    assert.equal(next.energy, BASE_ENERGY)
    assert.equal(next.turn, 2)
  })

  it('Sức mạnh tăng sát thương và Yếu giảm 25% sát thương', () => {
    assert.equal(calcAttackDamage(10, 2, 0), 12)
    assert.equal(calcAttackDamage(10, 2, 1), 9) // floor(12 * 0.75) = 9
  })
})

describe('Poison tick', () => {
  it('Độc gây sát thương xuyên Giáp đầu lượt quái và giảm 1 mỗi lượt', () => {
    let s = freshRun({ mode: 'mage', seed: 5 })
    s = {
      ...s,
      hand: [],
      enemy: {
        ...s.enemy,
        hp: 20,
        block: 10,
        poison: 4,
        intents: [{ type: 'block', value: 5, label: 'Thủ' }],
        intentIndex: 0,
        intent: { type: 'block', value: 5, label: 'Thủ' },
      },
    }

    const next = endPlayerTurn(s)
    // Đầu lượt quái: block reset, poison trừ 4 HP trực tiếp -> còn 16 HP, poison giảm còn 3, rồi quái dựng 5 giáp
    assert.equal(next.enemy.hp, 16)
    assert.equal(next.enemy.poison, 3)
    assert.equal(next.enemy.block, 5)
  })

  it('Độc có thể hạ gục quái đầu lượt trước khi quái kịp đánh', () => {
    let s = freshRun({ mode: 'mage', seed: 5 })
    s = {
      ...s,
      hand: [],
      enemy: {
        ...s.enemy,
        hp: 3,
        poison: 4,
        intents: [{ type: 'attack', value: 99, label: 'Chí mạng' }],
        intentIndex: 0,
        intent: { type: 'attack', value: 99, label: 'Chí mạng' },
      },
    }

    const next = endPlayerTurn(s)
    assert.equal(next.enemy.hp, 0)
    assert.equal(next.phase, 'reward')
    assert.equal(next.player.hp, BASE_MAX_HP)
  })
})

describe('Draw and discard pile reshuffle', () => {
  it('tự động xáo chồng bỏ thành chồng rút khi rút vượt số lá còn lại', () => {
    let s = freshRun({ mode: 'knight', seed: 99 })
    s = {
      ...s,
      hand: [],
      drawPile: [{ uid: 1, cardId: 'strike' }],
      discardPile: [
        { uid: 2, cardId: 'defend' },
        { uid: 3, cardId: 'heavy_blow' },
        { uid: 4, cardId: 'strike' },
      ],
    }

    const next = drawCards(s, 3)
    assert.equal(next.hand.length, 3)
    assert.equal(next.drawPile.length, 1)
    assert.equal(next.discardPile.length, 0)
    assert.equal(next.reshuffled, true)
  })
})

describe('Reward drafting, campfire, boss victory & defeat', () => {
  it('chọn thưởng thêm lá vào bộ bài, bỏ qua thưởng hồi 8 HP, và tầng 5 dẫn tới Trại Lửa trước Boss Rồng', () => {
    let s = freshRun({ mode: 'knight', seed: 12 })
    // Hạ quái tầng 1
    s = {
      ...s,
      hand: [{ uid: 9, cardId: 'heavy_blow' }],
      enemy: { ...s.enemy, hp: 10 },
    }
    const wonFloor1 = playCard(s, 0)
    assert.equal(wonFloor1.phase, 'reward')
    assert.equal(wonFloor1.rewards.length, 3)

    // Chọn lá thưởng đầu tiên
    const picked = pickReward(wonFloor1, 0)
    assert.equal(picked.deck.length, 11)
    assert.equal(picked.deck[10], wonFloor1.rewards[0])
    assert.equal(picked.floor, 2)
    assert.equal(picked.phase, 'combat')

    // Thử bỏ qua thưởng khi đang mất máu -> hồi 8 HP
    const damagedReward = {
      ...wonFloor1,
      player: { ...wonFloor1.player, hp: 40 },
    }
    const skipped = skipReward(damagedReward)
    assert.equal(skipped.player.hp, 40 + SKIP_HEAL)
    assert.equal(skipped.deck.length, 10)
    assert.equal(skipped.floor, 2)

    // Tầng 5 thưởng xong -> vào Trại Lửa trước Boss tầng 6
    const floor5Reward = { ...wonFloor1, floor: 5, player: { ...wonFloor1.player, hp: 30 } }
    const atCamp = pickReward(floor5Reward, 0)
    assert.equal(atCamp.phase, 'campfire')

    const afterRest = campfireRest(atCamp)
    assert.equal(afterRest.phase, 'combat')
    assert.equal(afterRest.floor, MAX_FLOORS)
    assert.equal(afterRest.enemy.id, 'dragon_boss')
    assert.equal(afterRest.player.hp, 30 + CAMPFIRE_HEAL)

    const afterTrain = campfireTrain(atCamp)
    assert.equal(afterTrain.floor, MAX_FLOORS)
    assert.equal(afterTrain.player.strength, CAMPFIRE_STRENGTH)
  })

  it('hạ Boss Rồng tầng 6 dẫn tới chiến thắng (victory)', () => {
    let s = freshRun({ mode: 'knight', seed: 12 })
    s = {
      ...s,
      floor: MAX_FLOORS,
      hand: [{ uid: 50, cardId: 'heavy_blow' }],
      enemy: { ...ENEMY_BY_ID.dragon_boss, hp: 10, block: 0, poison: 0, strength: 0, weak: 0, intentIndex: 0, intent: ENEMY_BY_ID.dragon_boss.intents[0] },
    }
    const won = playCard(s, 0)
    assert.equal(won.phase, 'victory')
    assert.equal(won.enemy.hp, 0)
  })

  it('hết máu dẫn tới thất bại (defeat)', () => {
    let s = freshRun({ mode: 'knight', seed: 3 })
    s = {
      ...s,
      player: { ...s.player, hp: 5, block: 0 },
      hand: [],
      enemy: {
        ...s.enemy,
        intents: [{ type: 'attack', value: 12, label: 'Đòn kết liễu' }],
        intentIndex: 0,
        intent: { type: 'attack', value: 12, label: 'Đòn kết liễu' },
      },
    }
    const lost = endPlayerTurn(s)
    assert.equal(lost.phase, 'defeat')
    assert.equal(lost.player.hp, 0)
  })
})
