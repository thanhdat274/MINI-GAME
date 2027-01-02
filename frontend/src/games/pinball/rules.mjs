// Pure 2D pinball physics engine (no React/DOM).
// Logical table size: 360 x 580 units.

export const TABLE_W = 360
export const TABLE_H = 580
export const BALL_R = 9
export const SUBSTEPS = 4
export const MAX_SPEED = 1120

export const PLUNGER_WALL_X = 316
export const PLUNGER_X = 332
export const PLUNGER_REST_Y = 540
export const ARCH_CX = 180
export const ARCH_CY = 176
export const ARCH_R = 168
export const BALL_SAVER_DURATION = 5.0
export const INITIAL_BALLS = 3

export const THEMES = {
  neon: {
    id: 'neon',
    name: 'Thành phố Neon',
    note: 'Đèn neon rực rỡ · Trọng lực chuẩn',
    gravity: 640,
    bumpers: [
      { id: 'b0', x: 118, y: 206, r: 20, points: 100, color: '#ff2e97' },
      { id: 'b1', x: 210, y: 206, r: 20, points: 100, color: '#00f0ff' },
      { id: 'b2', x: 164, y: 274, r: 21, points: 100, color: '#ffe600' },
    ],
    targets: [
      { id: 't0', x1: 22, y1: 224, x2: 30, y2: 248 },
      { id: 't1', x1: 22, y1: 256, x2: 30, y2: 280 },
      { id: 't2', x1: 22, y1: 288, x2: 30, y2: 312 },
    ],
  },
  vu_tru: {
    id: 'vu_tru',
    name: 'Trạm Vũ Trụ',
    note: 'Trọng lực nhẹ · Bố cục tinh vân',
    gravity: 575,
    bumpers: [
      { id: 'b0', x: 164, y: 194, r: 21, points: 100, color: '#38f8b2' },
      { id: 'b1', x: 110, y: 260, r: 20, points: 100, color: '#a855f7' },
      { id: 'b2', x: 218, y: 260, r: 20, points: 100, color: '#ff9f1c' },
    ],
    targets: [
      { id: 't0', x1: 22, y1: 218, x2: 30, y2: 242 },
      { id: 't1', x1: 22, y1: 250, x2: 30, y2: 274 },
      { id: 't2', x1: 22, y1: 282, x2: 30, y2: 306 },
    ],
  },
}

// Static wall segments (capsule segments with small radius for smooth bounces)
export const STATIC_WALLS = [
  // Outer left wall (from arch base down to funnel)
  { x1: 12, y1: 176, x2: 12, y2: 456, r: 3 },
  // Left funnel rail leading onto left flipper pivot
  { x1: 12, y1: 456, x2: 96, y2: 512, r: 3 },
  // Right funnel rail leading onto right flipper pivot
  { x1: 316, y1: 456, x2: 232, y2: 512, r: 3 },
  // Plunger divider wall
  { x1: 316, y1: 148, x2: 316, y2: 564, r: 3 },
  // Outer right wall (plunger lane)
  { x1: 348, y1: 176, x2: 348, y2: 564, r: 3 },
  // Plunger lane floor
  { x1: 316, y1: 552, x2: 348, y2: 552, r: 3 },
  // Upper corner deflectors to keep play lively
  { x1: 12, y1: 178, x2: 34, y2: 206, r: 3 },
  { x1: 316, y1: 178, x2: 294, y2: 206, r: 3 },
  // Top V-U-I rollover lane dividers
  { x1: 104, y1: 86, x2: 104, y2: 132, r: 3 },
  { x1: 144, y1: 82, x2: 144, y2: 132, r: 3 },
  { x1: 184, y1: 82, x2: 184, y2: 132, r: 3 },
  { x1: 224, y1: 86, x2: 224, y2: 132, r: 3 },
]

// One-way gate at top of plunger lane (blocks balls already in playfield)
const ONE_WAY_GATE = { x1: 316, y1: 77, x2: 316, y2: 148, r: 3 }

// Đường dốc: bi lao lên đủ nhanh qua cửa bên phải thì chạy vòng trên cao, thả xuống gần cần trái.
export const RAMP = {
  x: 290,
  y: 330,
  halfW: 20,
  halfH: 12,
  minSpeed: 320,
  points: 300,
  comboTime: 9,
  path: [[290, 330], [296, 270], [294, 200], [276, 140], [232, 92], [170, 70], [108, 88], [68, 134], [56, 200], [54, 280], [46, 340], [30, 376]],
}

const RAMP_LENGTHS = RAMP.path.slice(1).map(([x, y], i) => Math.hypot(x - RAMP.path[i][0], y - RAMP.path[i][1]))
export const RAMP_LENGTH = RAMP_LENGTHS.reduce((a, b) => a + b, 0)

export function rampPoint(distance) {
  let left = Math.max(0, distance)
  for (let i = 0; i < RAMP_LENGTHS.length; i++) {
    const [x1, y1] = RAMP.path[i]
    const [x2, y2] = RAMP.path[i + 1]
    if (left <= RAMP_LENGTHS[i]) {
      const t = left / RAMP_LENGTHS[i]
      return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t }
    }
    left -= RAMP_LENGTHS[i]
  }
  const [x, y] = RAMP.path[RAMP.path.length - 1]
  return { x, y }
}

function makeSlingshots() {
  return [
    {
      id: 'left',
      a: { x: 46, y: 382 },
      b: { x: 46, y: 444 },
      c: { x: 92, y: 466 },
      flash: 0,
    },
    {
      id: 'right',
      a: { x: 282, y: 382 },
      b: { x: 282, y: 444 },
      c: { x: 236, y: 466 },
      flash: 0,
    },
  ]
}

function makeRollovers() {
  return [
    { id: 'V', x: 124, y: 108, halfW: 16, halfH: 18, lit: false, flash: 0, cooldown: 0 },
    { id: 'U', x: 164, y: 108, halfW: 16, halfH: 18, lit: false, flash: 0, cooldown: 0 },
    { id: 'I', x: 204, y: 108, halfW: 16, halfH: 18, lit: false, flash: 0, cooldown: 0 },
  ]
}

function makeFlippers() {
  return {
    left: {
      side: 'left',
      x: 96,
      y: 512,
      length: 56,
      radius: 6,
      restAngle: 0.48,
      activeAngle: -0.54,
      angle: 0.48,
      omega: 0,
    },
    right: {
      side: 'right',
      x: 232,
      y: 512,
      length: 56,
      radius: 6,
      restAngle: Math.PI - 0.48,
      activeAngle: Math.PI + 0.54,
      angle: Math.PI - 0.48,
      omega: 0,
    },
  }
}

function makeBall(id, x = PLUNGER_X, y = PLUNGER_REST_Y, vx = 0, vy = 0, inPlay = false) {
  return { id, x, y, vx, vy, r: BALL_R, inPlay }
}

export function freshTable(theme = 'neon') {
  const cfg = THEMES[theme] ? THEMES[theme] : THEMES.neon
  return {
    theme: cfg.id,
    width: TABLE_W,
    height: TABLE_H,
    gravity: cfg.gravity,
    score: 0,
    multiplier: 1,
    ballsLeft: INITIAL_BALLS,
    ballSaverTimer: 0,
    multiballBanner: 0,
    targetResetTimer: 0,
    rampCombo: 0,
    rampTimer: 0,
    rampFlash: 0,
    plungerCharge: 0,
    plungerHeld: false,
    nextBallId: 2,
    gameOver: false,
    time: 0,
    balls: [makeBall(1)],
    flippers: makeFlippers(),
    bumpers: cfg.bumpers.map(b => ({ ...b, flash: 0, hitCount: 0 })),
    slingshots: makeSlingshots(),
    targets: cfg.targets.map(t => ({ ...t, down: false, flash: 0 })),
    rollovers: makeRollovers(),
    events: [],
    popups: [],
  }
}

function cloneState(state) {
  return {
    ...state,
    balls: state.balls.map(b => ({ ...b })),
    flippers: {
      left: { ...state.flippers.left },
      right: { ...state.flippers.right },
    },
    bumpers: state.bumpers.map(b => ({ ...b })),
    slingshots: state.slingshots.map(s => ({ ...s })),
    targets: state.targets.map(t => ({ ...t })),
    rollovers: state.rollovers.map(r => ({ ...r })),
    events: [],
    popups: state.popups.map(p => ({ ...p })),
  }
}

export function isBallWaitingInPlunger(state) {
  return state.balls.some(
    b => !b.inPlay && b.x >= PLUNGER_WALL_X && b.y >= 505 && Math.abs(b.vy) < 45
  )
}

export function launchPlunger(state, power = 0.85) {
  const next = cloneState(state)
  if (next.gameOver) return next
  const clamped = Math.max(0.15, Math.min(1, Number(power) || 0.5))
  let launched = false
  for (const ball of next.balls) {
    if (!ball.inPlay && ball.x >= PLUNGER_WALL_X - 2) {
      ball.vx = 0
      ball.vy = -(560 + clamped * 520)
      launched = true
    }
  }
  next.plungerCharge = 0
  next.plungerHeld = false
  if (launched) {
    next.ballSaverTimer = BALL_SAVER_DURATION
    next.events.push({ type: 'launch', power: clamped })
  }
  return next
}

function closestPointOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1
  const dy = y2 - y1
  const lenSq = dx * dx + dy * dy
  if (lenSq < 1e-8) return { x: x1, y: y1, t: 0 }
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq))
  return { x: x1 + t * dx, y: y1 + t * dy, t }
}

function collideBallSegment(ball, x1, y1, x2, y2, segR = 3, restitution = 0.65, minBounce = 0) {
  const cp = closestPointOnSegment(ball.x, ball.y, x1, y1, x2, y2)
  const dx = ball.x - cp.x
  const dy = ball.y - cp.y
  const distSq = dx * dx + dy * dy
  const minDist = ball.r + segR
  if (distSq >= minDist * minDist) return false

  let dist = Math.sqrt(distSq)
  let nx, ny
  if (dist < 1e-5) {
    // Fallback perpendicular normal
    const sdx = x2 - x1
    const sdy = y2 - y1
    const slen = Math.hypot(sdx, sdy) || 1
    nx = -sdy / slen
    ny = sdx / slen
    dist = 0
  } else {
    nx = dx / dist
    ny = dy / dist
  }

  // Push out of overlap
  const overlap = minDist - dist
  ball.x += nx * (overlap + 0.05)
  ball.y += ny * (overlap + 0.05)

  const vn = ball.vx * nx + ball.vy * ny
  if (vn < 0) {
    const bounce = Math.max(-(1 + restitution) * vn, minBounce - vn)
    ball.vx += bounce * nx
    ball.vy += bounce * ny
    return true
  }
  return false
}

function collideBallArch(ball) {
  if (ball.y > ARCH_CY) return false
  const dx = ball.x - ARCH_CX
  const dy = ball.y - ARCH_CY
  const dist = Math.hypot(dx, dy)
  const maxDist = ARCH_R - ball.r
  if (dist <= maxDist || dist < 1e-5) return false

  // Inward normal points toward arch center
  const nx = -dx / dist
  const ny = -dy / dist
  ball.x = ARCH_CX - nx * maxDist
  ball.y = ARCH_CY - ny * maxDist

  const vn = ball.vx * nx + ball.vy * ny
  if (vn < 0) {
    // Low restitution along arch so launched ball glides smoothly along curve
    const e = 0.2
    ball.vx -= (1 + e) * vn * nx
    ball.vy -= (1 + e) * vn * ny
    return true
  }
  return false
}

function collideBallFlipper(ball, flipper) {
  const tipX = flipper.x + Math.cos(flipper.angle) * flipper.length
  const tipY = flipper.y + Math.sin(flipper.angle) * flipper.length
  const cp = closestPointOnSegment(ball.x, ball.y, flipper.x, flipper.y, tipX, tipY)
  const dx = ball.x - cp.x
  const dy = ball.y - cp.y
  const distSq = dx * dx + dy * dy
  const minDist = ball.r + flipper.radius
  if (distSq >= minDist * minDist) return false

  let dist = Math.sqrt(distSq)
  let nx, ny
  if (dist < 1e-5) {
    nx = 0
    ny = -1
    dist = 0
  } else {
    nx = dx / dist
    ny = dy / dist
  }

  // Push ball completely outside flipper capsule
  const overlap = minDist - dist
  ball.x += nx * (overlap + 0.15)
  ball.y += ny * (overlap + 0.15)

  // Surface velocity at contact point from angular velocity
  const rx = cp.x - flipper.x
  const ry = cp.y - flipper.y
  const surfVx = -flipper.omega * ry
  const surfVy = flipper.omega * rx

  const relVx = ball.vx - surfVx
  const relVy = ball.vy - surfVy
  const relVn = relVx * nx + relVy * ny

  const rising =
    (flipper.side === 'left' && flipper.omega < -0.5) ||
    (flipper.side === 'right' && flipper.omega > 0.5)

  if (relVn < 0) {
    const e = rising ? 0.62 : 0.38
    const j = -(1 + e) * relVn
    ball.vx += j * nx
    ball.vy += j * ny

    if (rising && ny < -0.1) {
      // Lever-scaled upward kick so hitting a ball with a rising flipper feels powerful and aimable
      const lever = 0.35 + 0.65 * cp.t
      const kick = 220 * lever
      ball.vx += nx * kick
      ball.vy += ny * kick
      // Guarantee solid upward launch speed on clean rising hits
      if (ball.vy > -380) ball.vy = -380 - 260 * cp.t
    }
    return rising ? 'kick' : 'touch'
  }
  return false
}

function collideBallPair(a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const minDist = a.r + b.r
  const distSq = dx * dx + dy * dy
  if (distSq >= minDist * minDist || distSq < 1e-6) return
  const dist = Math.sqrt(distSq)
  const nx = dx / dist
  const ny = dy / dist
  const overlap = (minDist - dist) * 0.5
  a.x -= nx * overlap
  a.y -= ny * overlap
  b.x += nx * overlap
  b.y += ny * overlap

  const rvx = b.vx - a.vx
  const rvy = b.vy - a.vy
  const vn = rvx * nx + rvy * ny
  if (vn < 0) {
    const j = -0.9 * vn
    a.vx -= j * nx
    a.vy -= j * ny
    b.vx += j * nx
    b.vy += j * ny
  }
}

function addPopup(state, x, y, text, color = '#ffe600') {
  state.popups.push({ x, y, text, color, life: 0.9, maxLife: 0.9 })
  if (state.popups.length > 14) state.popups.shift()
}

export function stepTable(state, dt = 1 / 60, controls = {}) {
  const next = cloneState(state)
  if (next.gameOver) return next

  const clampedDt = Math.max(0, Math.min(0.05, dt))
  if (clampedDt <= 0) return next
  next.time += clampedDt

  // Decay visual timers
  if (next.ballSaverTimer > 0) next.ballSaverTimer = Math.max(0, next.ballSaverTimer - clampedDt)
  if (next.multiballBanner > 0) next.multiballBanner = Math.max(0, next.multiballBanner - clampedDt)
  if (next.targetResetTimer > 0) {
    next.targetResetTimer = Math.max(0, next.targetResetTimer - clampedDt)
    if (next.targetResetTimer === 0) {
      for (const t of next.targets) t.down = false
    }
  }
  if (next.rampFlash > 0) next.rampFlash = Math.max(0, next.rampFlash - clampedDt)
  if (next.rampTimer > 0) {
    next.rampTimer = Math.max(0, next.rampTimer - clampedDt)
    if (next.rampTimer === 0) next.rampCombo = 0
  }
  for (const b of next.bumpers) if (b.flash > 0) b.flash = Math.max(0, b.flash - clampedDt)
  for (const s of next.slingshots) if (s.flash > 0) s.flash = Math.max(0, s.flash - clampedDt)
  for (const t of next.targets) if (t.flash > 0) t.flash = Math.max(0, t.flash - clampedDt)
  for (const r of next.rollovers) {
    if (r.flash > 0) r.flash = Math.max(0, r.flash - clampedDt)
    if (r.cooldown > 0) r.cooldown = Math.max(0, r.cooldown - clampedDt)
  }
  next.popups = next.popups
    .map(p => ({ ...p, y: p.y - 26 * clampedDt, life: p.life - clampedDt }))
    .filter(p => p.life > 0)

  // Handle plunger charge / release via controls
  const waiting = isBallWaitingInPlunger(next)
  const plungerDown = Boolean(controls.plunger)
  if (plungerDown && waiting) {
    next.plungerCharge = Math.min(1, next.plungerCharge + clampedDt * 1.05)
    next.plungerHeld = true
  } else if (!plungerDown && next.plungerHeld && next.plungerCharge > 0.04 && waiting) {
    const launched = launchPlunger(next, next.plungerCharge)
    next.balls = launched.balls
    next.plungerCharge = 0
    next.plungerHeld = false
    next.ballSaverTimer = launched.ballSaverTimer
    next.events.push(...launched.events)
  } else if (!plungerDown) {
    next.plungerHeld = false
    next.plungerCharge = Math.max(0, next.plungerCharge - clampedDt * 3)
  }

  // Flipper target angles
  const leftActive = Boolean(controls.left)
  const rightActive = Boolean(controls.right)
  const subDt = clampedDt / SUBSTEPS
  const UP_SPEED = 22
  const DOWN_SPEED = 13

  let flipperFiredLeft = false
  let flipperFiredRight = false
  if (leftActive && Math.abs(next.flippers.left.angle - next.flippers.left.restAngle) < 0.05) {
    flipperFiredLeft = true
  }
  if (rightActive && Math.abs(next.flippers.right.angle - next.flippers.right.restAngle) < 0.05) {
    flipperFiredRight = true
  }
  if (flipperFiredLeft || flipperFiredRight) {
    next.events.push({ type: 'flipper' })
  }

  for (let step = 0; step < SUBSTEPS; step++) {
    // Update flippers
    for (const [side, active] of [['left', leftActive], ['right', rightActive]]) {
      const f = next.flippers[side]
      const target = active ? f.activeAngle : f.restAngle
      const speed = active ? UP_SPEED : DOWN_SPEED
      const diff = target - f.angle
      const maxStep = speed * subDt
      const oldAngle = f.angle
      if (Math.abs(diff) <= maxStep) {
        f.angle = target
      } else {
        f.angle += Math.sign(diff) * maxStep
      }
      f.omega = (f.angle - oldAngle) / subDt
    }

    // Integrate balls & solve collisions
    for (const ball of next.balls) {
      // Bi đang trên dốc chỉ chạy theo đường ray, không va gì ở dưới.
      if (ball.ramp != null) {
        ball.ramp += ball.rampSpeed * subDt
        const at = rampPoint(ball.ramp)
        ball.x = at.x
        ball.y = at.y
        if (ball.ramp >= RAMP_LENGTH) {
          ball.ramp = null
          ball.vx = 20
          ball.vy = 150
        }
        continue
      }

      ball.vy += next.gravity * subDt
      // Subtle air drag for stability
      const drag = Math.pow(0.998, subDt * 60)
      ball.vx *= drag
      ball.vy *= drag

      // Clamp max speed
      const spd = Math.hypot(ball.vx, ball.vy)
      if (spd > MAX_SPEED) {
        const s = MAX_SPEED / spd
        ball.vx *= s
        ball.vy *= s
      }

      ball.x += ball.vx * subDt
      ball.y += ball.vy * subDt

      // Mark ball in play once it exits plunger lane into main playfield
      if (!ball.inPlay && ball.x < PLUNGER_WALL_X - 12) {
        ball.inPlay = true
      }

      // Cửa dốc
      if (
        ball.inPlay &&
        ball.vy < -RAMP.minSpeed &&
        Math.abs(ball.x - RAMP.x) <= RAMP.halfW &&
        Math.abs(ball.y - RAMP.y) <= RAMP.halfH
      ) {
        ball.ramp = 0
        ball.rampSpeed = Math.max(460, Math.min(760, Math.hypot(ball.vx, ball.vy)))
        ball.vx = 0
        ball.vy = 0
        next.rampCombo = Math.min(5, next.rampCombo + 1)
        next.rampTimer = RAMP.comboTime
        next.rampFlash = 0.6
        const pts = RAMP.points * next.rampCombo * next.multiplier
        next.score += pts
        next.events.push({ type: 'ramp', combo: next.rampCombo, points: pts })
        addPopup(next, 250, 300, next.rampCombo > 1 ? `DỐC ×${next.rampCombo} +${pts}` : `DỐC +${pts}`, '#38f8b2')
        continue
      }

      // 1. Top arch containment
      collideBallArch(ball)

      // 2. Static walls
      for (const w of STATIC_WALLS) {
        collideBallSegment(ball, w.x1, w.y1, w.x2, w.y2, w.r, 0.58)
      }

      // 3. One-way plunger gate (only blocks balls already in playfield)
      if (ball.inPlay) {
        collideBallSegment(
          ball,
          ONE_WAY_GATE.x1,
          ONE_WAY_GATE.y1,
          ONE_WAY_GATE.x2,
          ONE_WAY_GATE.y2,
          ONE_WAY_GATE.r,
          0.6
        )
      }

      // Hard outer safety clamp so ball can never escape table sides or top
      if (ball.x < 12 + ball.r) {
        ball.x = 12 + ball.r
        if (ball.vx < 0) ball.vx = -ball.vx * 0.6
      }
      if (ball.x > 348 - ball.r) {
        ball.x = 348 - ball.r
        if (ball.vx > 0) ball.vx = -ball.vx * 0.6
      }
      if (ball.y < 8 + ball.r) {
        ball.y = 8 + ball.r
        if (ball.vy < 0) ball.vy = -ball.vy * 0.4
      }

      // 4. Bumpers
      for (const bumper of next.bumpers) {
        const dx = ball.x - bumper.x
        const dy = ball.y - bumper.y
        const distSq = dx * dx + dy * dy
        const minDist = ball.r + bumper.r
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001
          const nx = dx / dist
          const ny = dy / dist
          ball.x = bumper.x + nx * (minDist + 0.5)
          ball.y = bumper.y + ny * (minDist + 0.5)

          const inSpeed = Math.hypot(ball.vx, ball.vy)
          const outSpeed = Math.max(490, Math.min(720, inSpeed * 1.15))
          ball.vx = nx * outSpeed
          ball.vy = ny * outSpeed

          const pts = bumper.points * next.multiplier
          next.score += pts
          bumper.flash = 0.28
          bumper.hitCount += 1
          next.events.push({ type: 'bumper', id: bumper.id, points: pts })
          addPopup(next, bumper.x, bumper.y - bumper.r, `+${pts}`, bumper.color)
        }
      }

      // 5. Slingshots (active diagonal edge A->C, passive A->B and B->C)
      for (const sling of next.slingshots) {
        const hitActive = collideBallSegment(
          ball,
          sling.a.x,
          sling.a.y,
          sling.c.x,
          sling.c.y,
          3.5,
          0.95,
          470
        )
        if (hitActive) {
          const pts = 50 * next.multiplier
          next.score += pts
          sling.flash = 0.24
          next.events.push({ type: 'slingshot', id: sling.id, points: pts })
          addPopup(
            next,
            (sling.a.x + sling.c.x) * 0.5,
            (sling.a.y + sling.c.y) * 0.5,
            `+${pts}`,
            '#00f0ff'
          )
        }
        collideBallSegment(ball, sling.a.x, sling.a.y, sling.b.x, sling.b.y, 3, 0.55)
        collideBallSegment(ball, sling.b.x, sling.b.y, sling.c.x, sling.c.y, 3, 0.55)
      }

      // 6. Drop targets (side bank -> knocking all 3 triggers MULTIBALL & x2 multiplier!)
      for (const target of next.targets) {
        if (target.down) continue
        const hit = collideBallSegment(
          ball,
          target.x1,
          target.y1,
          target.x2,
          target.y2,
          4,
          0.85,
          300
        )
        if (hit) {
          target.down = true
          target.flash = 0.4
          const pts = 150 * next.multiplier
          next.score += pts
          next.events.push({ type: 'target', id: target.id, points: pts })
          addPopup(next, target.x2 + 16, (target.y1 + target.y2) * 0.5, `+${pts}`, '#ff7b00')

          if (next.targets.every(t => t.down)) {
            next.multiplier = Math.min(8, Math.max(2, next.multiplier * 2))
            const bonus = 500 * next.multiplier
            next.score += bonus
            next.multiballBanner = 2.8
            next.targetResetTimer = 2.2
            next.ballSaverTimer = Math.max(next.ballSaverTimer, BALL_SAVER_DURATION)

            // Spawn a 2nd shiny steel ball into playfield (cap at 3 simultaneous balls)
            if (next.balls.length < 3) {
              const dir = next.nextBallId % 2 === 0 ? 1 : -1
              next.balls.push(
                makeBall(next.nextBallId++, 164, 152, dir * 135, -180, true)
              )
            }
            next.events.push({
              type: 'multiball',
              multiplier: next.multiplier,
              points: bonus,
            })
            addPopup(next, 164, 175, `MULTIBALL! ×${next.multiplier}`, '#ffe600')
          }
        }
      }

      // 7. Top rollover lanes (V, U, I)
      for (const lane of next.rollovers) {
        if (lane.cooldown > 0) continue
        if (
          Math.abs(ball.x - lane.x) <= lane.halfW &&
          Math.abs(ball.y - lane.y) <= lane.halfH
        ) {
          lane.lit = true
          lane.flash = 0.45
          lane.cooldown = 0.45
          const pts = 50 * next.multiplier
          next.score += pts
          next.events.push({ type: 'rollover', id: lane.id, points: pts })
          addPopup(next, lane.x, lane.y - 16, `${lane.id} +${pts}`, '#38f8b2')

          if (next.rollovers.every(r => r.lit)) {
            next.multiplier = Math.min(8, next.multiplier + 1)
            const bonus = 500 * next.multiplier
            next.score += bonus
            for (const r of next.rollovers) {
              r.lit = false
              r.flash = 0.75
            }
            next.events.push({
              type: 'rollover_complete',
              multiplier: next.multiplier,
              points: bonus,
            })
            addPopup(next, 164, 86, `V-U-I ×${next.multiplier}!`, '#ffe600')
          }
        }
      }

      // 8. Flippers
      const hitL = collideBallFlipper(ball, next.flippers.left)
      const hitR = collideBallFlipper(ball, next.flippers.right)
      if (hitL === 'kick' || hitR === 'kick') {
        next.events.push({ type: 'flipper_hit' })
      }
    }

    // Ball-to-ball collisions during multiball
    for (let i = 0; i < next.balls.length; i++) {
      for (let j = i + 1; j < next.balls.length; j++) {
        if (next.balls[i].ramp == null && next.balls[j].ramp == null) collideBallPair(next.balls[i], next.balls[j])
      }
    }
  }

  // Check for drained balls
  const surviving = []
  let drainedCount = 0
  for (const ball of next.balls) {
    if (ball.y > TABLE_H + BALL_R * 2) {
      drainedCount++
    } else {
      surviving.push(ball)
    }
  }

  if (drainedCount > 0) {
    next.balls = surviving
    if (next.balls.length === 0) {
      if (next.ballSaverTimer > 0) {
        // Ball Saver rescues the ball and auto-launches it back into play!
        next.ballSaverTimer = 0
        const savedBall = makeBall(next.nextBallId++, PLUNGER_X, PLUNGER_REST_Y, 0, -960, false)
        next.balls.push(savedBall)
        next.events.push({ type: 'ball_saved' })
        addPopup(next, 164, 420, 'CỨU BI!', '#38f8b2')
      } else {
        next.ballsLeft -= 1
        next.multiplier = 1
        for (const r of next.rollovers) r.lit = false
        for (const t of next.targets) t.down = false
        next.targetResetTimer = 0
        next.rampCombo = 0
        next.rampTimer = 0

        if (next.ballsLeft <= 0) {
          next.gameOver = true
          next.events.push({ type: 'game_over' })
        } else {
          next.balls.push(makeBall(next.nextBallId++))
          next.events.push({ type: 'drain', ballsLeft: next.ballsLeft })
        }
      }
    } else {
      // Lost one ball during multiball, still have active ball(s)
      next.events.push({ type: 'multiball_drain', remaining: next.balls.length })
    }
  }

  return next
}
