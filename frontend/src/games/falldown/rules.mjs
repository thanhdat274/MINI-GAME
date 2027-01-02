export const WIDTH = 360
export const HEIGHT = 520
export const BALL_R = 12
export const PLAT_H = 14
export const PLAT_SPACING = 78
export const GRAVITY = 1050
export const MOVE_SPEED = 240

export const MODES = [
  ['classic', 'Cổ điển', 'Tốc độ tăng dần, khe vừa phải'],
  ['speed', 'Tốc độ', 'Sàn trồi nhanh hơn, khe hẹp hơn'],
]

export function makePlatform(y, mode = 'classic', id = 1, rng = Math.random) {
  const isSpeed = mode === 'speed'
  const gapW = isSpeed ? 52 : 64
  const hasTwoGaps = !isSpeed && rng() < 0.35
  const gaps = []

  if (hasTwoGaps) {
    const g1 = 18 + rng() * (WIDTH * 0.35 - gapW)
    const g2 = WIDTH * 0.55 + rng() * (WIDTH * 0.42 - gapW - 18)
    gaps.push({ x: g1, w: gapW * 0.88 })
    gaps.push({ x: Math.min(WIDTH - gapW * 0.88 - 14, g2), w: gapW * 0.88 })
  } else {
    const gx = 18 + rng() * (WIDTH - gapW - 36)
    gaps.push({ x: gx, w: gapW })
  }

  // Optional star placed on a solid segment or near gap
  let star = null
  if (rng() < 0.45) {
    const sx = 26 + rng() * (WIDTH - 52)
    star = { x: sx, y: y - 16, collected: false }
  }

  return { id, y, gaps, passed: false, star }
}

export function getRiseSpeed(mode, score, time) {
  const base = mode === 'speed' ? 105 : 72
  const accel = mode === 'speed' ? 2.4 : 1.5
  const maxSpeed = mode === 'speed' ? 265 : 210
  return Math.min(maxSpeed, base + score * accel + time * 1.1)
}

export function createGame(mode = 'classic', rng = Math.random) {
  const platforms = []
  let nextId = 1
  for (let i = 0; i < 7; i++) {
    const y = 175 + i * PLAT_SPACING
    platforms.push(makePlatform(y, mode, nextId++, rng))
  }

  return {
    mode,
    status: 'playing', // 'playing' | 'lost'
    ball: {
      x: WIDTH / 2,
      y: 72,
      vx: 0,
      vy: 0,
      rot: 0,
    },
    platforms,
    nextId,
    score: 0,
    stars: 0,
    time: 0,
    lastEvent: null,
  }
}

export function isOverGap(ballX, gaps) {
  for (const g of gaps) {
    if (ballX > g.x + BALL_R * 0.45 && ballX < g.x + g.w - BALL_R * 0.45) {
      return true
    }
  }
  return false
}

export function stepGame(state, dt, inputDir = 0, rng = Math.random) {
  if (state.status !== 'playing') return state
  const step = Math.min(dt, 0.033)
  const riseSpeed = getRiseSpeed(state.mode, state.score, state.time)

  // Move platforms up
  let platforms = state.platforms.map((p) => ({
    ...p,
    y: p.y - riseSpeed * step,
    star: p.star ? { ...p.star, y: p.star.y - riseSpeed * step } : null,
  }))

  let { x, y, vx, vy, rot } = state.ball
  const prevBottom = y + BALL_R

  // Horizontal movement
  const targetVx = inputDir * MOVE_SPEED
  vx += (targetVx - vx) * Math.min(1, step * 18)
  x += vx * step
  if (x < BALL_R) {
    x = BALL_R
    vx = 0
  } else if (x > WIDTH - BALL_R) {
    x = WIDTH - BALL_R
    vx = 0
  }
  rot += (vx * step) / BALL_R

  // Gravity & vertical movement
  vy = Math.min(620, vy + GRAVITY * step)
  y += vy * step

  // Floor clamp
  if (y > HEIGHT - BALL_R) {
    y = HEIGHT - BALL_R
    vy = 0
  }

  let score = state.score
  let stars = state.stars
  let lastEvent = null

  // Platform collisions & scoring
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i]
    const overGap = isOverGap(x, p.gaps)

    // Landing on top of platform
    if (!overGap && vy >= -riseSpeed) {
      const currBottom = y + BALL_R
      if (prevBottom <= p.y + PLAT_H * 0.85 && currBottom >= p.y) {
        y = p.y - BALL_R
        vy = 0
      }
    }

    // Score when ball falls below platform
    if (!p.passed && y - BALL_R > p.y + PLAT_H) {
      platforms[i] = { ...p, passed: true }
      score += 1
      lastEvent = 'pass'
    }

    // Collect star
    if (p.star && !p.star.collected) {
      if (Math.hypot(x - p.star.x, y - p.star.y) <= BALL_R + 11) {
        platforms[i] = { ...platforms[i], star: { ...p.star, collected: true } }
        stars += 1
        score += 5
        lastEvent = 'star'
      }
    }
  }

  // Remove off-screen top platforms and spawn new ones at bottom
  platforms = platforms.filter((p) => p.y + PLAT_H > -24)
  let nextId = state.nextId
  let maxY = platforms.reduce((m, p) => Math.max(m, p.y), 0)
  while (maxY < HEIGHT + PLAT_SPACING) {
    maxY += PLAT_SPACING
    platforms.push(makePlatform(maxY, state.mode, nextId++, rng))
  }

  // Ceiling crush check
  let status = state.status
  if (y - BALL_R <= 0) {
    y = BALL_R
    status = 'lost'
    lastEvent = 'lost'
  }

  return {
    ...state,
    status,
    ball: { x, y, vx, vy, rot },
    platforms,
    nextId,
    score,
    stars,
    time: state.time + step,
    lastEvent,
  }
}
