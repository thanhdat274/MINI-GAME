export const WIDTH = 360
export const HEIGHT = 540
export const COLS = 7
export const TOP_PAD = 40
export const CELL_W = WIDTH / COLS
export const CELL_H = 48
export const MAX_ROW = 8
export const LAUNCH_Y = HEIGHT - 26
export const BALL_R = 6.5
export const BALL_SPEED = 560
export const LAUNCH_INTERVAL = 0.065

export const MODES = {
  classic: {
    id: 'classic',
    label: 'Cổ điển',
    hpScale: 1,
    minBricks: 2,
    maxBricks: 5,
    doubleChance: 0.14,
    bombChance: 0.08,
    laserChance: 0.08,
  },
  hard: {
    id: 'hard',
    label: 'Khó',
    hpScale: 1.35,
    minBricks: 3,
    maxBricks: 6,
    doubleChance: 0.3,
    bombChance: 0.09,
    laserChance: 0.09,
  },
}

export function brickRect(col, row) {
  const pad = 3
  return {
    x: col * CELL_W + pad,
    y: TOP_PAD + row * CELL_H + pad,
    w: CELL_W - pad * 2,
    h: CELL_H - pad * 2,
  }
}

export function pickupCenter(col, row) {
  return {
    x: col * CELL_W + CELL_W / 2,
    y: TOP_PAD + row * CELL_H + CELL_H / 2,
  }
}

function spawnRow(turn, cfg, nextId, rng = Math.random) {
  const bricks = []
  const pickups = []
  const cols = Array.from({ length: COLS }, (_, i) => i)
  // Shuffle columns
  for (let i = cols.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[cols[i], cols[j]] = [cols[j], cols[i]]
  }

  // Always spawn one +1 pickup in a random column
  const pickupCol = cols.pop()
  let id = nextId
  pickups.push({ id: id++, col: pickupCol, row: 1 })

  const countRange = cfg.maxBricks - cfg.minBricks + 1
  const count = Math.min(cols.length, cfg.minBricks + Math.floor(rng() * countRange))
  const baseHp = Math.max(1, Math.round(turn * cfg.hpScale))

  for (let i = 0; i < count; i++) {
    const col = cols[i]
    const isDouble = turn >= 3 && rng() < cfg.doubleChance
    const hp = isDouble ? baseHp * 2 : baseHp
    let kind = 'normal'
    if (turn >= 2) {
      const kr = rng()
      if (kr < cfg.bombChance) kind = 'bomb'
      else if (kr < cfg.bombChance + cfg.laserChance) kind = 'laser'
    }
    bricks.push({ id: id++, col, row: 1, hp, maxHp: hp, kind })
  }

  return { bricks, pickups, nextId: id }
}

export function createGame(mode = 'classic', rng = Math.random) {
  const cfg = MODES[mode] || MODES.classic
  const { bricks, pickups, nextId } = spawnRow(1, cfg, 1, rng)
  return {
    mode: cfg.id,
    status: 'aiming', // 'aiming' | 'shooting' | 'over'
    turn: 1,
    ballCount: 1,
    pendingPickups: 0,
    launchX: WIDTH / 2,
    nextLaunchX: null,
    aimAngle: -Math.PI / 2,
    bricks,
    pickups,
    balls: [],
    effects: [],
    pendingBalls: 0,
    launchTimer: 0,
    fastForward: false,
    nextId,
  }
}

export function clampAimAngle(angle) {
  return Math.max(-Math.PI + 0.16, Math.min(-0.16, angle))
}

export function shootBalls(state, angle) {
  if (state.status !== 'aiming') return state
  const aimAngle = clampAimAngle(angle)
  return {
    ...state,
    status: 'shooting',
    aimAngle,
    balls: [],
    pendingBalls: state.ballCount,
    launchTimer: 0,
    nextLaunchX: null,
    pendingPickups: 0,
    fastForward: false,
  }
}

function stepPhysics(state, dt, events) {
  const balls = state.balls.map((b) => ({ ...b }))
  let pendingBalls = state.pendingBalls
  let launchTimer = state.launchTimer - dt
  let nextLaunchX = state.nextLaunchX
  let pendingPickups = state.pendingPickups

  // Launch queued balls
  while (pendingBalls > 0 && launchTimer <= 0) {
    balls.push({
      x: state.launchX,
      y: LAUNCH_Y,
      vx: Math.cos(state.aimAngle) * BALL_SPEED,
      vy: Math.sin(state.aimAngle) * BALL_SPEED,
      active: true,
    })
    pendingBalls -= 1
    launchTimer += LAUNCH_INTERVAL
  }

  const bricks = state.bricks.map((b) => ({ ...b }))
  const pickups = state.pickups.slice()
  const effects = (state.effects || [])
    .map((ef) => ({ ...ef, ttl: ef.ttl - dt }))
    .filter((ef) => ef.ttl > 0)

  const resolveDestroyed = () => {
    const explodedIds = new Set()
    let changed = true
    while (changed) {
      changed = false
      for (let i = bricks.length - 1; i >= 0; i--) {
        const b = bricks[i]
        if (b.hp <= 0) {
          bricks.splice(i, 1)
          events.brokeBrick = true
          if (b.kind === 'bomb' && !explodedIds.has(b.id)) {
            explodedIds.add(b.id)
            events.bomb = true
            effects.push({ type: 'bomb', col: b.col, row: b.row, ttl: 0.28 })
            const dmg = Math.max(2, b.maxHp || 2)
            for (const other of bricks) {
              if (Math.abs(other.col - b.col) <= 1 && Math.abs(other.row - b.row) <= 1) {
                other.hp -= dmg
              }
            }
            changed = true
          }
        }
      }
    }
  }

  for (const ball of balls) {
    if (!ball.active) continue
    ball.x += ball.vx * dt
    ball.y += ball.vy * dt

    // Wall collisions
    if (ball.x - BALL_R < 0) {
      ball.x = BALL_R
      ball.vx = Math.abs(ball.vx)
    } else if (ball.x + BALL_R > WIDTH) {
      ball.x = WIDTH - BALL_R
      ball.vx = -Math.abs(ball.vx)
    }
    if (ball.y - BALL_R < TOP_PAD) {
      ball.y = TOP_PAD + BALL_R
      ball.vy = Math.abs(ball.vy)
    }

    // Prevent near-horizontal infinite bounce
    if (Math.abs(ball.vy) < 28) {
      ball.vy = ball.vy >= 0 ? 28 : -28
    }

    // Pickup collision
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickupCenter(pickups[i].col, pickups[i].row)
      const dx = ball.x - p.x
      const dy = ball.y - p.y
      if (dx * dx + dy * dy <= (BALL_R + 11) * (BALL_R + 11)) {
        pickups.splice(i, 1)
        pendingPickups += 1
        events.pickup = true
      }
    }

    // Brick collision
    for (let i = bricks.length - 1; i >= 0; i--) {
      const br = bricks[i]
      const r = brickRect(br.col, br.row)
      const nx = Math.max(r.x, Math.min(ball.x, r.x + r.w))
      const ny = Math.max(r.y, Math.min(ball.y, r.y + r.h))
      const dx = ball.x - nx
      const dy = ball.y - ny
      if (dx * dx + dy * dy <= BALL_R * BALL_R) {
        const overlapX = Math.min(Math.abs(ball.x - r.x), Math.abs(ball.x - (r.x + r.w)))
        const overlapY = Math.min(Math.abs(ball.y - r.y), Math.abs(ball.y - (r.y + r.h)))
        if (Math.abs(dx) > Math.abs(dy) || (dx === 0 && dy === 0 && overlapX < overlapY)) {
          ball.vx = -ball.vx
        } else {
          ball.vy = -ball.vy
        }
        br.hp -= 1
        events.hitBrick = true
        if (br.kind === 'laser') {
          events.laser = true
          effects.push({ type: 'laser', row: br.row, ttl: 0.18 })
          for (const other of bricks) {
            if (other.id !== br.id && other.row === br.row) {
              other.hp -= 1
            }
          }
        }
        resolveDestroyed()
        break
      }
    }

    // Bottom landing
    if (ball.y >= LAUNCH_Y && ball.vy > 0) {
      ball.active = false
      ball.y = LAUNCH_Y
      if (nextLaunchX === null) {
        nextLaunchX = Math.max(BALL_R + 8, Math.min(WIDTH - BALL_R - 8, ball.x))
      }
    }
  }

  return {
    ...state,
    balls: balls.filter((b) => b.active),
    pendingBalls,
    launchTimer: Math.max(0, launchTimer),
    nextLaunchX,
    pendingPickups,
    bricks,
    pickups,
    effects,
  }
}

export function stepGame(state, dt, rng = Math.random) {
  const events = {
    hitBrick: false,
    brokeBrick: false,
    bomb: false,
    laser: false,
    pickup: false,
    turnEnd: false,
    gameOver: false,
  }
  if (state.status !== 'shooting') {
    return { state, events }
  }

  const clampedDt = Math.min(Math.max(dt, 0), 0.04)
  const substeps = state.fastForward ? 4 : 2
  const subDt = (clampedDt * (state.fastForward ? 2 : 1)) / substeps

  let next = state
  for (let i = 0; i < substeps; i++) {
    next = stepPhysics(next, subDt, events)
    if (next.pendingBalls === 0 && next.balls.length === 0) break
  }

  // Check if volley finished
  if (next.pendingBalls === 0 && next.balls.length === 0) {
    const cfg = MODES[next.mode] || MODES.classic
    const nextTurn = next.turn + 1
    const shiftedBricks = next.bricks.map((b) => ({ ...b, row: b.row + 1 }))
    const shiftedPickups = next.pickups
      .map((p) => ({ ...p, row: p.row + 1 }))
      .filter((p) => p.row < MAX_ROW)

    const hitBottom = shiftedBricks.some((b) => b.row >= MAX_ROW)
    const spawned = spawnRow(nextTurn, cfg, next.nextId, rng)

    events.turnEnd = true
    if (hitBottom) {
      events.gameOver = true
    }

    next = {
      ...next,
      status: hitBottom ? 'over' : 'aiming',
      turn: hitBottom ? next.turn : nextTurn,
      ballCount: next.ballCount + next.pendingPickups,
      pendingPickups: 0,
      launchX: next.nextLaunchX ?? next.launchX,
      nextLaunchX: null,
      bricks: hitBottom ? shiftedBricks : [...shiftedBricks, ...spawned.bricks],
      pickups: hitBottom ? shiftedPickups : [...shiftedPickups, ...spawned.pickups],
      nextId: spawned.nextId,
      fastForward: false,
    }
  }

  return { state: next, events }
}
