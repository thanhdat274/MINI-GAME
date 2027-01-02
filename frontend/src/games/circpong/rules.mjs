export const CANVAS_SIZE = 420
export const CENTER = CANVAS_SIZE / 2
export const ARENA_R = 172
export const BALL_R = 9
export const STAR_R = 13

export const POWERUP_DURATION = {
  wide: 6,
  slow: 5,
  double: 8,
}

const POWERUP_KINDS = ['wide', 'slow', 'double']

export const CONFIG = {
  classic: {
    label: 'Cổ điển',
    startSpeed: 190,
    speedStep: 9,
    maxSpeed: 430,
    paddleArc: 0.62, // radians
    paddleSpeed: 3.4,
  },
  turbo: {
    label: 'Siêu tốc',
    startSpeed: 255,
    speedStep: 14,
    maxSpeed: 540,
    paddleArc: 0.5,
    paddleSpeed: 4.1,
  },
}

export function normalizeAngle(a) {
  let r = a % (Math.PI * 2)
  if (r > Math.PI) r -= Math.PI * 2
  if (r <= -Math.PI) r += Math.PI * 2
  return r
}

export function angleDiff(a, b) {
  return normalizeAngle(a - b)
}

export function spawnStar(rng = Math.random) {
  const angle = rng() * Math.PI * 2
  const radius = (0.12 + rng() * 0.42) * ARENA_R
  const roll = rng()
  const kind = roll < 0.36 ? POWERUP_KINDS[Math.floor(rng() * POWERUP_KINDS.length)] : 'star'
  return {
    x: CENTER + Math.cos(angle) * radius,
    y: CENTER + Math.sin(angle) * radius,
    r: STAR_R,
    kind,
  }
}

export function createInitialState(mode = 'classic', rng = Math.random) {
  const cfg = CONFIG[mode] || CONFIG.classic
  const launchAngle = Math.PI * 0.5 + (rng() - 0.5) * 0.6
  return {
    mode: CONFIG[mode] ? mode : 'classic',
    paddleAngle: Math.PI * 0.5,
    paddleArc: cfg.paddleArc,
    ball: {
      x: CENTER,
      y: CENTER,
      vx: Math.cos(launchAngle) * cfg.startSpeed,
      vy: Math.sin(launchAngle) * cfg.startSpeed,
      r: BALL_R,
      speed: cfg.startSpeed,
    },
    star: spawnStar(rng),
    effects: { wide: 0, slow: 0, double: 0 },
    score: 0,
    hits: 0,
    stars: 0,
    done: false,
  }
}

export function stepGame(state, input = {}, dt = 1 / 60, rng = Math.random) {
  if (state.done) return { state, events: [] }
  const cfg = CONFIG[state.mode] || CONFIG.classic
  const clampedDt = Math.min(Math.max(dt, 0), 0.05)
  const events = []

  // Cập nhật góc thanh đỡ
  let paddleAngle = state.paddleAngle
  if (typeof input.pointerAngle === 'number' && Number.isFinite(input.pointerAngle)) {
    const diff = angleDiff(input.pointerAngle, paddleAngle)
    const maxStep = cfg.paddleSpeed * 2.4 * clampedDt
    if (Math.abs(diff) <= maxStep) paddleAngle = normalizeAngle(input.pointerAngle)
    else paddleAngle = normalizeAngle(paddleAngle + Math.sign(diff) * maxStep)
  } else if (input.dir) {
    paddleAngle = normalizeAngle(paddleAngle + Math.sign(input.dir) * cfg.paddleSpeed * clampedDt)
  }

  // Cập nhật hiệu ứng vật phẩm
  const prevEffects = state.effects || { wide: 0, slow: 0, double: 0 }
  let effects = {
    wide: Math.max(0, (prevEffects.wide || 0) - clampedDt),
    slow: Math.max(0, (prevEffects.slow || 0) - clampedDt),
    double: Math.max(0, (prevEffects.double || 0) - clampedDt),
  }
  const paddleArc = effects.wide > 0 ? Math.min(Math.PI * 1.1, cfg.paddleArc * 1.45) : cfg.paddleArc
  const speedMult = effects.slow > 0 ? 0.65 : 1
  const scoreMult = effects.double > 0 ? 2 : 1

  // Di chuyển bóng
  let { x, y, vx, vy, r, speed } = state.ball
  x += vx * speedMult * clampedDt
  y += vy * speedMult * clampedDt

  let score = state.score
  let hits = state.hits
  let stars = state.stars
  let star = state.star
  let done = false

  // Kiểm tra ăn sao thưởng hoặc vật phẩm
  if (star) {
    const sdx = x - star.x
    const sdy = y - star.y
    if (sdx * sdx + sdy * sdy <= (r + star.r) * (r + star.r)) {
      if (!star.kind || star.kind === 'star') {
        score += 5 * scoreMult
        stars += 1
        events.push('star')
      } else {
        effects = { ...effects, [star.kind]: POWERUP_DURATION[star.kind] || 6 }
        events.push('powerup')
      }
      star = spawnStar(rng)
    }
  }

  // Kiểm tra biên vòng tròn
  const dx = x - CENTER
  const dy = y - CENTER
  const dist = Math.hypot(dx, dy)

  if (dist >= ARENA_R - r) {
    const nx = dx / (dist || 1)
    const ny = dy / (dist || 1)
    const radialVel = vx * nx + vy * ny
    const ballAngle = Math.atan2(dy, dx)
    const diff = angleDiff(ballAngle, paddleAngle)
    const hitMargin = paddleArc / 2 + 0.065

    if (radialVel > 0 && Math.abs(diff) <= hitMargin && dist <= ARENA_R + r * 0.8) {
      // Đỡ bóng thành công
      hits += 1
      score += 1 * scoreMult
      speed = Math.min(cfg.maxSpeed, speed + cfg.speedStep)

      // Góc hướng vào tâm + độ xoáy theo vị trí chạm trên thanh đỡ
      const inwardAngle = Math.atan2(-ny, -nx)
      const spin = (diff / (paddleArc / 2)) * 0.65
      const outAngle = inwardAngle + Math.max(-0.85, Math.min(0.85, spin))

      vx = Math.cos(outAngle) * speed
      vy = Math.sin(outAngle) * speed
      x = CENTER + nx * (ARENA_R - r - 0.5)
      y = CENTER + ny * (ARENA_R - r - 0.5)
      events.push('hit')
    } else if (dist > ARENA_R + r + 4) {
      done = true
      events.push('miss')
    }
  }

  const finalPaddleArc =
    effects.wide > 0 ? Math.min(Math.PI * 1.1, cfg.paddleArc * 1.45) : cfg.paddleArc

  return {
    state: {
      ...state,
      paddleAngle,
      paddleArc: finalPaddleArc,
      ball: { x, y, vx, vy, r, speed },
      star,
      effects,
      score,
      hits,
      stars,
      done,
    },
    events,
  }
}
