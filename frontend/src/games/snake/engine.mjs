// Pure ES module 60fps simulation engine for Rắn săn mồi online
// Zero DOM dependencies — fully testable in Node.js

import { DEFAULT_SKIN_ID, getSkin, randomSkinId } from './skins.mjs'
import { computeBotInput, pickBotName } from './bots.mjs'
import { cleanMap, clearPoint, exitOf, ICE_GRIP, PORTAL_REST, portalOpen, portalsOf, rocksOf } from './maps.mjs'

export const ARENA_RADIUS = 1800
export const BASE_SPEED = 210
export const BOOST_MULTIPLIER = 1.75
export const TURN_RATE = 4.6
export const SEGMENT_SPACING = 8
export const BASE_RADIUS = 13
export const INITIAL_LENGTH = 15
export const MIN_BOOST_LENGTH = 10
export const BOOST_DRAIN_RATE = 3.2
export const TIMED_DURATION = 180
export const MAGNET_RADIUS = 250
export const MAGNET_PULL_SPEED = 420
export const KILL_BONUS_SCORE = 50
export const KING_BOUNTY_SCORE = 150
export const KILL_STREAK_WINDOW = 8
export const MAX_TOTAL_FOOD = 420
export const REMOTE_DEAD_RECKON_MAX = 0.22
export const ROYALE_MIN_RADIUS = 160
export const ROYALE_SHRINK_DELAY = 8
export const ROYALE_SHRINK_RATE = 18

export const MODES = {
  endless: 'Vô tận',
  royale: 'Sinh tồn',
  timed: 'Đua điểm 3 phút',
  team: 'Đấu đội',
  crown: 'Giữ vương miện',
}

// Hai luật chỉ chơi với máy: chết thì tự hồi sinh, giữ nguyên điểm.
export const RESPAWN_MODES = ['team', 'crown']
export const RESPAWN_DELAY = 3
export const SPAWN_GUARD = 3 // Mới vào sân thì chưa chết vì đâm rắn khác, giây
export const CROWN_GOAL = 45
export const TEAMS = {
  blue: { name: 'Đội Xanh', color: '#38bdf8' },
  red: { name: 'Đội Đỏ', color: '#fb7185' },
}

export const POWERUP_TYPES = {
  magnet: { id: 'magnet', name: 'Nam châm', duration: 8, color: '#38bdf8', icon: '🧲' },
  shield: { id: 'shield', name: 'Khiên bảo vệ', duration: 6, color: '#22c55e', icon: '🛡️' },
  double: { id: 'double', name: 'Nhân đôi điểm', duration: 10, color: '#f59e0b', icon: '⚡' },
  turbo: { id: 'turbo', name: 'Turbo miễn phí', duration: 6, color: '#e879f9', icon: '🚀' },
}

const POWERUP_KEYS = Object.keys(POWERUP_TYPES)

const FOOD_COLORS = [
  '#38bdf8',
  '#4ade80',
  '#facc15',
  '#fb7185',
  '#c084fc',
  '#fb923c',
  '#2dd4bf',
  '#f472b6',
]

function normalizeAngle(a) {
  let r = a
  while (r > Math.PI) r -= Math.PI * 2
  while (r < -Math.PI) r += Math.PI * 2
  return r
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v
}

function calcRadius(length) {
  return BASE_RADIUS + Math.min(15, Math.sqrt(Math.max(0, length - INITIAL_LENGTH)) * 0.85)
}

function calcTurnRate(length) {
  return Math.max(2.9, TURN_RATE - Math.min(1.5, Math.max(0, length - INITIAL_LENGTH) * 0.006))
}

function randomPointInCircle(maxRadius, rng) {
  const angle = rng() * Math.PI * 2
  const r = Math.sqrt(rng()) * maxRadius
  return { x: Math.cos(angle) * r, y: Math.sin(angle) * r }
}

function sampleSegments(segments, maxPoints = 45) {
  if (!segments || segments.length === 0) return []
  if (segments.length <= maxPoints) {
    return segments.map((s) => [Math.round(s.x), Math.round(s.y)])
  }
  const out = []
  const step = (segments.length - 1) / (maxPoints - 1)
  for (let i = 0; i < maxPoints; i++) {
    const idx = Math.min(segments.length - 1, Math.round(i * step))
    const s = segments[idx]
    out.push([Math.round(s.x), Math.round(s.y)])
  }
  return out
}

export function createSnakeEngine(initialOptions = {}) {
  let opts = normalizeOptions(initialOptions)
  let rng = opts.rng
  let nextId = 1
  let eventQueue = []
  let botRespawnTimer = 0
  let powerupSpawnTimer = 0

  function normalizeOptions(o) {
    return {
      mode: Object.hasOwn(MODES, o.mode) && !(o.online && o.mode === 'crown') ? o.mode : 'endless',
      map: cleanMap(o.map),
      arenaRadius: typeof o.arenaRadius === 'number' && o.arenaRadius > 200 ? o.arenaRadius : ARENA_RADIUS,
      botCount: typeof o.botCount === 'number' ? Math.max(0, Math.floor(o.botCount)) : 12,
      difficulty: o.difficulty === 'easy' || o.difficulty === 'hard' ? o.difficulty : 'medium',
      playerName: o.playerName || 'Bạn',
      playerSkin: o.playerSkin || DEFAULT_SKIN_ID,
      playerId: o.playerId || 'player',
      online: Boolean(o.online),
      maxFood: typeof o.maxFood === 'number' ? Math.max(20, o.maxFood) : 260,
      maxTotalFood: typeof o.maxTotalFood === 'number' ? Math.max(40, o.maxTotalFood) : MAX_TOTAL_FOOD,
      maxPowerups: typeof o.maxPowerups === 'number' ? Math.max(0, o.maxPowerups) : 6,
      timedDuration: typeof o.timedDuration === 'number' && o.timedDuration > 0 ? o.timedDuration : TIMED_DURATION,
      bestScore: typeof o.bestScore === 'number' && o.bestScore > 0 ? o.bestScore : 0,
      rng: typeof o.rng === 'function' ? o.rng : Math.random,
      onEvent: typeof o.onEvent === 'function' ? o.onEvent : null,
    }
  }

  function hasClock() {
    return opts.mode === 'timed' || RESPAWN_MODES.includes(opts.mode)
  }

  function sameTeam(a, b) {
    return Boolean(a.team) && a.team === b.team
  }

  // Mọi điểm đều đi qua đây để điểm đội luôn khớp.
  function addScore(snake, points) {
    snake.score += points
    if (snake.team) state.teams[snake.team] += points
  }

  function genId(prefix) {
    return `${prefix}_${nextId++}`
  }

  function emit(ev) {
    eventQueue.push(ev)
    if (opts.onEvent) {
      opts.onEvent(ev)
    }
  }

  const state = {
    mode: opts.mode,
    map: opts.map,
    rocks: rocksOf(opts.map, opts.arenaRadius),
    portals: portalsOf(opts.map),
    status: 'playing',
    arenaRadius: opts.arenaRadius,
    zoneRadius: opts.arenaRadius,
    targetZoneRadius: opts.arenaRadius,
    elapsed: 0,
    timeLeft: hasClock() ? opts.timedDuration : null,
    teams: { blue: 0, red: 0 },
    crown: null,
    respawnIn: 0,
    snakes: [],
    food: [],
    powerups: [],
    killFeed: [],
    leaderboard: [],
    kingId: null,
    winner: null,
    playerId: opts.playerId,
    playerStats: {
      peakRank: 99,
      survivalTime: 0,
      causeOfDeath: null,
      killerName: null,
      combo: 0,
      comboTimer: 0,
      killStreak: 0,
      reachedTop3: false,
      isKing: false,
      brokeBest: false,
    },
    pendingSync: {
      eatenFoodIds: [],
      eatenPowerupIds: [],
      diedBy: null,
      loot: [],
    },
  }

  const clear = (pt, gap) => clearPoint(pt.x, pt.y, state.rocks.length ? state.rocks : state.portals, gap)

  function findSafeSpawnPoint(margin = 220) {
    const safeR = Math.max(120, Math.min(state.arenaRadius, state.zoneRadius) - margin)
    let bestPt = { x: 0, y: 0 }
    let bestClearance = -1
    for (let attempt = 0; attempt < 18; attempt++) {
      const pt = clear(randomPointInCircle(safeR * 0.85, rng), 110)
      let minDist = Infinity
      for (let i = 0; i < state.snakes.length; i++) {
        const s = state.snakes[i]
        if (!s.alive) continue
        const d = Math.hypot(pt.x - s.x, pt.y - s.y)
        if (d < minDist) minDist = d
      }
      if (minDist > 340) return pt
      if (minDist > bestClearance) {
        bestClearance = minDist
        bestPt = pt
      }
    }
    return bestPt
  }

  // Rắn mới vào đội đang ít người hơn.
  function nextTeam() {
    const count = (team) => state.snakes.filter((s) => s.alive && s.team === team).length
    return count('blue') <= count('red') ? 'blue' : 'red'
  }

  function createSnake({
    id,
    name,
    skin,
    isPlayer = false,
    isBot = false,
    isRemote = false,
    x,
    y,
    angle,
    length = INITIAL_LENGTH,
    team = null,
  }) {
    const pt = typeof x === 'number' && typeof y === 'number' ? { x, y } : findSafeSpawnPoint()
    // Quay đầu vào giữa sân, kẻo vừa vào đã lao ra tường khi chưa kịp bấm.
    const heading = typeof angle === 'number' ? angle : normalizeAngle(Math.atan2(-pt.y, -pt.x) + (rng() - 0.5) * 1.2)
    const segCount = Math.max(5, Math.round(length))
    const segments = []
    for (let i = 0; i < segCount; i++) {
      segments.push({
        x: pt.x - Math.cos(heading) * i * SEGMENT_SPACING,
        y: pt.y - Math.sin(heading) * i * SEGMENT_SPACING,
      })
    }
    return {
      id,
      name,
      skin: skin || DEFAULT_SKIN_ID,
      isPlayer,
      isBot,
      isRemote,
      alive: true,
      x: pt.x,
      y: pt.y,
      angle: heading,
      targetAngle: heading,
      vx: Math.cos(heading) * BASE_SPEED,
      vy: Math.sin(heading) * BASE_SPEED,
      portalRest: 0,
      wantBoost: false,
      boosting: false,
      boostDropTimer: 0,
      speed: BASE_SPEED,
      radius: calcRadius(length),
      length,
      score: Math.round((length - INITIAL_LENGTH) * 10),
      kills: 0,
      // Phòng online: đội do máy chủ xếp, rắn máy là rắn hoang không thuộc đội nào.
      team: opts.mode === 'team' && !opts.online ? (isPlayer ? 'blue' : nextTeam()) : team,
      crownTime: 0,
      killStreak: 0,
      killStreakTimer: 0,
      invulnerableTimer: isRemote ? 0 : isPlayer ? SPAWN_GUARD : 1.5,
      powerups: {
        magnet: 0,
        shield: 0,
        double: 0,
        turbo: 0,
      },
      segments,
      spawnTime: state.elapsed,
      remoteTarget: null,
    }
  }

  function spawnFoodOrb(custom = null) {
    if (custom) {
      const pt = clear(custom, 10)
      const orb = {
        id: custom.id || genId('f'),
        x: pt.x,
        y: pt.y,
        value: custom.value ?? 1,
        radius: custom.radius ?? (custom.big ? 11 : 6.5),
        color: custom.color || FOOD_COLORS[Math.floor(rng() * FOOD_COLORS.length)],
        big: Boolean(custom.big),
        isLoot: Boolean(custom.isLoot),
        pulse: rng() * Math.PI * 2,
      }
      state.food.push(orb)
      return orb
    }
    const safeR = Math.max(100, Math.min(state.arenaRadius, state.zoneRadius) - 55)
    const pt = clear(randomPointInCircle(safeR, rng), 24)
    const big = rng() < 0.12
    const value = big ? 3 + Math.floor(rng() * 3) : 1
    const orb = {
      id: genId('f'),
      x: pt.x,
      y: pt.y,
      value,
      radius: big ? 10.5 + rng() * 2.5 : 5.5 + rng() * 2,
      color: FOOD_COLORS[Math.floor(rng() * FOOD_COLORS.length)],
      big,
      isLoot: false,
      pulse: rng() * Math.PI * 2,
    }
    state.food.push(orb)
    return orb
  }

  function spawnPowerup(custom = null) {
    const safeR = Math.max(120, Math.min(state.arenaRadius, state.zoneRadius) - 140)
    const pt = custom && typeof custom.x === 'number'
      ? { x: custom.x, y: custom.y }
      : clear(randomPointInCircle(safeR, rng), 34)
    const type = (custom && custom.type && POWERUP_TYPES[custom.type])
      ? custom.type
      : POWERUP_KEYS[Math.floor(rng() * POWERUP_KEYS.length)]
    const pu = {
      id: (custom && custom.id) || genId('p'),
      type,
      x: pt.x,
      y: pt.y,
      radius: 18,
      spawnedAt: state.elapsed,
      ttl: 28,
    }
    state.powerups.push(pu)
    return pu
  }

  function spawnBots(count) {
    const usedNames = state.snakes.map((s) => s.name)
    for (let i = 0; i < count; i++) {
      const name = pickBotName(usedNames, rng)
      usedNames.push(name)
      const skin = randomSkinId([opts.playerSkin], rng)
      const bot = createSnake({
        id: genId('bot'),
        name,
        skin,
        isBot: true,
        length: INITIAL_LENGTH + Math.floor(rng() * 10),
      })
      state.snakes.push(bot)
    }
  }

  function updateLeaderboard() {
    const list = state.snakes
      .map((s) => ({
        id: s.id,
        name: s.name,
        skin: s.skin,
        length: Math.round(s.length),
        score: Math.round(s.score),
        kills: s.kills,
        team: s.team,
        crownTime: s.crownTime,
        alive: s.alive,
        isPlayer: s.isPlayer,
        isBot: s.isBot,
      }))
      .sort((a, b) => {
        if (state.mode === 'crown') return b.crownTime - a.crownTime || b.score - a.score
        if (state.mode !== 'team' && a.alive !== b.alive) return a.alive ? -1 : 1
        if (b.score !== a.score) return b.score - a.score
        return b.length - a.length
      })
    state.leaderboard = list
    const topAlive = list.find((e) => e.alive)
    state.kingId = state.mode === 'crown' ? state.crown?.holder || null : topAlive ? topAlive.id : null

    const rankIdx = list.findIndex((entry) => entry.id === state.playerId)
    if (rankIdx >= 0) {
      const rank = rankIdx + 1
      if (rank < state.playerStats.peakRank) {
        state.playerStats.peakRank = rank
      }
      const pEntry = list[rankIdx]
      if (pEntry.alive && state.elapsed > 0.5) {
        if (rank <= 3 && list.length >= 4 && !state.playerStats.reachedTop3) {
          state.playerStats.reachedTop3 = true
          emit({
            type: 'milestone',
            kind: 'top3',
            title: 'LỌT TOP 3!',
            subtitle: `Hạng #${rank}`,
            snakeId: state.playerId,
            isPlayer: true,
          })
        }
        const nowKing = state.mode !== 'crown' && rank === 1 && list.length >= 2 && pEntry.score > 0
        if (nowKing && !state.playerStats.isKing) {
          state.playerStats.isKing = true
          emit({
            type: 'milestone',
            kind: 'king',
            title: 'VUA RẮN #1!',
            subtitle: 'Bạn đang dẫn đầu bảng',
            snakeId: state.playerId,
            isPlayer: true,
          })
        } else if (!nowKing && state.playerStats.isKing) {
          state.playerStats.isKing = false
        }
        if (opts.bestScore > 0 && !state.playerStats.brokeBest && pEntry.score > opts.bestScore) {
          state.playerStats.brokeBest = true
          emit({
            type: 'milestone',
            kind: 'personal_best',
            title: 'KỶ LỤC MỚI!',
            subtitle: `Vượt mốc ${opts.bestScore} điểm`,
            snakeId: state.playerId,
            isPlayer: true,
          })
        }
      }
    }
  }

  function compactFoodIfNeeded() {
    const cap = opts.maxTotalFood
    if (state.food.length <= cap) return
    // Merge/prune oldest small orbs so mobile rendering never stutters on massive death loot
    let excess = state.food.length - cap
    for (let i = 0; i < state.food.length && excess > 0; i++) {
      const orb = state.food[i]
      if (!orb.isLoot && !orb.big) {
        state.food.splice(i, 1)
        i--
        excess--
      }
    }
    // If still above cap (huge chain-reaction loot), merge adjacent loot orbs
    while (state.food.length > cap && state.food.length >= 2) {
      const removed = state.food.shift()
      const target = state.food[0]
      target.value = Math.min(12, (target.value || 1) + (removed.value || 1))
      target.radius = Math.min(16, Math.max(target.radius, 10 + target.value * 0.45))
      target.big = true
    }
  }

  function addKillFeed(killerName, victimName, cause, extra = {}) {
    state.killFeed.unshift({
      id: genId('kf'),
      killerName: killerName || null,
      victimName,
      cause,
      isKingKill: Boolean(extra.isKingKill),
      bounty: extra.bounty || 0,
      time: state.elapsed,
    })
    if (state.killFeed.length > 8) {
      state.killFeed.length = 8
    }
  }

  function spawnDeathLoot(snake) {
    const skin = getSkin(snake.skin)
    const palette = skin.colors && skin.colors.length ? skin.colors : [skin.headColor]
    const segs = snake.segments
    const step = Math.max(1, Math.floor(segs.length / 24))
    const valuePerOrb = clamp(Math.round(snake.length / 10), 2, 6)
    const created = []

    for (let i = 0; i < segs.length; i += step) {
      const seg = segs[i]
      const jitterX = (rng() - 0.5) * 14
      const jitterY = (rng() - 0.5) * 14
      const color = palette[i % palette.length]
      const orb = spawnFoodOrb({
        x: seg.x + jitterX,
        y: seg.y + jitterY,
        value: valuePerOrb,
        radius: 10 + Math.min(4, valuePerOrb * 0.6),
        color,
        big: true,
        isLoot: true,
      })
      created.push({ x: Math.round(orb.x), y: Math.round(orb.y), v: orb.value })
    }
    compactFoodIfNeeded()
    return created
  }

  function killSnake(victim, cause, killer = null) {
    if (!victim.alive) return
    const wasKing = state.kingId === victim.id && state.snakes.length >= 2
    victim.alive = false
    victim.boosting = false
    victim.wantBoost = false

    const loot = spawnDeathLoot(victim)

    if (state.crown?.holder === victim.id) {
      // Rơi ngay chỗ ngã, kéo vào trong để không kẹt sát tường.
      const far = Math.hypot(victim.x, victim.y)
      const pull = Math.min(1, (state.arenaRadius - 260) / Math.max(1, far))
      state.crown = { ...clear({ x: victim.x * pull, y: victim.y * pull }, 40), holder: null }
      emit({ type: 'crown_drop', snakeId: victim.id, name: victim.name, x: victim.x, y: victim.y, isPlayer: victim.isPlayer })
    }
    if (victim.isPlayer && RESPAWN_MODES.includes(state.mode)) state.respawnIn = RESPAWN_DELAY

    if (killer && killer.id !== victim.id) {
      killer.kills += 1
      killer.killStreak = (killer.killStreak || 0) + 1
      killer.killStreakTimer = KILL_STREAK_WINDOW

      const mult = killer.powerups.double > 0 ? 2 : 1
      const baseBonus = wasKing ? KING_BOUNTY_SCORE : KILL_BONUS_SCORE
      const gainedBonus = baseBonus * mult
      addScore(killer, gainedBonus)

      if (killer.isPlayer) {
        state.playerStats.combo += 1
        state.playerStats.comboTimer = 4.5
        state.playerStats.killStreak = killer.killStreak
      }

      addKillFeed(killer.name, victim.name, cause, { isKingKill: wasKing, bounty: gainedBonus })
      emit({
        type: 'kill',
        killerId: killer.id,
        killerName: killer.name,
        victimId: victim.id,
        victimName: victim.name,
        x: victim.x,
        y: victim.y,
        isPlayerKiller: killer.isPlayer,
        isPlayerVictim: victim.isPlayer,
        isKingKill: wasKing,
        bounty: gainedBonus,
        streak: killer.killStreak,
      })

      if (wasKing) {
        emit({
          type: 'milestone',
          kind: 'king_slayer',
          title: 'SĂN VUA RẮN!',
          subtitle: `+${gainedBonus} điểm thưởng`,
          snakeId: killer.id,
          isPlayer: killer.isPlayer,
        })
      }

      if (killer.killStreak === 2) {
        emit({
          type: 'milestone',
          kind: 'double_kill',
          title: 'DOUBLE KILL!',
          subtitle: '2 hạ gục liên tiếp',
          snakeId: killer.id,
          isPlayer: killer.isPlayer,
        })
      } else if (killer.killStreak === 3) {
        emit({
          type: 'milestone',
          kind: 'triple_kill',
          title: 'TRIPLE KILL!',
          subtitle: '3 hạ gục liên tiếp',
          snakeId: killer.id,
          isPlayer: killer.isPlayer,
        })
      } else if (killer.killStreak >= 4) {
        emit({
          type: 'milestone',
          kind: 'rampage',
          title: 'KHÔNG THỂ CẢN PHÁ!',
          subtitle: `${killer.killStreak} hạ gục liên tiếp`,
          snakeId: killer.id,
          isPlayer: killer.isPlayer,
        })
      }
    } else {
      addKillFeed(null, victim.name, cause)
    }

    if (victim.isPlayer) {
      state.playerStats.causeOfDeath = cause
      state.playerStats.killerName = killer ? killer.name : null
      // Mã của máy chỉ có nghĩa trên trình duyệt này nên gửi tên để người khác đọc được.
      state.pendingSync.diedBy = !killer ? cause : killer.isBot ? 'bot:' + killer.name : killer.id
      state.pendingSync.loot.push(...loot)
    }

    const skin = getSkin(victim.skin)
    emit({
      type: 'death',
      snakeId: victim.id,
      snakeName: victim.name,
      cause,
      killerId: killer ? killer.id : null,
      killerName: killer ? killer.name : null,
      x: victim.x,
      y: victim.y,
      isPlayer: victim.isPlayer,
      color: skin.headColor,
    })
  }

  function updateSnakeMovement(snake, dt) {
    // Decrement timers
    if (snake.invulnerableTimer > 0) {
      snake.invulnerableTimer = Math.max(0, snake.invulnerableTimer - dt)
    }
    if (snake.killStreakTimer > 0) {
      snake.killStreakTimer = Math.max(0, snake.killStreakTimer - dt)
      if (snake.killStreakTimer === 0) {
        snake.killStreak = 0
        if (snake.isPlayer) state.playerStats.killStreak = 0
      }
    }
    for (let i = 0; i < POWERUP_KEYS.length; i++) {
      const k = POWERUP_KEYS[i]
      if (snake.powerups[k] > 0) {
        snake.powerups[k] = Math.max(0, snake.powerups[k] - dt)
      }
    }

    // Remote snakes: smooth frame-rate-independent interpolation + bounded dead-reckoning
    if (snake.isRemote) {
      const t = snake.remoteTarget
      if (t) {
        const age = Math.max(0, state.elapsed - (t.receivedAt ?? state.elapsed))
        if (age <= REMOTE_DEAD_RECKON_MAX) {
          const estSpeed = BASE_SPEED * (t.boosting ? BOOST_MULTIPLIER : 1)
          t.x += Math.cos(t.angle) * estSpeed * dt
          t.y += Math.sin(t.angle) * estSpeed * dt
        }
        const lerp = 1 - Math.exp(-14 * dt)
        snake.x += (t.x - snake.x) * lerp
        snake.y += (t.y - snake.y) * lerp
        const diff = normalizeAngle(t.angle - snake.angle)
        snake.angle = normalizeAngle(snake.angle + diff * lerp)
        snake.length += (t.length - snake.length) * Math.min(1, lerp * 0.8)
        snake.radius = calcRadius(snake.length)

        const desiredSegs = Math.max(5, Math.round(snake.length))
        while (snake.segments.length < desiredSegs) {
          const last = snake.segments[snake.segments.length - 1] || { x: snake.x, y: snake.y }
          snake.segments.push({ x: last.x, y: last.y })
        }
        if (snake.segments.length > desiredSegs) {
          snake.segments.length = desiredSegs
        }
        if (snake.segments.length > 0) {
          snake.segments[0].x = snake.x
          snake.segments[0].y = snake.y
          followSegments(snake)
        }
      }
      return
    }

    // Boost eligibility & drain
    const hasTurbo = snake.powerups.turbo > 0
    const canBoost = hasTurbo || snake.length > MIN_BOOST_LENGTH
    const wasBoosting = snake.boosting
    snake.boosting = Boolean(snake.wantBoost && canBoost)

    if (snake.boosting && !wasBoosting) {
      emit({ type: 'boost_start', snakeId: snake.id, isPlayer: snake.isPlayer })
    } else if (!snake.boosting && wasBoosting) {
      emit({ type: 'boost_stop', snakeId: snake.id, isPlayer: snake.isPlayer })
    }

    if (snake.boosting && !hasTurbo) {
      snake.length = Math.max(MIN_BOOST_LENGTH, snake.length - BOOST_DRAIN_RATE * dt)
      snake.boostDropTimer += dt
      if (snake.boostDropTimer >= 0.24) {
        snake.boostDropTimer = 0
        const tail = snake.segments[snake.segments.length - 1] || { x: snake.x, y: snake.y }
        const skin = getSkin(snake.skin)
        spawnFoodOrb({
          x: tail.x + (rng() - 0.5) * 6,
          y: tail.y + (rng() - 0.5) * 6,
          value: 1,
          radius: 6,
          color: skin.trailColor || skin.headColor,
          big: false,
          isLoot: false,
        })
        compactFoodIfNeeded()
      }
    } else {
      snake.boostDropTimer = 0
    }

    // Smooth 360° steering with turn-rate limit
    const maxTurn = calcTurnRate(snake.length) * dt
    const angleDiff = normalizeAngle(snake.targetAngle - snake.angle)
    const appliedTurn = clamp(angleDiff, -maxTurn, maxTurn)
    snake.angle = normalizeAngle(snake.angle + appliedTurn)

    // Advance head
    snake.speed = BASE_SPEED * (snake.boosting ? BOOST_MULTIPLIER : 1)
    const goX = Math.cos(snake.angle) * snake.speed
    const goY = Math.sin(snake.angle) * snake.speed
    // Trên băng, đầu quay trước còn thân trượt theo đà cũ một lúc.
    const slip = state.map === 'ice' ? Math.exp(-ICE_GRIP * dt) : 0
    snake.vx = slip ? goX + (snake.vx - goX) * slip : goX
    snake.vy = slip ? goY + (snake.vy - goY) * slip : goY
    snake.x += snake.vx * dt
    snake.y += snake.vy * dt
    snake.radius = calcRadius(snake.length)
    if (state.portals.length) {
      snake.portalRest = Math.max(0, snake.portalRest - dt)
      if (!snake.portalRest) usePortal(snake)
    }

    // Sync segment count with float length
    const desiredSegs = Math.max(5, Math.round(snake.length))
    while (snake.segments.length < desiredSegs) {
      const last = snake.segments[snake.segments.length - 1] || { x: snake.x, y: snake.y }
      snake.segments.push({ x: last.x, y: last.y })
    }
    if (snake.segments.length > desiredSegs) {
      snake.segments.length = desiredSegs
    }

    // Head at index 0, continuous segment following
    snake.segments[0].x = snake.x
    snake.segments[0].y = snake.y
    followSegments(snake)
  }

  // Cả thân gom về cổng ra rồi duỗi dần theo đầu, không kéo ngang sân.
  function usePortal(snake) {
    const i = state.portals.findIndex((p) => Math.hypot(p.x - snake.x, p.y - snake.y) < p.r && portalOpen(p, state.zoneRadius))
    if (i < 0) return
    const from = state.portals[i]
    const to = state.portals[exitOf(i)]
    snake.x = to.x
    snake.y = to.y
    for (const seg of snake.segments) {
      seg.x = to.x
      seg.y = to.y
    }
    snake.portalRest = PORTAL_REST
    snake.invulnerableTimer = Math.max(snake.invulnerableTimer, 0.8)
    emit({ type: 'portal', snakeId: snake.id, fromX: from.x, fromY: from.y, x: to.x, y: to.y, isPlayer: snake.isPlayer })
  }

  function followSegments(snake) {
    const segs = snake.segments
    for (let i = 1; i < segs.length; i++) {
      const prev = segs[i - 1]
      const cur = segs[i]
      const dx = prev.x - cur.x
      const dy = prev.y - cur.y
      const dist = Math.hypot(dx, dy)
      if (dist > SEGMENT_SPACING) {
        const ratio = (dist - SEGMENT_SPACING) / dist
        cur.x += dx * ratio
        cur.y += dy * ratio
      }
    }
  }

  function handleFoodAndPowerups(dt) {
    const snakes = state.snakes
    const food = state.food

    // Magnet pull & food eating
    for (let sIdx = 0; sIdx < snakes.length; sIdx++) {
      const snake = snakes[sIdx]
      if (!snake.alive || snake.isRemote) continue

      const hasMagnet = snake.powerups.magnet > 0
      const eatRadius = snake.radius + 10

      for (let i = food.length - 1; i >= 0; i--) {
        const orb = food[i]
        const dx = snake.x - orb.x
        const dy = snake.y - orb.y
        const dSq = dx * dx + dy * dy

        if (hasMagnet && dSq < MAGNET_RADIUS * MAGNET_RADIUS && dSq > 1) {
          const d = Math.sqrt(dSq)
          const pull = Math.min(d, MAGNET_PULL_SPEED * dt)
          orb.x += (dx / d) * pull
          orb.y += (dy / d) * pull
        }

        const pickupR = eatRadius + orb.radius
        const ndx = snake.x - orb.x
        const ndy = snake.y - orb.y
        if (ndx * ndx + ndy * ndy <= pickupR * pickupR) {
          const mult = snake.powerups.double > 0 ? 2 : 1
          const gainedScore = orb.value * 10 * mult
          const gainedLength = orb.value * 0.45 * mult
          addScore(snake, gainedScore)
          snake.length += gainedLength
          snake.radius = calcRadius(snake.length)

          if (snake.isPlayer) {
            state.playerStats.combo += 1
            state.playerStats.comboTimer = 2.6
            if (opts.online) {
              state.pendingSync.eatenFoodIds.push(orb.id)
            }
          }

          emit({
            type: 'eat',
            snakeId: snake.id,
            x: orb.x,
            y: orb.y,
            value: gainedScore,
            big: orb.big || orb.isLoot,
            isPlayer: snake.isPlayer,
          })

          food.splice(i, 1)
        }
      }

      // Power-ups pickup
      for (let i = state.powerups.length - 1; i >= 0; i--) {
        const pu = state.powerups[i]
        const dx = snake.x - pu.x
        const dy = snake.y - pu.y
        const pickupR = snake.radius + pu.radius
        if (dx * dx + dy * dy <= pickupR * pickupR) {
          const def = POWERUP_TYPES[pu.type]
          if (def) {
            snake.powerups[pu.type] = def.duration
          }
          if (snake.isPlayer && opts.online) {
            state.pendingSync.eatenPowerupIds.push(pu.id)
          }
          emit({
            type: 'powerup',
            snakeId: snake.id,
            powerupType: pu.type,
            x: pu.x,
            y: pu.y,
            isPlayer: snake.isPlayer,
          })
          state.powerups.splice(i, 1)
        }
      }
    }

    // Expire old powerups in solo/offline mode
    if (!opts.online) {
      for (let i = state.powerups.length - 1; i >= 0; i--) {
        const pu = state.powerups[i]
        pu.ttl -= dt
        if (pu.ttl <= 0 || Math.hypot(pu.x, pu.y) > state.zoneRadius - 30) {
          state.powerups.splice(i, 1)
        }
      }
    }
  }

  function tryShieldSave(snake) {
    if (snake.powerups.shield > 0) {
      snake.powerups.shield = 0
      snake.invulnerableTimer = 1.25
      emit({
        type: 'shield_break',
        snakeId: snake.id,
        x: snake.x,
        y: snake.y,
        isPlayer: snake.isPlayer,
      })
      return true
    }
    return false
  }

  function handleCollisions() {
    const snakes = state.snakes
    const toKill = [] // { victim, cause, killer }
    const markedDead = new Set()

    function markDeath(victim, cause, killer = null) {
      if (markedDead.has(victim.id)) return
      markedDead.add(victim.id)
      toKill.push({ victim, cause, killer })
    }

    for (let i = 0; i < snakes.length; i++) {
      const s = snakes[i]
      if (!s.alive || s.isRemote) continue

      const distFromCenter = Math.hypot(s.x, s.y)

      // 1. Arena wall collision
      if (distFromCenter + s.radius * 0.45 >= state.arenaRadius) {
        markDeath(s, 'wall', null)
        continue
      }

      // 2. Royale shrinking zone collision
      if (state.mode === 'royale' && distFromCenter + s.radius * 0.35 > state.zoneRadius) {
        markDeath(s, 'zone', null)
        continue
      }

      // Đá: còn khiên hoặc đang được bảo vệ thì chỉ trượt men theo mép đá.
      const rock = state.rocks.find((r) => Math.hypot(r.x - s.x, r.y - s.y) < r.r + s.radius * 0.6)
      if (rock) {
        if (s.invulnerableTimer <= 0 && !tryShieldSave(s)) {
          markDeath(s, 'rock', null)
          continue
        }
        const edge = clearPoint(s.x, s.y, [rock], s.radius * 0.6)
        s.x = s.segments[0].x = edge.x
        s.y = s.segments[0].y = edge.y
      }

      // Invulnerable snakes cannot die to snake collisions
      if (s.invulnerableTimer > 0) continue

      // 3. Snake-to-snake collisions (own body never kills)
      for (let j = 0; j < snakes.length; j++) {
        if (i === j) continue
        const other = snakes[j]
        if (!other.alive || sameTeam(s, other)) continue

        // Head-to-head check
        const hdx = s.x - other.x
        const hdy = s.y - other.y
        const headHitR = (s.radius + other.radius) * 0.82
        if (hdx * hdx + hdy * hdy <= headHitR * headHitR) {
          if (other.invulnerableTimer > 0) continue
          const lenDiff = s.length - other.length
          if (lenDiff <= 0.5) {
            // Smaller (or equal) snake dies unless shielded
            if (!tryShieldSave(s)) {
              markDeath(s, 'snake', other)
            }
            break
          }
          continue
        }

        // Head-to-body check (skip segment 0 which was handled as head-to-head)
        const segs = other.segments
        const hitR = s.radius * 0.78 + other.radius * 0.78
        const hitRSq = hitR * hitR
        let hitBody = false
        for (let k = 1; k < segs.length; k++) {
          const seg = segs[k]
          const dx = s.x - seg.x
          const dy = s.y - seg.y
          if (dx * dx + dy * dy <= hitRSq) {
            hitBody = true
            break
          }
        }
        if (hitBody) {
          if (!tryShieldSave(s)) {
            markDeath(s, 'snake', other)
          }
          break
        }
      }
    }

    for (let i = 0; i < toKill.length; i++) {
      const item = toKill[i]
      killSnake(item.victim, item.cause, item.killer)
    }
  }

  function finishTeams() {
    const { blue, red } = state.teams
    const team = blue === red ? null : blue > red ? 'blue' : 'red'
    state.winner = { team, name: team ? TEAMS[team].name : 'Hòa', score: Math.round(Math.max(blue, red)) }
    emit({ type: 'gameover', winner: state.winner, reason: 'time_up' })
  }

  function updateCrown(dt) {
    const crown = state.crown
    let holder = state.snakes.find((s) => s.id === crown.holder && s.alive)
    if (!holder) {
      holder = state.snakes.find((s) => s.alive && Math.hypot(s.x - crown.x, s.y - crown.y) < s.radius + 26)
      if (!holder) return
      crown.holder = holder.id
      emit({ type: 'crown_take', snakeId: holder.id, name: holder.name, x: holder.x, y: holder.y, isPlayer: holder.isPlayer })
    }
    crown.x = holder.x
    crown.y = holder.y
    holder.crownTime += dt
    if (holder.crownTime < CROWN_GOAL) return
    state.status = 'gameover'
    updateLeaderboard()
    state.winner = { id: holder.id, name: holder.name, score: Math.round(holder.score), length: Math.round(holder.length), kills: holder.kills }
    emit({ type: 'gameover', winner: state.winner, reason: 'crown' })
  }

  function updateModeAndSpawns(dt) {
    // Combo decay
    if (state.playerStats.comboTimer > 0) {
      state.playerStats.comboTimer = Math.max(0, state.playerStats.comboTimer - dt)
      if (state.playerStats.comboTimer === 0) {
        state.playerStats.combo = 0
      }
    }

    const player = getPlayer()
    if (player && player.alive) {
      state.playerStats.survivalTime += dt
    }

    // Royale zone shrinking (offline/solo; online server updates zoneRadius)
    if (state.mode === 'royale' && !opts.online) {
      if (state.elapsed > ROYALE_SHRINK_DELAY && state.zoneRadius > ROYALE_MIN_RADIUS) {
        state.zoneRadius = Math.max(ROYALE_MIN_RADIUS, state.zoneRadius - ROYALE_SHRINK_RATE * dt)
      }
      state.targetZoneRadius = Math.max(ROYALE_MIN_RADIUS, state.zoneRadius - 120)

      // Check royale win condition
      const aliveSnakes = state.snakes.filter((s) => s.alive)
      if (state.snakes.length > 1 && aliveSnakes.length <= 1 && state.status === 'playing') {
        state.status = 'gameover'
        const champ = aliveSnakes[0] || state.leaderboard[0] || null
        state.winner = champ
          ? { id: champ.id, name: champ.name, score: Math.round(champ.score), length: Math.round(champ.length), kills: champ.kills }
          : null
        emit({ type: 'gameover', winner: state.winner, reason: 'royale_survivor' })
      }
    }

    if (state.crown && state.status === 'playing') updateCrown(dt)

    if (state.respawnIn > 0) {
      state.respawnIn = Math.max(0, state.respawnIn - dt)
      if (state.respawnIn === 0) {
        const fallen = getPlayer()
        const fresh = respawn()
        fresh.score = fallen.score
        fresh.kills = fallen.kills
        fresh.crownTime = fallen.crownTime
        emit({ type: 'respawn', snakeId: fresh.id, isPlayer: true })
      }
    }

    // Timed mode countdown
    if (hasClock() && !opts.online && state.status === 'playing') {
      state.timeLeft = Math.max(0, state.timeLeft - dt)
      if (state.timeLeft <= 0) {
        state.status = 'gameover'
        updateLeaderboard()
        if (state.mode === 'team') return finishTeams()
        const top = state.leaderboard[0] || null
        state.winner = top
          ? { id: top.id, name: top.name, score: top.score, length: top.length, kills: top.kills }
          : null
        emit({ type: 'gameover', winner: state.winner, reason: 'time_up' })
      }
    }

    if (opts.online) return

    // Replenish food up to maxFood
    let spawnBudget = 6
    while (state.food.length < opts.maxFood && spawnBudget > 0) {
      spawnFoodOrb()
      spawnBudget--
    }

    // Spawn power-ups periodically
    powerupSpawnTimer += dt
    if (powerupSpawnTimer >= 5.5) {
      powerupSpawnTimer = 0
      if (state.powerups.length < opts.maxPowerups) {
        spawnPowerup()
      }
    }

    // Respawn dead bots in endless & timed modes
    if (state.mode !== 'royale' && opts.botCount > 0) {
      botRespawnTimer += dt
      if (botRespawnTimer >= 1.5) {
        botRespawnTimer = 0
        // Remove dead bots and spawn replacements
        state.snakes = state.snakes.filter((s) => s.isPlayer || s.alive)
        const aliveBots = state.snakes.filter((s) => s.isBot && s.alive).length
        if (aliveBots < opts.botCount) {
          spawnBots(opts.botCount - aliveBots)
        }
      }
    }
  }

  function getPlayer() {
    return state.snakes.find((s) => s.id === state.playerId) || null
  }

  function respawn() {
    const existing = getPlayer()
    const fresh = createSnake({
      id: state.playerId,
      name: opts.playerName,
      skin: opts.playerSkin,
      isPlayer: true,
      team: existing?.team,
    })
    if (existing) {
      // Đua online: hồi sinh giữ nửa điểm, giống cách máy chủ tính. Để 0 thì lần gửi sau sẽ xóa mất điểm.
      if (opts.online && state.mode === 'timed') fresh.score = Math.floor(existing.score * 0.5)
      const idx = state.snakes.indexOf(existing)
      state.snakes[idx] = fresh
    } else {
      state.snakes.push(fresh)
    }
    state.playerStats.causeOfDeath = null
    state.playerStats.killerName = null
    state.playerStats.combo = 0
    state.playerStats.comboTimer = 0
    state.playerStats.killStreak = 0
    state.playerStats.reachedTop3 = false
    state.playerStats.isKing = false
    state.pendingSync.diedBy = null
    updateLeaderboard()
    return fresh
  }

  function initWorld() {
    nextId = 1
    eventQueue = []
    botRespawnTimer = 0
    powerupSpawnTimer = 0

    state.mode = opts.mode
    state.map = opts.map
    state.rocks = rocksOf(opts.map, opts.arenaRadius)
    state.portals = portalsOf(opts.map)
    state.status = 'playing'
    state.arenaRadius = opts.arenaRadius
    state.zoneRadius = opts.arenaRadius
    state.targetZoneRadius = opts.arenaRadius
    state.elapsed = 0
    state.timeLeft = hasClock() ? opts.timedDuration : null
    state.teams = { blue: 0, red: 0 }
    state.crown = opts.mode === 'crown' ? { x: 0, y: 0, holder: null } : null
    state.respawnIn = 0
    state.snakes = []
    state.food = []
    state.powerups = []
    state.killFeed = []
    state.leaderboard = []
    state.kingId = null
    state.winner = null
    state.playerId = opts.playerId
    state.playerStats = {
      peakRank: 99,
      survivalTime: 0,
      causeOfDeath: null,
      killerName: null,
      combo: 0,
      comboTimer: 0,
      killStreak: 0,
      reachedTop3: false,
      isKing: false,
      brokeBest: false,
    }
    state.pendingSync = {
      eatenFoodIds: [],
      eatenPowerupIds: [],
      diedBy: null,
      loot: [],
    }

    // Spawn player
    const player = createSnake({
      id: opts.playerId,
      name: opts.playerName,
      skin: opts.playerSkin,
      isPlayer: true,
    })
    state.snakes.push(player)

    // Spawn bots
    if (opts.botCount > 0) {
      spawnBots(opts.botCount)
    }

    // Populate initial food & powerups (in offline/solo mode)
    if (!opts.online) {
      for (let i = 0; i < opts.maxFood; i++) {
        spawnFoodOrb()
      }
      const initialPu = Math.min(opts.maxPowerups, 3)
      for (let i = 0; i < initialPu; i++) {
        spawnPowerup()
      }
    }

    updateLeaderboard()
  }

  initWorld()

  return {
    state,

    setPlayerInput({ targetAngle, boost } = {}) {
      const p = getPlayer()
      if (!p || !p.alive) return
      if (typeof targetAngle === 'number' && Number.isFinite(targetAngle)) {
        p.targetAngle = normalizeAngle(targetAngle)
      }
      if (typeof boost === 'boolean') {
        p.wantBoost = boost
      }
    },

    step(rawDt = 1 / 60) {
      if (state.status !== 'playing') return state
      const dt = clamp(Number.isFinite(rawDt) ? rawDt : 1 / 60, 0.001, 0.05)
      state.elapsed += dt

      // Compute AI bot inputs
      for (let i = 0; i < state.snakes.length; i++) {
        const s = state.snakes[i]
        if (s.isBot && s.alive) {
          const input = computeBotInput(s, state, opts.difficulty, dt, rng)
          s.targetAngle = input.targetAngle
          s.wantBoost = input.boost
        }
      }

      // Move all alive snakes
      for (let i = 0; i < state.snakes.length; i++) {
        const s = state.snakes[i]
        if (s.alive) {
          updateSnakeMovement(s, dt)
        }
      }

      // Food, magnet, powerups
      handleFoodAndPowerups(dt)

      // Collisions & death loot
      handleCollisions()

      // Mode timers, zone shrink, spawns, win condition
      updateModeAndSpawns(dt)

      // Leaderboard
      updateLeaderboard()

      return state
    },

    getPlayer,

    getSpectateTarget() {
      const p = getPlayer()
      if (p && p.alive) return p
      let best = null
      for (let i = 0; i < state.snakes.length; i++) {
        const s = state.snakes[i]
        if (!s.alive) continue
        if (!best || s.score > best.score) best = s
      }
      return best
    },

    getLeaderboard(limit = 10) {
      return state.leaderboard.slice(0, limit)
    },

    getPlayerRank() {
      const idx = state.leaderboard.findIndex((e) => e.id === state.playerId)
      return idx >= 0 ? idx + 1 : state.leaderboard.length + 1
    },

    respawnPlayer: respawn,

    reset(newOptions = {}) {
      opts = normalizeOptions({ ...opts, ...newOptions })
      rng = opts.rng
      initWorld()
      return state
    },

    drainEvents() {
      const copy = eventQueue
      eventQueue = []
      return copy
    },

    serializeLocalSnake() {
      const p = getPlayer()
      const eaten = state.pendingSync.eatenFoodIds.splice(0)
      const powerups = state.pendingSync.eatenPowerupIds.splice(0)
      const loot = state.pendingSync.loot.splice(0)
      const diedBy = state.pendingSync.diedBy
      state.pendingSync.diedBy = null

      if (!p) {
        return { snake: null, eaten, powerups, diedBy, loot }
      }
      return {
        snake: {
          x: Math.round(p.x),
          y: Math.round(p.y),
          angle: Number(p.angle.toFixed(3)),
          length: Number(p.length.toFixed(1)),
          score: Math.round(p.score),
          kills: p.kills,
          boosting: p.boosting,
          alive: p.alive,
          skin: p.skin,
          shield: p.powerups.shield > 0,
          segments: sampleSegments(p.segments, 45),
        },
        eaten,
        powerups,
        diedBy,
        loot,
      }
    },

    // Gửi hỏng thì giữ lại để gửi lần sau, nếu không mồi đã ăn hiện lại và mất điểm hạ gục.
    restoreSync({ eaten = [], powerups = [], diedBy = null, loot = [] }) {
      const wait = state.pendingSync
      wait.eatenFoodIds.unshift(...eaten)
      wait.eatenPowerupIds.unshift(...powerups)
      wait.diedBy ??= diedBy
      wait.loot.unshift(...loot)
    },

    applyRemoteSnapshot(snapshot, localIdOrSeat = state.playerId) {
      if (!snapshot || typeof snapshot !== 'object') return

      const map = snapshot.map ? cleanMap(snapshot.map) : state.map
      const radius = snapshot.arenaRadius > 200 ? snapshot.arenaRadius : state.arenaRadius
      if (map !== state.map || radius !== state.arenaRadius) {
        state.map = opts.map = map
        state.arenaRadius = opts.arenaRadius = radius
        state.rocks = rocksOf(map, radius)
        state.portals = portalsOf(map)
      }
      if (typeof snapshot.zoneRadius === 'number') {
        state.zoneRadius = snapshot.zoneRadius
      }
      if (typeof snapshot.timeLeft === 'number' || snapshot.timeLeft === null) {
        state.timeLeft = snapshot.timeLeft
      }
      if (snapshot.teams) {
        // Điểm vừa ăn trên máy này chưa kịp gửi thì cộng thêm để bảng điểm không giật lùi.
        const me = getPlayer(), sent = snapshot.players?.find((p) => String(p.seat ?? p.id) === String(localIdOrSeat))
        state.teams = { ...snapshot.teams }
        if (me && sent?.team) {
          me.team = sent.team
          if (snapshot.status === 'playing') state.teams[me.team] += Math.max(0, me.score - sent.score)
        }
      }
      if (snapshot.status === 'gameover' || snapshot.status === 'finished' || snapshot.status === 'ended') {
        if (state.status !== 'gameover') {
          state.status = 'gameover'
          state.winner = snapshot.winner || null
          emit({ type: 'gameover', winner: state.winner, reason: 'remote_gameover' })
        }
      }
      if (Array.isArray(snapshot.killFeed)) {
        state.killFeed = snapshot.killFeed.map((kf) => ({
          id: kf.id || genId('kf'),
          killerName: kf.killerName ?? kf.killer ?? null,
          victimName: kf.victimName ?? kf.victim ?? '',
          cause: kf.cause ?? kf.reason ?? 'snake',
          time: kf.time ?? kf.at ?? state.elapsed,
        })).slice(-8).reverse() // Máy chủ xếp cũ trước, màn hình cần tin mới nhất lên đầu.
      }

      // Sync food list from server
      if (Array.isArray(snapshot.food)) {
        const pulseMap = new Map(state.food.map((f) => [f.id, f.pulse]))
        state.food = snapshot.food.map((f) => ({
          id: f.id,
          x: f.x,
          y: f.y,
          value: f.value ?? f.v ?? 1,
          radius: f.radius ?? ((f.big || (f.v ?? f.value ?? 1) >= 3) ? 11 : 6.5),
          color: f.color || f.c || FOOD_COLORS[Math.abs(String(f.id).length * 7 + Math.round(f.x)) % FOOD_COLORS.length],
          big: Boolean(f.big || (f.v ?? f.value ?? 1) >= 3),
          isLoot: Boolean(f.isLoot || f.loot),
          pulse: pulseMap.get(f.id) ?? rng() * Math.PI * 2,
        }))
      }

      // Sync powerups from server
      if (Array.isArray(snapshot.powerups)) {
        state.powerups = snapshot.powerups.map((p) => ({
          id: p.id,
          type: p.type,
          x: p.x,
          y: p.y,
          radius: p.radius ?? 18,
          spawnedAt: p.spawnedAt ?? state.elapsed,
          ttl: p.ttl ?? 25,
        }))
      }

      // Sync remote players
      if (Array.isArray(snapshot.players)) {
        const seenRemoteIds = new Set()
        const localPlayer = getPlayer()

        for (let i = 0; i < snapshot.players.length; i++) {
          const rp = snapshot.players[i]
          const rid = String(rp.id ?? rp.seat ?? '')
          if (!rid) continue

          // Match local player: do not overwrite local movement, only sync server-awarded kills
          if (rid === String(localIdOrSeat) || rid === String(state.playerId) || rp.seat === localIdOrSeat) {
            if (localPlayer && typeof rp.kills === 'number' && rp.kills > localPlayer.kills) {
              localPlayer.kills = rp.kills
            }
            continue
          }

          seenRemoteIds.add(rid)
          let existing = state.snakes.find((s) => s.id === rid)
          const rLen = typeof rp.length === 'number' ? rp.length : INITIAL_LENGTH
          const rX = typeof rp.x === 'number' ? rp.x : 0
          const rY = typeof rp.y === 'number' ? rp.y : 0
          const rAngle = typeof rp.angle === 'number' ? rp.angle : 0

          const wasCreated = !existing
          const wasAlive = existing ? existing.alive : false
          if (!existing) {
            existing = createSnake({
              id: rid,
              name: rp.name || `Người chơi ${rid}`,
              skin: rp.skin || DEFAULT_SKIN_ID,
              isRemote: true,
              x: rX,
              y: rY,
              angle: rAngle,
              length: rLen,
            })
            state.snakes.push(existing)
          }

          const jumpDist = Math.hypot(rX - existing.x, rY - existing.y)
          const nowAlive = rp.alive !== false
          const teleported = wasCreated || (!wasAlive && nowAlive) || jumpDist > 260

          existing.name = rp.name || existing.name
          existing.skin = rp.skin || existing.skin
          existing.team = rp.team || null
          existing.alive = nowAlive
          existing.boosting = Boolean(rp.boosting)
          existing.score = typeof rp.score === 'number' ? rp.score : existing.score
          existing.kills = typeof rp.kills === 'number' ? rp.kills : existing.kills
          existing.powerups.shield = rp.shield ? 1 : 0
          existing.remoteTarget = {
            x: rX,
            y: rY,
            angle: rAngle,
            length: rLen,
            boosting: existing.boosting,
            receivedAt: state.elapsed,
          }

          // Only snap segments on initial spawn, respawn, or large teleport; otherwise 60fps lerp + followSegments glides smoothly
          if (teleported) {
            existing.x = rX
            existing.y = rY
            existing.angle = rAngle
            existing.length = rLen
            existing.radius = calcRadius(rLen)
            if (Array.isArray(rp.segments) && rp.segments.length > 0) {
              existing.segments = rp.segments.map((pt) => (
                Array.isArray(pt) ? { x: pt[0], y: pt[1] } : { x: pt.x, y: pt.y }
              ))
            }
          }
        }

        // Remove remote snakes no longer in snapshot
        state.snakes = state.snakes.filter((s) => !s.isRemote || seenRemoteIds.has(s.id))
      }

      updateLeaderboard()
    },
  }
}
