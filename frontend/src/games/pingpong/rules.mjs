// Pure game logic for "Bóng bàn" (Ping Pong & Air Hockey Arcade Sports).
// No React or DOM dependencies.

export const TABLE_W = 400
export const TABLE_H = 620
export const HALF_H = TABLE_H / 2

export const STYLES = {
  pingpong: {
    id: 'pingpong',
    name: 'Bóng bàn',
    note: 'Xoáy bóng & đập smash',
    ballRadius: 9,
    paddleW: 88,
    paddleH: 14,
    paddleMargin: 36,
    baseSpeed: 360,
    maxSpeed: 860,
    speedRamp: 1.045,
    paddleSpeed: 490,
  },
  airhockey: {
    id: 'airhockey',
    name: 'Air Hockey',
    note: 'Khung thành & đĩa trượt',
    ballRadius: 15,
    strikerRadius: 26,
    goalWidth: 156,
    baseSpeed: 400,
    maxSpeed: 940,
    speedRamp: 1.03,
    strikerSpeed: 540,
    friction: 0.996,
  },
}

export const DIFFICULTIES = {
  de: {
    id: 'de',
    name: 'Dễ',
    note: 'Máy phản xạ chậm',
    speedFactor: 0.56,
    reaction: 0.24,
    error: 42,
    corner: 0.1,
    predictBounce: false,
    smashChance: 0.06,
  },
  vua: {
    id: 'vua',
    name: 'Vừa',
    note: 'Cân bằng, dễ cuốn',
    speedFactor: 0.78,
    reaction: 0.13,
    error: 22,
    corner: 0.4,
    predictBounce: true,
    smashChance: 0.2,
  },
  master: {id:'master',name:'Cao thủ',note:'Ép góc và đập bóng',speedFactor:1.035,reaction:0.035,error:5,corner:0.72,predictBounce:true,smashChance:0.5},
  kho: {
    id: 'kho',
    name: 'Khó',
    note: 'Đọc xoáy & phản công',
    speedFactor: 0.98,
    reaction: 0.05,
    error: 7,
    corner: 0.62,
    predictBounce: true,
    smashChance: 0.42,
  },
}

export const TARGET_SCORES = [7, 11]

// Bàn chuẩn: bóng phải nảy trong bàn đối phương, ra ngoài là mất điểm. Bàn có thành: bóng bật vào thành bên.
export const TABLES = {
  chuan: { id: 'chuan', name: 'Bàn chuẩn', note: 'Đánh ra ngoài là mất điểm' },
  thanh: { id: 'thanh', name: 'Bàn có thành', note: 'Bóng bật vào thành bên' },
}

// Mép bàn chuẩn trong sân, vợt đứng ngoài hai đầu bàn.
export const COURT = { left: 46, right: TABLE_W - 46, top: 58, bottom: TABLE_H - 58 }

const SERVE_DELAY = 0.85
const SMASH_WINDOW = 0.22
const SMASH_COOLDOWN = 0.55
const MAX_SPIN = 520

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v
}

function nextRand(seed) {
  // Deterministic LCG (Park-Miller / Numerical Recipes)
  const s = (Math.imul(seed >>> 0, 1664525) + 1013904223) >>> 0
  return [s, s / 4294967296]
}

export function paddleBounds(style, side) {
  const cfg = STYLES[style] || STYLES.pingpong
  if (style === 'airhockey') {
    const r = cfg.strikerRadius
    const minX = r + 4
    const maxX = TABLE_W - r - 4
    if (side === 0) {
      return { minX, maxX, minY: HALF_H + r + 4, maxY: TABLE_H - r - 8 }
    }
    return { minX, maxX, minY: r + 8, maxY: HALF_H - r - 4 }
  }
  const halfW = cfg.paddleW / 2
  const y = side === 0 ? TABLE_H - cfg.paddleMargin : cfg.paddleMargin
  return { minX: halfW + 4, maxX: TABLE_W - halfW - 4, minY: y, maxY: y }
}

function makePaddle(style, side) {
  const b = paddleBounds(style, side)
  const startY = style === 'airhockey'
    ? (side === 0 ? TABLE_H - 72 : 72)
    : b.minY
  return {
    x: TABLE_W / 2,
    y: clamp(startY, b.minY, b.maxY),
    vx: 0,
    vy: 0,
    smashTimer: 0,
    smashCooldown: 0,
    hitFlash: 0,
  }
}

export function freshMatch({
  style = 'pingpong',
  mode = 'bot',
  difficulty = 'vua',
  target = 11,
  table = 'thanh',
  seed = 1337,
} = {}) {
  const safeStyle = STYLES[style] ? style : 'pingpong'
  const safeMode = mode === 'local' ? 'local' : 'bot'
  const safeDiff = DIFFICULTIES[difficulty] ? difficulty : 'vua'
  const safeTarget = target === 7 ? 7 : 11

  return {
    style: safeStyle,
    mode: safeMode,
    difficulty: safeDiff,
    target: safeTarget,
    table: safeStyle === 'pingpong' && table === 'chuan' ? 'chuan' : 'thanh',
    // Bóng bàn phải hơn 2 điểm mới thắng; Air Hockey chạm mốc là thắng.
    winByTwo: safeStyle === 'pingpong',
    phase: 'serve', // 'serve' | 'play' | 'over'
    serveTimer: SERVE_DELAY,
    server: 0, // 0 = P1 (bottom), 1 = P2/Bot (top)
    scores: [0, 0],
    winner: null,
    rally: 0,
    bestRally: 0,
    totalHits: [0, 0],
    smashes: [0, 0],
    lastScorer: null,
    time: 0,
    seed: seed >>> 0,
    paddles: [makePaddle(safeStyle, 0), makePaddle(safeStyle, 1)],
    ball: {
      x: TABLE_W / 2,
      y: HALF_H,
      vx: 0,
      vy: 0,
      spin: 0,
      smashed: false,
      lastHitBy: null,
      z: 0,
      fromY: HALF_H,
      lands: [],
    },
    bot: {
      thinkTimer: 0,
      aimX: TABLE_W / 2,
      aimY: 72,
      wantSmash: false,
    },
    events: [],
  }
}

export function isMatchWon(scores, target, winByTwo) {
  const [s0, s1] = scores
  if (s0 >= target && (!winByTwo || s0 - s1 >= 2)) return 0
  if (s1 >= target && (!winByTwo || s1 - s0 >= 2)) return 1
  return null
}

function cloneState(s) {
  return {
    ...s,
    scores: [s.scores[0], s.scores[1]],
    totalHits: [s.totalHits[0], s.totalHits[1]],
    smashes: [s.smashes[0], s.smashes[1]],
    paddles: [
      { ...s.paddles[0] },
      { ...s.paddles[1] },
    ],
    ball: { ...s.ball, lands: [...(s.ball.lands || [])] },
    bot: { ...s.bot },
    events: [],
  }
}

// Chọn điểm bóng sẽ nảy trên nửa bàn của người đỡ.
function landingY(s, by, deep) {
  let r
  ;[s.seed, r] = nextRand(s.seed)
  const depth = (HALF_H - COURT.top) * (deep ? 0.68 + r * 0.2 : 0.45 + r * 0.35)
  return by === 0 ? HALF_H - depth : HALF_H + depth
}

// Giao bóng đúng luật: nảy bên mình một lần rồi nảy bên kia.
function launchRealServe(s) {
  const cfg = STYLES.pingpong
  const by = s.server
  const b = s.ball
  holdServe(s)
  let r
  ;[s.seed, r] = nextRand(s.seed)
  const land = landingY(s, by, false)
  const aimX = TABLE_W / 2 + (r - 0.5) * 170
  const dx = aimX - b.x
  const dy = land - b.y
  const len = Math.hypot(dx, dy)
  const speed = cfg.baseSpeed * 1.05
  b.vx = (dx / len) * speed
  b.vy = (dy / len) * speed
  b.spin = 0
  b.smashed = false
  b.lastHitBy = by
  b.fromY = b.y
  b.lands = [by === 0 ? HALF_H + 120 : HALF_H - 120, land]
  s.rally = 0
  s.phase = 'play'
  s.events.push({ type: 'serve', by, x: b.x, y: b.y })
}

// Trước khi giao, bóng nằm trên vợt người giao.
function holdServe(s) {
  const p = s.paddles[s.server]
  const gap = STYLES.pingpong.paddleH / 2 + STYLES.pingpong.ballRadius + 1
  s.ball.x = clamp(p.x, COURT.left + 20, COURT.right - 20)
  s.ball.y = s.server === 0 ? p.y - gap : p.y + gap
}

function launchServe(s) {
  if (s.table === 'chuan') return launchRealServe(s)
  const cfg = STYLES[s.style]
  let r1, r2
  ;[s.seed, r1] = nextRand(s.seed)
  ;[s.seed, r2] = nextRand(s.seed)
  const dirY = s.server === 0 ? -1 : 1
  const angle = (r1 - 0.5) * 0.65 // moderate horizontal spread
  const speed = cfg.baseSpeed * (0.94 + r2 * 0.1)
  s.ball.x = TABLE_W / 2
  s.ball.y = s.server === 0 ? HALF_H + 36 : HALF_H - 36
  s.ball.vx = Math.sin(angle) * speed
  s.ball.vy = Math.cos(angle) * speed * dirY
  s.ball.spin = 0
  s.ball.smashed = false
  s.ball.lastHitBy = s.server
  s.rally = 0
  s.phase = 'play'
  s.events.push({ type: 'serve', by: s.server, x: s.ball.x, y: s.ball.y })
}

function predictBallXAtY(ball, targetY, radius, predictBounce, bend = 0.35) {
  if (Math.abs(ball.vy) < 1) return ball.x
  const t = (targetY - ball.y) / ball.vy
  if (t <= 0) return TABLE_W / 2
  let x = ball.x + ball.vx * t + 0.5 * ball.spin * t * t * bend
  if (!predictBounce) return clamp(x, radius, TABLE_W - radius)
  const minX = radius
  const maxX = TABLE_W - radius
  const span = maxX - minX
  if (span <= 0) return TABLE_W / 2
  let rel = x - minX
  const period = span * 2
  rel = ((rel % period) + period) % period
  if (rel > span) rel = period - rel
  return minX + rel
}

function computeBotInput(s, dt) {
  const diff = DIFFICULTIES[s.difficulty]
  const cfg = STYLES[s.style]
  const p = s.paddles[1]
  const b = s.ball
  const bounds = paddleBounds(s.style, 1)

  s.bot.thinkTimer -= dt
  if (s.bot.thinkTimer <= 0) {
    s.bot.thinkTimer = diff.reaction
    let rErr, rSmash
    ;[s.seed, rErr] = nextRand(s.seed)
    ;[s.seed, rSmash] = nextRand(s.seed)
    const offset = (rErr * 2 - 1) * diff.error

    if (s.style === 'pingpong') {
      const approaching = b.vy < 0
      if (approaching) {
        const predX = predictBallXAtY(b, p.y, cfg.ballRadius, diff.predictBounce && s.table !== 'chuan', s.table === 'chuan' ? 0.16 : 0.35)
        // Bàn chuẩn: máy cố đánh chéo sang phía trống của bạn.
        const open = s.paddles[0].x > TABLE_W / 2 ? 1 : -1
        const corner = s.table === 'chuan' ? open * diff.corner * (cfg.paddleW / 2) : 0
        s.bot.aimX = clamp(predX + offset + corner, bounds.minX, bounds.maxX)
        s.bot.wantSmash = rSmash < diff.smashChance && Math.abs(b.y - p.y) < 160
      } else {
        s.bot.aimX = clamp(TABLE_W / 2 + offset * 0.5, bounds.minX, bounds.maxX)
        s.bot.wantSmash = false
      }
      s.bot.aimY = bounds.minY
    } else {
      // Air hockey bot
      const inBotHalf = b.y < HALF_H + cfg.ballRadius
      const approaching = b.vy < -15
      if (inBotHalf && (approaching || Math.hypot(b.vx, b.vy) < 220)) {
        // Attack puck when it's in bot's half and reachable
        const targetX = clamp(b.x + offset * 0.7, bounds.minX, bounds.maxX)
        const targetY = clamp(b.y - cfg.strikerRadius * 0.55, bounds.minY, bounds.maxY)
        s.bot.aimX = targetX
        s.bot.aimY = targetY
      } else if (approaching) {
        const defY = 82
        const predX = predictBallXAtY(b, defY, cfg.ballRadius, diff.predictBounce)
        s.bot.aimX = clamp(predX + offset, bounds.minX, bounds.maxX)
        s.bot.aimY = clamp(defY, bounds.minY, bounds.maxY)
      } else {
        // Guard goal center
        s.bot.aimX = clamp(TABLE_W / 2 + offset * 0.35, bounds.minX, bounds.maxX)
        s.bot.aimY = clamp(66, bounds.minY, bounds.maxY)
      }
      s.bot.wantSmash = false
    }
  }

  const triggerSmash = s.style === 'pingpong' && s.bot.wantSmash && b.vy < 0 && b.y < p.y + 85 && b.y > p.y - 10
  return {
    targetX: s.bot.aimX,
    targetY: s.bot.aimY,
    smash: triggerSmash,
    // Bàn chuẩn hẹp hơn nên máy phải chậm lại thì bóng chéo mới ăn điểm được.
    speedScale: diff.speedFactor * (s.table === 'chuan' ? 0.62 : 1),
  }
}

function movePaddle(s, side, input, dt) {
  const cfg = STYLES[s.style]
  const p = s.paddles[side]
  const bounds = paddleBounds(s.style, side)
  const baseMaxSpeed = (s.style === 'airhockey' ? cfg.strikerSpeed : cfg.paddleSpeed) * (input?.speedScale ?? 1)

  if (p.smashTimer > 0) p.smashTimer = Math.max(0, p.smashTimer - dt)
  if (p.smashCooldown > 0) p.smashCooldown = Math.max(0, p.smashCooldown - dt)
  if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt)

  if (s.style === 'pingpong' && input?.smash && p.smashCooldown <= 0) {
    p.smashTimer = SMASH_WINDOW
    p.smashCooldown = SMASH_COOLDOWN
  }

  const oldX = p.x
  const oldY = p.y
  let nextX = p.x
  let nextY = p.y

  if (input && typeof input.targetX === 'number') {
    const tx = clamp(input.targetX, bounds.minX, bounds.maxX)
    const ty = s.style === 'airhockey' && typeof input.targetY === 'number'
      ? clamp(input.targetY, bounds.minY, bounds.maxY)
      : p.y
    const dx = tx - p.x
    const dy = ty - p.y
    const dist = Math.hypot(dx, dy)
    // Pointer dragging can move snappily (1.8x keyboard speed) for crisp feel, still bounded.
    const maxStep = baseMaxSpeed * (input.speedScale ? 1 : 2.1) * dt
    if (dist <= maxStep || dist < 0.001) {
      nextX = tx
      nextY = ty
    } else {
      nextX = p.x + (dx / dist) * maxStep
      nextY = p.y + (dy / dist) * maxStep
    }
  } else if (input) {
    const dirX = clamp(input.dirX ?? input.dir ?? 0, -1, 1)
    const dirY = s.style === 'airhockey' ? clamp(input.dirY ?? 0, -1, 1) : 0
    const len = Math.hypot(dirX, dirY)
    const nx = len > 1 ? dirX / len : dirX
    const ny = len > 1 ? dirY / len : dirY
    nextX = p.x + nx * baseMaxSpeed * dt
    nextY = p.y + ny * baseMaxSpeed * dt
  }

  p.x = clamp(nextX, bounds.minX, bounds.maxX)
  p.y = clamp(nextY, bounds.minY, bounds.maxY)
  p.vx = dt > 0 ? (p.x - oldX) / dt : 0
  p.vy = dt > 0 ? (p.y - oldY) / dt : 0
}

function awardPoint(s, scorer) {
  s.scores[scorer] += 1
  s.lastScorer = scorer
  const win = isMatchWon(s.scores, s.target, s.winByTwo)
  s.events.push({ type: 'score', scorer, scores: [s.scores[0], s.scores[1]] })
  if (win !== null) {
    s.winner = win
    s.phase = 'over'
    s.ball.vx = 0
    s.ball.vy = 0
    s.ball.spin = 0
    s.events.push({ type: 'win', winner: win })
  } else {
    // Alternate serve every 2 points (pingpong), or conceded player serves (airhockey)
    if (s.style === 'pingpong') {
      const total = s.scores[0] + s.scores[1]
      const atDeuce = s.winByTwo && s.scores[0] >= s.target - 1 && s.scores[1] >= s.target - 1
      s.server = atDeuce ? (total % 2) : (Math.floor(total / 2) % 2)
    } else {
      s.server = 1 - scorer
    }
    s.phase = 'serve'
    s.serveTimer = SERVE_DELAY
    s.ball.x = TABLE_W / 2
    s.ball.y = HALF_H
    s.ball.vx = 0
    s.ball.vy = 0
    s.ball.spin = 0
    s.ball.smashed = false
    s.ball.z = 0
    s.ball.lands = []
  }
}

// Xét bóng trên bàn chuẩn. Trả về true khi pha bóng đã kết thúc.
function stepRealTable(s) {
  const b = s.ball
  const passed = b.lands.length && (b.vy < 0 ? b.y <= b.lands[0] : b.y >= b.lands[0])
  if (passed) {
    const inside = b.x >= COURT.left - 2 && b.x <= COURT.right + 2
    if (!inside) {
      s.events.push({ type: 'out', by: b.lastHitBy, x: b.x, y: b.y })
      awardPoint(s, 1 - b.lastHitBy)
      return true
    }
    b.fromY = b.lands.shift()
    s.events.push({ type: 'bounce', x: b.x, y: b.y })
  }
  const end = b.lands[0] ?? (b.vy < 0 ? -40 : TABLE_H + 40)
  const t = clamp((b.y - b.fromY) / (end - b.fromY || 1), 0, 1)
  b.z = Math.sin(Math.PI * t)

  // Bóng bay khỏi hai bên: chưa nảy thì người đánh hỏng, đã nảy thì người đỡ bỏ lỡ.
  if (b.x < -STYLES.pingpong.ballRadius || b.x > TABLE_W + STYLES.pingpong.ballRadius) {
    const out = b.lands.length > 0
    if (out) s.events.push({ type: 'out', by: b.lastHitBy, x: b.x, y: b.y })
    awardPoint(s, out ? 1 - b.lastHitBy : b.lastHitBy)
    return true
  }
  return false
}

function stepPingPongBall(s, dt) {
  const cfg = STYLES.pingpong
  const b = s.ball
  const r = cfg.ballRadius

  // Spin (Magnus curve) bends horizontal velocity smoothly
  if (Math.abs(b.spin) > 0.5) {
    // Bàn chuẩn hẹp hơn nên bóng xoáy cong vừa phải.
    b.vx += b.spin * (s.table === 'chuan' ? 0.16 : 1) * dt
    b.spin *= Math.pow(0.55, dt) // gradual spin decay
  }

  b.x += b.vx * dt
  b.y += b.vy * dt

  // Side wall bounce
  if (s.table === 'chuan') {
    if (stepRealTable(s)) return
  } else if (b.x - r < 0) {
    b.x = r
    b.vx = Math.abs(b.vx)
    b.spin = -b.spin * 0.65
    s.events.push({ type: 'wall', x: b.x, y: b.y })
  } else if (b.x + r > TABLE_W) {
    b.x = TABLE_W - r
    b.vx = -Math.abs(b.vx)
    b.spin = -b.spin * 0.65
    s.events.push({ type: 'wall', x: b.x, y: b.y })
  }

  // Paddle collisions
  const halfW = cfg.paddleW / 2
  const halfH = cfg.paddleH / 2
  for (let side = 0; side < 2; side++) {
    const p = s.paddles[side]
    const movingToward = side === 0 ? b.vy > 0 : b.vy < 0
    if (!movingToward) continue

    const lunge = p.smashTimer > 0 ? (side === 0 ? -6 : 6) : 0
    const py = p.y + lunge
    const withinX = b.x + r >= p.x - halfW && b.x - r <= p.x + halfW
    const withinY = b.y + r >= py - halfH && b.y - r <= py + halfH

    if (withinX && withinY) {
      const rel = clamp((b.x - p.x) / halfW, -1, 1)
      const isSmash = p.smashTimer > 0
      const curSpeed = Math.hypot(b.vx, b.vy)
      let nextSpeed = Math.max(cfg.baseSpeed, curSpeed * cfg.speedRamp)
      if (isSmash) {
        nextSpeed = Math.min(cfg.maxSpeed, nextSpeed * 1.38)
        s.smashes[side] += 1
      } else {
        nextSpeed = Math.min(cfg.maxSpeed * 0.88, nextSpeed)
      }

      const real = s.table === 'chuan'
      const maxAngle = 1.02 // ~58 deg max deflection
      const land = real ? landingY(s, side, isSmash) : 0
      // Bàn chuẩn: chạm giữa vợt thì bóng về giữa bàn, chạm mép vợt thì bóng đi sát biên hoặc ra ngoài.
      const aimX = TABLE_W / 2 + (p.x - TABLE_W / 2) * 0.35 + rel * 185
      const angle = real ? Math.atan2(aimX - b.x, Math.abs(land - p.y)) : rel * maxAngle
      const dirY = side === 0 ? -1 : 1
      b.vx = Math.sin(angle) * nextSpeed + p.vx * (real ? 0.05 : 0.18)
      b.vy = Math.cos(angle) * nextSpeed * dirY
      // Renormalize to preserve target speed while keeping direction
      const mag = Math.hypot(b.vx, b.vy)
      if (mag > 0.001) {
        b.vx = (b.vx / mag) * nextSpeed
        b.vy = (b.vy / mag) * nextSpeed
      }

      // Spin imparted by lateral paddle velocity
      b.spin = clamp(p.vx * 0.85, -MAX_SPIN, MAX_SPIN)
      b.smashed = isSmash
      b.lastHitBy = side
      b.y = side === 0 ? py - halfH - r - 0.5 : py + halfH + r + 0.5
      if (real) {
        b.fromY = b.y
        b.lands = [land]
      }

      p.hitFlash = 0.16
      p.smashTimer = 0
      s.rally += 1
      if (s.rally > s.bestRally) s.bestRally = s.rally
      s.totalHits[side] += 1
      s.events.push({
        type: isSmash ? 'smash' : 'hit',
        by: side,
        x: b.x,
        y: b.y,
        spin: b.spin,
      })
    }
  }

  // Out of bounds -> score point
  if (b.y - r > TABLE_H) {
    awardPoint(s, 1)
  } else if (b.y + r < 0) {
    awardPoint(s, 0)
  }
}

function stepAirHockeyPuck(s, dt) {
  const cfg = STYLES.airhockey
  const b = s.ball
  const r = cfg.ballRadius
  const goalLeft = (TABLE_W - cfg.goalWidth) / 2
  const goalRight = (TABLE_W + cfg.goalWidth) / 2

  // Gentle air-table friction
  const damp = Math.pow(cfg.friction, dt * 60)
  b.vx *= damp
  b.vy *= damp

  // Prevent puck from stalling completely during play
  const speed = Math.hypot(b.vx, b.vy)
  if (speed > cfg.maxSpeed) {
    b.vx = (b.vx / speed) * cfg.maxSpeed
    b.vy = (b.vy / speed) * cfg.maxSpeed
  }

  b.x += b.vx * dt
  b.y += b.vy * dt

  // Side walls
  if (b.x - r < 0) {
    b.x = r
    b.vx = Math.abs(b.vx) * 0.96
    s.events.push({ type: 'wall', x: b.x, y: b.y })
  } else if (b.x + r > TABLE_W) {
    b.x = TABLE_W - r
    b.vx = -Math.abs(b.vx) * 0.96
    s.events.push({ type: 'wall', x: b.x, y: b.y })
  }

  const inGoalSlot = b.x - r * 0.45 > goalLeft && b.x + r * 0.45 < goalRight

  // Top & bottom walls with goal slot
  if (b.y - r < 0) {
    if (inGoalSlot) {
      if (b.y + r < 0) {
        awardPoint(s, 0)
        return
      }
    } else {
      b.y = r
      b.vy = Math.abs(b.vy) * 0.96
      s.events.push({ type: 'wall', x: b.x, y: b.y })
    }
  } else if (b.y + r > TABLE_H) {
    if (inGoalSlot) {
      if (b.y - r > TABLE_H) {
        awardPoint(s, 1)
        return
      }
    } else {
      b.y = TABLE_H - r
      b.vy = -Math.abs(b.vy) * 0.96
      s.events.push({ type: 'wall', x: b.x, y: b.y })
    }
  }

  // Round striker collisions
  const sr = cfg.strikerRadius
  const minDist = r + sr
  for (let side = 0; side < 2; side++) {
    const p = s.paddles[side]
    const dx = b.x - p.x
    const dy = b.y - p.y
    const dist = Math.hypot(dx, dy)
    if (dist < minDist) {
      const nx = dist > 0.001 ? dx / dist : 0
      const ny = dist > 0.001 ? dy / dist : (side === 0 ? -1 : 1)

      // Push puck outside striker
      b.x = p.x + nx * (minDist + 0.5)
      b.y = p.y + ny * (minDist + 0.5)

      // Relative velocity along normal
      const rvx = b.vx - p.vx
      const rvy = b.vy - p.vy
      const vn = rvx * nx + rvy * ny

      if (vn < 0) {
        const restitution = 0.92
        b.vx -= (1 + restitution) * vn * nx
        b.vy -= (1 + restitution) * vn * ny
      }
      // Impart striker momentum
      b.vx += p.vx * 0.45
      b.vy += p.vy * 0.45

      const postSpeed = Math.hypot(b.vx, b.vy)
      const clampedSpeed = clamp(Math.max(postSpeed * cfg.speedRamp, cfg.baseSpeed * 0.8), cfg.baseSpeed * 0.8, cfg.maxSpeed)
      if (postSpeed > 0.001) {
        b.vx = (b.vx / postSpeed) * clampedSpeed
        b.vy = (b.vy / postSpeed) * clampedSpeed
      } else {
        b.vx = nx * clampedSpeed
        b.vy = ny * clampedSpeed
      }

      const hardHit = clampedSpeed > cfg.maxSpeed * 0.78
      b.smashed = hardHit
      b.lastHitBy = side
      p.hitFlash = 0.16
      s.rally += 1
      if (s.rally > s.bestRally) s.bestRally = s.rally
      s.totalHits[side] += 1
      if (hardHit) s.smashes[side] += 1
      s.events.push({
        type: hardHit ? 'smash' : 'hit',
        by: side,
        x: b.x,
        y: b.y,
        spin: 0,
      })
    }
  }
}

export function stepMatch(state, dt, inputs = {}) {
  const s = cloneState(state)
  if (!Number.isFinite(dt) || dt <= 0 || s.phase === 'over') return s

  const clampedDt = Math.min(dt, 0.05)
  const subSteps = Math.max(1, Math.ceil(clampedDt / (1 / 120)))
  const h = clampedDt / subSteps

  for (let i = 0; i < subSteps; i++) {
    s.time += h

    const p1Input = inputs.p1 || {}
    const p2Input = s.mode === 'bot' ? computeBotInput(s, h) : (inputs.p2 || {})

    movePaddle(s, 0, p1Input, h)
    movePaddle(s, 1, p2Input, h)

    if (s.phase === 'serve') {
      if (s.table === 'chuan') holdServe(s)
      s.serveTimer -= h
      if (s.serveTimer <= 0) {
        launchServe(s)
      }
    } else if (s.phase === 'play') {
      if (s.style === 'airhockey') {
        stepAirHockeyPuck(s, h)
      } else {
        stepPingPongBall(s, h)
      }
      if (s.phase === 'over') break
    }
  }

  return s
}
