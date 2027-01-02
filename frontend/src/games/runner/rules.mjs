// Luật chơi Chạy vô tận (Endless Runner) — hàm thuần, không phụ thuộc DOM/React.

export const WORLD_W = 800
export const GROUND_Y = 300
export const PLAYER_X = 110
export const PLAYER_W = 36
export const STAND_H = 54
export const DUCK_H = 28
export const GRAVITY = 2100
export const JUMP_V = -740
export const DOUBLE_JUMP_V = -650
export const MAX_JUMPS = 2
export const MAGNET_DURATION = 5
export const MAGNET_RADIUS = 230
export const MAGNET_PULL = 560

export const MODES = {
  normal: { id: 'normal', label: 'Thường', baseSpeed: 340, maxSpeed: 760, accel: 10, note: 'Tốc độ tăng dần, phù hợp luyện phản xạ' },
  fast: { id: 'fast', label: 'Tốc độ', baseSpeed: 460, maxSpeed: 940, accel: 16, note: 'Nhịp độ cao ngay từ đầu' },
}

export const CHARACTERS = {
  cat: { id: 'cat', label: 'Mèo Ninja', note: 'Băng đô đỏ, nhanh nhẹn' },
  robot: { id: 'robot', label: 'Robot', note: 'Giáp thép, ăng-ten phát sáng' },
  rabbit: { id: 'rabbit', label: 'Thỏ Siêu Tốc', note: 'Tai dài, bứt tốc cực nhanh' },
}

export function createRunnerState(modeId = 'normal', characterId = 'cat') {
  const mode = MODES[modeId] || MODES.normal
  const character = CHARACTERS[characterId] ? characterId : 'cat'
  return {
    modeId: mode.id,
    mode,
    character,
    speed: mode.baseSpeed,
    distance: 0,
    coins: 0,
    score: 0,
    over: false,
    timeOfDay: 0, // 0..1 chu kỳ ngày/đêm
    spawnTimer: 1.0,
    itemTimer: 0.7,
    player: {
      x: PLAYER_X,
      y: GROUND_Y, // chân nhân vật chạm đất
      vy: 0,
      onGround: true,
      jumpsLeft: MAX_JUMPS,
      ducking: false,
      shield: false,
      magnetTime: 0,
      invuln: 0,
      runPhase: 0,
    },
    obstacles: [], // { x, y, w, h, kind: 'low' | 'high' }
    items: [], // { x, y, r, kind: 'coin' | 'shield' | 'magnet' }
    events: [],
  }
}

export function jump(state) {
  if (state.over) return false
  const p = state.player
  if (p.jumpsLeft <= 0) return false
  const isFirst = p.onGround
  p.vy = isFirst ? JUMP_V : DOUBLE_JUMP_V
  p.onGround = false
  p.jumpsLeft -= 1
  p.ducking = false
  return true
}

export function setDuck(state, active) {
  if (state.over) return
  const p = state.player
  p.ducking = Boolean(active)
  if (p.ducking && !p.onGround && p.vy < 480) {
    p.vy = 520 // rơi nhanh khi bấm cúi trên không
  }
}

export function getPlayerBox(player) {
  const h = player.ducking && player.onGround ? DUCK_H : STAND_H
  return {
    x: player.x + 4,
    y: player.y - h + 3,
    w: PLAYER_W - 8,
    h: h - 6,
  }
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

export function stepRunner(state, dt, rand = Math.random) {
  if (state.over) return state
  const clamped = Math.min(dt, 0.05)
  state.events = []

  // Tăng tốc và quãng đường
  state.speed = Math.min(state.mode.maxSpeed, state.speed + state.mode.accel * clamped)
  const dx = state.speed * clamped
  state.distance += dx * 0.05
  state.score = Math.floor(state.distance) + state.coins * 15
  state.timeOfDay = (state.timeOfDay + clamped * 0.028) % 1

  const p = state.player
  if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - clamped)
  if (p.magnetTime > 0) p.magnetTime = Math.max(0, p.magnetTime - clamped)

  // Vật lý nhảy
  if (!p.onGround) {
    p.vy += GRAVITY * clamped
    p.y += p.vy * clamped
    if (p.y >= GROUND_Y) {
      p.y = GROUND_Y
      p.vy = 0
      p.onGround = true
      p.jumpsLeft = MAX_JUMPS
    }
  } else {
    p.jumpsLeft = MAX_JUMPS
    p.runPhase += clamped * (state.speed / 36)
  }

  // Sinh chướng ngại vật
  state.spawnTimer -= clamped
  if (state.spawnTimer <= 0) {
    const high = rand() < 0.38
    if (high) {
      // Vật cản trên cao: cúi trượt qua được
      state.obstacles.push({
        x: WORLD_W + 40,
        y: GROUND_Y - DUCK_H - 34,
        w: 44,
        h: 28,
        kind: 'high',
      })
    } else {
      const tall = rand() < 0.4
      const h = tall ? 50 : 36
      const w = tall ? 28 : 34
      state.obstacles.push({
        x: WORLD_W + 40,
        y: GROUND_Y - h,
        w,
        h,
        kind: 'low',
      })
    }
    const minGap = Math.max(0.68, 1.35 - (state.speed - 340) / 850)
    state.spawnTimer = minGap + rand() * 0.65
  }

  // Sinh xu, khiên và nam châm
  state.itemTimer -= clamped
  if (state.itemTimer <= 0) {
    const roll = rand()
    let kind = 'coin'
    let r = 11
    if (!p.shield && roll < 0.12) {
      kind = 'shield'
      r = 14
    } else if (p.magnetTime <= 0 && roll >= 0.12 && roll < 0.23) {
      kind = 'magnet'
      r = 14
    }
    const yOff = rand() < 0.5 ? 26 : 78
    state.items.push({
      x: WORLD_W + 40,
      y: GROUND_Y - yOff,
      r,
      kind,
    })
    state.itemTimer = 0.75 + rand() * 0.85
  }

  const pBox = getPlayerBox(p)

  // Cập nhật chướng ngại vật & va chạm
  for (let i = state.obstacles.length - 1; i >= 0; i--) {
    const ob = state.obstacles[i]
    ob.x -= dx
    if (ob.x + ob.w < -20) {
      state.obstacles.splice(i, 1)
      continue
    }
    if (p.invuln <= 0 && boxesOverlap(pBox, ob)) {
      if (p.shield) {
        p.shield = false
        p.invuln = 1.1
        state.obstacles.splice(i, 1)
        state.events.push({ type: 'shield_break' })
      } else {
        state.over = true
        state.events.push({ type: 'hit' })
        break
      }
    }
  }

  // Cập nhật xu, khiên & nam châm
  const pCenterX = pBox.x + pBox.w / 2
  const pCenterY = pBox.y + pBox.h / 2
  for (let i = state.items.length - 1; i >= 0; i--) {
    const it = state.items[i]
    it.x -= dx
    if (it.kind === 'coin' && p.magnetTime > 0) {
      const mx = pCenterX - it.x
      const my = pCenterY - it.y
      const dist = Math.hypot(mx, my)
      if (dist > 1 && dist <= MAGNET_RADIUS) {
        it.x += (mx / dist) * MAGNET_PULL * clamped
        it.y += (my / dist) * MAGNET_PULL * clamped
      }
    }
    if (it.x + it.r < -20) {
      state.items.splice(i, 1)
      continue
    }
    const itBox = { x: it.x - it.r, y: it.y - it.r, w: it.r * 2, h: it.r * 2 }
    if (boxesOverlap(pBox, itBox)) {
      if (it.kind === 'shield') {
        p.shield = true
        state.events.push({ type: 'shield' })
      } else if (it.kind === 'magnet') {
        p.magnetTime = MAGNET_DURATION
        state.events.push({ type: 'magnet' })
      } else {
        state.coins += 1
        state.score = Math.floor(state.distance) + state.coins * 15
        state.events.push({ type: 'coin' })
      }
      state.items.splice(i, 1)
    }
  }

  return state
}
