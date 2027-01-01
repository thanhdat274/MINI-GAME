// Pure game logic and physics for Golf mini (no React / DOM dependencies).

import { COURSES, MAPS } from './courses.mjs'

export { COURSES, MAPS }

export const COURSE_W = 800
export const COURSE_H = 480
export const BORDER = 24
export const BALL_R = 10
export const HOLE_R = 16
export const MAX_POWER = 15
export const MAX_STROKES = 10
export const MAX_CAPTURE_SPEED = 4.6
export const STOP_SPEED = 0.08
export const WELL_CORE = 16
export const SPINNER_HALF = 7
const MAX_SPEED = MAX_POWER * 1.15
const MAX_ROLL = 900 // khung hình, để bóng không lăn mãi

export const PLAYER_COLORS = ['#ffffff', '#ffda50', '#ff6b8b', '#5ce1e6']

const FRICTION_GRASS = 0.985
const FRICTION_SAND = 0.92
const FRICTION_ICE = 0.996

// Danh sách hố của một vòng. Sân 'mix' lấy ngẫu nhiên từ mọi sân.
export function pickHoles(map, count, random = Math.random) {
  const found = MAPS.find(m => m.id === map)
  if (found) return found.holes.slice(0, count)
  const pool = [...COURSES]
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (pool.length - i))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, count)
}

export function currentCourse(state) {
  return state.holes[state.holeIndex]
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
    roll: 0,
    rest: 0,
    ...extra
  }
}

export function newMatch({
  mode = 'bot',
  map = 'meadow',
  level = 'medium',
  holesCount = 9,
  playerCount = 2,
  playerName = 'Bạn',
  course: own = null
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

  const count = own ? 1 : holesCount === 3 ? 3 : 9
  const holes = own ? [own] : pickHoles(map, count)
  const course = holes[0]
  return {
    mode,
    map: own ? 'own' : map,
    holes,
    level,
    holesCount: count,
    holeIndex: 0,
    turn: 0,
    players,
    balls: players.map(() => makeBall(course)),
    status: 'aiming', // 'aiming' | 'moving' | 'hole-done' | 'match-done'
    message: '',
    time: 0
  }
}

export function inZone(px, py, r) {
  if (r.r) return Math.hypot(px - r.x, py - r.y) <= r.r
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

function outlineEdges(course) {
  if (!course.outline) return []
  return course.outline.map(([x1, y1], i) => {
    const [x2, y2] = course.outline[(i + 1) % course.outline.length]
    return { x1, y1, x2, y2 }
  })
}

const edgeCache = new WeakMap()
function edgesOf(course) {
  let edges = edgeCache.get(course)
  if (!edges) edgeCache.set(course, edges = outlineEdges(course))
  return edges
}

export function insideOutline(course, x, y) {
  if (!course.outline) return x > BORDER && x < COURSE_W - BORDER && y > BORDER && y < COURSE_H - BORDER
  let inside = false
  for (const e of edgesOf(course)) {
    if ((e.y1 > y) !== (e.y2 > y) && x < ((e.x2 - e.x1) * (y - e.y1)) / (e.y2 - e.y1) + e.x1) inside = !inside
  }
  return inside
}

export function spinnerArms(s, time) {
  return Array.from({ length: s.arms }, (_, i) => {
    const a = time * s.speed + (i * Math.PI * 2) / s.arms
    return { x: s.x + Math.cos(a) * s.len, y: s.y + Math.sin(a) * s.len }
  })
}

function limitSpeed(ball) {
  const speed = Math.hypot(ball.vx, ball.vy)
  if (speed <= MAX_SPEED) return
  ball.vx *= MAX_SPEED / speed
  ball.vy *= MAX_SPEED / speed
}

function collideSpinner(ball, s, time) {
  if (Math.hypot(ball.x - s.x, ball.y - s.y) > s.len + SPINNER_HALF + BALL_R) return false
  let hit = false
  for (const tip of spinnerArms(s, time)) {
    const ax = tip.x - s.x
    const ay = tip.y - s.y
    const t = Math.max(0, Math.min(1, ((ball.x - s.x) * ax + (ball.y - s.y) * ay) / (s.len * s.len)))
    const dx = ball.x - s.x - ax * t
    const dy = ball.y - s.y - ay * t
    const dist = Math.hypot(dx, dy)
    const reach = BALL_R + SPINNER_HALF
    if (dist >= reach || dist === 0) continue
    const nx = dx / dist
    const ny = dy / dist
    ball.x += nx * (reach - dist)
    ball.y += ny * (reach - dist)
    // Vận tốc của cánh tại điểm chạm, tính theo khung hình
    const wx = (-ay * t * s.speed) / 60
    const wy = (ax * t * s.speed) / 60
    const dot = (ball.vx - wx) * nx + (ball.vy - wy) * ny
    if (dot < 0) {
      ball.vx -= 1.75 * dot * nx
      ball.vy -= 1.75 * dot * ny
      limitSpeed(ball)
    }
    hit = true
  }
  return hit
}

function backToLast(ball, penalty) {
  ball.x = ball.lastX
  ball.y = ball.lastY
  ball.vx = 0
  ball.vy = 0
  ball.strokes += penalty
}

export function stepPhysics(ball, course, time = 0, dt = 1) {
  const events = []
  if (ball.inHole) return { events }

  const startX = ball.x
  const startY = ball.y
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

    for (const s of course.spinners) {
      if (collideSpinner(ball, s, time + h * i * 0.016)) hitWall = true
    }

    // Course outline
    for (const seg of edgesOf(course)) {
      if (collideSegment(ball, seg)) hitWall = true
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
      if (inZone(ball.x, ball.y, water)) {
        backToLast(ball, 1)
        events.push('water')
        return { events }
      }
    }

    // Hố đen nuốt bóng
    for (const w of course.wells) {
      if (w.pull > 0 && Math.hypot(ball.x - w.x, ball.y - w.y) < WELL_CORE) {
        backToLast(ball, 1)
        events.push('void')
        return { events }
      }
    }

    // Bị vật cản ép ra ngoài sân: đặt lại chỗ cũ, không phạt
    if (!insideOutline(course, ball.x, ball.y)) {
      backToLast(ball, 0)
      return { events }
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
    if (inZone(ball.x, ball.y, s)) {
      ball.vx += s.ax * dt
      ball.vy += s.ay * dt
    }
  }

  let onBoost = false
  for (const s of course.boosts) {
    if (inZone(ball.x, ball.y, s)) {
      ball.vx += s.ax * dt
      ball.vy += s.ay * dt
      onBoost = true
    }
  }
  if (onBoost && !ball.boosted) events.push('boost')
  ball.boosted = onBoost
  for (const w of course.wells) {
    const dx = w.x - ball.x
    const dy = w.y - ball.y
    const d = Math.hypot(dx, dy)
    if (d < w.r && d > 0) {
      const force = w.pull * (1 - d / w.r) * dt
      ball.vx += (dx / d) * force
      ball.vy += (dy / d) * force
    }
  }
  limitSpeed(ball)

  // Surface friction
  let friction = FRICTION_GRASS
  if (course.sand.some(r => inZone(ball.x, ball.y, r))) friction = FRICTION_SAND
  else if (course.ice.some(r => inZone(ball.x, ball.y, r))) friction = FRICTION_ICE

  const f = Math.pow(friction, dt)
  ball.vx *= f
  ball.vy *= f

  // Kẹt một chỗ (bị đẩy vào tường) hoặc lăn quá lâu thì dừng
  ball.roll = (ball.roll || 0) + dt
  ball.rest = Math.hypot(ball.x - startX, ball.y - startY) < 0.12 * dt ? (ball.rest || 0) + dt : 0

  if (Math.hypot(ball.vx, ball.vy) < STOP_SPEED || ball.rest > 30 || ball.roll > MAX_ROLL) {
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
  const course = state.holes[nextIndex]
  return {
    ...state,
    holeIndex: nextIndex,
    turn: 0,
    balls: state.players.map(() => makeBall(course)),
    status: 'aiming',
    message: ''
  }
}

// ---- Máy tìm đường ----
// Lưới khoảng cách tới lỗ, đi vòng qua tường và nước, có tính cổng dịch chuyển.
const CELL = 10
const COLS = COURSE_W / CELL
const ROWS = COURSE_H / CELL
const fieldCache = new WeakMap()

function blocked(course, x, y) {
  const gap = BALL_R + 1
  if (x < BORDER + gap || x > COURSE_W - BORDER - gap || y < BORDER + gap || y > COURSE_H - BORDER - gap) return true
  if (!insideOutline(course, x, y)) return true
  const nearLine = s => {
    const vx = s.x2 - s.x1
    const vy = s.y2 - s.y1
    const t = Math.max(0, Math.min(1, ((x - s.x1) * vx + (y - s.y1) * vy) / (vx * vx + vy * vy)))
    return Math.hypot(x - s.x1 - vx * t, y - s.y1 - vy * t) < gap
  }
  const nearZone = (r, d) => r.r
    ? Math.hypot(x - r.x, y - r.y) < r.r + d
    : Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.y - y, 0, y - r.y - r.h)) < d
  return edgesOf(course).some(nearLine) || course.segments.some(nearLine) ||
    course.walls.some(r => nearZone(r, gap)) || course.bumpers.some(b => nearZone(b, gap)) ||
    course.water.some(r => nearZone(r, 4)) ||
    course.wells.some(w => w.pull > 0 && Math.hypot(x - w.x, y - w.y) < WELL_CORE + 25)
}

function fieldOf(course) {
  const saved = fieldCache.get(course)
  if (saved) return saved
  const free = new Uint8Array(COLS * ROWS)
  const dist = new Float64Array(COLS * ROWS).fill(Infinity)
  for (let i = 0; i < free.length; i++) {
    free[i] = blocked(course, (i % COLS) * CELL + CELL / 2, Math.floor(i / COLS) * CELL + CELL / 2) ? 0 : 1
  }
  const near = (x, y, r) => [...free.keys()].filter(i =>
    free[i] && Math.hypot((i % COLS) * CELL + CELL / 2 - x, Math.floor(i / COLS) * CELL + CELL / 2 - y) < r)
  const links = new Map()
  for (const p of course.portals) {
    for (const [ex, ey, sx, sy] of [[p.bx, p.by, p.ax, p.ay], [p.ax, p.ay, p.bx, p.by]]) {
      const from = near(sx, sy, p.r)
      for (const exit of near(ex, ey, CELL)) links.set(exit, [...(links.get(exit) || []), ...from])
    }
  }
  let front = near(course.hole.x, course.hole.y, HOLE_R)
  for (const i of front) dist[i] = 0
  while (front.length) {
    const next = new Set()
    const relax = (i, d) => { if (free[i] && d < dist[i] - 1e-9) { dist[i] = d; next.add(i) } }
    for (const i of front) {
      const cx = i % COLS
      const cy = Math.floor(i / COLS)
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          if ((!ox && !oy) || cx + ox < 0 || cx + ox >= COLS || cy + oy < 0 || cy + oy >= ROWS) continue
          relax(i + oy * COLS + ox, dist[i] + CELL * (ox && oy ? Math.SQRT2 : 1))
        }
      }
      for (const from of links.get(i) || []) relax(from, dist[i] + CELL)
    }
    front = [...next]
  }
  const field = { free, dist }
  fieldCache.set(course, field)
  return field
}

// Quãng đường còn lại tới lỗ. Điểm sát tường lấy ô trống gần nhất.
export function distanceToHole(course, x, y) {
  const { dist } = fieldOf(course)
  const cx = Math.floor(x / CELL)
  const cy = Math.floor(y / CELL)
  let best = Infinity
  for (let oy = -2; oy <= 2; oy++) {
    for (let ox = -2; ox <= 2; ox++) {
      const px = cx + ox
      const py = cy + oy
      if (px < 0 || px >= COLS || py < 0 || py >= ROWS) continue
      const d = dist[py * COLS + px] + Math.hypot(px * CELL + CELL / 2 - x, py * CELL + CELL / 2 - y)
      if (d < best) best = d
    }
  }
  return best
}

// Điểm có lợi nhất nhìn thẳng tới được từ bóng.
function aimPoint(ball, course) {
  const { free, dist } = fieldOf(course)
  let best = course.hole
  let bestCost = Infinity
  for (let a = 0; a < 72; a++) {
    const cos = Math.cos((a * Math.PI) / 36)
    const sin = Math.sin((a * Math.PI) / 36)
    for (let d = 20; d < 800; d += CELL) {
      const x = ball.x + cos * d
      const y = ball.y + sin * d
      const i = Math.floor(y / CELL) * COLS + Math.floor(x / CELL)
      if (x < 0 || x >= COURSE_W || y < 0 || y >= COURSE_H || !free[i]) {
        if (d < 40) continue
        break
      }
      if (dist[i] < bestCost) { bestCost = dist[i]; best = { x, y } }
    }
  }
  return bestCost < HOLE_R ? course.hole : best
}

// Thử trước một cú đánh, trả về điểm số: càng thấp càng tốt.
function tryShot(ball, course, time, angle, power) {
  const b = {
    ...ball, lastX: ball.x, lastY: ball.y, strokes: 0, inHole: false, portalCooldown: 0, roll: 0, rest: 0,
    vx: Math.cos(angle) * power, vy: Math.sin(angle) * power
  }
  for (let f = 0; f < 700 && isBallMoving(b); f++) stepPhysics(b, course, time + f / 60, 1)
  if (b.inHole) return -500 + power
  return Math.min(5000, distanceToHole(course, b.x, b.y)) + b.strokes * 250
}

const BOT = {
  easy: { tries: 6, angle: 0.11, power: 1.3 },
  medium: { tries: 14, angle: 0.045, power: 0.5 },
  hard: { tries: 36, angle: 0.012, power: 0.15 }
}

export function chooseBotShot(ball, course, level = 'medium', time = 0, random = Math.random) {
  const skill = BOT[level] || BOT.medium
  const spread = () => random() * 2 - 1
  const target = aimPoint(ball, course)
  const base = Math.atan2(target.y - ball.y, target.x - ball.x)
  // Lăn được quãng d cần lực khoảng d * (1 - 0.985)
  const needed = Math.hypot(target.x - ball.x, target.y - ball.y) * 0.0155 + 0.9
  let best = null
  for (let i = 0; i < skill.tries; i++) {
    const wild = i > 3 && i % 3 === 0
    const angle = wild ? random() * Math.PI * 2 : base + (i ? spread() * 0.25 : 0)
    const power = wild ? 3 + random() * (MAX_POWER - 3) : needed * (i ? 0.8 + random() * 0.7 : 1)
    const shot = { angle, power: Math.max(1.2, Math.min(MAX_POWER, power)) }
    shot.cost = tryShot(ball, course, time, shot.angle, shot.power)
    if (!best || shot.cost < best.cost) best = shot
  }
  return {
    angle: best.angle + spread() * skill.angle,
    power: Math.max(1.2, Math.min(MAX_POWER, best.power + spread() * skill.power))
  }
}
