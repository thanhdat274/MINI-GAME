// Luật chơi Trượt tuyết né cây (Alpine Ski) — hàm thuần, không phụ thuộc DOM/React.

export const WORLD_W = 400
export const WORLD_H = 540
export const SKIER_Y = 125
export const SKIER_R = 12

export const MODES = {
  classic: {
    id: 'classic',
    name: 'Cổ điển',
    note: 'Dốc vừa phải, tốc độ tăng dần',
    baseSpeed: 210,
    maxSpeed: 420,
    accel: 6,
    obstacleInterval: 0.52,
    gateInterval: 2.3,
  },
  steep: {
    id: 'steep',
    name: 'Dốc hiểm',
    note: 'Tốc độ cao, nhiều cây và đá hơn',
    baseSpeed: 275,
    maxSpeed: 510,
    accel: 9,
    obstacleInterval: 0.36,
    gateInterval: 1.9,
  },
}

export function createRun(modeId = 'classic') {
  const mode = MODES[modeId] || MODES.classic
  return {
    mode: mode.id,
    skierX: WORLD_W / 2,
    vx: 0,
    speed: mode.baseSpeed,
    distance: 0,
    bonusScore: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    gatesCleared: 0,
    obstacles: [],
    gates: [],
    trail: [],
    nextId: 1,
    spawnTimer: 0.3,
    gateTimer: 1.2,
    gateCount: 0,
    status: 'playing', // 'playing' | 'over'
    lastEvent: null,
  }
}

export function spawnObstacle(nextId, rng = Math.random) {
  const type = rng() < 0.72 ? 'tree' : 'rock'
  const r = type === 'tree' ? 16 : 14
  const x = 26 + rng() * (WORLD_W - 52)
  return { id: nextId, type, x, y: WORLD_H + 34, r }
}

export function spawnGate(nextId, gateCount, rng = Math.random) {
  const halfWidth = 42
  const cx = 68 + rng() * (WORLD_W - 136)
  return {
    id: nextId,
    cx,
    y: WORLD_H + 40,
    halfWidth,
    color: gateCount % 2 === 0 ? 'red' : 'blue',
    passed: false,
    missed: false,
  }
}

/**
 * Cập nhật 1 bước mô phỏng trượt tuyết.
 * steer: -1 (trái), 0 (thẳng), 1 (phải).
 */
export function stepRun(state, dt, steer = 0, rng = Math.random) {
  if (state.status !== 'playing') return state
  const safeDt = Math.min(0.05, Math.max(0, dt))
  const mode = MODES[state.mode] || MODES.classic

  // Tốc độ tăng dần theo thời gian
  const speed = Math.min(mode.maxSpeed, state.speed + mode.accel * safeDt)
  const targetVx = steer * 240
  const vx = state.vx + (targetVx - state.vx) * Math.min(1, safeDt * 12)
  const skierX = Math.max(22, Math.min(WORLD_W - 22, state.skierX + vx * safeDt))

  const dy = speed * safeDt
  const distance = state.distance + dy

  let nextId = state.nextId
  let spawnTimer = state.spawnTimer - safeDt
  let gateTimer = state.gateTimer - safeDt
  let gateCount = state.gateCount

  let obstacles = state.obstacles
    .map(o => ({ ...o, y: o.y - dy }))
    .filter(o => o.y > -50)

  let gates = state.gates
    .map(g => ({ ...g, y: g.y - dy }))
    .filter(g => g.y > -60)

  if (spawnTimer <= 0) {
    obstacles.push(spawnObstacle(nextId++, rng))
    const speedFactor = mode.baseSpeed / speed
    spawnTimer = mode.obstacleInterval * speedFactor * (0.75 + rng() * 0.5)
  }

  if (gateTimer <= 0) {
    gates.push(spawnGate(nextId++, gateCount++, rng))
    gateTimer = mode.gateInterval * (0.85 + rng() * 0.3)
  }

  // Vệt trượt tuyết phía sau
  const trail = [
    ...state.trail.map(p => ({ x: p.x, y: p.y - dy })).filter(p => p.y > -20),
    { x: skierX, y: SKIER_Y + 6 },
  ].slice(-26)

  // Kiểm tra trượt qua cổng cờ
  let combo = state.combo
  let maxCombo = state.maxCombo
  let gatesCleared = state.gatesCleared
  let bonusScore = state.bonusScore
  let lastEvent = null

  for (const g of gates) {
    if (!g.passed && !g.missed && g.y <= SKIER_Y) {
      if (Math.abs(skierX - g.cx) <= g.halfWidth) {
        g.passed = true
        combo += 1
        maxCombo = Math.max(maxCombo, combo)
        gatesCleared += 1
        const pts = 50 * combo
        bonusScore += pts
        lastEvent = { type: 'gate', combo, points: pts }
      } else {
        g.missed = true
        combo = 0
        lastEvent = { type: 'miss' }
      }
    }
  }

  // Kiểm tra va chạm cây / đá (hitbox nhẹ tay 82% để cảm giác lách mượt)
  let status = 'playing'
  for (const o of obstacles) {
    const dist = Math.hypot(skierX - o.x, SKIER_Y - o.y)
    if (dist < (SKIER_R + o.r) * 0.82) {
      status = 'over'
      lastEvent = { type: 'crash', obstacle: o.type }
      break
    }
  }

  const score = Math.floor(distance / 10) + bonusScore

  return {
    ...state,
    skierX,
    vx,
    speed,
    distance,
    bonusScore,
    score,
    combo,
    maxCombo,
    gatesCleared,
    obstacles,
    gates,
    trail,
    nextId,
    spawnTimer,
    gateTimer,
    gateCount,
    status,
    lastEvent,
  }
}
