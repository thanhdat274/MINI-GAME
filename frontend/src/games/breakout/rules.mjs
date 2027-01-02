// Pure arcade physics & level logic for "Phá gạch" (Brick Breaker / Arkanoid).
// No React or DOM dependencies.

export const BOARD_W = 400
export const BOARD_H = 600
export const PADDLE_Y = 548
export const PADDLE_H = 14
export const BALL_R = 7
export const COLS = 10
export const GRID_PAD_X = 12
export const BRICK_GAP = 4
export const BRICK_W = (BOARD_W - GRID_PAD_X * 2 - BRICK_GAP * (COLS - 1)) / COLS // 34
export const BRICK_H = 18
export const GRID_TOP = 56
export const MAX_BALLS = 9
export const MAX_LIVES = 5
export const FIRE_DURATION = 8
export const WIDE_DURATION = 12
export const LASER_DURATION = 10
export const LASER_COOLDOWN = 0.36
export const LASER_SPEED = 640
export const POWERUP_FALL_SPEED = 140
export const POWERUP_W = 36
export const POWERUP_H = 16

export const DIFFICULTIES = {
  de: {
    id: 'de',
    label: 'Dễ',
    note: 'Thanh đỡ rộng · Bóng chậm',
    ballSpeed: 310,
    paddleW: 102,
    lives: 4,
    dropChance: 0.28,
    endlessStep: 0.06
  },
  vua: {
    id: 'vua',
    label: 'Vừa',
    note: 'Tốc độ chuẩn arcade',
    ballSpeed: 375,
    paddleW: 84,
    lives: 3,
    dropChance: 0.22,
    endlessStep: 0.08
  },
  master: {
    id: 'master', label: 'Cao thủ', note: 'Hai mạng · Bóng siêu tốc',
    ballSpeed: 495, paddleW: 61, lives: 2, dropChance: 0.15, endlessStep: 0.11
  },
  kho: {
    id: 'kho',
    label: 'Khó',
    note: 'Bóng nhanh · Thanh đỡ ngắn',
    ballSpeed: 445,
    paddleW: 68,
    lives: 3,
    dropChance: 0.18,
    endlessStep: 0.1
  }
}

export const POWERUPS = {
  wide: { id: 'wide', label: 'Thanh đỡ dài', short: 'DÀI', icon: '↔', color: '#38bdf8', duration: WIDE_DURATION },
  multi: { id: 'multi', label: 'Nhân 3 bóng!', short: '×3', icon: '✦', color: '#c084fc', duration: 0 },
  fire: { id: 'fire', label: 'Bóng lửa xuyên gạch', short: 'LỬA', icon: '🔥', color: '#fb923c', duration: FIRE_DURATION },
  laser: { id: 'laser', label: 'Súng laser', short: 'LASER', icon: '⚡', color: '#f43f5e', duration: LASER_DURATION },
  life: { id: 'life', label: '+1 Mạng', short: '+1♥', icon: '♥', color: '#4ade80', duration: 0 }
}

export const POWERUP_LIST = Object.keys(POWERUPS)

// Brick color palette for normal (1 HP) neon rows and special types
export const BRICK_COLORS = {
  R: { fill: '#ff3b6b', glow: '#ff6b8f', border: '#9e173a' }, // Neon Red/Pink
  O: { fill: '#ff8a1f', glow: '#ffb35c', border: '#9e4d08' }, // Neon Orange
  Y: { fill: '#ffd426', glow: '#ffea75', border: '#9c7d00' }, // Neon Yellow
  G: { fill: '#22e584', glow: '#6ff7b0', border: '#0f7d46' }, // Neon Green
  C: { fill: '#19d3ff', glow: '#78e7ff', border: '#097191' }, // Neon Cyan
  B: { fill: '#4f7cff', glow: '#8ca9ff', border: '#213f9c' }, // Neon Blue
  P: { fill: '#b45cff', glow: '#d59cff', border: '#64219c' }, // Neon Purple
  S: { fill: '#cbd5e1', glow: '#f8fafc', border: '#64748b' }, // Armored Silver (2 HP)
  D: { fill: '#fbbf24', glow: '#fef08a', border: '#92400e' }, // Armored Gold (3 HP)
  X: { fill: '#475569', glow: '#94a3b8', border: '#1e293b' }  // Unbreakable Steel
}

// Legend:
// '.' = empty
// 'R','O','Y','G','C','B','P' = normal brick (1 HP)
// 'S' = silver armored brick (2 HP)
// 'D' = gold armored brick (3 HP)
// 'X' = unbreakable steel accent (not required to clear)
export const LEVELS = [
  {
    id: 1,
    name: 'Cầu vồng',
    rows: [
      'RRRRRRRRRR',
      'OOOOOOOOOO',
      'YYYYYYYYYY',
      'GGGGGGGGGG',
      'CCCCCCCCCC',
      'PPPPPPPPPP'
    ]
  },
  {
    id: 2,
    name: 'Kim tự tháp',
    rows: [
      '....DD....',
      '...OOOO...',
      '..YYYYYY..',
      '.GGGGGGGG.',
      'CCCCCCCCCC',
      'SS.BBBB.SS',
      'X..PPPP..X'
    ]
  },
  {
    id: 3,
    name: 'Trái tim',
    rows: [
      '.RR....RR.',
      'RRRR..RRRR',
      'RRDRRRRDRR',
      'RRRRRRRRRR',
      '.RRRRRRRR.',
      '..RROORR..',
      '...RRRR...',
      '....SS....'
    ]
  },
  {
    id: 4,
    name: 'Thành lũy',
    rows: [
      'SS..SS..SS',
      'SS..SS..SS',
      'CCCCCCCCCC',
      'B.BBBBBB.B',
      'B.DDDDDD.B',
      'B.BBBBBB.B',
      'X.SSSSSS.X'
    ]
  },
  {
    id: 5,
    name: 'Kim cương',
    rows: [
      '....CC....',
      '...CSSC...',
      '..CSDDCS..',
      '.CSDDDDCS.',
      '..CSDDCS..',
      '...CSSC...',
      '....CC....',
      'X...PP...X'
    ]
  },
  {
    id: 6,
    name: 'Tàu vũ trụ',
    rows: [
      '....DD....',
      '...CCCC...',
      '..CBBBBBC.',
      '.SBBPPBBS.',
      'SSBBBBBBSS',
      'X.O.YY.O.X',
      '..R....R..'
    ]
  },
  {
    id: 7,
    name: 'Mê cung',
    rows: [
      'GGGGGGGGGG',
      'X.SSSSSS.G',
      'G.C....S.G',
      'G.C.DD.S.G',
      'G.C....S.X',
      'G.CCCCCC.G',
      'SSSSSSSSSS'
    ]
  },
  {
    id: 8,
    name: 'Đồng hồ cát',
    rows: [
      'DDDDDDDDDD',
      '.OOOOOOOO.',
      '..YYYYYY..',
      '...SSSS...',
      '..XCCCCX..',
      '..GGGGGG..',
      '.BBBBBBBB.',
      'PPPPPPPPPP'
    ]
  },
  {
    id: 9,
    name: 'Pháo đài',
    rows: [
      'DD.XXXX.DD',
      'SS.DDDD.SS',
      'RR.SSSS.RR',
      'OO.CCCC.OO',
      'YY.BBBB.YY',
      'X..SSSS..X',
      'GG.PPPP.GG'
    ]
  },
  {
    id: 10,
    name: 'Vệ binh',
    rows: [
      '.DDDDDDDD.',
      'DSSSSSSSSD',
      'DSRDDDDRSD',
      'DSDDDDDDSD',
      'X.SSDDSS.X',
      '.OO.SS.OO.',
      '..X.PP.X..',
      'CC..RR..CC'
    ]
  },
  {id:11,name:'Sóng ngầm',rows:[
    'CC..SS..CC','BCCSDDSCCB','PBCCSSCCBP','.PBCCCCBP.','..PBBBBP..','X..PPPP..X','SS..XX..SS','.DD....DD.'
  ]},
  {id:12,name:'Đôi cánh',rows:[
    'R...SS...R','OR..DD..RO','YOR.SS.ROY','SYOR..ROYS','DSYO..OYSD','X.SYOOYS.X','..X.SS.X..','.SP....PS.'
  ]},
  {id:13,name:'Đài thiên văn',rows:[
    '...SDDS...','..SPPPPS..','.SPXCCXPS.','SPBCDDCBPS','SPBCDDCBPS','.SPXCCXPS.','..SPPPPS..','...SDDS...','SS......SS'
  ]},
  {id:14,name:'Thành phố đêm',rows:[
    '....DD....','.SS.DD.SS.','.DS.PP.SD.','BDSPCCPSDB','BDSXCCXSDB','SSSGGGGSSS','YSY.SS.YSY','XSX.DD.XSX','R.R....R.R'
  ]},
  {id:15,name:'Lõi mặt trời',rows:[
    'Y...RR...Y','.SSOOOOSS.','..YDDDDY..','.SDXYYXDS.','RODYYYYDOR','RODYYYYDOR','.SDXYYXDS.','..YDDDDY..','.SSOOOOSS.','Y...RR...Y'
  ]}
]

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v))
}

export function buildLevelBricks(levelNumber) {
  const idx = ((levelNumber - 1) % LEVELS.length + LEVELS.length) % LEVELS.length
  const def = LEVELS[idx]
  const bricks = []
  let nextId = 1

  for (let r = 0; r < def.rows.length; r++) {
    const row = def.rows[r]
    for (let c = 0; c < COLS && c < row.length; c++) {
      const ch = row[c]
      if (!ch || ch === '.' || ch === ' ') continue
      const x = GRID_PAD_X + c * (BRICK_W + BRICK_GAP)
      const y = GRID_TOP + r * (BRICK_H + BRICK_GAP)

      let type = 'normal'
      let hp = 1
      let maxHp = 1
      let breakable = true
      let points = 10

      if (ch === 'S') {
        type = 'silver'
        hp = 2
        maxHp = 2
        points = 25
      } else if (ch === 'D') {
        type = 'gold'
        hp = 3
        maxHp = 3
        points = 50
      } else if (ch === 'X') {
        type = 'steel'
        hp = Infinity
        maxHp = Infinity
        breakable = false
        points = 0
      }

      bricks.push({
        id: nextId++,
        row: r,
        col: c,
        x,
        y,
        w: BRICK_W,
        h: BRICK_H,
        code: ch,
        type,
        hp,
        maxHp,
        breakable,
        points
      })
    }
  }

  return { def, bricks }
}

export function countBreakable(bricks) {
  let count = 0
  for (let i = 0; i < bricks.length; i++) {
    if (bricks[i].breakable && bricks[i].hp > 0) count++
  }
  return count
}

function makeStuckBall(paddleX, speed, id) {
  return {
    id,
    x: paddleX,
    y: PADDLE_Y - PADDLE_H / 2 - BALL_R - 1,
    vx: 0,
    vy: 0,
    r: BALL_R,
    speed,
    stuck: true,
    trail: []
  }
}

export function freshGame({ mode = 'stages', difficulty = 'vua', level = 1 } = {}) {
  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.vua
  const safeMode = mode === 'endless' ? 'endless' : 'stages'
  const safeLevel = safeMode === 'stages'
    ? clamp(Math.floor(level) || 1, 1, LEVELS.length)
    : Math.max(1, Math.floor(level) || 1)

  const speedMult = safeMode === 'endless'
    ? 1 + (safeLevel - 1) * diff.endlessStep
    : 1 + (safeLevel - 1) * 0.03
  const ballSpeed = Math.round(diff.ballSpeed * speedMult)
  const { def, bricks } = buildLevelBricks(safeLevel)
  const paddleX = BOARD_W / 2

  return {
    mode: safeMode,
    difficulty: diff.id,
    level: safeLevel,
    levelName: def.name,
    status: 'playing', // 'playing' | 'cleared' | 'won' | 'gameover'
    score: 0,
    lives: diff.lives,
    combo: 0,
    bricksBroken: 0,
    ballSpeed,
    basePaddleW: diff.paddleW,
    dropChance: diff.dropChance,
    paddle: {
      x: paddleX,
      y: PADDLE_Y,
      w: diff.paddleW,
      h: PADDLE_H
    },
    balls: [makeStuckBall(paddleX, ballSpeed, 1)],
    bricks,
    powerups: [],
    lasers: [],
    timers: {
      wide: 0,
      fire: 0,
      laser: 0
    },
    laserCooldown: 0,
    nextEntityId: 10,
    events: []
  }
}

export function nextLevel(state) {
  const diff = DIFFICULTIES[state.difficulty] || DIFFICULTIES.vua
  const nextLv = state.level + 1
  if (state.mode === 'stages' && nextLv > LEVELS.length) {
    return { ...state, status: 'won', events: [] }
  }
  const speedMult = state.mode === 'endless'
    ? 1 + (nextLv - 1) * diff.endlessStep
    : 1 + (nextLv - 1) * 0.03
  const ballSpeed = Math.round(diff.ballSpeed * speedMult)
  const { def, bricks } = buildLevelBricks(nextLv)
  const paddleX = BOARD_W / 2

  return {
    ...state,
    level: nextLv,
    levelName: def.name,
    status: 'playing',
    combo: 0,
    ballSpeed,
    paddle: {
      x: paddleX,
      y: PADDLE_Y,
      w: state.basePaddleW,
      h: PADDLE_H
    },
    balls: [makeStuckBall(paddleX, ballSpeed, state.nextEntityId)],
    bricks,
    powerups: [],
    lasers: [],
    timers: { wide: 0, fire: 0, laser: 0 },
    laserCooldown: 0,
    nextEntityId: state.nextEntityId + 1,
    events: []
  }
}

export function launchBall(state, angle = -Math.PI / 2 + 0.24) {
  if (state.status !== 'playing') return { ...state, events: [] }
  let launched = false
  const clampedAngle = clamp(angle, -Math.PI + 0.35, -0.35)

  const balls = state.balls.map(b => {
    if (!b.stuck) return { ...b }
    launched = true
    const spd = b.speed || state.ballSpeed
    return {
      ...b,
      stuck: false,
      vx: Math.cos(clampedAngle) * spd,
      vy: Math.sin(clampedAngle) * spd
    }
  })

  if (!launched) return { ...state, events: [] }
  return {
    ...state,
    balls,
    events: [{ type: 'launch' }]
  }
}

export function applyPowerup(state, type) {
  if (!POWERUPS[type]) return { ...state, events: [] }

  const timers = { ...state.timers }
  let paddle = { ...state.paddle }
  let balls = state.balls.map(b => ({ ...b }))
  let lives = state.lives
  let nextEntityId = state.nextEntityId
  const events = [{ type: 'powerup', powerup: type }]

  if (type === 'wide') {
    timers.wide = WIDE_DURATION
    paddle.w = Math.min(156, Math.round(state.basePaddleW * 1.48))
    paddle.x = clamp(paddle.x, paddle.w / 2 + 4, BOARD_W - paddle.w / 2 - 4)
  } else if (type === 'fire') {
    timers.fire = FIRE_DURATION
  } else if (type === 'laser') {
    timers.laser = LASER_DURATION
  } else if (type === 'life') {
    lives = Math.min(MAX_LIVES, lives + 1)
  } else if (type === 'multi') {
    // Spawn 2 extra balls angled off the primary ball (up to MAX_BALLS)
    const source = balls.find(b => !b.stuck) || balls[0]
    if (source) {
      const spd = source.speed || state.ballSpeed
      const baseAngle = source.stuck
        ? -Math.PI / 2
        : Math.atan2(source.vy, source.vx)
      const offsets = [-0.36, 0.36]
      for (const delta of offsets) {
        if (balls.length >= MAX_BALLS) break
        let ang = baseAngle + delta
        // Ensure spawned balls aren't nearly horizontal
        if (Math.abs(Math.sin(ang)) < 0.25) {
          ang = -Math.PI / 2 + delta
        }
        balls.push({
          id: nextEntityId++,
          x: source.x,
          y: source.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: BALL_R,
          speed: spd,
          stuck: false,
          trail: []
        })
      }
      // If the source ball was stuck, launch it too so multi-ball immediately plays
      if (source.stuck) {
        const idx = balls.findIndex(b => b.id === source.id)
        if (idx >= 0) {
          balls[idx] = {
            ...balls[idx],
            stuck: false,
            vx: Math.cos(-Math.PI / 2) * spd,
            vy: Math.sin(-Math.PI / 2) * spd
          }
        }
      }
    }
  }

  return {
    ...state,
    paddle,
    balls,
    lives,
    timers,
    nextEntityId,
    events
  }
}

function normalizeBallVelocity(ball) {
  const spd = ball.speed
  const mag = Math.hypot(ball.vx, ball.vy) || 1
  let vx = (ball.vx / mag) * spd
  let vy = (ball.vy / mag) * spd
  const minVy = spd * 0.22
  if (Math.abs(vy) < minVy) {
    vy = (vy < 0 ? -1 : 1) * minVy
    const rem = Math.sqrt(Math.max(0, spd * spd - vy * vy))
    vx = (vx < 0 ? -1 : 1) * rem
  }
  ball.vx = vx
  ball.vy = vy
}

function pickPowerupType(rng) {
  const r = rng()
  // Weighted slightly so life is rarer and fun powerups are frequent
  if (r < 0.26) return 'wide'
  if (r < 0.52) return 'multi'
  if (r < 0.74) return 'fire'
  if (r < 0.92) return 'laser'
  return 'life'
}

export function stepGame(state, dt, paddleTargetX = null, opts = {}) {
  if (state.status !== 'playing' || !dt || dt <= 0) {
    return { ...state, events: [] }
  }

  const rng = opts.rng || Math.random
  const safeDt = Math.min(dt, 0.05)

  // Clone mutable copies for pure update
  let score = state.score
  let lives = state.lives
  let combo = state.combo
  let bricksBroken = state.bricksBroken
  let nextEntityId = state.nextEntityId
  let status = state.status
  const timers = { ...state.timers }
  let laserCooldown = state.laserCooldown
  const paddle = { ...state.paddle }
  const bricks = state.bricks.map(b => ({ ...b }))
  let balls = state.balls.map(b => ({ ...b, trail: b.trail ? b.trail.slice(-6) : [] }))
  const powerups = state.powerups.map(p => ({ ...p }))
  const lasers = state.lasers.map(l => ({ ...l }))
  const events = []

  // Update power-up timers
  if (timers.wide > 0) {
    timers.wide = Math.max(0, timers.wide - safeDt)
    if (timers.wide === 0) {
      paddle.w = state.basePaddleW
    }
  }
  if (timers.fire > 0) {
    timers.fire = Math.max(0, timers.fire - safeDt)
  }
  if (timers.laser > 0) {
    timers.laser = Math.max(0, timers.laser - safeDt)
  }

  // Move paddle toward target X
  if (typeof paddleTargetX === 'number' && Number.isFinite(paddleTargetX)) {
    const minX = paddle.w / 2 + 4
    const maxX = BOARD_W - paddle.w / 2 - 4
    paddle.x = clamp(paddleTargetX, minX, maxX)
  } else {
    const minX = paddle.w / 2 + 4
    const maxX = BOARD_W - paddle.w / 2 - 4
    paddle.x = clamp(paddle.x, minX, maxX)
  }

  // Keep stuck balls glued to paddle
  for (const b of balls) {
    if (b.stuck) {
      b.x = paddle.x
      b.y = paddle.y - paddle.h / 2 - b.r - 1
    }
  }

  // Helper to damage a brick
  function damageBrick(brick, instantDestroy) {
    if (!brick.breakable) {
      events.push({ type: 'steelHit', x: brick.x + brick.w / 2, y: brick.y + brick.h / 2, brickId: brick.id })
      return
    }
    brick.hp = instantDestroy ? 0 : brick.hp - 1
    if (brick.hp <= 0) {
      combo += 1
      bricksBroken += 1
      const mult = Math.min(4, 1 + Math.floor((combo - 1) / 4))
      const gained = brick.points * mult
      score += gained
      const cx = brick.x + brick.w / 2
      const cy = brick.y + brick.h / 2
      events.push({
        type: 'brickBreak',
        brickId: brick.id,
        x: cx,
        y: cy,
        w: brick.w,
        h: brick.h,
        code: brick.code,
        brickType: brick.type,
        gained,
        combo
      })
      if (rng() < state.dropChance) {
        powerups.push({
          id: nextEntityId++,
          type: pickPowerupType(rng),
          x: cx,
          y: cy,
          vy: POWERUP_FALL_SPEED,
          w: POWERUP_W,
          h: POWERUP_H
        })
      }
    } else {
      events.push({
        type: 'brickHit',
        brickId: brick.id,
        x: brick.x + brick.w / 2,
        y: brick.y + brick.h / 2,
        hp: brick.hp,
        code: brick.code
      })
    }
  }

  // Auto-fire lasers when laser powerup is active and at least one ball is in play
  const anyLaunched = balls.some(b => !b.stuck)
  if (timers.laser > 0 && anyLaunched) {
    laserCooldown -= safeDt
    if (laserCooldown <= 0) {
      laserCooldown = LASER_COOLDOWN
      const leftX = paddle.x - paddle.w / 2 + 8
      const rightX = paddle.x + paddle.w / 2 - 8
      const ly = paddle.y - paddle.h / 2 - 6
      lasers.push(
        { id: nextEntityId++, x: leftX, y: ly, vy: -LASER_SPEED },
        { id: nextEntityId++, x: rightX, y: ly, vy: -LASER_SPEED }
      )
      events.push({ type: 'laserFire' })
    }
  } else {
    laserCooldown = Math.max(0, laserCooldown - safeDt)
  }

  // Advance lasers
  for (let i = lasers.length - 1; i >= 0; i--) {
    const l = lasers[i]
    l.y += l.vy * safeDt
    if (l.y < 0) {
      lasers.splice(i, 1)
      continue
    }
    let hit = false
    for (let j = 0; j < bricks.length; j++) {
      const br = bricks[j]
      if (br.hp <= 0) continue
      if (l.x >= br.x && l.x <= br.x + br.w && l.y <= br.y + br.h && l.y + 12 >= br.y) {
        damageBrick(br, false)
        hit = true
        break
      }
    }
    if (hit) lasers.splice(i, 1)
  }

  // Sub-step ball physics for crisp collision without tunneling
  const maxStepDist = 4
  const maxSpeed = balls.reduce((m, b) => Math.max(m, b.stuck ? 0 : Math.hypot(b.vx, b.vy)), 0)
  const subSteps = Math.max(1, Math.ceil((maxSpeed * safeDt) / maxStepDist))
  const subDt = safeDt / subSteps
  const isFire = timers.fire > 0

  for (let s = 0; s < subSteps; s++) {
    for (const b of balls) {
      if (b.stuck) continue
      b.x += b.vx * subDt
      b.y += b.vy * subDt

      // Wall collisions
      if (b.x - b.r <= 0) {
        b.x = b.r
        b.vx = Math.abs(b.vx)
        events.push({ type: 'wallHit', x: b.x, y: b.y })
      } else if (b.x + b.r >= BOARD_W) {
        b.x = BOARD_W - b.r
        b.vx = -Math.abs(b.vx)
        events.push({ type: 'wallHit', x: b.x, y: b.y })
      }
      if (b.y - b.r <= 0) {
        b.y = b.r
        b.vy = Math.abs(b.vy)
        events.push({ type: 'wallHit', x: b.x, y: b.y })
      }

      // Paddle collision
      const pLeft = paddle.x - paddle.w / 2
      const pRight = paddle.x + paddle.w / 2
      const pTop = paddle.y - paddle.h / 2
      const pBottom = paddle.y + paddle.h / 2

      if (
        b.vy > 0 &&
        b.x + b.r >= pLeft &&
        b.x - b.r <= pRight &&
        b.y + b.r >= pTop &&
        b.y - b.r <= pBottom
      ) {
        const hitOffset = clamp((b.x - paddle.x) / (paddle.w / 2), -1, 1)
        // Angle ranges from -155 deg (left) to -90 deg (center) to -25 deg (right)
        const maxTilt = Math.PI * 0.36
        const bounceAngle = -Math.PI / 2 + hitOffset * maxTilt
        const spd = b.speed || state.ballSpeed
        b.vx = Math.cos(bounceAngle) * spd
        b.vy = Math.sin(bounceAngle) * spd
        b.y = pTop - b.r - 0.1
        combo = 0
        events.push({ type: 'paddleHit', x: b.x, y: pTop, offset: hitOffset })
      }

      // Brick collisions
      for (let j = 0; j < bricks.length; j++) {
        const br = bricks[j]
        if (br.hp <= 0) continue

        const closestX = clamp(b.x, br.x, br.x + br.w)
        const closestY = clamp(b.y, br.y, br.y + br.h)
        const dx = b.x - closestX
        const dy = b.y - closestY
        if (dx * dx + dy * dy > b.r * b.r) continue

        if (isFire && br.breakable) {
          // Fireball pierces right through breakable bricks without bouncing!
          damageBrick(br, true)
          continue
        }

        // Determine reflection axis
        const overlapLeft = b.x + b.r - br.x
        const overlapRight = br.x + br.w - (b.x - b.r)
        const overlapTop = b.y + b.r - br.y
        const overlapBottom = br.y + br.h - (b.y - b.r)
        const minXOverlap = Math.min(overlapLeft, overlapRight)
        const minYOverlap = Math.min(overlapTop, overlapBottom)

        if (minXOverlap < minYOverlap) {
          b.vx = overlapLeft < overlapRight ? -Math.abs(b.vx) : Math.abs(b.vx)
          b.x += overlapLeft < overlapRight ? -minXOverlap - 0.1 : minXOverlap + 0.1
        } else {
          b.vy = overlapTop < overlapBottom ? -Math.abs(b.vy) : Math.abs(b.vy)
          b.y += overlapTop < overlapBottom ? -minYOverlap - 0.1 : minYOverlap + 0.1
        }
        normalizeBallVelocity(b)
        damageBrick(br, false)
        break // One reflection per ball per substep for stability
      }
    }
  }

  // Record ball trail positions once per frame
  for (const b of balls) {
    if (!b.stuck) {
      b.trail.push({ x: b.x, y: b.y })
      if (b.trail.length > 7) b.trail.shift()
    }
  }

  // Remove destroyed bricks
  const remainingBricks = bricks.filter(br => br.hp > 0)

  // Advance falling power-ups & check paddle pickup
  const pLeft = paddle.x - paddle.w / 2
  const pRight = paddle.x + paddle.w / 2
  const pTop = paddle.y - paddle.h / 2
  const pBottom = paddle.y + paddle.h / 2
  const collectedTypes = []

  for (let i = powerups.length - 1; i >= 0; i--) {
    const p = powerups[i]
    p.y += p.vy * safeDt
    if (
      p.x + p.w / 2 >= pLeft &&
      p.x - p.w / 2 <= pRight &&
      p.y + p.h / 2 >= pTop &&
      p.y - p.h / 2 <= pBottom
    ) {
      collectedTypes.push(p.type)
      powerups.splice(i, 1)
    } else if (p.y - p.h / 2 > BOARD_H + 16) {
      powerups.splice(i, 1)
    }
  }

  // Filter out balls that fell below bottom edge
  balls = balls.filter(b => b.y - b.r <= BOARD_H + 6)

  // Build intermediate state so applyPowerup can run cleanly on pickups
  let nextState = {
    ...state,
    score,
    lives,
    combo,
    bricksBroken,
    paddle,
    balls,
    bricks: remainingBricks,
    powerups,
    lasers,
    timers,
    laserCooldown,
    nextEntityId,
    status,
    events
  }

  for (const pType of collectedTypes) {
    const applied = applyPowerup(nextState, pType)
    nextState = {
      ...applied,
      events: [...nextState.events, ...applied.events]
    }
  }

  // Check level clear
  if (countBreakable(nextState.bricks) === 0) {
    const bonus = 250 * nextState.level
    nextState.score += bonus
    if (nextState.mode === 'stages' && nextState.level >= LEVELS.length) {
      nextState.status = 'won'
      nextState.events.push({ type: 'victory', level: nextState.level, bonus })
    } else {
      nextState.status = 'cleared'
      nextState.events.push({ type: 'levelClear', level: nextState.level, bonus })
    }
    return nextState
  }

  // Check life loss if all balls fell
  if (nextState.balls.length === 0) {
    nextState.lives = Math.max(0, nextState.lives - 1)
    nextState.combo = 0
    nextState.timers = { wide: 0, fire: 0, laser: 0 }
    nextState.lasers = []
    nextState.paddle = {
      ...nextState.paddle,
      w: nextState.basePaddleW,
      x: clamp(nextState.paddle.x, nextState.basePaddleW / 2 + 4, BOARD_W - nextState.basePaddleW / 2 - 4)
    }
    if (nextState.lives <= 0) {
      nextState.status = 'gameover'
      nextState.events.push({ type: 'gameover' })
    } else {
      nextState.balls = [makeStuckBall(nextState.paddle.x, nextState.ballSpeed, nextState.nextEntityId)]
      nextState.nextEntityId += 1
      nextState.events.push({ type: 'lifeLost', livesLeft: nextState.lives })
    }
  }

  return nextState
}
