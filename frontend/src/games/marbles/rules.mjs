// Luật và vật lý 2D tất định (deterministic) cho game Bắn bi.
// Dùng chung giữa trình duyệt (vẽ chuyển động) và máy chủ (kiểm tra nước đi online).

export const W = 800
export const H = 600
export const CX = 400
export const CY = 300
export const RING_R = 160
export const LAUNCH_R = 232
export const TARGET_R = 14
export const SHOOTER_R = 16
export const PAD = 24

const DT = 1 / 60
const MAX_STEPS = 420
const MAX_SPEED = 18.5
const MIN_POWER = 0.08
const FRICTION = 0.985
const SAND_FRICTION = 0.942
const STOP_SPEED = 0.14
const RESTITUTION = 0.92
const WALL_BOUNCE = 0.78

export const SKINS = [
  { id: 'jade', name: 'Bi Ve Xanh', base: '#19a974', core: '#9ff7d4', swirl: '#0b5d41', unlock: 0 },
  { id: 'cobalt', name: 'Bi Xanh Biển', base: '#2b7de9', core: '#a8d8ff', swirl: '#103b8c', unlock: 0 },
  { id: 'ruby', name: 'Bi Mắt Mèo Đỏ', base: '#e63e64', core: '#ffd1dc', swirl: '#8a1230', unlock: 0 },
  { id: 'amber', name: 'Bi Hổ Phách', base: '#f5a623', core: '#fff3b0', swirl: '#9c5700', unlock: 3 },
  { id: 'milk', name: 'Bi Sữa Ngọc', base: '#f3efe6', core: '#ffffff', swirl: '#7444eb', unlock: 6 },
  { id: 'violet', name: 'Bi Ngân Hà', base: '#7c4dff', core: '#e3c6ff', swirl: '#2e1065', unlock: 12 },
  { id: 'gold', name: 'Bi Rồng Vàng', base: '#ffcf33', core: '#fffbe6', swirl: '#b85d00', unlock: 20 }
]

const TARGET_PALETTES = ['emerald', 'cobalt', 'ruby', 'amber', 'amethyst', 'teal', 'coral']

export const round = (n, p = 1000) => Math.round(n * p) / p

export function clampLaunchPos(x, y) {
  const dx = x - CX
  const dy = y - CY
  const angle = Math.atan2(dy, dx)
  return {
    x: round(CX + Math.cos(angle) * LAUNCH_R, 10),
    y: round(CY + Math.sin(angle) * LAUNCH_R, 10)
  }
}

export function defaultLaunchPos(seat) {
  // Ghế 0 ở phía dưới, ghế 1 ở phía trên.
  const angle = seat === 0 ? Math.PI / 2 : -Math.PI / 2
  return {
    x: round(CX + Math.cos(angle) * LAUNCH_R, 10),
    y: round(CY + Math.sin(angle) * LAUNCH_R, 10)
  }
}

// Ringer quốc tế: 13 viên xếp hình chữ thập, cách đều nhau.
export const RINGER = 13
function makeCross() {
  const gap = TARGET_R * 2.7
  const spots = [[0, 0]]
  for (const n of [1, 2, 3]) spots.push([n, 0], [-n, 0], [0, n], [0, -n])
  return spots.map(([x, y], i) => ({ id: i + 1, x: round(CX + x * gap, 10), y: round(CY + y * gap, 10),
    r: TARGET_R, mass: 1, palette: TARGET_PALETTES[i % TARGET_PALETTES.length], out: false }))
}

function makeTargetCluster(count) {
  if (count === RINGER) return makeCross()
  const targets = []
  let id = 1
  // Viên trung tâm
  targets.push({ id: id++, x: CX, y: CY, r: TARGET_R, mass: 1, palette: TARGET_PALETTES[0], out: false })
  const inner = Math.min(count - 1, 6)
  const gap = TARGET_R * 2.55
  for (let i = 0; i < inner; i++) {
    const a = (i * Math.PI * 2) / inner - Math.PI / 2
    targets.push({
      id: id++,
      x: round(CX + Math.cos(a) * gap, 10),
      y: round(CY + Math.sin(a) * gap, 10),
      r: TARGET_R,
      mass: 1,
      palette: TARGET_PALETTES[id % TARGET_PALETTES.length],
      out: false
    })
  }
  const outer = count - 1 - inner
  const outerGap = TARGET_R * 5.0
  for (let i = 0; i < outer; i++) {
    const a = (i * Math.PI * 2) / outer - Math.PI / 2 + Math.PI / outer
    targets.push({
      id: id++,
      x: round(CX + Math.cos(a) * outerGap, 10),
      y: round(CY + Math.sin(a) * outerGap, 10),
      r: TARGET_R,
      mass: 1,
      palette: TARGET_PALETTES[id % TARGET_PALETTES.length],
      out: false
    })
  }
  return targets
}

const CLASSIC_OBSTACLES = [
  { x: 118, y: 120, w: 22, h: 96 },
  { x: 660, y: 384, w: 22, h: 96 }
]

export function newGame({
  first = 0,
  count = 9,
  ringFoul = true,
  obstacles = false,
  mode = 'versus',
  level = null
} = {}) {
  const safeCount = [11, RINGER].includes(count) ? count : 9
  const targets = level
    ? level.targets.map((t, i) => ({
        id: i + 1,
        x: round(t.x, 10),
        y: round(t.y, 10),
        r: TARGET_R,
        mass: 1,
        palette: t.palette || TARGET_PALETTES[i % TARGET_PALETTES.length],
        out: false
      }))
    : makeTargetCluster(safeCount)

  const obs = level
    ? (level.obstacles || []).map(o => ({ ...o }))
    : obstacles
      ? CLASSIC_OBSTACLES.map(o => ({ ...o }))
      : []

  const sands = level ? (level.sands || []).map(s => ({ ...s })) : []

  const shooters = mode === 'solo'
    ? [{ ...defaultLaunchPos(0), placed: false, r: SHOOTER_R, mass: 1.28 }]
    : [
        { ...defaultLaunchPos(0), placed: false, r: SHOOTER_R, mass: 1.28 },
        { ...defaultLaunchPos(1), placed: false, r: SHOOTER_R, mass: 1.28 }
      ]

  return {
    mode,
    turn: first ? 1 : 0,
    turns: 0,
    scores: [0, 0],
    bestCombo: [0, 0],
    streak: [0, 0],
    total: targets.length,
    goal: mode === 'solo' ? targets.length : Math.floor(targets.length / 2) + 1,
    maxShots: level ? level.maxShots : null,
    par: level ? level.par : null,
    // Ringer không phạt bi cái nằm trong vòng: ăn bi thì bắn tiếp tại chỗ, trượt thì nhặt lên.
    ringer: !level && safeCount === RINGER,
    ringFoul: Boolean(ringFoul) && (Boolean(level) || safeCount !== RINGER),
    targets,
    shooters,
    obstacles: obs,
    sands,
    done: false
  }
}

export function remainingCount(game) {
  return game.targets.filter(t => !t.out).length
}

export function winner(game) {
  if (!game.done) return null
  if (game.mode === 'solo') return remainingCount(game) === 0 ? 1 : -1
  if (game.scores[0] > game.scores[1]) return 1
  if (game.scores[1] > game.scores[0]) return -1
  return 0
}

export function soloStars(game) {
  if (game.mode !== 'solo' || !game.done || remainingCount(game) > 0) return 0
  if (game.turns <= game.par) return 3
  if (game.turns <= game.par + 2) return 2
  return 1
}

function insideRing(x, y, margin = 0) {
  const dx = x - CX
  const dy = y - CY
  return Math.hypot(dx, dy) < RING_R + margin
}

function inSand(x, y, sands) {
  for (const s of sands) {
    if (Math.hypot(x - s.x, y - s.y) < s.r) return true
  }
  return false
}

function resolveObstacle(body, obs) {
  const closestX = Math.max(obs.x, Math.min(body.x, obs.x + obs.w))
  const closestY = Math.max(obs.y, Math.min(body.y, obs.y + obs.h))
  const dx = body.x - closestX
  const dy = body.y - closestY
  const distSq = dx * dx + dy * dy
  if (distSq >= body.r * body.r) return 0

  let nx = 0, ny = 0, overlap = 0
  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq)
    nx = dx / dist
    ny = dy / dist
    overlap = body.r - dist
  } else {
    // Tâm nằm trong vật cản: đẩy ra cạnh gần nhất.
    const left = body.x - obs.x
    const right = obs.x + obs.w - body.x
    const top = body.y - obs.y
    const bottom = obs.y + obs.h - body.y
    const min = Math.min(left, right, top, bottom)
    if (min === left) { nx = -1; overlap = left + body.r }
    else if (min === right) { nx = 1; overlap = right + body.r }
    else if (min === top) { ny = -1; overlap = top + body.r }
    else { ny = 1; overlap = bottom + body.r }
  }

  body.x += nx * overlap
  body.y += ny * overlap
  const vn = body.vx * nx + body.vy * ny
  if (vn < 0) {
    body.vx -= (1 + WALL_BOUNCE) * vn * nx
    body.vy -= (1 + WALL_BOUNCE) * vn * ny
    return -vn
  }
  return 0
}

function resolvePair(a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const minDist = a.r + b.r
  const distSq = dx * dx + dy * dy
  if (distSq >= minDist * minDist || distSq < 1e-9) return 0

  const dist = Math.sqrt(distSq)
  const nx = dx / dist
  const ny = dy / dist
  const overlap = minDist - dist

  const invA = 1 / a.mass
  const invB = 1 / b.mass
  const totalInv = invA + invB

  a.x -= nx * overlap * (invA / totalInv)
  a.y -= ny * overlap * (invA / totalInv)
  b.x += nx * overlap * (invB / totalInv)
  b.y += ny * overlap * (invB / totalInv)

  const rvx = b.vx - a.vx
  const rvy = b.vy - a.vy
  const velAlongNormal = rvx * nx + rvy * ny
  if (velAlongNormal > 0) return 0

  const j = (-(1 + RESTITUTION) * velAlongNormal) / totalInv
  const impX = j * nx
  const impY = j * ny

  a.vx -= impX * invA
  a.vy -= impY * invA
  b.vx += impX * invB
  b.vy += impY * invB

  return -velAlongNormal
}

export function validShot(game, shot) {
  if (!shot || typeof shot !== 'object' || game.done) return null
  const angle = Number(shot.angle)
  const power = Number(shot.power)
  if (!Number.isFinite(angle) || !Number.isFinite(power)) return null
  if (power < MIN_POWER || power > 1.0001) return null

  const shooter = game.shooters[game.turn]
  if (!shooter) return null

  let sx = shooter.x
  let sy = shooter.y
  if (!shooter.placed && shot.x !== undefined && shot.y !== undefined) {
    const px = Number(shot.x)
    const py = Number(shot.y)
    if (!Number.isFinite(px) || !Number.isFinite(py)) return null
    const clamped = clampLaunchPos(px, py)
    sx = clamped.x
    sy = clamped.y
  }

  return {
    x: round(sx, 10),
    y: round(sy, 10),
    angle: round(angle, 10000),
    power: round(Math.min(1, Math.max(MIN_POWER, power)), 10000)
  }
}

// Mô phỏng trọn vẹn một cú bắn. Đặt `record: true` trên trình duyệt để lấy các khung hình diễn lại.
export function simulateShot(game, rawShot, { record = false } = {}) {
  const shot = validShot(game, rawShot)
  if (!shot) return null

  const turn = game.turn
  const bodies = []

  // Bi mục tiêu còn trong sân
  for (const t of game.targets) {
    if (!t.out) {
      bodies.push({
        kind: 'target',
        id: t.id,
        palette: t.palette,
        x: t.x,
        y: t.y,
        vx: 0,
        vy: 0,
        r: t.r,
        mass: t.mass,
        out: false
      })
    }
  }

  // Bi cái của hai bên (chỉ đưa bi đối thủ vào va chạm nếu bi đó đang nằm trên sân)
  const shooterBodies = game.shooters.map((s, idx) => {
    if (idx === turn) {
      const speed = shot.power * MAX_SPEED
      return {
        kind: 'shooter',
        seat: idx,
        x: shot.x,
        y: shot.y,
        vx: Math.cos(shot.angle) * speed,
        vy: Math.sin(shot.angle) * speed,
        r: s.r,
        mass: s.mass,
        active: true
      }
    }
    if (s.placed) {
      return {
        kind: 'shooter',
        seat: idx,
        x: s.x,
        y: s.y,
        vx: 0,
        vy: 0,
        r: s.r,
        mass: s.mass,
        active: true
      }
    }
    return { kind: 'shooter', seat: idx, x: s.x, y: s.y, vx: 0, vy: 0, r: s.r, mass: s.mass, active: false }
  })

  for (const sb of shooterBodies) {
    if (sb.active) bodies.push(sb)
  }

  const activeShooter = shooterBodies[turn]
  const frames = record ? [] : null
  const events = record ? [] : null
  const capturedIds = []

  const snapshot = () => ({
    targets: bodies.filter(b => b.kind === 'target').map(b => ({ id: b.id, x: b.x, y: b.y, out: b.out, palette: b.palette })),
    shooters: shooterBodies.map(s => ({ seat: s.seat, x: s.x, y: s.y, active: s.active }))
  })

  if (record) frames.push(snapshot())

  for (let step = 1; step <= MAX_STEPS; step++) {
    let moving = false

    // 1. Di chuyển & ma sát
    for (const b of bodies) {
      if (b.kind === 'target' && b.out) continue
      b.x += b.vx
      b.y += b.vy

      const drag = inSand(b.x, b.y, game.sands) ? SAND_FRICTION : FRICTION
      b.vx *= drag
      b.vy *= drag

      const speed = Math.hypot(b.vx, b.vy)
      if (speed < STOP_SPEED) {
        b.vx = 0
        b.vy = 0
      } else {
        moving = true
      }
    }

    // 2. Va chạm tường biên
    for (const b of bodies) {
      if (b.kind === 'target' && b.out) continue
      let hitWall = 0
      if (b.x - b.r < PAD) { b.x = PAD + b.r; hitWall = Math.max(hitWall, -b.vx); b.vx = Math.abs(b.vx) * WALL_BOUNCE }
      else if (b.x + b.r > W - PAD) { b.x = W - PAD - b.r; hitWall = Math.max(hitWall, b.vx); b.vx = -Math.abs(b.vx) * WALL_BOUNCE }
      if (b.y - b.r < PAD) { b.y = PAD + b.r; hitWall = Math.max(hitWall, -b.vy); b.vy = Math.abs(b.vy) * WALL_BOUNCE }
      else if (b.y + b.r > H - PAD) { b.y = H - PAD - b.r; hitWall = Math.max(hitWall, b.vy); b.vy = -Math.abs(b.vy) * WALL_BOUNCE }
      if (record && hitWall > 0.8) events.push({ step, type: 'wall', x: b.x, y: b.y, speed: hitWall })

      // Va chạm vật cản gạch
      for (const obs of game.obstacles) {
        const hitObs = resolveObstacle(b, obs)
        if (record && hitObs > 0.8) events.push({ step, type: 'wall', x: b.x, y: b.y, speed: hitObs })
      }
    }

    // 3. Va chạm bi – bi (2 vòng lặp để cụm bi sát nhau tách sạch)
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i]
        if (a.kind === 'target' && a.out) continue
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j]
          if (b.kind === 'target' && b.out) continue
          const impact = resolvePair(a, b)
          if (record && pass === 0 && impact > 0.45) {
            events.push({
              step,
              type: 'clack',
              x: (a.x + b.x) / 2,
              y: (a.y + b.y) / 2,
              speed: impact
            })
          }
        }
      }
    }

    // 4. Kiểm tra bi mục tiêu văng ra khỏi vòng
    for (const b of bodies) {
      if (b.kind === 'target' && !b.out) {
        if (!insideRing(b.x, b.y, b.r * 0.45)) {
          b.out = true
          capturedIds.push(b.id)
          if (record) {
            events.push({ step, type: 'capture', id: b.id, x: b.x, y: b.y, count: capturedIds.length })
          }
        }
      }
    }

    if (record && (step % 1 === 0)) frames.push(snapshot())
    if (!moving) break
  }

  // Cập nhật trạng thái sau cú bắn
  const eaten = capturedIds.length
  const shooterTrapped = game.ringFoul && insideRing(activeShooter.x, activeShooter.y, -activeShooter.r * 0.2)

  const nextTargets = game.targets.map(t => {
    if (t.out) return t
    const body = bodies.find(b => b.kind === 'target' && b.id === t.id)
    if (!body || body.out) return { ...t, out: true }
    return { ...t, x: round(body.x, 10), y: round(body.y, 10), out: false }
  })

  const nextShooters = game.shooters.map((s, idx) => {
    const sb = shooterBodies[idx]
    if (idx === turn) {
      if (shooterTrapped || (game.ringer && !eaten)) {
        return { ...s, ...defaultLaunchPos(idx), placed: false }
      }
      return { ...s, x: round(sb.x, 10), y: round(sb.y, 10), placed: true }
    }
    if (s.placed) {
      // Nếu bi đối thủ bị đẩy vào trong vòng thì lần sau họ cũng được đặt lại ngoài vòng
      if (game.ringFoul && insideRing(sb.x, sb.y, -sb.r * 0.2)) {
        return { ...s, ...defaultLaunchPos(idx), placed: false }
      }
      return { ...s, x: round(sb.x, 10), y: round(sb.y, 10), placed: true }
    }
    return { ...s }
  })

  const scores = [...game.scores]
  const bestCombo = [...game.bestCombo]
  const streak = [...game.streak]

  scores[turn] += eaten
  if (eaten > bestCombo[turn]) bestCombo[turn] = eaten
  if (eaten > 0 && !shooterTrapped) streak[turn] += eaten
  else streak[turn] = 0

  const turns = game.turns + 1
  const left = nextTargets.filter(t => !t.out).length

  let done = false
  if (game.mode === 'solo') {
    done = left === 0 || (game.maxShots !== null && turns >= game.maxShots)
  } else {
    done = left === 0 || scores[0] >= game.goal || scores[1] >= game.goal
  }

  let nextTurn = turn
  if (!done && game.mode !== 'solo') {
    // Ăn được bi và không bị chết vòng thì được bắn tiếp!
    if (eaten === 0 || shooterTrapped) nextTurn = 1 - turn
  }

  const next = {
    ...game,
    turn: nextTurn,
    turns,
    scores,
    bestCombo,
    streak,
    targets: nextTargets,
    shooters: nextShooters,
    done
  }

  return {
    shot,
    next,
    eaten,
    foul: shooterTrapped,
    keepTurn: !done && game.mode !== 'solo' && eaten > 0 && !shooterTrapped,
    capturedIds,
    frames,
    events
  }
}
