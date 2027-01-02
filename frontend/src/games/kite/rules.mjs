export const WORLD = {
  width: 720,
  height: 420,
  groundY: 368,
  kiteX: 168,
  kiteRadius: 18,
}

export const GLIDE_DURATION = 3
export const MAGNET_RADIUS = 180

export const KITE_STYLES = {
  flute: { id: 'flute', name: 'Diều Sáo', note: 'Cánh cung truyền thống' },
  phoenix: { id: 'phoenix', name: 'Diều Phượng Hoàng', note: 'Cánh lửa rực rỡ' },
  carp: { id: 'carp', name: 'Diều Cá Chép', note: 'Cá chép vượt gió' },
}

export const MODES = {
  relax: {
    id: 'relax',
    name: 'Thư giãn',
    note: 'Gió nhẹ, dễ lượn',
    gravity: 250,
    lift: 560,
    speed: 160,
    spawnInterval: 1.25,
    windScale: 1,
    lives: 3,
  },
  gale: {
    id: 'gale',
    name: 'Gió lớn',
    note: 'Gió giật mạnh, nhiều sét',
    gravity: 310,
    lift: 660,
    speed: 225,
    spawnInterval: 0.9,
    windScale: 1.7,
    lives: 3,
  },
}

export function scoreKey(player, mode) {
  return `kite:${player?.type || 'guest'}:${player?.name || 'anon'}:${mode}:best`
}

export function createState(mode = 'relax') {
  const cfg = MODES[mode] || MODES.relax
  return {
    mode: cfg.id,
    kiteY: 190,
    kiteVy: 0,
    angle: 0,
    score: 0,
    altitude: 18,
    maxAltitude: 18,
    lives: cfg.lives,
    invuln: 0,
    glideTimer: 0,
    combo: 0,
    elapsed: 0,
    spawnTimer: 0.6,
    nextId: 1,
    wind: {
      strength: 0.2, // -1 (gió ép xuống) .. +1 (gió nâng lên)
      target: 0.25,
      timer: 2.5,
    },
    entities: [],
    over: false,
    lastEvent: null,
  }
}

export function stepWind(wind, dt, modeCfg, rand = Math.random) {
  let { strength, target, timer } = wind
  timer -= dt
  if (timer <= 0) {
    target = (rand() * 2 - 1) * modeCfg.windScale
    timer = 2.4 + rand() * 2.6
  }
  const rate = Math.min(1, dt * 1.4)
  strength = strength + (target - strength) * rate
  return { strength, target, timer }
}

export function spawnEntity(state, rand = Math.random) {
  const cfg = MODES[state.mode] || MODES.relax
  const roll = rand()
  let type = 'gold'
  if (state.mode === 'gale') {
    if (roll < 0.30) type = 'storm'
    else if (roll < 0.56) type = 'bird'
    else if (roll < 0.76) type = 'gold'
    else if (roll < 0.90) type = 'star'
    else type = 'vortex'
  } else {
    if (roll < 0.22) type = 'bird'
    else if (roll < 0.38) type = 'storm'
    else if (roll < 0.70) type = 'gold'
    else if (roll < 0.90) type = 'star'
    else type = 'vortex'
  }

  const radius = type === 'storm' ? 24 : type === 'vortex' ? 19 : type === 'bird' ? 16 : type === 'gold' ? 20 : 15
  const minY = 44
  const maxY = WORLD.groundY - 48
  const y = minY + rand() * (maxY - minY)
  const speedBoost = 1 + Math.min(0.55, state.elapsed / 90)
  const vx = -(cfg.speed * speedBoost * (type === 'bird' ? 1.18 : type === 'star' ? 1.05 : 0.95))

  return {
    id: state.nextId,
    type,
    x: WORLD.width + radius + 24,
    y,
    baseY: y,
    vx,
    radius,
    phase: rand() * Math.PI * 2,
  }
}

export function stepGame(state, dt, pulling, rand = Math.random) {
  if (state.over) return state
  const safeDt = Math.min(0.05, Math.max(0, dt))
  const cfg = MODES[state.mode] || MODES.relax

  const wind = stepWind(state.wind, safeDt, cfg, rand)
  const windForce = -wind.strength * 95
  const ay = (pulling ? -cfg.lift : cfg.gravity) + windForce
  let kiteVy = Math.max(-340, Math.min(340, state.kiteVy + ay * safeDt))
  let kiteY = state.kiteY + kiteVy * safeDt

  let lives = state.lives
  let invuln = Math.max(0, state.invuln - safeDt)
  let glideTimer = Math.max(0, (state.glideTimer || 0) - safeDt)
  let combo = state.combo
  let score = state.score
  let lastEvent = null

  if (kiteY < 28) {
    kiteY = 28
    kiteVy = Math.max(0, kiteVy * -0.25)
  } else if (kiteY > WORLD.groundY - 16) {
    kiteY = WORLD.groundY - 16
    if (invuln <= 0 && glideTimer <= 0 && kiteVy > 150) {
      lives -= 1
      invuln = 1.3
      combo = 0
      lastEvent = 'hit'
    }
    kiteVy = Math.min(0, -110)
  }

  const angle = Math.max(-0.55, Math.min(0.55, kiteVy / 520 - wind.strength * 0.08))
  const elapsed = state.elapsed + safeDt
  const altitude = Math.max(1, Math.round(((WORLD.groundY - kiteY) / (WORLD.groundY - 28)) * 100))
  const maxAltitude = Math.max(state.maxAltitude, altitude)

  let spawnTimer = state.spawnTimer - safeDt
  let nextId = state.nextId
  const entities = []

  for (const ent of state.entities) {
    let nx = ent.x + ent.vx * safeDt
    const wave = ent.type === 'bird' ? Math.sin(elapsed * 5 + ent.phase) * 26 : Math.sin(elapsed * 2 + ent.phase) * 8
    let baseY = ent.baseY
    let ny = Math.max(32, Math.min(WORLD.groundY - 34, baseY + wave))

    // Hút sao gió khi đang trong trạng thái Luồng gió nâng
    if (glideTimer > 0 && ent.type === 'star') {
      const mdx = WORLD.kiteX - nx
      const mdy = kiteY - ny
      const dist = Math.hypot(mdx, mdy)
      if (dist > 1 && dist <= MAGNET_RADIUS) {
        const pull = 320 * safeDt
        nx += (mdx / dist) * pull
        ny += (mdy / dist) * pull
        baseY = ny - wave
      }
    }

    if (nx < -60) continue

    const dx = nx - WORLD.kiteX
    const dy = ny - kiteY
    const hitDist = ent.radius + WORLD.kiteRadius - 4
    if (dx * dx + dy * dy <= hitDist * hitDist) {
      if (ent.type === 'vortex') {
        glideTimer = GLIDE_DURATION
        score += 20
        lastEvent = 'vortex'
        continue
      } else if (ent.type === 'gold' || ent.type === 'star') {
        combo += 1
        const bonus = Math.min(15, (combo - 1) * 3)
        score += (ent.type === 'star' ? 25 : 15) + bonus
        lastEvent = ent.type
        continue
      } else if (invuln <= 0 && glideTimer <= 0) {
        lives -= 1
        invuln = 1.4
        combo = 0
        kiteVy = -140
        lastEvent = 'hit'
        continue
      }
    }

    entities.push({ ...ent, x: nx, y: ny, baseY })
  }

  if (spawnTimer <= 0) {
    entities.push(spawnEntity({ ...state, nextId, elapsed }, rand))
    nextId += 1
    const pace = Math.max(0.55, cfg.spawnInterval - elapsed * 0.004)
    spawnTimer = pace * (0.75 + rand() * 0.5)
  }

  // Cộng nhẹ điểm bay giữ độ cao
  const over = lives <= 0
  return {
    ...state,
    kiteY,
    kiteVy,
    angle,
    score: score + safeDt * (altitude > 55 ? 2.4 : 1.1),
    altitude,
    maxAltitude,
    lives: Math.max(0, lives),
    invuln,
    glideTimer,
    combo,
    elapsed,
    spawnTimer,
    nextId,
    wind,
    entities,
    over,
    lastEvent,
  }
}

export function windLabel(strength) {
  if (strength > 0.35) return 'Gió nâng mạnh ↑'
  if (strength > 0.1) return 'Gió nâng nhẹ ↗'
  if (strength < -0.35) return 'Gió ép xuống ↓'
  if (strength < -0.1) return 'Gió chìm nhẹ ↘'
  return 'Gió êm →'
}
