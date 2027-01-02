export const WIDTH = 360
export const HEIGHT = 540
export const GROUND_H = 68
export const PLAY_H = HEIGHT - GROUND_H

export const BIRD_X = 96
export const BIRD_R = 14
export const PIPE_W = 58
export const COIN_R = 11
export const COIN_BONUS = 2
export const COIN_CHANCE = 0.55

export const SKINS = {
  yellow: {
    id: 'yellow',
    label: 'Chim Vàng',
    body: '#facc15',
    stroke: '#854d0e',
    wing: '#fef08a',
    beak: '#f97316',
  },
  blue: {
    id: 'blue',
    label: 'Chim Xanh',
    body: '#38bdf8',
    stroke: '#075985',
    wing: '#bae6fd',
    beak: '#f59e0b',
  },
  phoenix: {
    id: 'phoenix',
    label: 'Chim Phượng Hoàng',
    body: '#ef4444',
    stroke: '#7f1d1d',
    wing: '#fde047',
    beak: '#fb923c',
    crest: '#facc15',
  },
}

export function getSkyTheme(score) {
  const phase = Math.floor(Math.max(0, score) / 10) % 3
  if (phase === 1) return 'sunset'
  if (phase === 2) return 'night'
  return 'day'
}

export const GRAVITY = 1080
export const FLAP_VY = -345
export const MAX_FALL_VY = 480

export const MODES = {
  classic: {
    id: 'classic',
    label: 'Cổ điển',
    gap: 138,
    speed: 155,
    spacing: 208,
    moving: false,
    moveAmp: 0,
    moveSpeed: 0,
  },
  hard: {
    id: 'hard',
    label: 'Khó',
    gap: 116,
    speed: 182,
    spacing: 196,
    moving: true,
    moveAmp: 26,
    moveSpeed: 1.7,
  },
}

export function getMedal(score) {
  if (score >= 50) return { id: 'platinum', label: 'Bạch Kim', emoji: '💎' }
  if (score >= 30) return { id: 'gold', label: 'Vàng', emoji: '🥇' }
  if (score >= 15) return { id: 'silver', label: 'Bạc', emoji: '🥈' }
  if (score >= 5) return { id: 'bronze', label: 'Đồng', emoji: '🥉' }
  return null
}

function makePipe(x, modeCfg, rng = Math.random, id = 1) {
  const margin = 56 + modeCfg.moveAmp
  const minCenter = margin + modeCfg.gap / 2
  const maxCenter = PLAY_H - margin - modeCfg.gap / 2
  const baseY = minCenter + rng() * Math.max(10, maxCenter - minCenter)
  const hasCoin = rng() < COIN_CHANCE
  const coin = hasCoin
    ? { offsetY: (rng() - 0.5) * (modeCfg.gap * 0.42), collected: false }
    : null
  return {
    id,
    x,
    baseY,
    gapY: baseY,
    gap: modeCfg.gap,
    phase: rng() * Math.PI * 2,
    passed: false,
    coin,
  }
}

export function createGame(mode = 'classic', rng = Math.random, skin = 'yellow') {
  const cfg = MODES[mode] || MODES.classic
  const firstX = WIDTH + 120
  const pipes = [
    makePipe(firstX, cfg, rng, 1),
    makePipe(firstX + cfg.spacing, cfg, rng, 2),
  ]
  return {
    mode: cfg.id,
    skin: SKINS[skin] ? skin : 'yellow',
    status: 'ready', // 'ready' | 'playing' | 'over'
    bird: {
      x: BIRD_X,
      y: PLAY_H * 0.46,
      vy: 0,
      rot: 0,
      wingPhase: 0,
    },
    pipes,
    nextPipeId: 3,
    groundOffset: 0,
    time: 0,
    score: 0,
  }
}

export function flapBird(state) {
  if (state.status === 'over') return state
  return {
    ...state,
    status: 'playing',
    bird: {
      ...state.bird,
      vy: FLAP_VY,
      rot: -0.45,
      wingPhase: 0,
    },
  }
}

function circleRectHit(cx, cy, r, rx, ry, rw, rh) {
  const nx = Math.max(rx, Math.min(cx, rx + rw))
  const ny = Math.max(ry, Math.min(cy, ry + rh))
  const dx = cx - nx
  const dy = cy - ny
  return dx * dx + dy * dy < r * r
}

export function stepGame(state, dt, rng = Math.random) {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05)
  const cfg = MODES[state.mode] || MODES.classic
  const events = { scored: false, coin: false, hit: false }

  if (state.status === 'ready') {
    const time = state.time + clampedDt
    const bobY = PLAY_H * 0.46 + Math.sin(time * 4.5) * 7
    return {
      state: {
        ...state,
        time,
        groundOffset: (state.groundOffset + cfg.speed * 0.55 * clampedDt) % 48,
        bird: {
          ...state.bird,
          y: bobY,
          wingPhase: time * 10,
          rot: Math.sin(time * 4.5) * 0.08,
        },
      },
      events,
    }
  }

  if (state.status !== 'playing') {
    return { state, events }
  }

  const time = state.time + clampedDt
  const vy = Math.min(MAX_FALL_VY, state.bird.vy + GRAVITY * clampedDt)
  let y = state.bird.y + vy * clampedDt
  if (y < BIRD_R) {
    y = BIRD_R
  }
  const targetRot = Math.max(-0.5, Math.min(1.25, vy / 340))
  const bird = {
    ...state.bird,
    y,
    vy,
    rot: targetRot,
    wingPhase: state.bird.wingPhase + clampedDt * (vy < 0 ? 18 : 9),
  }

  let score = state.score
  const movedPipes = []
  for (const pipe of state.pipes) {
    const nx = pipe.x - cfg.speed * clampedDt
    if (nx + PIPE_W < -20) continue
    const gapY = cfg.moving
      ? pipe.baseY + Math.sin(time * cfg.moveSpeed + pipe.phase) * cfg.moveAmp
      : pipe.baseY
    let passed = pipe.passed
    if (!passed && nx + PIPE_W / 2 < bird.x) {
      passed = true
      score += 1
      events.scored = true
    }
    let coin = pipe.coin
    if (coin && !coin.collected) {
      const cx = nx + PIPE_W / 2
      const cy = gapY + coin.offsetY
      const dx = bird.x - cx
      const dy = bird.y - cy
      if (dx * dx + dy * dy <= (BIRD_R + COIN_R) * (BIRD_R + COIN_R)) {
        coin = { ...coin, collected: true }
        score += COIN_BONUS
        events.coin = true
        events.scored = true
      }
    }
    movedPipes.push({ ...pipe, x: nx, gapY, passed, coin })
  }

  let nextPipeId = state.nextPipeId
  const rightmostX = movedPipes.length
    ? Math.max(...movedPipes.map((p) => p.x))
    : WIDTH
  if (rightmostX < WIDTH - cfg.spacing + 120) {
    movedPipes.push(makePipe(rightmostX + cfg.spacing, cfg, rng, nextPipeId))
    nextPipeId += 1
  }

  // Collision check
  let hit = false
  if (bird.y + BIRD_R >= PLAY_H) {
    bird.y = PLAY_H - BIRD_R
    hit = true
  } else {
    const hitR = BIRD_R - 2
    for (const pipe of movedPipes) {
      const topH = pipe.gapY - pipe.gap / 2
      const botY = pipe.gapY + pipe.gap / 2
      if (
        circleRectHit(bird.x, bird.y, hitR, pipe.x, 0, PIPE_W, topH) ||
        circleRectHit(bird.x, bird.y, hitR, pipe.x, botY, PIPE_W, PLAY_H - botY)
      ) {
        hit = true
        break
      }
    }
  }

  if (hit) {
    events.hit = true
  }

  return {
    state: {
      ...state,
      time,
      status: hit ? 'over' : 'playing',
      bird,
      pipes: movedPipes,
      nextPipeId,
      groundOffset: (state.groundOffset + cfg.speed * clampedDt) % 48,
      score,
    },
    events,
  }
}
