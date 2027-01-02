export const WIDTH = 360
export const HEIGHT = 560
export const PLAYER_W = 34
export const PLAYER_H = 38
export const PLATFORM_W = 68
export const PLATFORM_H = 12
export const GRAVITY = 1480
export const JUMP_VY = -610
export const SPRING_VY = -980
export const ROCKET_VY = -920
export const ROCKET_DURATION = 2.4
export const SHIELD_DURATION = 6
export const MONSTER_W = 40
export const MONSTER_H = 28
export const MONSTER_BONUS = 100
export const MONSTER_STOMP_VY = -780
export const MOVE_SPEED = 270

export const MODES = {
  classic: {
    id: 'classic',
    label: 'Cổ điển',
    note: 'Nhịp vừa phải, dễ làm quen',
    minGap: 48,
    maxGap: 84,
    movingChance: 0.18,
    fragileChance: 0.14,
    springChance: 0.12,
    rocketChance: 0.035,
    shieldChance: 0.045,
    monsterChance: 0.09,
    monsterSpeed: 85,
    monsterMinHeight: 120,
    movingSpeed: 72,
  },
  hard: {
    id: 'hard',
    label: 'Khó',
    note: 'Bậc thưa hơn, di chuyển nhanh',
    minGap: 62,
    maxGap: 102,
    movingChance: 0.34,
    fragileChance: 0.24,
    springChance: 0.09,
    rocketChance: 0.025,
    shieldChance: 0.035,
    monsterChance: 0.14,
    monsterSpeed: 125,
    monsterMinHeight: 90,
    movingSpeed: 118,
  },
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

export function createPlatform(y, mode = 'classic', rng = Math.random, forceNormal = false) {
  const cfg = MODES[mode] || MODES.classic
  const w = PLATFORM_W
  const x = rng() * (WIDTH - w - 16) + 8
  let type = 'normal'
  if (!forceNormal) {
    const r = rng()
    if (r < cfg.fragileChance) type = 'fragile'
    else if (r < cfg.fragileChance + cfg.movingChance) type = 'moving'
  }
  let item = null
  if (!forceNormal && type !== 'fragile') {
    const ir = rng()
    if (ir < cfg.rocketChance) item = 'rocket'
    else if (ir < cfg.rocketChance + cfg.shieldChance) item = 'shield'
    else if (ir < cfg.rocketChance + cfg.shieldChance + cfg.springChance) item = 'spring'
  }
  const dir = rng() < 0.5 ? -1 : 1
  return {
    id: Math.floor(rng() * 1e9),
    x,
    y,
    w,
    h: PLATFORM_H,
    type,
    vx: type === 'moving' ? dir * cfg.movingSpeed : 0,
    broken: false,
    item,
    itemUsed: false,
  }
}

export function createMonster(y, mode = 'classic', rng = Math.random) {
  const cfg = MODES[mode] || MODES.classic
  const x = rng() * (WIDTH - MONSTER_W - 24) + 12
  const dir = rng() < 0.5 ? -1 : 1
  return {
    id: Math.floor(rng() * 1e9),
    x,
    y,
    w: MONSTER_W,
    h: MONSTER_H,
    vx: dir * cfg.monsterSpeed,
    alive: true,
  }
}

export function createGame(mode = 'classic', rng = Math.random) {
  const cfg = MODES[mode] || MODES.classic
  const platforms = []
  // Safe base platform directly under player
  platforms.push({
    id: 1,
    x: WIDTH / 2 - PLATFORM_W / 2,
    y: HEIGHT - 42,
    w: PLATFORM_W,
    h: PLATFORM_H,
    type: 'normal',
    vx: 0,
    broken: false,
    item: null,
    itemUsed: false,
  })
  let y = HEIGHT - 102
  while (y > -HEIGHT * 0.4) {
    platforms.push(createPlatform(y, mode, rng, y > HEIGHT - 180))
    const gap = cfg.minGap + rng() * (cfg.maxGap - cfg.minGap)
    y -= gap
  }
  return {
    mode: cfg.id,
    phase: 'play',
    player: {
      x: WIDTH / 2 - PLAYER_W / 2,
      y: HEIGHT - 42 - PLAYER_H,
      vx: 0,
      vy: JUMP_VY,
      facing: 1,
      rocketTime: 0,
      shieldTime: 0,
    },
    platforms,
    monsters: [],
    cameraY: 0,
    maxHeight: 0,
    bonusScore: 0,
    score: 0,
    bounces: 0,
    lastEvent: null,
  }
}

export function stepGame(state, dt, inputDir = 0, rng = Math.random) {
  if (state.phase !== 'play') return state
  const step = Math.min(Math.max(dt, 0), 0.05)
  const cfg = MODES[state.mode] || MODES.classic
  const p = state.player
  state.lastEvent = null

  // Horizontal movement + wrap-around
  if (inputDir !== 0) {
    p.vx = inputDir * MOVE_SPEED
    p.facing = inputDir > 0 ? 1 : -1
  } else {
    p.vx *= Math.pow(0.001, step)
    if (Math.abs(p.vx) < 4) p.vx = 0
  }
  p.x += p.vx * step
  if (p.x + PLAYER_W < 0) p.x = WIDTH
  else if (p.x > WIDTH) p.x = -PLAYER_W

  // Move platforms
  for (const plat of state.platforms) {
    if (plat.type === 'moving' && !plat.broken) {
      plat.x += plat.vx * step
      if (plat.x < 6) {
        plat.x = 6
        plat.vx = Math.abs(plat.vx)
      } else if (plat.x + plat.w > WIDTH - 6) {
        plat.x = WIDTH - 6 - plat.w
        plat.vx = -Math.abs(plat.vx)
      }
    }
  }

  // Shield timer
  if (p.shieldTime > 0) {
    p.shieldTime = Math.max(0, p.shieldTime - step)
  }

  // Move flying monsters
  if (!state.monsters) state.monsters = []
  for (const m of state.monsters) {
    if (!m.alive) continue
    m.x += m.vx * step
    if (m.x < 8) {
      m.x = 8
      m.vx = Math.abs(m.vx)
    } else if (m.x + m.w > WIDTH - 8) {
      m.x = WIDTH - 8 - m.w
      m.vx = -Math.abs(m.vx)
    }
  }

  const prevBottom = p.y + PLAYER_H

  // Vertical physics
  if (p.rocketTime > 0) {
    p.rocketTime = Math.max(0, p.rocketTime - step)
    p.vy = ROCKET_VY
    p.y += p.vy * step
  } else {
    p.vy += GRAVITY * step
    p.y += p.vy * step
  }

  const currBottom = p.y + PLAYER_H

  // Landing on platforms while falling
  if (p.vy > 0 && p.rocketTime <= 0) {
    const footLeft = p.x + 6
    const footRight = p.x + PLAYER_W - 6
    for (const plat of state.platforms) {
      if (plat.broken) continue
      const withinX = footRight >= plat.x && footLeft <= plat.x + plat.w
      const crossedTop = prevBottom <= plat.y + 8 && currBottom >= plat.y
      if (withinX && crossedTop) {
        p.y = plat.y - PLAYER_H
        state.bounces += 1
        if (plat.item === 'rocket' && !plat.itemUsed) {
          plat.itemUsed = true
          p.rocketTime = ROCKET_DURATION
          p.vy = ROCKET_VY
          state.lastEvent = 'rocket'
        } else if (plat.item === 'shield' && !plat.itemUsed) {
          plat.itemUsed = true
          p.shieldTime = SHIELD_DURATION
          p.vy = JUMP_VY
          state.lastEvent = 'shield'
        } else if (plat.item === 'spring' && !plat.itemUsed) {
          plat.itemUsed = true
          p.vy = SPRING_VY
          state.lastEvent = 'spring'
        } else {
          p.vy = JUMP_VY
          state.lastEvent = plat.type === 'fragile' ? 'break' : 'bounce'
        }
        if (plat.type === 'fragile') {
          plat.broken = true
        }
        break
      }
    }
  }

  // Monster collisions
  for (const m of state.monsters) {
    if (!m.alive) continue
    const overlapX = p.x + PLAYER_W - 4 > m.x && p.x + 4 < m.x + m.w
    const overlapY = p.y + PLAYER_H - 2 > m.y && p.y + 4 < m.y + m.h
    if (!overlapX || !overlapY) continue

    const stomping = p.vy > 0 && prevBottom <= m.y + m.h * 0.55
    if (p.rocketTime > 0 || stomping) {
      m.alive = false
      state.bonusScore = (state.bonusScore || 0) + MONSTER_BONUS
      if (stomping && p.rocketTime <= 0) {
        p.y = m.y - PLAYER_H
        p.vy = MONSTER_STOMP_VY
      }
      state.lastEvent = 'stomp'
    } else if (p.shieldTime > 0) {
      m.alive = false
      state.lastEvent = 'shield-block'
    } else {
      state.phase = 'over'
      state.lastEvent = 'monster-hit'
      break
    }
  }

  // Camera follows player upward
  const targetCameraY = p.y - HEIGHT * 0.42
  if (targetCameraY < state.cameraY) {
    state.cameraY = targetCameraY
  }

  const climbed = Math.max(0, Math.round(-state.cameraY / 10))
  if (climbed > state.maxHeight) {
    state.maxHeight = climbed
  }
  state.score = state.maxHeight + (state.bonusScore || 0)

  // Spawn new platforms above camera
  let highestY = Infinity
  for (const plat of state.platforms) {
    if (plat.y < highestY) highestY = plat.y
  }
  if (!Number.isFinite(highestY)) {
    highestY = state.cameraY + HEIGHT
  }
  const difficultyBoost = clamp(state.score / 500, 0, 1) * 14
  while (highestY > state.cameraY - HEIGHT * 0.4) {
    const gap = cfg.minGap + difficultyBoost + rng() * (cfg.maxGap - cfg.minGap)
    highestY -= gap
    state.platforms.push(createPlatform(highestY, state.mode, rng))
    const alt = -highestY / 10
    if (alt >= cfg.monsterMinHeight && rng() < cfg.monsterChance) {
      const tooClose = state.monsters.some(m => m.alive && Math.abs(m.y - (highestY - 26)) < 180)
      if (!tooClose) {
        state.monsters.push(createMonster(highestY - 26, state.mode, rng))
      }
    }
  }

  // Prune platforms & monsters below screen
  const cutoff = state.cameraY + HEIGHT + 60
  state.platforms = state.platforms.filter(plat => plat.y < cutoff && !plat.broken)
  state.monsters = state.monsters.filter(m => m.alive && m.y < cutoff)

  // Check game over (fell below bottom of screen)
  if (p.y > state.cameraY + HEIGHT + 24) {
    state.phase = 'over'
    state.lastEvent = 'over'
  }

  return state
}
