export const WIDTH = 400
export const HEIGHT = 400
export const CENTER = 200
export const ARENA_R = 170
export const TOP_R = 20

export const MODES = [
  ['ai', 'Đấu máy', 'Chọi cù 1 đấu 1 với máy'],
  ['survival', 'Sinh tồn', 'Hạ liên tiếp nhiều con quay'],
]

export const DIFFS = [
  ['easy', 'Dễ', 'Máy quay chậm, dễ húc văng'],
  ['hard', 'Khó', 'Máy quay khỏe, né mép tốt'],
]

export function calcLaunchRpm(gauge) {
  // Sweet spot is around 0.90
  const dist = Math.abs(gauge - 0.9)
  const accuracy = Math.max(0, 1 - dist / 0.9)
  return Math.round(620 + accuracy * 630)
}

export function createEnemy(mode, diff, wave = 1) {
  const isHard = diff === 'hard'
  const baseRpm =
    mode === 'survival'
      ? Math.min(1250, 740 + (wave - 1) * 75)
      : isHard
        ? 1060
        : 800
  const accel =
    mode === 'survival'
      ? Math.min(310, 175 + (wave - 1) * 18)
      : isHard
        ? 250
        : 165

  const angle = Math.PI * 0.15 + ((wave * 1.7) % (Math.PI * 0.7))
  return {
    x: CENTER + Math.cos(angle) * 78,
    y: CENTER - Math.sin(angle) * 78,
    vx: -Math.cos(angle) * 35,
    vy: Math.sin(angle) * 35,
    rpm: baseRpm,
    maxRpm: baseRpm,
    spinAngle: 0,
    accel,
    color: mode === 'survival' ? ['#dc2626', '#7c3aed', '#0d9488', '#ea580c'][(wave - 1) % 4] : '#dc2626',
  }
}

export function createGame(mode = 'ai', diff = 'easy') {
  return {
    mode,
    diff,
    phase: 'launch', // 'launch' | 'battle' | 'won' | 'lost'
    wave: 1,
    score: 0,
    gauge: 0.2,
    gaugeDir: 1,
    playerTop: {
      x: CENTER - 72,
      y: CENTER + 56,
      vx: 0,
      vy: 0,
      rpm: 0,
      maxRpm: 1250,
      spinAngle: 0,
    },
    enemyTop: createEnemy(mode, diff, 1),
    sparks: [],
    resultReason: '',
    time: 0,
    lastEvent: null,
  }
}

export function launchPlayerTop(state) {
  if (state.phase !== 'launch') return state
  const rpm = calcLaunchRpm(state.gauge)
  return {
    ...state,
    phase: 'battle',
    playerTop: {
      ...state.playerTop,
      rpm,
      maxRpm: 1250,
      vx: 55,
      vy: -40,
    },
    lastEvent: 'launch',
  }
}

export function stepGame(state, dt, input = { x: 0, y: 0 }) {
  const step = Math.min(dt, 0.033)

  if (state.phase === 'launch') {
    let gauge = state.gauge + state.gaugeDir * step * 1.45
    let gaugeDir = state.gaugeDir
    if (gauge >= 1) {
      gauge = 1
      gaugeDir = -1
    } else if (gauge <= 0) {
      gauge = 0
      gaugeDir = 1
    }
    return {
      ...state,
      gauge,
      gaugeDir,
      time: state.time + step,
      lastEvent: null,
    }
  }

  if (state.phase !== 'battle') return state

  const p = { ...state.playerTop }
  let e = { ...state.enemyTop }
  let sparks = state.sparks
    .map((s) => ({ ...s, x: s.x + s.vx * step, y: s.y + s.vy * step, life: s.life - step }))
    .filter((s) => s.life > 0)

  // Player steering (stronger when RPM is higher)
  const pPower = 230 * (0.45 + 0.55 * Math.min(1, p.rpm / 1000))
  const inLen = Math.hypot(input.x, input.y)
  if (inLen > 0) {
    p.vx += (input.x / inLen) * pPower * step
    p.vy += (input.y / inLen) * pPower * step
  }

  // AI steering
  const eDistCenter = Math.hypot(e.x - CENTER, e.y - CENTER)
  let ax = 0
  let ay = 0
  if (eDistCenter > ARENA_R - 48) {
    // Pull back toward center to avoid ring-out
    ax = CENTER - e.x
    ay = CENTER - e.y
  } else {
    // Chase player top
    ax = p.x - e.x
    ay = p.y - e.y
  }
  const aLen = Math.hypot(ax, ay) || 1
  const eScale = 0.45 + 0.55 * Math.min(1, e.rpm / 1000)
  e.vx += (ax / aLen) * e.accel * eScale * step
  e.vy += (ay / aLen) * e.accel * eScale * step

  // Gentle bowl pull toward center + friction
  for (const top of [p, e]) {
    const dx = CENTER - top.x
    const dy = CENTER - top.y
    top.vx += dx * 0.25 * step
    top.vy += dy * 0.25 * step

    const drag = Math.pow(0.42, step)
    top.vx *= drag
    top.vy *= drag

    top.x += top.vx * step
    top.y += top.vy * step

    // Spin decay
    top.rpm = Math.max(0, top.rpm - 24 * step)
    top.spinAngle += (top.rpm / 60) * Math.PI * 2 * step * 0.35
  }

  let lastEvent = null

  // Top-to-top collision
  const dx = e.x - p.x
  const dy = e.y - p.y
  const dist = Math.hypot(dx, dy)
  const minDist = TOP_R * 2
  if (dist > 0 && dist < minDist) {
    const nx = dx / dist
    const ny = dy / dist
    const overlap = minDist - dist
    p.x -= nx * overlap * 0.5
    p.y -= ny * overlap * 0.5
    e.x += nx * overlap * 0.5
    e.y += ny * overlap * 0.5

    const rvx = e.vx - p.vx
    const rvy = e.vy - p.vy
    const velAlongNormal = rvx * nx + rvy * ny

    if (velAlongNormal < 0) {
      const restitution = 1.15
      const j = -(1 + restitution) * velAlongNormal * 0.5
      const pBonus = 1 + (p.rpm - e.rpm) / 1400
      const eBonus = 1 + (e.rpm - p.rpm) / 1400

      p.vx -= j * nx * Math.max(0.65, eBonus)
      p.vy -= j * ny * Math.max(0.65, eBonus)
      e.vx += j * nx * Math.max(0.65, pBonus)
      e.vy += j * ny * Math.max(0.65, pBonus)

      // Extra knockback push
      const push = 85
      p.vx -= nx * push * Math.max(0.55, eBonus)
      p.vy -= ny * push * Math.max(0.55, eBonus)
      e.vx += nx * push * Math.max(0.55, pBonus)
      e.vy += ny * push * Math.max(0.55, pBonus)

      // RPM loss on clash
      p.rpm = Math.max(0, p.rpm - (e.rpm > p.rpm ? 45 : 22))
      e.rpm = Math.max(0, e.rpm - (p.rpm > e.rpm ? 55 : 25))

      const mx = (p.x + e.x) / 2
      const my = (p.y + e.y) / 2
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + state.time
        sparks.push({
          x: mx,
          y: my,
          vx: Math.cos(a) * 120,
          vy: Math.sin(a) * 120,
          life: 0.25,
        })
      }
      lastEvent = 'clash'
    }
  }

  // Check ring-out or spin-out
  const pOut = Math.hypot(p.x - CENTER, p.y - CENTER) > ARENA_R - TOP_R * 0.25
  const eOut = Math.hypot(e.x - CENTER, e.y - CENTER) > ARENA_R - TOP_R * 0.25
  const pDead = pOut || p.rpm <= 0
  const eDead = eOut || e.rpm <= 0

  let phase = state.phase
  let wave = state.wave
  let score = state.score
  let resultReason = state.resultReason

  if (pDead && !eDead) {
    phase = 'lost'
    resultReason = pOut ? 'Con quay của bạn bị văng khỏi vòng!' : 'Con quay của bạn đã dừng quay!'
    lastEvent = 'lost'
  } else if (eDead) {
    if (state.mode === 'survival') {
      score += 1
      wave += 1
      p.rpm = Math.min(1250, p.rpm + 280)
      e = createEnemy('survival', state.diff, wave)
      lastEvent = 'ko'
    } else {
      phase = 'won'
      score += 1
      resultReason = eOut ? 'Bạn đã húc văng đối thủ khỏi vòng!' : 'Đối thủ đã dừng quay trước!'
      lastEvent = 'won'
    }
  }

  return {
    ...state,
    phase,
    wave,
    score,
    playerTop: p,
    enemyTop: e,
    sparks,
    resultReason,
    time: state.time + step,
    lastEvent,
  }
}
