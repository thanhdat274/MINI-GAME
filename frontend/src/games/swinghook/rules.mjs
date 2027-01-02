export const WIDTH = 420
export const HEIGHT = 480
export const PLAYER_R = 13
export const GRAVITY = 780
export const MAX_ATTACH_DIST = 230
export const MIN_ROPE_LEN = 48
export const TOTAL_LEVELS = 10

export const MODES = [
  ['levels', '10 Màn', 'Vượt qua 10 màn tới vạch đích'],
  ['endless', 'Vô tận', 'Đu dây càng xa càng nhiều điểm'],
]

function seededRandom(seed) {
  let s = (seed >>> 0) || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export function generateAnchors(startX, count, level = 1, rng = Math.random) {
  const anchors = []
  const stars = []
  const minGap = Math.min(185, 130 + (level - 1) * 6)
  const maxGap = Math.min(235, 175 + (level - 1) * 7)
  let x = startX

  for (let i = 0; i < count; i++) {
    const gap = minGap + rng() * (maxGap - minGap)
    x += gap
    const y = 78 + rng() * 92
    anchors.push({ id: `${Math.round(x)}_${i}`, x, y })

    // Place a star along the swing arc below or between anchors
    if (i % 2 === 0 || rng() < 0.65) {
      stars.push({
        id: `s_${Math.round(x)}_${i}`,
        x: x - gap * 0.35 + rng() * 24,
        y: Math.min(HEIGHT - 120, y + 95 + rng() * 65),
        collected: false,
      })
    }
  }
  return { anchors, stars, lastX: x }
}

export function createGame(mode = 'levels', level = 1, rng = null) {
  const rand = rng || (mode === 'levels' ? seededRandom(level * 7919 + 1337) : Math.random)
  const anchorCount = mode === 'levels' ? 6 + level * 2 : 12
  const firstAnchor = { id: 'a_0', x: 220, y: 115 }
  const gen = generateAnchors(firstAnchor.x, anchorCount - 1, level, rand)
  const anchors = [firstAnchor, ...gen.anchors]
  const finishX = mode === 'levels' ? gen.lastX + 190 : null

  return {
    mode,
    level,
    status: 'ready', // 'ready' | 'playing' | 'level_clear' | 'won' | 'lost'
    player: {
      x: 90,
      y: 230,
      vx: 195,
      vy: -90,
      angle: 0,
    },
    rope: null, // { anchorId, ax, ay, len }
    anchors,
    stars: gen.stars,
    finishX,
    camX: 0,
    distance: 0,
    starsCollected: 0,
    score: 0,
    time: 0,
  }
}

export function findBestAnchor(player, anchors) {
  let best = null
  let bestScore = Infinity
  for (const a of anchors) {
    const dx = a.x - player.x
    const dy = a.y - player.y
    const dist = Math.hypot(dx, dy)
    if (dist > MAX_ATTACH_DIST || dist < 24) continue
    if (dx < -45) continue // prefer anchors ahead or slightly behind
    // Favor anchors ahead of the player
    const penalty = dx < 0 ? 120 : 0
    const score = dist + penalty
    if (score < bestScore) {
      bestScore = score
      best = a
    }
  }
  return best
}

export function attachHook(state) {
  if (state.status !== 'playing' && state.status !== 'ready') return state
  const next = state.status === 'ready' ? { ...state, status: 'playing' } : state
  if (next.rope) return next

  const anchor = findBestAnchor(next.player, next.anchors)
  if (!anchor) return next

  const dist = Math.hypot(next.player.x - anchor.x, next.player.y - anchor.y)
  return {
    ...next,
    rope: {
      anchorId: anchor.id,
      ax: anchor.x,
      ay: anchor.y,
      len: Math.max(MIN_ROPE_LEN, Math.min(dist, MAX_ATTACH_DIST)),
    },
  }
}

export function releaseHook(state) {
  if (!state.rope) return state
  // Give a slight forward/upward release boost when swinging forward
  const p = state.player
  const boostX = p.vx > 40 ? 28 : 0
  const boostY = p.vy < 0 ? -24 : 0
  return {
    ...state,
    player: {
      ...p,
      vx: p.vx + boostX,
      vy: p.vy + boostY,
    },
    rope: null,
  }
}

export function stepGame(state, dt, rng = Math.random) {
  if (state.status !== 'playing') return state
  const step = Math.min(dt, 0.033)
  let { x, y, vx, vy } = state.player
  let rope = state.rope

  // Apply gravity
  vy += GRAVITY * step
  x += vx * step
  y += vy * step

  // Pendulum constraint when hooked
  if (rope) {
    const dx = x - rope.ax
    const dy = y - rope.ay
    const dist = Math.hypot(dx, dy) || 0.0001
    if (dist > rope.len) {
      const nx = dx / dist
      const ny = dy / dist
      // Snap back to rope length
      x = rope.ax + nx * rope.len
      y = rope.ay + ny * rope.len

      // Remove outward radial velocity
      const radialVel = vx * nx + vy * ny
      if (radialVel > 0) {
        vx -= radialVel * nx
        vy -= radialVel * ny
      }

      // Gentle tangential swing pump when swinging forward
      const tx = -ny
      const ty = nx
      const tangVel = vx * tx + vy * ty
      if (tangVel > -40 && ny > 0.1) {
        const pump = 140 * step
        vx += tx * pump
        vy += ty * pump
      }

      // Slight damping for stability
      vx *= 0.998
      vy *= 0.998
    }
  }

  // Clamp top ceiling softly
  if (y < PLAYER_R) {
    y = PLAYER_R
    if (vy < 0) vy = 0
  }

  // Collect stars
  let starsCollected = state.starsCollected
  let starHit = false
  const stars = state.stars.map((s) => {
    if (s.collected) return s
    if (Math.hypot(x - s.x, y - s.y) <= PLAYER_R + 14) {
      starsCollected += 1
      starHit = true
      return { ...s, collected: true }
    }
    return s
  })

  // Endless mode: generate more anchors ahead
  let anchors = state.anchors
  let allStars = stars
  if (state.mode === 'endless') {
    const lastAnchor = anchors[anchors.length - 1]
    if (lastAnchor && lastAnchor.x < x + WIDTH * 1.4) {
      const difficulty = Math.min(10, 1 + Math.floor(x / 1200))
      const more = generateAnchors(lastAnchor.x, 6, difficulty, rng)
      anchors = [...anchors.filter((a) => a.x > x - WIDTH), ...more.anchors]
      allStars = [...allStars.filter((s) => s.x > x - WIDTH), ...more.stars]
    }
  }

  const distance = Math.max(state.distance, Math.floor((x - 90) / 10))
  const score = Math.max(0, distance + starsCollected * 15)
  const camX = Math.max(state.camX, x - WIDTH * 0.32)
  const angle = Math.atan2(vy, Math.max(60, vx))

  let status = state.status
  if (y > HEIGHT + 42) {
    status = 'lost'
    rope = null
  } else if (state.finishX !== null && x >= state.finishX) {
    status = state.level >= TOTAL_LEVELS ? 'won' : 'level_clear'
    rope = null
  }

  return {
    ...state,
    status,
    player: { x, y, vx, vy, angle },
    rope,
    anchors,
    stars: allStars,
    camX,
    distance,
    starsCollected,
    score,
    time: state.time + step,
    lastEvent: starHit ? 'star' : status !== state.status ? status : null,
  }
}
