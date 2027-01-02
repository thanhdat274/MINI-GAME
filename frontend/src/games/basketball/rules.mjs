// Pure 2D basketball physics & scoring engine (no React/DOM).

export const COURT_W = 400
export const COURT_H = 600
export const GRAVITY = 1150
export const BALL_R = 22
export const START_X = 200
export const START_Y = 515

export const BASE_HOOP_X = 200
export const BASE_HOOP_Y = 188
export const RIM_HALF = 44
export const RIM_R = 6
export const BB_HALF_W = 68
export const BB_TOP_OFFSET = 86
export const BB_BOT_OFFSET = 14

export const ARCADE_TIME = 60
export const STREAK_LIVES = 3
export const FIRE_STREAK = 3

export const MAX_VX = 680
export const MIN_VY = -1380
export const MAX_VY = -320

export const MODES = [
  { id: 'arcade', name: '🏀 Arcade 60s', note: 'Ghi thật nhiều điểm' },
  { id: 'streak', name: '🔥 Sinh tồn', note: '3 mạng, giữ chuỗi bất tận' },
  { id: 'duel', name: '🤖 Đấu máy 1v1', note: '60 giây tranh điểm' },
]

export const DIFFICULTIES = [
  { id: 'de', name: 'Dễ', interval: [3.3, 4.5], accuracy: 0.48, swishRate: 0.2 },
  { id: 'vua', name: 'Vừa', interval: [2.5, 3.5], accuracy: 0.66, swishRate: 0.32 },
  { id: 'kho', name: 'Khó', interval: [1.9, 2.8], accuracy: 0.8, swishRate: 0.45 },
]

// Luật thật: trong vạch 2 điểm, ngoài vạch 3 điểm, ném phạt 1 điểm, rổ đứng yên, không nhân điểm.
// Luật vui: thưởng vào sạch, nhân điểm theo chuỗi, rổ di chuyển.
export const SCORINGS = [
  { id: 'that', name: '📏 Như thi đấu', note: '2–3 điểm theo vạch, có ném phạt' },
  { id: 'vui', name: '🔥 Kiểu vui', note: 'Swish, rực lửa nhân điểm' },
]

// Vạch 3 điểm là nửa elip trên sàn; chỗ đứng ngoài vạch nằm xa rổ hơn.
export const ARC = { x: 200, y: 380, rx: 192, ry: 165 }
export const ZONES = {
  2: { y: START_Y, from: 130, to: 270 },
  3: { y: 568, from: 70, to: 330 },
}
export const FREE_THROW = { x: 200, y: 500 }
const FOUL_RATE = 0.16

const DIFF_MAP = Object.fromEntries(DIFFICULTIES.map(d => [d.id, d]))

export function comboMultiplier(streak) {
  if (streak >= 5) return 3
  if (streak >= FIRE_STREAK) return 2
  return 1
}

// Vào sạch liên tiếp được nhân thêm: cú thứ 2 là ×2, từ cú thứ 3 là ×3.
export function swishMultiplier(swishStreak) {
  return Math.max(1, Math.min(3, swishStreak))
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v))
}

function makeBall(x = START_X, y = START_Y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: 0,
    spin: 0,
    state: 'ready', // 'ready' | 'flying'
    wasAboveRim: false,
    canCollide: false,
    touchedRim: false,
    touchedBackboard: false,
    scored: false,
    scoredAt: 0,
    flightTime: 0,
  }
}

function makeBot(difficulty, rng) {
  const cfg = DIFF_MAP[difficulty] || DIFF_MAP.vua
  const [lo, hi] = cfg.interval
  return {
    score: 0,
    streak: 0,
    made: 0,
    nextShotIn: lo + rng() * (hi - lo),
  }
}

/**
 * Create a fresh basketball game state.
 */
export function freshGame({ mode = 'arcade', difficulty = 'vua', scoring = 'vui', rng = Math.random } = {}) {
  const validMode = mode === 'streak' || mode === 'duel' ? mode : 'arcade'
  const validDiff = DIFF_MAP[difficulty] ? difficulty : 'vua'
  const timed = validMode === 'arcade' || validMode === 'duel'

  return {
    mode: validMode,
    difficulty: validDiff,
    scoring: scoring === 'that' ? 'that' : 'vui',
    zone: 2, // chỗ ném đang chọn trong luật thật: 2 hoặc 3 điểm
    freeThrows: 0,
    threes: 0,
    ftMade: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    made: 0,
    swishes: 0,
    swishStreak: 0,
    bestSwishStreak: 0,
    shots: 0,
    misses: 0,
    onFire: false,
    lives: validMode === 'streak' ? STREAK_LIVES : 0,
    maxLives: validMode === 'streak' ? STREAK_LIVES : 0,
    timeLimit: timed ? ARCADE_TIME : 0,
    timeLeft: timed ? ARCADE_TIME : 0,
    elapsed: 0,
    over: false,
    endReason: null, // 'time-up' | 'out-of-lives' | null
    winner: null, // 'player' | 'bot' | 'draw' | null
    hoop: {
      x: BASE_HOOP_X,
      y: BASE_HOOP_Y,
      vx: 0,
      vy: 0,
      phase: 0,
      moving: false,
      netRipple: 0,
      boardFlash: 0,
    },
    ball: makeBall(),
    bot: validMode === 'duel' ? makeBot(validDiff, rng) : null,
    events: [],
  }
}

/**
 * Reset the ball back to the ready launch position.
 */
export function resetBall(state, x = START_X, y = START_Y) {
  return {
    ...state,
    ball: makeBall(x, y),
  }
}

// Chỗ đứng cho cú ném kế tiếp trong luật thật.
function spotBall(zone, freeThrows, rng) {
  if (freeThrows > 0) return makeBall(FREE_THROW.x, FREE_THROW.y)
  const z = ZONES[zone]
  return makeBall(z.from + rng() * (z.to - z.from), z.y)
}

// Người chơi bước vào trong hoặc lùi ra ngoài vạch 3 điểm.
export function setZone(state, zone, rng = Math.random) {
  if (state.scoring !== 'that' || state.over || state.freeThrows > 0) return state
  if (state.ball.state !== 'ready' || !ZONES[zone] || state.zone === zone) return state
  return { ...state, zone, ball: spotBall(zone, 0, rng) }
}

/**
 * Launch the ball with initial velocity (vx, vy).
 */
export function shootBall(state, vx, vy, rng = () => 1) {
  if (state.over || state.ball.state !== 'ready') return state
  const free = state.freeThrows > 0
  // Luật thật: thỉnh thoảng bị phạm lỗi lúc ném, được đền bằng ném phạt.
  const fouled = state.scoring === 'that' && !free && rng() < FOUL_RATE
  const cvx = clamp(Number(vx) || 0, -MAX_VX, MAX_VX)
  const cvy = clamp(Number(vy) || -880, MIN_VY, MAX_VY)
  return {
    ...state,
    shots: state.shots + 1,
    ball: {
      ...state.ball,
      free,
      fouled,
      vx: cvx,
      vy: cvy,
      spin: clamp(cvx * 0.014, -7, 7),
      state: 'flying',
      wasAboveRim: state.ball.y < state.hoop.y - 10,
      canCollide: state.ball.y < state.hoop.y - 10,
      touchedRim: false,
      touchedBackboard: false,
      scored: false,
      scoredAt: 0,
      flightTime: 0,
    },
    events: [{ type: 'shoot' }],
  }
}

/**
 * Predict trajectory dots for the drag/swipe aim guide.
 */
export function predictArc(startX, startY, vx, vy, steps = 14, dtStep = 0.045) {
  const cvx = clamp(vx, -MAX_VX, MAX_VX)
  const cvy = clamp(vy, MIN_VY, MAX_VY)
  const points = []
  for (let i = 1; i <= steps; i++) {
    const t = i * dtStep
    const x = startX + cvx * t
    const y = startY + cvy * t + 0.5 * GRAVITY * t * t
    if (y > COURT_H + 40) break
    points.push({ x, y })
  }
  return points
}

function updateHoop(hoop, made, streak, dt) {
  // Hoop begins oscillating horizontally once the player builds a scoring run,
  // and adds vertical motion at higher streaks/makes.
  const shouldMove = made >= 2 || streak >= 2
  const next = {
    ...hoop,
    netRipple: Math.max(0, hoop.netRipple - dt * 2.2),
    boardFlash: Math.max(0, hoop.boardFlash - dt * 3.5),
  }

  if (!shouldMove) {
    next.vx = 0
    next.vy = 0
    next.moving = false
    return next
  }

  const speed = 1.25 + Math.min(1.35, made * 0.07)
  const ampX = Math.min(102, 42 + (made - 1) * 8)
  const ampY = made >= 5 || streak >= 4 ? Math.min(34, 14 + (made - 4) * 3.5) : 0

  const phase = hoop.phase + dt * speed
  const nx = BASE_HOOP_X + Math.sin(phase) * ampX
  const ny = BASE_HOOP_Y + Math.sin(phase * 0.72) * ampY

  next.phase = phase
  next.vx = dt > 0 ? (nx - hoop.x) / dt : 0
  next.vy = dt > 0 ? (ny - hoop.y) / dt : 0
  next.x = nx
  next.y = ny
  next.moving = true
  return next
}

function collideRim(ball, rimX, rimY, hoopVx, hoopVy, events) {
  const dx = ball.x - rimX
  const dy = ball.y - rimY
  const dist = Math.hypot(dx, dy)
  const minDist = BALL_R + RIM_R
  if (dist >= minDist || dist < 1e-6) return false

  const nx = dx / dist
  const ny = dy / dist
  ball.x = rimX + nx * minDist
  ball.y = rimY + ny * minDist

  const rvx = ball.vx - hoopVx
  const rvy = ball.vy - hoopVy
  const vn = rvx * nx + rvy * ny
  if (vn < 0) {
    const restitution = 0.62
    ball.vx -= (1 + restitution) * vn * nx
    ball.vy -= (1 + restitution) * vn * ny
    ball.spin = clamp(ball.vx * 0.018, -10, 10)
    ball.touchedRim = true
    events.push({ type: 'rim', x: rimX, y: rimY })
    return true
  }
  return false
}

function collideBackboard(ball, hoop, prevY, events) {
  const bbLeft = hoop.x - BB_HALF_W
  const bbRight = hoop.x + BB_HALF_W
  const bbTop = hoop.y - BB_TOP_OFFSET
  const bbBot = hoop.y - BB_BOT_OFFSET

  const withinX = ball.x >= bbLeft - BALL_R * 0.35 && ball.x <= bbRight + BALL_R * 0.35
  if (!withinX) return false

  // 1. Overshoot / high bank shot hitting upper backboard glass while rising fast.
  if (ball.vy < -60 && prevY > bbTop && ball.y <= bbTop + BALL_R * 0.45 && !ball.touchedBackboard) {
    ball.y = bbTop + BALL_R * 0.45
    ball.vy = Math.min(280, Math.abs(ball.vy) * 0.36 + 35)
    ball.vx = ball.vx * 0.48 - (ball.x - hoop.x) * 0.9
    ball.spin = clamp(-ball.vx * 0.015, -8, 8)
    ball.touchedBackboard = true
    ball.wasAboveRim = true
    ball.canCollide = true
    hoop.boardFlash = 1
    events.push({ type: 'backboard', x: ball.x, y: ball.y })
    return true
  }

  // 2. Angled bank shot hitting the backboard target zone near apex with lateral velocity.
  if (
    !ball.touchedBackboard &&
    ball.y >= bbTop &&
    ball.y <= bbBot &&
    Math.abs(ball.vx) > 140 &&
    ball.vy > -220 &&
    ball.vy < 180
  ) {
    ball.vx = -ball.vx * 0.55
    ball.vy = Math.max(ball.vy * 0.5, 45)
    ball.touchedBackboard = true
    ball.wasAboveRim = true
    ball.canCollide = true
    hoop.boardFlash = 1
    events.push({ type: 'backboard', x: ball.x, y: ball.y })
    return true
  }

  return false
}

function stepBot(bot, difficulty, dt, rng, events, real) {
  const cfg = DIFF_MAP[difficulty] || DIFF_MAP.vua
  const next = { ...bot, nextShotIn: bot.nextShotIn - dt }
  if (next.nextShotIn <= 0) {
    const [lo, hi] = cfg.interval
    next.nextShotIn = lo + rng() * (hi - lo)
    if (real) {
      const three = rng() < 0.35
      const made = rng() < cfg.accuracy * (three ? 0.72 : 1)
      let pts = made ? (three ? 3 : 2) : 0
      if (rng() < FOUL_RATE) {
        const throws = made ? 1 : three ? 3 : 2
        for (let i = 0; i < throws; i++) if (rng() < Math.min(0.92, cfg.accuracy + 0.12)) pts += 1
      }
      next.streak = made ? next.streak + 1 : 0
      if (made) next.made += 1
      next.score += pts
      events.push(pts ? { type: 'bot-score', points: pts, swish: false, streak: next.streak } : { type: 'bot-miss' })
    } else if (rng() < cfg.accuracy) {
      const swish = rng() < cfg.swishRate
      next.streak += 1
      next.made += 1
      const mult = comboMultiplier(next.streak)
      const pts = (2 + (swish ? 2 : 0)) * mult
      next.score += pts
      events.push({ type: 'bot-score', points: pts, swish, streak: next.streak })
    } else {
      next.streak = 0
      events.push({ type: 'bot-miss' })
    }
  }
  return next
}

/**
 * Advance the game state by `dt` seconds. Pure function returning a new state.
 */
export function stepGame(state, dt, rng = Math.random) {
  if (state.over || dt <= 0) {
    return state.events.length ? { ...state, events: [] } : state
  }

  const clampedDt = Math.min(dt, 0.1)
  const MAX_SUB = 1 / 120
  const steps = Math.max(1, Math.ceil(clampedDt / MAX_SUB))
  const subDt = clampedDt / steps

  const events = []
  const real = state.scoring === 'that'
  let freeThrows = state.freeThrows
  let threes = state.threes
  let ftMade = state.ftMade
  let score = state.score
  let streak = state.streak
  let bestStreak = state.bestStreak
  let made = state.made
  let swishes = state.swishes
  let swishStreak = state.swishStreak || 0
  let bestSwishStreak = state.bestSwishStreak || 0
  let misses = state.misses
  let onFire = state.onFire
  let lives = state.lives
  let timeLeft = state.timeLeft
  let elapsed = state.elapsed + clampedDt
  let over = state.over
  let endReason = state.endReason
  let winner = state.winner

  let hoop = { ...state.hoop }
  let ball = { ...state.ball }
  let bot = state.bot ? { ...state.bot } : null

  for (let i = 0; i < steps; i++) {
    // 1. Timer
    // Ném phạt thì đồng hồ dừng.
    const clockStopped = freeThrows > 0
    if (state.timeLimit > 0 && !clockStopped) {
      timeLeft = Math.max(0, timeLeft - subDt)
    }

    // 2. Hoop oscillation
    hoop = real ? updateHoop(hoop, 0, 0, subDt) : updateHoop(hoop, made, streak, subDt)

    // 3. Duel bot
    if (bot && !over && !clockStopped && timeLeft > 0) {
      bot = stepBot(bot, state.difficulty, subDt, rng, events, real)
    }

    // 4. Ball physics
    if (ball.state === 'flying') {
      const prevX = ball.x
      const prevY = ball.y

      ball.vy += GRAVITY * subDt
      ball.x += ball.vx * subDt
      ball.y += ball.vy * subDt
      ball.angle += ball.spin * subDt
      ball.flightTime += subDt

      // Track when ball climbs above rim plane
      if (ball.y < hoop.y - 10) {
        ball.wasAboveRim = true
      }
      if (ball.wasAboveRim && ball.vy >= -40) {
        ball.canCollide = true
      }

      // Soft court side walls
      if (ball.x < BALL_R) {
        ball.x = BALL_R
        ball.vx = Math.abs(ball.vx) * 0.65
      } else if (ball.x > COURT_W - BALL_R) {
        ball.x = COURT_W - BALL_R
        ball.vx = -Math.abs(ball.vx) * 0.65
      }

      // Backboard bounce
      collideBackboard(ball, hoop, prevY, events)

      // Left & right rim circle collisions
      if (ball.canCollide) {
        collideRim(ball, hoop.x - RIM_HALF, hoop.y, hoop.vx, hoop.vy, events)
        collideRim(ball, hoop.x + RIM_HALF, hoop.y, hoop.vx, hoop.vy, events)
      }

      // Net / hoop score detection (passing downward through hoop opening)
      if (!ball.scored && ball.vy > 0 && prevY <= hoop.y && ball.y > hoop.y) {
        const denom = ball.y - prevY
        const frac = denom > 0 ? (hoop.y - prevY) / denom : 0.5
        const crossX = prevX + (ball.x - prevX) * frac
        if (Math.abs(crossX - hoop.x) < RIM_HALF - RIM_R * 0.5) {
          ball.scored = true
          ball.scoredAt = ball.flightTime
          const isSwish = !ball.touchedRim && !ball.touchedBackboard
          const isBank = !ball.touchedRim && ball.touchedBackboard

          if (!ball.free) streak += 1
          if (streak > bestStreak) bestStreak = streak
          if (ball.free) ftMade += 1
          else made += 1
          if (real && !ball.free && state.zone === 3) threes += 1
          if (isSwish) swishes += 1
          swishStreak = isSwish ? swishStreak + 1 : 0
          bestSwishStreak = Math.max(bestSwishStreak, swishStreak)
          onFire = !real && streak >= FIRE_STREAK

          const swishMult = swishMultiplier(swishStreak)
          const mult = real ? 1 : comboMultiplier(streak) * swishMult
          const points = real ? (ball.free ? 1 : state.zone) : (2 + (isSwish ? 2 : 0)) * mult
          score += points

          // Net drag & ripple
          ball.vx *= 0.42
          ball.vy *= 0.62
          hoop.netRipple = 1

          events.push({
            type: isSwish ? 'swish' : 'score',
            points,
            free: Boolean(ball.free),
            swish: isSwish,
            bank: isBank,
            streak,
            multiplier: mult,
            swishStreak,
            swishMultiplier: swishMult,
            onFire,
            x: hoop.x,
            y: hoop.y,
          })
        }
      }

      // Check shot completion / reset
      const scoredDone = ball.scored && (ball.y > hoop.y + 150 || ball.flightTime - ball.scoredAt > 0.45)
      const outOfBounds = ball.y > COURT_H + BALL_R * 2 || ball.flightTime > 4.2

      if (scoredDone || outOfBounds) {
        const shooting = real && !ball.free
        if (ball.free) {
          freeThrows -= 1
          if (!ball.scored) events.push({ type: 'miss', free: true, x: ball.x, y: Math.min(ball.y, COURT_H - 40) })
        } else if (shooting && ball.fouled) {
          // Vào rổ thì ném thêm 1 quả; trượt thì ném 2 hoặc 3 quả và không tính là trượt.
          freeThrows = ball.scored ? 1 : state.zone
          events.push({ type: 'foul', throws: freeThrows, scored: ball.scored })
        } else if (!ball.scored) {
          misses += 1
          streak = 0
          swishStreak = 0
          onFire = false
          events.push({ type: 'miss', x: ball.x, y: Math.min(ball.y, COURT_H - 40) })

          if (state.mode === 'streak') {
            lives = Math.max(0, lives - 1)
            if (lives <= 0) {
              over = true
              endReason = 'out-of-lives'
              events.push({ type: 'game-over', reason: 'out-of-lives' })
            }
          }
        }
        if (!over) {
          ball = real ? spotBall(state.zone, freeThrows, rng) : makeBall(START_X, START_Y)
        }
      }
    }

    // 5. Check timer end (allow an in-flight buzzer beater to finish? End immediately when timeLeft === 0 for clean deterministic timer end)
    // Luật thật: bóng rời tay trước tiếng còi vẫn được tính, ném phạt được ném nốt.
    const pending = real && (ball.state === 'flying' || freeThrows > 0)
    if (state.timeLimit > 0 && timeLeft <= 0 && !over && !pending) {
      over = true
      endReason = 'time-up'
      if (state.mode === 'duel' && bot) {
        winner = score > bot.score ? 'player' : score < bot.score ? 'bot' : 'draw'
      }
      events.push({ type: 'game-over', reason: 'time-up', winner })
      break
    }
  }

  return {
    ...state,
    freeThrows,
    threes,
    ftMade,
    score,
    streak,
    bestStreak,
    made,
    swishes,
    swishStreak,
    bestSwishStreak,
    misses,
    onFire,
    lives,
    timeLeft,
    elapsed,
    over,
    endReason,
    winner,
    hoop,
    ball,
    bot,
    events,
  }
}
