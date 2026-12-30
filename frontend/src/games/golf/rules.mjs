// Pure game logic and physics for Golf mini (no React / DOM dependencies).

export const COURSE_W = 800
export const COURSE_H = 480
export const BORDER = 24
export const BALL_R = 10
export const HOLE_R = 16
export const MAX_POWER = 15
export const MAX_STROKES = 10
export const MAX_CAPTURE_SPEED = 4.6
export const STOP_SPEED = 0.08

export const PLAYER_COLORS = ['#ffffff', '#ffda50', '#ff6b8b', '#5ce1e6']

const FRICTION_GRASS = 0.985
const FRICTION_SAND = 0.92
const FRICTION_ICE = 0.996

export const COURSES = [
  {
    id: 1,
    name: 'Khởi động',
    par: 2,
    tee: { x: 110, y: 240 },
    hole: { x: 690, y: 240 },
    walls: [
      { x: 380, y: 120, w: 30, h: 75 },
      { x: 380, y: 285, w: 30, h: 75 }
    ],
    segments: [],
    sand: [],
    water: [],
    ice: [],
    slopes: [],
    bumpers: [],
    movers: [],
    portals: [],
    waypoints: [{ x: 395, y: 240 }]
  },
  {
    id: 2,
    name: 'Khúc cua chữ L',
    par: 3,
    tee: { x: 110, y: 380 },
    hole: { x: 685, y: 110 },
    walls: [
      { x: 250, y: 190, w: 34, h: 266 },
      { x: 250, y: 190, w: 280, h: 34 }
    ],
    segments: [
      { x1: 24, y1: 110, x2: 110, y2: 24 }
    ],
    sand: [
      { x: 540, y: 260, w: 150, h: 110 }
    ],
    water: [],
    ice: [],
    slopes: [],
    bumpers: [],
    movers: [],
    portals: [],
    waypoints: [{ x: 135, y: 115 }, { x: 580, y: 115 }]
  },
  {
    id: 3,
    name: 'Đồi gió',
    par: 3,
    tee: { x: 100, y: 240 },
    hole: { x: 690, y: 130 },
    walls: [
      { x: 430, y: 24, w: 28, h: 210 }
    ],
    segments: [],
    sand: [
      { x: 520, y: 290, w: 130, h: 90 }
    ],
    water: [],
    ice: [],
    slopes: [
      { x: 200, y: 80, w: 190, h: 320, ax: 0.04, ay: 0.06 },
      { x: 460, y: 80, w: 120, h: 200, ax: 0.05, ay: -0.05 }
    ],
    bumpers: [],
    movers: [],
    portals: [],
    waypoints: [{ x: 445, y: 315 }, { x: 600, y: 180 }]
  },
  {
    id: 4,
    name: 'Hồ nước',
    par: 3,
    tee: { x: 100, y: 240 },
    hole: { x: 700, y: 240 },
    walls: [
      { x: 295, y: 165, w: 210, h: 18 },
      { x: 295, y: 297, w: 210, h: 18 }
    ],
    segments: [],
    sand: [],
    water: [
      { x: 300, y: 24, w: 200, h: 141 },
      { x: 300, y: 315, w: 200, h: 141 }
    ],
    ice: [],
    slopes: [],
    bumpers: [],
    movers: [],
    portals: [],
    waypoints: [{ x: 400, y: 240 }]
  },
  {
    id: 5,
    name: 'Cối xay gió',
    par: 3,
    tee: { x: 110, y: 240 },
    hole: { x: 690, y: 240 },
    walls: [
      { x: 388, y: 24, w: 24, h: 110 },
      { x: 388, y: 346, w: 24, h: 110 }
    ],
    segments: [],
    sand: [
      { x: 520, y: 90, w: 110, h: 80 },
      { x: 520, y: 310, w: 110, h: 80 }
    ],
    water: [],
    ice: [],
    slopes: [],
    bumpers: [],
    movers: [
      { x: 386, y: 185, w: 28, h: 110, dx: 0, dy: 85, speed: 1.8 }
    ],
    portals: [],
    waypoints: [{ x: 400, y: 240 }]
  },
  {
    id: 6,
    name: 'Đấu trường nảy',
    par: 4,
    tee: { x: 95, y: 240 },
    hole: { x: 705, y: 240 },
    walls: [],
    segments: [
      { x1: 24, y1: 120, x2: 120, y2: 24 },
      { x1: 24, y1: 360, x2: 120, y2: 456 },
      { x1: 680, y1: 24, x2: 776, y2: 120 },
      { x1: 680, y1: 456, x2: 776, y2: 360 }
    ],
    sand: [
      { x: 350, y: 195, w: 100, h: 90 }
    ],
    water: [],
    ice: [],
    slopes: [],
    bumpers: [
      { x: 265, y: 150, r: 24, bounce: 1.35 },
      { x: 265, y: 330, r: 24, bounce: 1.35 },
      { x: 525, y: 240, r: 28, bounce: 1.4 }
    ],
    movers: [],
    portals: [],
    waypoints: [{ x: 400, y: 110 }, { x: 600, y: 160 }]
  },
  {
    id: 7,
    name: 'Cổng dịch chuyển',
    par: 3,
    tee: { x: 110, y: 365 },
    hole: { x: 680, y: 115 },
    walls: [
      { x: 386, y: 24, w: 28, h: 432 }
    ],
    segments: [],
    sand: [
      { x: 540, y: 220, w: 130, h: 95 }
    ],
    water: [],
    ice: [],
    slopes: [],
    bumpers: [
      { x: 230, y: 210, r: 22, bounce: 1.2 }
    ],
    movers: [],
    portals: [
      { ax: 285, ay: 120, bx: 500, by: 365, r: 24 }
    ],
    waypoints: [{ x: 285, y: 120 }]
  },
  {
    id: 8,
    name: 'Sân băng',
    par: 4,
    tee: { x: 95, y: 110 },
    hole: { x: 695, y: 370 },
    walls: [
      { x: 280, y: 24, w: 26, h: 250 },
      { x: 494, y: 206, w: 26, h: 250 }
    ],
    segments: [],
    sand: [],
    water: [
      { x: 560, y: 60, w: 150, h: 120 }
    ],
    ice: [
      { x: 140, y: 180, w: 320, h: 210 }
    ],
    slopes: [
      { x: 320, y: 80, w: 160, h: 120, ax: 0.04, ay: 0.05 }
    ],
    bumpers: [],
    movers: [],
    portals: [],
    waypoints: [{ x: 210, y: 340 }, { x: 400, y: 340 }, { x: 400, y: 130 }, { x: 580, y: 280 }]
  },
  {
    id: 9,
    name: 'Chung kết',
    par: 4,
    tee: { x: 90, y: 240 },
    hole: { x: 710, y: 240 },
    walls: [
      { x: 250, y: 150, w: 24, h: 180 },
      { x: 525, y: 24, w: 24, h: 120 },
      { x: 525, y: 336, w: 24, h: 120 }
    ],
    segments: [],
    sand: [
      { x: 350, y: 60, w: 120, h: 80 },
      { x: 350, y: 340, w: 120, h: 80 }
    ],
    water: [],
    ice: [],
    slopes: [
      { x: 575, y: 155, w: 90, h: 170, ax: 0.03, ay: 0 }
    ],
    bumpers: [
      { x: 390, y: 240, r: 26, bounce: 1.35 }
    ],
    movers: [
      { x: 523, y: 190, w: 28, h: 100, dx: 0, dy: 70, speed: 2.1 }
    ],
    portals: [],
    waypoints: [{ x: 260, y: 95 }, { x: 460, y: 165 }]
  }
]

export function getCourse(index) {
  return COURSES[((index % COURSES.length) + COURSES.length) % COURSES.length]
}

export function getMoverRect(mover, time) {
  const s = Math.sin(time * mover.speed)
  return {
    x: mover.x + mover.dx * s,
    y: mover.y + mover.dy * s,
    w: mover.w,
    h: mover.h
  }
}

export function scoreLabel(strokes, par) {
  if (strokes === 1) return 'Hole-in-one!'
  const diff = strokes - par
  if (diff <= -3) return 'Albatross!'
  if (diff === -2) return 'Eagle!'
  if (diff === -1) return 'Birdie!'
  if (diff === 0) return 'Par'
  if (diff === 1) return 'Bogey'
  if (diff === 2) return 'Double Bogey'
  return `+${diff}`
}

export function formatRelativePar(diff) {
  if (diff === 0) return 'E'
  return diff > 0 ? `+${diff}` : `${diff}`
}

function makeBall(course, extra = {}) {
  return {
    x: course.tee.x,
    y: course.tee.y,
    vx: 0,
    vy: 0,
    lastX: course.tee.x,
    lastY: course.tee.y,
    strokes: 0,
    inHole: false,
    portalCooldown: 0,
    ...extra
  }
}

export function newMatch({
  mode = 'bot',
  level = 'medium',
  holesCount = 9,
  playerCount = 2,
  playerName = 'Bạn'
} = {}) {
  const players = []
  if (mode === 'solo') {
    players.push({ name: playerName || 'Bạn', isBot: false, color: PLAYER_COLORS[0], scores: [], total: 0 })
  } else if (mode === 'bot') {
    players.push({ name: playerName || 'Bạn', isBot: false, color: PLAYER_COLORS[0], scores: [], total: 0 })
    players.push({ name: 'Máy', isBot: true, color: PLAYER_COLORS[1], scores: [], total: 0 })
  } else {
    const count = Math.max(2, Math.min(4, playerCount))
    for (let i = 0; i < count; i++) {
      players.push({
        name: i === 0 ? (playerName || 'Người 1') : `Người ${i + 1}`,
        isBot: false,
        color: PLAYER_COLORS[i],
        scores: [],
        total: 0
      })
    }
  }

  const course = getCourse(0)
  return {
    mode,
    level,
    holesCount: holesCount === 3 ? 3 : 9,
    holeIndex: 0,
    turn: 0,
    players,
    balls: players.map(() => makeBall(course)),
    status: 'aiming', // 'aiming' | 'moving' | 'hole-done' | 'match-done'
    message: '',
    time: 0
  }
}

function inRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h
}

function collideRect(ball, r) {
  const closestX = Math.max(r.x, Math.min(ball.x, r.x + r.w))
  const closestY = Math.max(r.y, Math.min(ball.y, r.y + r.h))
  const dx = ball.x - closestX
  const dy = ball.y - closestY
  const distSq = dx * dx + dy * dy
  if (distSq >= BALL_R * BALL_R) return false

  if (distSq === 0) {
    // Ball center is inside the rect; push out along shallowest axis
    const left = ball.x - r.x
    const right = r.x + r.w - ball.x
    const top = ball.y - r.y
    const bottom = r.y + r.h - ball.y
    const m = Math.min(left, right, top, bottom)
    if (m === left) { ball.x = r.x - BALL_R; ball.vx = -Math.abs(ball.vx) * 0.8 }
    else if (m === right) { ball.x = r.x + r.w + BALL_R; ball.vx = Math.abs(ball.vx) * 0.8 }
    else if (m === top) { ball.y = r.y - BALL_R; ball.vy = -Math.abs(ball.vy) * 0.8 }
    else { ball.y = r.y + r.h + BALL_R; ball.vy = Math.abs(ball.vy) * 0.8 }
    return true
  }

  const dist = Math.sqrt(distSq)
  const nx = dx / dist
  const ny = dy / dist
  const overlap = BALL_R - dist
  ball.x += nx * overlap
  ball.y += ny * overlap
  const dot = ball.vx * nx + ball.vy * ny
  if (dot < 0) {
    ball.vx -= 1.8 * dot * nx
    ball.vy -= 1.8 * dot * ny
  }
  return true
}

function collideSegment(ball, seg) {
  const vx = seg.x2 - seg.x1
  const vy = seg.y2 - seg.y1
  const lenSq = vx * vx + vy * vy
  if (lenSq === 0) return false
  const t = Math.max(0, Math.min(1, ((ball.x - seg.x1) * vx + (ball.y - seg.y1) * vy) / lenSq))
  const cx = seg.x1 + t * vx
  const cy = seg.y1 + t * vy
  const dx = ball.x - cx
  const dy = ball.y - cy
  const distSq = dx * dx + dy * dy
  if (distSq >= BALL_R * BALL_R || distSq === 0) return false
  const dist = Math.sqrt(distSq)
  const nx = dx / dist
  const ny = dy / dist
  ball.x += nx * (BALL_R - dist)
  ball.y += ny * (BALL_R - dist)
  const dot = ball.vx * nx + ball.vy * ny
  if (dot < 0) {
    ball.vx -= 1.82 * dot * nx
    ball.vy -= 1.82 * dot * ny
  }
  return true
}

function collideBumper(ball, b) {
  const dx = ball.x - b.x
  const dy = ball.y - b.y
  const minDist = BALL_R + b.r
  const distSq = dx * dx + dy * dy
  if (distSq >= minDist * minDist || distSq === 0) return false
  const dist = Math.sqrt(distSq)
  const nx = dx / dist
  const ny = dy / dist
  ball.x = b.x + nx * minDist
  ball.y = b.y + ny * minDist
  const dot = ball.vx * nx + ball.vy * ny
  if (dot < 0) {
    ball.vx -= (1 + b.bounce) * dot * nx
    ball.vy -= (1 + b.bounce) * dot * ny
  } else {
    ball.vx += nx * 1.5
    ball.vy += ny * 1.5
  }
  const sp = Math.hypot(ball.vx, ball.vy)
  if (sp > MAX_POWER * 1.15) {
    const s = (MAX_POWER * 1.15) / sp
    ball.vx *= s
    ball.vy *= s
  }
  return true
}

export function stepPhysics(ball, course, time = 0, dt = 1) {
  const events = []
  if (ball.inHole) return { events }

  const steps = 4
  const h = dt / steps
  if (ball.portalCooldown > 0) ball.portalCooldown = Math.max(0, ball.portalCooldown - dt)

  for (let i = 0; i < steps; i++) {
    ball.x += ball.vx * h
    ball.y += ball.vy * h

    // Outer bounds
    let hitWall = false
    if (ball.x - BALL_R < BORDER) {
      ball.x = BORDER + BALL_R
      ball.vx = Math.abs(ball.vx) * 0.8
      hitWall = true
    } else if (ball.x + BALL_R > COURSE_W - BORDER) {
      ball.x = COURSE_W - BORDER - BALL_R
      ball.vx = -Math.abs(ball.vx) * 0.8
      hitWall = true
    }
    if (ball.y - BALL_R < BORDER) {
      ball.y = BORDER + BALL_R
      ball.vy = Math.abs(ball.vy) * 0.8
      hitWall = true
    } else if (ball.y + BALL_R > COURSE_H - BORDER) {
      ball.y = COURSE_H - BORDER - BALL_R
      ball.vy = -Math.abs(ball.vy) * 0.8
      hitWall = true
    }

    // Walls
    for (const w of course.walls) {
      if (collideRect(ball, w)) hitWall = true
    }

    // Moving obstacles
    for (const m of course.movers) {
      const rect = getMoverRect(m, time + h * i * 0.016)
      if (collideRect(ball, rect)) hitWall = true
    }

    // Angled segments
    for (const seg of course.segments) {
      if (collideSegment(ball, seg)) hitWall = true
    }

    if (hitWall && !events.includes('wall')) events.push('wall')

    // Bumpers
    for (const b of course.bumpers) {
      if (collideBumper(ball, b) && !events.includes('bumper')) events.push('bumper')
    }

    // Portals
    if (ball.portalCooldown <= 0) {
      for (const p of course.portals) {
        const da = Math.hypot(ball.x - p.ax, ball.y - p.ay)
        const db = Math.hypot(ball.x - p.bx, ball.y - p.by)
        if (da < p.r) {
          ball.x = p.bx
          ball.y = p.by
          ball.portalCooldown = 18
          if (!events.includes('portal')) events.push('portal')
          break
        } else if (db < p.r) {
          ball.x = p.ax
          ball.y = p.ay
          ball.portalCooldown = 18
          if (!events.includes('portal')) events.push('portal')
          break
        }
      }
    }

    // Water hazard
    for (const water of course.water) {
      if (inRect(ball.x, ball.y, water)) {
        ball.x = ball.lastX
        ball.y = ball.lastY
        ball.vx = 0
        ball.vy = 0
        ball.strokes += 1
        events.push('water')
        return { events }
      }
    }

    // Hole capture
    const dh = Math.hypot(ball.x - course.hole.x, ball.y - course.hole.y)
    const speed = Math.hypot(ball.vx, ball.vy)
    if (dh < HOLE_R && speed <= MAX_CAPTURE_SPEED) {
      ball.x = course.hole.x
      ball.y = course.hole.y
      ball.vx = 0
      ball.vy = 0
      ball.inHole = true
      events.push('hole')
      return { events }
    }
    // Slight lip pull when rolling very close to hole
    if (dh < HOLE_R * 1.45 && speed <= MAX_CAPTURE_SPEED * 1.25 && dh > 0.5) {
      ball.vx += ((course.hole.x - ball.x) / dh) * 0.14 * h
      ball.vy += ((course.hole.y - ball.y) / dh) * 0.14 * h
    }
  }

  // Slope acceleration
  for (const s of course.slopes) {
    if (inRect(ball.x, ball.y, s)) {
      ball.vx += s.ax * dt
      ball.vy += s.ay * dt
    }
  }

  // Surface friction
  let friction = FRICTION_GRASS
  if (course.sand.some(r => inRect(ball.x, ball.y, r))) friction = FRICTION_SAND
  else if (course.ice.some(r => inRect(ball.x, ball.y, r))) friction = FRICTION_ICE

  const f = Math.pow(friction, dt)
  ball.vx *= f
  ball.vy *= f

  if (Math.hypot(ball.vx, ball.vy) < STOP_SPEED) {
    ball.vx = 0
    ball.vy = 0
  }

  return { events }
}

export function isBallMoving(ball) {
  return Math.abs(ball.vx) > 0 || Math.abs(ball.vy) > 0
}

export function advanceTurn(state) {
  const n = state.players.length
  const nextBalls = state.balls.map(b => ({ ...b }))
  const nextPlayers = state.players.map(p => ({ ...p, scores: [...p.scores] }))

  // Check if all players finished this hole
  const allDone = nextBalls.every(b => b.inHole || b.strokes >= MAX_STROKES)
  if (allDone) {
    for (let i = 0; i < n; i++) {
      nextPlayers[i].scores[state.holeIndex] = nextBalls[i].strokes
      nextPlayers[i].total = nextPlayers[i].scores.reduce((a, b) => a + (b || 0), 0)
    }
    const isLast = state.holeIndex + 1 >= state.holesCount
    return {
      ...state,
      players: nextPlayers,
      balls: nextBalls,
      status: isLast ? 'match-done' : 'hole-done',
      message: isLast ? 'Hoàn thành vòng golf!' : `Xong hố ${state.holeIndex + 1}!`
    }
  }

  // Pick next player still playing this hole
  let nextTurn = state.turn
  for (let i = 1; i <= n; i++) {
    const idx = (state.turn + i) % n
    if (!nextBalls[idx].inHole && nextBalls[idx].strokes < MAX_STROKES) {
      nextTurn = idx
      break
    }
  }

  return {
    ...state,
    players: nextPlayers,
    balls: nextBalls,
    turn: nextTurn,
    status: 'aiming'
  }
}

export function nextHole(state) {
  const nextIndex = state.holeIndex + 1
  if (nextIndex >= state.holesCount) {
    return { ...state, status: 'match-done' }
  }
  const course = getCourse(nextIndex)
  return {
    ...state,
    holeIndex: nextIndex,
    turn: 0,
    balls: state.players.map(() => makeBall(course)),
    status: 'aiming',
    message: ''
  }
}

export function chooseBotShot(ball, course, level = 'medium') {
  // Choose target: closest waypoint not yet passed, else hole
  let target = course.hole
  if (course.waypoints && course.waypoints.length > 0) {
    for (const wp of course.waypoints) {
      const distBallToWp = Math.hypot(wp.x - ball.x, wp.y - ball.y)
      const distBallToHole = Math.hypot(course.hole.x - ball.x, course.hole.y - ball.y)
      const distWpToHole = Math.hypot(course.hole.x - wp.x, course.hole.y - wp.y)
      if (distBallToWp > 35 && distWpToHole < distBallToHole - 30) {
        target = wp
        break
      }
    }
  }

  const dx = target.x - ball.x
  const dy = target.y - ball.y
  const dist = Math.hypot(dx, dy)
  const baseAngle = Math.atan2(dy, dx)

  // Estimate initial speed to travel `dist` under grass friction (v * 0.985^t -> dist ≈ v / (1 - 0.985))
  const estimated = Math.max(2.6, Math.min(MAX_POWER, dist * 0.0175 + 1.2))
  const spread = level === 'easy' ? 0.22 : level === 'hard' ? 0.04 : 0.1
  const pSpread = level === 'easy' ? 2.2 : level === 'hard' ? 0.45 : 1.0

  const angle = baseAngle + (Math.random() * 2 - 1) * spread
  const power = Math.max(2.0, Math.min(MAX_POWER, estimated + (Math.random() * 2 - 1) * pSpread))
  return { angle, power }
}
