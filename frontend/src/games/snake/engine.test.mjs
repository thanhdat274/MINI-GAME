import test from 'node:test'
import assert from 'node:assert/strict'

import { SKINS, DEFAULT_SKIN_ID, getSkin, getSegmentColor, randomSkinId } from './skins.mjs'
import { createSoundEngine, sound } from './sound.mjs'
import { BOT_NAMES, computeBotInput, pickBotName } from './bots.mjs'
import {
  ARENA_RADIUS,
  BASE_SPEED,
  BOOST_MULTIPLIER,
  INITIAL_LENGTH,
  MIN_BOOST_LENGTH,
  SEGMENT_SPACING,
  KILL_BONUS_SCORE,
  KING_BOUNTY_SCORE,
  ROYALE_SHRINK_DELAY,
  POWERUP_TYPES,
  createSnakeEngine,
} from './engine.mjs'

function makeSeededRng(seed = 42) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
}

test('skins.mjs exports 8+ rich skins and helpers', () => {
  assert.ok(SKINS.length >= 8, `expected >= 8 skins, got ${SKINS.length}`)
  for (const skin of SKINS) {
    assert.ok(skin.id && typeof skin.id === 'string')
    assert.ok(skin.name && typeof skin.name === 'string')
    assert.ok(Array.isArray(skin.colors) && skin.colors.length >= 3)
    assert.ok(skin.headColor)
    assert.ok(skin.glowColor)
    assert.ok(skin.trailColor)
    assert.ok(skin.eyeStyle)
  }
  assert.equal(getSkin(DEFAULT_SKIN_ID).id, DEFAULT_SKIN_ID)
  assert.equal(getSkin('nonexistent').id, SKINS[0].id)
  assert.ok(getSegmentColor('rainbow', 3, 1.5).startsWith('hsl('))
  assert.ok(getSegmentColor('emerald', 2).startsWith('#'))
  const picked = randomSkinId(['emerald'], makeSeededRng(1))
  assert.notEqual(picked, 'emerald')
})

test('sound.mjs is safe in Node/SSR and supports mute flag', () => {
  const sfx = createSoundEngine({ muted: false })
  assert.equal(sfx.isMuted(), false)
  sfx.setMuted(true)
  assert.equal(sfx.isMuted(), true)
  assert.equal(sfx.toggleMuted(), false)

  // Calling all methods in Node (without window/AudioContext) must not throw
  assert.doesNotThrow(() => {
    sfx.unlock()
    sfx.playEat()
    sfx.playEatBig()
    sfx.playPowerup('magnet')
    sfx.playBoostStart()
    sfx.setBoostHum(true)
    sfx.setBoostHum(false)
    sfx.playShieldBreak()
    sfx.playKill()
    sfx.playMilestone('king')
    sfx.playMilestone('king_slayer')
    sfx.playDeath()
    sfx.playVictory()
    sfx.playCountdown(false)
    sfx.playCountdown(true)
    sfx.dispose()
    sound.playEat()
  })
})

test('smooth steering, movement, and continuous segment following', () => {
  const engine = createSnakeEngine({ botCount: 0, maxFood: 0, maxPowerups: 0, rng: makeSeededRng(10) })
  const p = engine.getPlayer()
  p.x = 0
  p.y = 0
  p.angle = 0
  p.targetAngle = 0
  p.invulnerableTimer = 0
  for (let i = 0; i < p.segments.length; i++) {
    p.segments[i].x = -i * SEGMENT_SPACING
    p.segments[i].y = 0
  }

  // Request a 90-degree turn (Math.PI / 2)
  engine.setPlayerInput({ targetAngle: Math.PI / 2, boost: false })
  engine.step(1 / 60)

  // Turn rate should be limited (not instantaneous jump to PI/2)
  assert.ok(p.angle > 0 && p.angle < Math.PI / 2, `angle=${p.angle} should turn smoothly`)

  // Step for 1 second so snake curves smoothly
  for (let i = 0; i < 60; i++) engine.step(1 / 60)

  // Verify segment spacing stays continuous and bounded
  for (let i = 1; i < p.segments.length; i++) {
    const dist = Math.hypot(
      p.segments[i - 1].x - p.segments[i].x,
      p.segments[i - 1].y - p.segments[i].y,
    )
    assert.ok(dist <= SEGMENT_SPACING + 0.05, `segment ${i} gap ${dist} exceeded ${SEGMENT_SPACING}`)
  }
})

test('eating food increases score, length, and emits eat event', () => {
  const events = []
  const engine = createSnakeEngine({
    botCount: 0,
    maxFood: 0,
    maxPowerups: 0,
    rng: makeSeededRng(11),
    onEvent: (e) => events.push(e),
  })
  const p = engine.getPlayer()
  p.x = 0
  p.y = 0
  p.angle = 0
  const startLen = p.length
  const startScore = p.score

  // Place a big food orb directly in front of player
  engine.state.food.push({
    id: 'test_orb',
    x: 8,
    y: 0,
    value: 4,
    radius: 12,
    color: '#facc15',
    big: true,
    isLoot: false,
    pulse: 0,
  })

  engine.step(1 / 60)

  assert.equal(engine.state.food.some((f) => f.id === 'test_orb'), false)
  assert.ok(p.length > startLen, 'player should grow')
  assert.equal(p.score, startScore + 40)
  assert.ok(events.some((e) => e.type === 'eat' && e.isPlayer && e.big))
})

test('boost increases speed, drains length, and drops pellets behind tail', () => {
  const engine = createSnakeEngine({ botCount: 0, maxFood: 0, maxPowerups: 0, rng: makeSeededRng(12) })
  const p = engine.getPlayer()
  p.x = 0
  p.y = 0
  p.angle = 0
  p.length = 20
  engine.state.food.length = 0

  engine.setPlayerInput({ targetAngle: 0, boost: true })
  for (let i = 0; i < 30; i++) engine.step(1 / 60)

  assert.equal(p.boosting, true)
  assert.ok(Math.abs(p.speed - BASE_SPEED * BOOST_MULTIPLIER) < 1e-6)
  assert.ok(p.length < 20, `expected length to drain, got ${p.length}`)
  assert.ok(engine.state.food.length >= 1, 'boost should drop glowing pellets behind tail')

  // Drain all the way to MIN_BOOST_LENGTH -> boost stops
  for (let i = 0; i < 240; i++) engine.step(1 / 60)
  assert.ok(p.length >= MIN_BOOST_LENGTH - 0.01)
  assert.equal(p.boosting, false, 'boost should stop at MIN_BOOST_LENGTH')
})

test('power-ups: magnet, shield, double, turbo', () => {
  const events = []
  const engine = createSnakeEngine({
    botCount: 0,
    maxFood: 0,
    maxPowerups: 0,
    rng: makeSeededRng(13),
    onEvent: (e) => events.push(e),
  })
  const p = engine.getPlayer()
  p.x = 0
  p.y = 0
  p.angle = 0
  p.invulnerableTimer = 0

  // 1. Magnet pulls nearby food toward head
  p.powerups.magnet = POWERUP_TYPES.magnet.duration
  engine.state.food.push({
    id: 'mag_orb',
    x: 160,
    y: 0,
    value: 1,
    radius: 6,
    color: '#38bdf8',
    big: false,
    isLoot: false,
    pulse: 0,
  })
  const initialDist = 160
  engine.step(1 / 60)
  const orb = engine.state.food.find((f) => f.id === 'mag_orb')
  assert.ok(orb, 'orb should still exist after 1 frame')
  assert.ok(Math.hypot(orb.x - p.x, orb.y - p.y) < initialDist - 5, 'magnet should pull food closer')
  p.powerups.magnet = 0
  engine.state.food.length = 0

  // 2. Double gives 2x score and 2x growth
  p.powerups.double = POWERUP_TYPES.double.duration
  const beforeScore = p.score
  const beforeLen = p.length
  engine.state.food.push({
    id: 'dbl_orb',
    x: p.x + 5,
    y: p.y,
    value: 2,
    radius: 8,
    color: '#f59e0b',
    big: false,
    isLoot: false,
    pulse: 0,
  })
  engine.step(1 / 60)
  assert.equal(p.score, beforeScore + 40, 'double should award 2x score')
  assert.ok(Math.abs((p.length - beforeLen) - 2 * 0.45 * 2) < 0.01, 'double should award 2x growth')
  p.powerups.double = 0

  // 3. Turbo allows free boost even at MIN_BOOST_LENGTH without draining length
  p.length = MIN_BOOST_LENGTH
  p.powerups.turbo = POWERUP_TYPES.turbo.duration
  engine.setPlayerInput({ targetAngle: 0, boost: true })
  for (let i = 0; i < 20; i++) engine.step(1 / 60)
  assert.equal(p.boosting, true)
  assert.equal(p.length, MIN_BOOST_LENGTH, 'turbo boost should not drain length')
  p.powerups.turbo = 0
  engine.setPlayerInput({ targetAngle: 0, boost: false })

  // 4. Shield absorbs fatal snake body collision and grants brief invulnerability
  p.powerups.shield = POWERUP_TYPES.shield.duration
  p.x = 0
  p.y = 0
  engine.state.snakes.push({
    id: 'enemy1',
    name: 'Rival',
    skin: 'fire',
    isPlayer: false,
    isBot: false,
    isRemote: true,
    alive: true,
    x: 200,
    y: 200,
    angle: 0,
    targetAngle: 0,
    wantBoost: false,
    boosting: false,
    boostDropTimer: 0,
    speed: BASE_SPEED,
    radius: 15,
    length: 20,
    score: 100,
    kills: 0,
    invulnerableTimer: 0,
    powerups: { magnet: 0, shield: 0, double: 0, turbo: 0 },
    segments: [{ x: 200, y: 200 }, { x: 4, y: 0 }],
    spawnTime: 0,
    remoteTarget: null,
  })
  engine.step(1 / 60)
  assert.equal(p.alive, true, 'shield should save player from snake collision')
  assert.equal(p.powerups.shield, 0, 'shield should break after absorbing hit')
  assert.ok(p.invulnerableTimer > 0.5, 'shield break should grant brief invulnerability')
  assert.ok(events.some((e) => e.type === 'shield_break' && e.isPlayer))
})

test('collisions: body hit kills & awards kill credit + death loot; own body is safe', () => {
  const engine = createSnakeEngine({ botCount: 0, maxFood: 0, maxPowerups: 0, rng: makeSeededRng(14) })
  const p = engine.getPlayer()
  p.invulnerableTimer = 0
  p.x = 0
  p.y = 0
  p.angle = 0
  // Align player segments horizontally so segments[8] is far behind head
  for (let i = 0; i < p.segments.length; i++) {
    p.segments[i] = { x: -i * SEGMENT_SPACING, y: 0 }
  }
  // Loop player's own tail segment directly onto head -> must NOT die
  p.segments[p.segments.length - 1] = { x: 0, y: 0 }
  engine.step(1 / 60)
  assert.equal(p.alive, true, 'own body must never kill player')

  // Add an enemy snake whose head runs into player's mid-body (segment 8, far from head)
  const hitSeg = p.segments[8]
  const enemy = {
    id: 'victim_bot',
    name: 'Nạn Nhân',
    skin: 'cobra',
    isPlayer: false,
    isBot: false,
    isRemote: false,
    alive: true,
    x: hitSeg.x,
    y: hitSeg.y,
    angle: Math.PI / 2,
    targetAngle: Math.PI / 2,
    wantBoost: false,
    boosting: false,
    boostDropTimer: 0,
    speed: BASE_SPEED,
    radius: 14,
    length: 20,
    score: 50,
    kills: 0,
    invulnerableTimer: 0,
    powerups: { magnet: 0, shield: 0, double: 0, turbo: 0 },
    segments: Array.from({ length: 20 }, (_, i) => ({ x: hitSeg.x, y: hitSeg.y - i * 8 })),
    spawnTime: 0,
    remoteTarget: null,
  }
  engine.state.snakes.push(enemy)
  const beforeScore = p.score
  engine.state.food.length = 0

  engine.step(1 / 60)

  assert.equal(enemy.alive, false, 'enemy hitting player body should die')
  assert.equal(p.kills, 1, 'player should be credited with 1 kill')
  assert.equal(p.score, beforeScore + KILL_BONUS_SCORE)
  assert.ok(engine.state.food.some((f) => f.isLoot), 'death should spawn loot orbs')
  assert.ok(engine.state.killFeed.length >= 1 && engine.state.killFeed[0].killerName === p.name)
})

test('head-to-head collision: smaller dies and larger survives', () => {
  const engine = createSnakeEngine({ botCount: 0, maxFood: 0, maxPowerups: 0, rng: makeSeededRng(25) })
  const p = engine.getPlayer()
  p.x = 0
  p.y = 0
  p.angle = 0
  p.length = 30
  p.invulnerableTimer = 0
  p.segments = Array.from({ length: 30 }, (_, i) => ({ x: -i * SEGMENT_SPACING, y: 0 }))

  const smaller = {
    id: 'small_rival',
    name: 'Bé Nhỏ',
    skin: 'frost',
    isPlayer: false,
    isBot: false,
    isRemote: false,
    alive: true,
    x: 6,
    y: 0,
    angle: Math.PI,
    targetAngle: Math.PI,
    wantBoost: false,
    boosting: false,
    boostDropTimer: 0,
    speed: BASE_SPEED,
    radius: 13,
    length: 15,
    score: 0,
    kills: 0,
    invulnerableTimer: 0,
    powerups: { magnet: 0, shield: 0, double: 0, turbo: 0 },
    segments: Array.from({ length: 15 }, (_, i) => ({ x: 6 + i * SEGMENT_SPACING, y: 0 })),
    spawnTime: 0,
    remoteTarget: null,
  }
  engine.state.snakes.push(smaller)
  engine.step(1 / 60)

  assert.equal(p.alive, true, 'larger snake should survive head-to-head')
  assert.equal(smaller.alive, false, 'smaller snake should die in head-to-head')
  assert.equal(p.kills, 1)
})

test('arena wall kills snake and royale zone shrinks & ends match', () => {
  const engine = createSnakeEngine({
    mode: 'royale',
    arenaRadius: 600,
    botCount: 1,
    maxFood: 0,
    maxPowerups: 0,
    rng: makeSeededRng(15),
  })
  const p = engine.getPlayer()
  const bot = engine.state.snakes.find((s) => s.isBot)
  p.x = -200
  p.y = 0
  p.angle = 0
  p.targetAngle = 0
  p.invulnerableTimer = 0
  p.segments = Array.from({ length: p.segments.length }, (_, i) => ({ x: -200 - i * SEGMENT_SPACING, y: 0 }))

  bot.x = 200
  bot.y = 0
  bot.angle = 0
  bot.invulnerableTimer = 0
  bot.segments = Array.from({ length: bot.segments.length }, (_, i) => ({ x: 200 - i * SEGMENT_SPACING, y: 0 }))

  // Advance past shrink delay
  engine.state.elapsed = ROYALE_SHRINK_DELAY + 0.1
  const rBefore = engine.state.zoneRadius
  for (let i = 0; i < 15; i++) engine.step(1 / 60)
  assert.ok(engine.state.zoneRadius < rBefore, 'royale zone should shrink')
  assert.equal(p.alive, true, 'player inside safe zone should stay alive')

  // Place bot outside safe zone -> dies -> player wins royale
  bot.x = engine.state.zoneRadius + 50
  bot.y = 0
  engine.step(1 / 60)

  assert.equal(bot.alive, false, 'snake outside royale zone should die')
  assert.equal(engine.state.status, 'gameover', 'royale should end with 1 survivor')
  assert.equal(engine.state.winner.id, p.id)
})

test('hồi sinh ở Đua online giữ nửa điểm, chế độ khác về 0', () => {
  for (const [mode, left] of [['timed', 50], ['endless', 0]]) {
    const engine = createSnakeEngine({ mode, online: true, botCount: 0 })
    const p = engine.getPlayer()
    p.score = 101
    p.alive = false
    engine.respawnPlayer()
    assert.equal(engine.serializeLocalSnake().snake.score, left)
  }
})

test('timed mode counts down and declares highest scorer winner', () => {
  const engine = createSnakeEngine({
    mode: 'timed',
    timedDuration: 0.2,
    botCount: 1,
    maxFood: 0,
    maxPowerups: 0,
    rng: makeSeededRng(16),
  })
  const p = engine.getPlayer()
  p.score = 999

  for (let i = 0; i < 20; i++) engine.step(0.02)

  assert.equal(engine.state.timeLeft, 0)
  assert.equal(engine.state.status, 'gameover')
  assert.equal(engine.state.winner.id, p.id)
})

test('online sync: serializeLocalSnake and applyRemoteSnapshot', () => {
  const engine = createSnakeEngine({
    online: true,
    playerId: 'seat_0',
    playerName: 'Minh',
    botCount: 0,
    rng: makeSeededRng(17),
  })
  const p = engine.getPlayer()
  p.x = 120
  p.y = -80

  engine.applyRemoteSnapshot({
    status: 'playing',
    zoneRadius: 1500,
    timeLeft: 120,
    food: [{ id: 'srv_f1', x: 122, y: -80, v: 2 }],
    powerups: [{ id: 'srv_p1', type: 'shield', x: 400, y: 400 }],
    players: [
      { id: 'seat_0', seat: 0, name: 'Minh', x: 999, y: 999, angle: 0, length: 15, score: 0, kills: 2, alive: true },
      { id: 'seat_1', seat: 1, name: 'Lan', skin: 'galaxy', x: 300, y: 200, angle: 1.2, length: 24, score: 250, kills: 1, alive: true, segments: [[300, 200], [292, 200]] },
    ],
    killFeed: [{ id: 'k1', killerName: 'Lan', victimName: 'Bot', cause: 'snake', time: 10 }],
  }, 'seat_0')

  // Local player position must NOT be overwritten by server snapshot; kills sync upward
  assert.equal(p.x, 120)
  assert.equal(p.kills, 2)
  assert.equal(engine.state.zoneRadius, 1500)
  assert.equal(engine.state.timeLeft, 120)

  const remote = engine.state.snakes.find((s) => s.id === 'seat_1')
  assert.ok(remote && remote.isRemote && remote.name === 'Lan')

  // Step 1 frame so player eats srv_f1
  engine.step(1 / 60)
  const payload = engine.serializeLocalSnake()
  assert.ok(payload.snake && Array.isArray(payload.snake.segments))
  assert.deepEqual(payload.eaten, ['srv_f1'])

  // Second serialize clears pending queues
  const payload2 = engine.serializeLocalSnake()
  assert.deepEqual(payload2.eaten, [])
})

test('bots.mjs: AI steers away from walls and enemy bodies safely across difficulties', () => {
  assert.ok(BOT_NAMES.length >= 10)
  const pickedName = pickBotName(['Thỏ Bông'], makeSeededRng(20))
  assert.notEqual(pickedName, 'Thỏ Bông')

  const bot = {
    id: 'b1',
    x: ARENA_RADIUS - 80,
    y: 0,
    angle: 0, // heading straight toward right arena wall
    speed: BASE_SPEED,
    radius: 14,
    length: 18,
    alive: true,
    powerups: { magnet: 0, shield: 0, double: 0, turbo: 0 },
    segments: [{ x: ARENA_RADIUS - 80, y: 0 }],
  }

  for (const diff of ['easy', 'medium', 'hard']) {
    const out = computeBotInput(bot, {
      arenaRadius: ARENA_RADIUS,
      zoneRadius: ARENA_RADIUS,
      snakes: [bot],
      food: [],
      powerups: [],
    }, diff, 1 / 60, makeSeededRng(21))

    // Should steer inward (cos(targetAngle) < 0, pointing back toward x=0)
    assert.ok(Math.cos(out.targetAngle) < -0.2, `${diff} bot near wall should steer inward, got angle=${out.targetAngle}`)
  }

  // Test avoiding enemy snake body straight ahead
  const centerBot = {
    ...bot,
    x: 0,
    y: 0,
    angle: 0,
    segments: [{ x: 0, y: 0 }],
  }
  const blocker = {
    id: 'b2',
    x: 80,
    y: -40,
    angle: Math.PI / 2,
    speed: BASE_SPEED,
    radius: 16,
    length: 25,
    alive: true,
    segments: Array.from({ length: 12 }, (_, i) => ({ x: 80, y: -40 + i * 8 })),
  }
  const evade = computeBotInput(centerBot, {
    arenaRadius: ARENA_RADIUS,
    zoneRadius: ARENA_RADIUS,
    snakes: [centerBot, blocker],
    food: [],
    powerups: [],
  }, 'hard', 1 / 60, makeSeededRng(22))

  assert.ok(Math.abs(evade.targetAngle) > 0.25, `hard bot should steer away from wall-of-snake directly ahead, got ${evade.targetAngle}`)
})

test('remote snake smooth interpolation and dead-reckoning without snapping', () => {
  const engine = createSnakeEngine({
    online: true,
    playerId: 'seat_0',
    botCount: 0,
    rng: makeSeededRng(30),
  })

  // Initial snapshot places remote snake at (300, 200) heading right (angle=0)
  engine.applyRemoteSnapshot({
    status: 'playing',
    players: [
      { id: 'seat_0', seat: 0, name: 'Me', x: 0, y: 0, angle: 0, length: 15, score: 0, kills: 0, alive: true },
      { id: 'seat_1', seat: 1, name: 'Remote', x: 300, y: 200, angle: 0, length: 20, score: 50, kills: 0, alive: true, segments: [[300, 200], [292, 200]] },
    ],
  }, 'seat_0')

  const remote = engine.state.snakes.find((s) => s.id === 'seat_1')
  assert.equal(remote.x, 300)

  // Step 6 frames (100ms) -> dead-reckoning advances remote smoothly along angle 0
  for (let i = 0; i < 6; i++) engine.step(1 / 60)
  assert.ok(remote.x > 305 && remote.x < 335, `expected smooth dead-reckoning forward, got x=${remote.x}`)

  // Receive next snapshot 40px ahead -> should NOT hard-snap immediately, should lerp smoothly
  const beforeSnapX = remote.x
  engine.applyRemoteSnapshot({
    status: 'playing',
    players: [
      { id: 'seat_0', seat: 0, name: 'Me', x: 0, y: 0, angle: 0, length: 15, score: 0, kills: 0, alive: true },
      { id: 'seat_1', seat: 1, name: 'Remote', x: beforeSnapX + 40, y: 200, angle: 0, length: 20, score: 60, kills: 0, alive: true, segments: [[beforeSnapX + 40, 200]] },
    ],
  }, 'seat_0')
  assert.equal(remote.x, beforeSnapX, 'small sync update should not hard-snap position')

  engine.step(1 / 60)
  assert.ok(remote.x > beforeSnapX && remote.x < beforeSnapX + 40, 'lerp should move smoothly toward target')
})

test('king bounty (+150), kill streak milestones, rank milestones, and food cap', () => {
  const events = []
  const engine = createSnakeEngine({
    botCount: 0,
    maxFood: 20,
    maxTotalFood: 50,
    bestScore: 100,
    rng: makeSeededRng(31),
    onEvent: (e) => events.push(e),
  })
  const p = engine.getPlayer()
  p.x = 0
  p.y = 0
  p.angle = 0
  p.invulnerableTimer = 0
  p.score = 10
  p.segments = Array.from({ length: p.segments.length }, (_, i) => ({ x: -i * SEGMENT_SPACING, y: 0 }))

  // Create a King rival with higher score and a second rival
  const king = {
    id: 'king_bot',
    name: 'Vua Cũ',
    skin: 'gold',
    isPlayer: false,
    isBot: false,
    isRemote: false,
    alive: true,
    x: p.segments[8].x,
    y: p.segments[8].y,
    angle: Math.PI / 2,
    targetAngle: Math.PI / 2,
    wantBoost: false,
    boosting: false,
    boostDropTimer: 0,
    speed: BASE_SPEED,
    radius: 15,
    length: 25,
    score: 500,
    kills: 3,
    killStreak: 0,
    killStreakTimer: 0,
    invulnerableTimer: 0,
    powerups: { magnet: 0, shield: 0, double: 0, turbo: 0 },
    segments: Array.from({ length: 25 }, (_, i) => ({ x: p.segments[8].x, y: p.segments[8].y - i * 8 })),
    spawnTime: 0,
    remoteTarget: null,
  }
  const rival2 = {
    ...king,
    id: 'rival_2',
    name: 'Kẻ Thách Đấu',
    score: 50,
    x: p.segments[10].x,
    y: p.segments[10].y,
    segments: Array.from({ length: 20 }, (_, i) => ({ x: p.segments[10].x, y: p.segments[10].y - i * 8 })),
  }
  engine.state.snakes.push(king, rival2)
  engine.state.kingId = king.id
  engine.state.elapsed = 2

  // Flood food above maxTotalFood to verify compaction on death loot
  for (let i = 0; i < 60; i++) {
    engine.state.food.push({ id: `pad_${i}`, x: 500 + i, y: 500, value: 1, radius: 6, color: '#fff', big: false, isLoot: false, pulse: 0 })
  }

  engine.step(1 / 60)

  assert.equal(king.alive, false, 'king hitting player body should die')
  assert.equal(rival2.alive, false, 'second rival hitting player body should die')
  assert.equal(p.kills, 2)
  assert.equal(p.score, 10 + KING_BOUNTY_SCORE + KILL_BONUS_SCORE, 'should award +150 king bounty + +50 normal kill')
  assert.ok(events.some((e) => e.type === 'milestone' && e.kind === 'king_slayer'), 'should emit king_slayer milestone')
  assert.ok(events.some((e) => e.type === 'milestone' && e.kind === 'double_kill'), 'should emit double_kill milestone')
  assert.ok(events.some((e) => e.type === 'milestone' && e.kind === 'king'), 'should emit king #1 milestone')
  assert.ok(events.some((e) => e.type === 'milestone' && e.kind === 'personal_best'), 'should emit personal_best milestone')
  assert.ok(engine.state.food.length <= 50, `food should be compacted to <= 50, got ${engine.state.food.length}`)
})

test('đấu đội: chia đều hai đội, đồng đội không hạ nhau, điểm đội khớp', () => {
  const engine = createSnakeEngine({ mode: 'team', botCount: 11, difficulty: 'hard', rng: makeSeededRng(5) })
  const { state } = engine
  assert.equal(state.snakes.filter((s) => s.team === 'blue').length, 6)
  assert.equal(state.snakes.filter((s) => s.team === 'red').length, 6)
  let over = null
  let teamKill = false
  for (let i = 0; i < 180 * 25 && state.status === 'playing'; i++) {
    const teams = new Map(state.snakes.map((s) => [s.id, s.team]))
    engine.step(0.05)
    for (const ev of engine.drainEvents()) {
      if (ev.type === 'kill' && teams.get(ev.killerId) === teams.get(ev.victimId)) teamKill = true
      if (ev.type === 'gameover') over = ev
    }
  }
  assert.equal(teamKill, false)
  assert.ok(over)
  assert.equal(state.snakes.some((s) => s.isPlayer), true)
  const { blue, red } = state.teams
  assert.equal(over.winner.team, blue === red ? null : blue > red ? 'blue' : 'red')
  assert.ok(blue + red > 0)
})

test('giữ vương miện: nhặt được thì tính giờ, chết thì rơi và hồi sinh giữ điểm', () => {
  const engine = createSnakeEngine({ mode: 'crown', botCount: 0, rng: makeSeededRng(3) })
  const { state } = engine
  let me = engine.getPlayer()
  Object.assign(me, { x: 0, y: 0 })
  engine.step(0.05)
  assert.equal(state.crown.holder, me.id)
  assert.equal(state.kingId, me.id)
  assert.ok(me.crownTime > 0)
  me.score = 120
  me.crownTime = 10
  Object.assign(me, { x: state.arenaRadius - 2, y: 0, angle: 0, targetAngle: 0 })
  engine.step(0.05)
  assert.equal(me.alive, false)
  assert.equal(state.crown.holder, null)
  assert.ok(Math.hypot(state.crown.x, state.crown.y) < state.arenaRadius - 200)
  for (let i = 0; i < 70; i++) engine.step(0.05)
  me = engine.getPlayer()
  assert.equal(me.alive, true)
  assert.ok(me.score >= 120 && me.crownTime >= 10)
  Object.assign(me, { x: state.crown.x, y: state.crown.y, crownTime: 44.99 })
  engine.step(0.05)
  assert.equal(state.status, 'gameover')
  assert.equal(state.winner.id, me.id)
})

test('rắn máy tự nhặt và tranh vương miện, trận luôn kết thúc', () => {
  const engine = createSnakeEngine({ mode: 'crown', botCount: 12, difficulty: 'hard', rng: makeSeededRng(9) })
  let takes = 0
  for (let i = 0; i < 181 * 20 && engine.state.status === 'playing'; i++) {
    engine.step(0.05)
    takes += engine.drainEvents().filter((ev) => ev.type === 'crown_take').length
  }
  assert.equal(engine.state.status, 'gameover')
  assert.ok(takes >= 1)
  assert.equal(createSnakeEngine({ mode: 'crown', online: true }).state.mode, 'endless')
})

test('Đấu đội online: đội và điểm lấy theo máy chủ, đồng đội không làm nhau chết', () => {
  const engine = createSnakeEngine({ online: true, mode: 'team', playerId: 'a', playerName: 'An', botCount: 0, rng: makeSeededRng(3) })
  assert.equal(engine.state.mode, 'team')
  const row = (seat, team, x, score) => ({ seat, name: seat, team, x, y: 0, angle: 0, length: 20, score, kills: 0, alive: true, segments: [[x, 0], [x - 8, 0]] })
  const send = (status = 'playing', winner) => engine.applyRemoteSnapshot({ status, timeLeft: 90, teams: { blue: 40, red: 70 }, winner, players: [row('a', 'red', 0, 0), row('b', 'red', 300, 70), row('c', 'blue', 600, 40)] }, 'a')
  send()
  assert.deepEqual(Object.fromEntries(engine.state.snakes.map((s) => [s.id, s.team])), { a: 'red', b: 'red', c: 'blue' })
  assert.deepEqual(engine.state.teams, { blue: 40, red: 70 })
  engine.respawnPlayer()
  assert.equal(engine.getPlayer().team, 'red')
  send('gameover', { team: 'red', name: 'Đội Đỏ', score: 70 })
  assert.equal(engine.state.winner.team, 'red')
})

test('Mới vào sân: rắn quay đầu vào giữa và chưa chết ngay khi chưa bấm gì', () => {
  for (const mode of ['endless', 'royale', 'team']) for (let seed = 1; seed <= 40; seed++) {
    const engine = createSnakeEngine({ mode, rng: makeSeededRng(seed * 7919) })
    for (let i = 0; i < 150; i++) engine.step(1 / 60)
    assert.ok(engine.getPlayer().alive, `${mode} hạt ${seed} chết trong 2,5 giây đầu`)
  }
})
