export const WIDTH = 360
export const HEIGHT = 560
export const RINK_LEFT = 24
export const RINK_RIGHT = WIDTH - 24
export const RINK_TOP = 18
export const RINK_BOTTOM = HEIGHT - 18

export const HOUSE_X = WIDTH / 2
export const HOUSE_Y = 148
export const HOUSE_R = 104
export const STONE_R = 16
export const LAUNCH_X = WIDTH / 2
export const LAUNCH_Y = HEIGHT - 72

export const STONES_PER_TEAM = 4
export const TOTAL_ENDS = 3
export const FRICTION = 165 // low-friction ice deceleration (px/s^2)
export const STOP_SPEED = 4
export const RESTITUTION = 0.92
export const MIN_POWER = 240
export const MAX_POWER = 640

export function createMatch({ mode = 'ai', difficulty = 'easy', totalEnds = TOTAL_ENDS } = {}) {
  return {
    mode, // 'ai' | 'pvp'
    difficulty, // 'easy' | 'hard'
    totalEnds,
    end: 1,
    scores: [0, 0], // [team 0 (Đỏ), team 1 (Vàng)]
    lastEndResult: null,
    stones: [],
    thrown: [0, 0],
    turn: 0, // 0 = Đỏ, 1 = Vàng
    phase: 'aim', // 'aim' | 'moving' | 'endSummary' | 'over'
    nextStoneId: 1,
    lastEvent: null,
  }
}

export function launchStone(state, angleRad, power) {
  if (state.phase !== 'aim') return state
  const clampedPower = Math.max(MIN_POWER, Math.min(MAX_POWER, power))
  const team = state.turn
  state.stones.push({
    id: state.nextStoneId++,
    team,
    x: LAUNCH_X,
    y: LAUNCH_Y,
    vx: Math.sin(angleRad) * clampedPower,
    vy: -Math.cos(angleRad) * clampedPower,
    active: true,
  })
  state.thrown[team] += 1
  state.phase = 'moving'
  state.lastEvent = 'launch'
  return state
}

export function resolveStoneCollisions(stones) {
  let collided = false
  const minDist = STONE_R * 2
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i]
    if (!a.active) continue
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j]
      if (!b.active) continue
      const dx = b.x - a.x
      const dy = b.y - a.y
      const dist = Math.hypot(dx, dy)
      if (dist > 0 && dist < minDist) {
        const nx = dx / dist
        const ny = dy / dist
        // Separate overlapping stones
        const overlap = (minDist - dist) / 2
        a.x -= nx * overlap
        a.y -= ny * overlap
        b.x += nx * overlap
        b.y += ny * overlap

        // Relative velocity along normal
        const rvx = b.vx - a.vx
        const rvy = b.vy - a.vy
        const velAlongNormal = rvx * nx + rvy * ny
        if (velAlongNormal < 0) {
          const impulse = -(1 + RESTITUTION) * velAlongNormal * 0.5
          a.vx -= impulse * nx
          a.vy -= impulse * ny
          b.vx += impulse * nx
          b.vy += impulse * ny
          collided = true
        }
      }
    }
  }
  return collided
}

export function scoreEnd(stones) {
  const inHouse = stones
    .filter(s => s.active)
    .map(s => ({ team: s.team, dist: Math.hypot(s.x - HOUSE_X, s.y - HOUSE_Y) }))
    .filter(s => s.dist <= HOUSE_R + STONE_R)
    .sort((a, b) => a.dist - b.dist)

  if (inHouse.length === 0) {
    return { winner: null, points: 0 }
  }
  const winner = inHouse[0].team
  const oppBest = inHouse.find(s => s.team !== winner)?.dist ?? Infinity
  const points = inHouse.filter(s => s.team === winner && s.dist < oppBest).length
  return { winner, points }
}

export function stepPhysics(state, dt) {
  if (state.phase !== 'moving') return state
  const step = Math.min(Math.max(dt, 0), 0.04)
  state.lastEvent = null

  // Sub-step for accurate collisions
  const subSteps = 3
  const subDt = step / subSteps
  for (let k = 0; k < subSteps; k++) {
    for (const s of state.stones) {
      if (!s.active) continue
      s.x += s.vx * subDt
      s.y += s.vy * subDt

      const speed = Math.hypot(s.vx, s.vy)
      if (speed > 0) {
        const nextSpeed = Math.max(0, speed - FRICTION * subDt)
        if (nextSpeed <= STOP_SPEED) {
          s.vx = 0
          s.vy = 0
        } else {
          const scale = nextSpeed / speed
          s.vx *= scale
          s.vy *= scale
        }
      }

      // Out of rink bounds -> removed from play
      if (
        s.x - STONE_R < RINK_LEFT ||
        s.x + STONE_R > RINK_RIGHT ||
        s.y - STONE_R < RINK_TOP ||
        s.y + STONE_R > RINK_BOTTOM + 40
      ) {
        s.active = false
        s.vx = 0
        s.vy = 0
      }
    }
    if (resolveStoneCollisions(state.stones)) {
      state.lastEvent = 'hit'
    }
  }

  const anyMoving = state.stones.some(s => s.active && (s.vx !== 0 || s.vy !== 0))
  if (!anyMoving) {
    const doneEnd = state.thrown[0] >= STONES_PER_TEAM && state.thrown[1] >= STONES_PER_TEAM
    if (doneEnd) {
      const res = scoreEnd(state.stones)
      state.lastEndResult = res
      if (res.winner !== null) {
        state.scores[res.winner] += res.points
      }
      state.phase = state.end >= state.totalEnds ? 'over' : 'endSummary'
      state.lastEvent = 'endDone'
    } else {
      state.turn = state.turn === 0 ? 1 : 0
      state.phase = 'aim'
      state.lastEvent = 'stopped'
    }
  }
  return state
}

export function nextEnd(state) {
  if (state.phase !== 'endSummary') return state
  state.end += 1
  state.stones = []
  state.thrown = [0, 0]
  // Team that scored goes first (hammer to the other team), or alternate
  state.turn = state.lastEndResult?.winner !== null && state.lastEndResult?.winner !== undefined
    ? state.lastEndResult.winner
    : (state.end - 1) % 2
  state.lastEndResult = null
  state.phase = 'aim'
  state.lastEvent = null
  return state
}

export function chooseAiShot(state, rng = Math.random) {
  const aiTeam = 1
  const oppTeam = 0
  const hard = state.difficulty === 'hard'

  // Distance to stop at target: v = sqrt(2 * FRICTION * dist)
  let targetX = HOUSE_X
  let targetY = HOUSE_Y
  let takeout = false

  if (hard) {
    const oppInHouse = state.stones
      .filter(s => s.active && s.team === oppTeam)
      .map(s => ({ stone: s, dist: Math.hypot(s.x - HOUSE_X, s.y - HOUSE_Y) }))
      .filter(x => x.dist <= HOUSE_R + STONE_R)
      .sort((a, b) => a.dist - b.dist)

    if (oppInHouse.length > 0 && oppInHouse[0].dist < 62) {
      // Takeout opponent's closest stone
      targetX = oppInHouse[0].stone.x
      targetY = oppInHouse[0].stone.y
      takeout = true
    } else {
      // Slight offset to guard or draw near button
      targetX = HOUSE_X + (rng() - 0.5) * 26
      targetY = HOUSE_Y + (rng() - 0.5) * 26
    }
  } else {
    targetX = HOUSE_X + (rng() - 0.5) * 90
    targetY = HOUSE_Y + (rng() - 0.5) * 90
  }

  const dx = targetX - LAUNCH_X
  const dy = LAUNCH_Y - targetY
  const dist = Math.hypot(dx, dy)
  const baseAngle = Math.atan2(dx, dy)
  const basePower = takeout
    ? Math.min(MAX_POWER, Math.sqrt(2 * FRICTION * dist) + 150)
    : Math.sqrt(2 * FRICTION * dist)

  const angleJitter = hard ? (rng() - 0.5) * 0.035 : (rng() - 0.5) * 0.14
  const powerJitter = hard ? (rng() - 0.5) * 24 : (rng() - 0.5) * 95

  return {
    angle: Math.max(-0.55, Math.min(0.55, baseAngle + angleJitter)),
    power: Math.max(MIN_POWER, Math.min(MAX_POWER, basePower + powerJitter)),
    team: aiTeam,
  }
}
