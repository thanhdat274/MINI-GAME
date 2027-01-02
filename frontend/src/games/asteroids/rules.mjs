export const WIDTH = 440
export const HEIGHT = 480

export const MODES = [
  ['classic', 'Cổ điển', 'Dọn sạch thiên thạch để qua màn mới'],
  ['endless', 'Vô tận', 'Thiên thạch xuất hiện liên tục không ngừng'],
]

export const MODE_LABELS = {
  classic: 'Cổ điển',
  endless: 'Vô tận',
}

export const ASTEROID_RADIUS = {
  large: 32,
  medium: 19,
  small: 11,
}

export const ASTEROID_POINTS = {
  large: 20,
  medium: 50,
  small: 100,
}

export const UFO_POINTS = 200

export const POWERUP_DURATION = {
  triple: 8,
  shield: 6,
}

export function wrapPos(x, y) {
  let nx = x
  let ny = y
  if (nx < 0) nx += WIDTH
  else if (nx > WIDTH) nx -= WIDTH
  if (ny < 0) ny += HEIGHT
  else if (ny > HEIGHT) ny -= HEIGHT
  return { x: nx, y: ny }
}

export function createAsteroid(size = 'large', x, y, speedScale = 1, rng = Math.random) {
  const radius = ASTEROID_RADIUS[size]
  const angle = rng() * Math.PI * 2
  const baseSpeed = size === 'large' ? 48 : size === 'medium' ? 78 : 112
  const speed = (baseSpeed + rng() * 35) * speedScale
  const verts = []
  const count = 9
  for (let i = 0; i < count; i++) {
    verts.push(0.74 + rng() * 0.42)
  }
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    size,
    radius,
    verts,
    rot: rng() * Math.PI * 2,
    rotSpeed: (rng() - 0.5) * 1.8,
  }
}

export function spawnWave(level, shipX, shipY, rng = Math.random) {
  const count = Math.min(9, 3 + level)
  const speedScale = 1 + (level - 1) * 0.1
  const list = []
  for (let i = 0; i < count; i++) {
    let x = 0
    let y = 0
    for (let tries = 0; tries < 20; tries++) {
      x = rng() * WIDTH
      y = rng() * HEIGHT
      if (Math.hypot(x - shipX, y - shipY) > 120) break
    }
    list.push(createAsteroid('large', x, y, speedScale, rng))
  }
  return list
}

export function createGame(mode = 'classic', rng = Math.random) {
  const ship = {
    x: WIDTH / 2,
    y: HEIGHT / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: 12,
    invuln: 2.0,
    thrusting: false,
  }
  return {
    mode,
    status: 'playing',
    score: 0,
    lives: 3,
    level: 1,
    ship,
    bullets: [],
    asteroids: spawnWave(1, ship.x, ship.y, rng),
    ufo: null,
    ufoTimer: 12,
    ufoBullets: [],
    powerups: [],
    tripleTimer: 0,
    shieldTimer: 0,
    fireCooldown: 0,
    spawnTimer: 4.5,
    time: 0,
  }
}

export function fireBullet(state) {
  const isTriple = (state.tripleTimer || 0) > 0
  const maxBullets = isTriple ? 15 : 8
  if (state.status !== 'playing' || state.fireCooldown > 0 || state.bullets.length >= maxBullets) {
    return { state, fired: false }
  }
  const { ship } = state
  const speed = 380
  const angles = isTriple ? [ship.angle, ship.angle - 0.22, ship.angle + 0.22] : [ship.angle]
  const newBullets = angles.map(ang => ({
    x: ship.x + Math.cos(ang) * (ship.radius + 4),
    y: ship.y + Math.sin(ang) * (ship.radius + 4),
    vx: Math.cos(ang) * speed + ship.vx * 0.25,
    vy: Math.sin(ang) * speed + ship.vy * 0.25,
    life: 1.05,
  }))
  return {
    state: {
      ...state,
      bullets: [...state.bullets, ...newBullets],
      fireCooldown: 0.19,
    },
    fired: true,
  }
}

export function stepGame(state, input = {}, dt = 0.016, rng = Math.random) {
  if (state.status !== 'playing') {
    return {
      state,
      events: { shot: false, hit: false, ufoHit: false, shipHit: false, shieldBreak: false, powerup: null, levelUp: false },
    }
  }

  const clampedDt = Math.min(dt, 0.05)
  const events = { shot: false, hit: false, ufoHit: false, shipHit: false, shieldBreak: false, powerup: null, levelUp: false }

  let cur = {
    ...state,
    fireCooldown: Math.max(0, state.fireCooldown - clampedDt),
    tripleTimer: Math.max(0, (state.tripleTimer || 0) - clampedDt),
    shieldTimer: Math.max(0, (state.shieldTimer || 0) - clampedDt),
    time: state.time + clampedDt,
  }

  // Ship controls
  const rotSpeed = 4.2
  let angle = cur.ship.angle
  if (input.left) angle -= rotSpeed * clampedDt
  if (input.right) angle += rotSpeed * clampedDt

  let vx = cur.ship.vx
  let vy = cur.ship.vy
  const thrusting = Boolean(input.thrust)
  if (thrusting) {
    const accel = 260
    vx += Math.cos(angle) * accel * clampedDt
    vy += Math.sin(angle) * accel * clampedDt
  }
  const drag = Math.pow(0.985, clampedDt * 60)
  vx *= drag
  vy *= drag
  const maxSpeed = 270
  const spd = Math.hypot(vx, vy)
  if (spd > maxSpeed) {
    vx = (vx / spd) * maxSpeed
    vy = (vy / spd) * maxSpeed
  }

  const wrappedShip = wrapPos(cur.ship.x + vx * clampedDt, cur.ship.y + vy * clampedDt)
  cur = {
    ...cur,
    ship: {
      ...cur.ship,
      x: wrappedShip.x,
      y: wrappedShip.y,
      vx,
      vy,
      angle,
      thrusting,
      invuln: Math.max(0, cur.ship.invuln - clampedDt),
    },
  }

  if (input.fire) {
    const res = fireBullet(cur)
    cur = res.state
    if (res.fired) events.shot = true
  }

  // Move bullets
  const bullets = []
  for (const b of cur.bullets) {
    const life = b.life - clampedDt
    if (life <= 0) continue
    const pos = wrapPos(b.x + b.vx * clampedDt, b.y + b.vy * clampedDt)
    bullets.push({ ...b, x: pos.x, y: pos.y, life })
  }

  // Move asteroids
  let asteroids = cur.asteroids.map(a => {
    const pos = wrapPos(a.x + a.vx * clampedDt, a.y + a.vy * clampedDt)
    return { ...a, x: pos.x, y: pos.y, rot: a.rot + a.rotSpeed * clampedDt }
  })

  // UFO spawning, movement, and firing
  let ufo = cur.ufo || null
  let ufoTimer = cur.ufoTimer ?? 12
  let ufoBullets = []
  for (const ub of cur.ufoBullets || []) {
    const life = ub.life - clampedDt
    const nx = ub.x + ub.vx * clampedDt
    const ny = ub.y + ub.vy * clampedDt
    if (life > 0 && nx >= -10 && nx <= WIDTH + 10 && ny >= -10 && ny <= HEIGHT + 10) {
      ufoBullets.push({ ...ub, x: nx, y: ny, life })
    }
  }

  if (!ufo) {
    ufoTimer -= clampedDt
    if (ufoTimer <= 0) {
      const fromLeft = rng() < 0.5
      ufo = {
        x: fromLeft ? -18 : WIDTH + 18,
        y: 55 + rng() * (HEIGHT - 110),
        vx: fromLeft ? 78 : -78,
        radius: 16,
        fireTimer: 1.5,
      }
      ufoTimer = 14 + rng() * 8
    }
  } else {
    const nx = ufo.x + ufo.vx * clampedDt
    const ny = Math.max(30, Math.min(HEIGHT - 30, ufo.y + Math.sin(cur.time * 2.6) * 30 * clampedDt))
    if (nx < -32 || nx > WIDTH + 32) {
      ufo = null
    } else {
      let fireTimer = ufo.fireTimer - clampedDt
      if (fireTimer <= 0) {
        const aim = Math.atan2(cur.ship.y - ny, cur.ship.x - nx) + (rng() - 0.5) * 0.24
        const spd = 215
        ufoBullets.push({
          x: nx,
          y: ny,
          vx: Math.cos(aim) * spd,
          vy: Math.sin(aim) * spd,
          life: 2.5,
        })
        fireTimer = 1.8
      }
      ufo = { ...ufo, x: nx, y: ny, fireTimer }
    }
  }

  // Bullet-asteroid and bullet-UFO collisions
  let score = cur.score
  const survivingBullets = []
  const spawnedAsteroids = []
  const hitAsteroidIdx = new Set()
  let powerups = (cur.powerups || [])
    .map(p => ({ ...p, life: p.life - clampedDt }))
    .filter(p => p.life > 0)

  for (const b of bullets) {
    let hit = false
    if (ufo && Math.hypot(b.x - ufo.x, b.y - ufo.y) < ufo.radius + 4) {
      hit = true
      ufo = null
      score += UFO_POINTS
      events.hit = true
      events.ufoHit = true
    }
    if (!hit) {
      for (let i = 0; i < asteroids.length; i++) {
        if (hitAsteroidIdx.has(i)) continue
        const a = asteroids[i]
        if (Math.hypot(b.x - a.x, b.y - a.y) < a.radius + 3) {
          hit = true
          hitAsteroidIdx.add(i)
          events.hit = true
          score += ASTEROID_POINTS[a.size]
          if (a.size === 'large') {
            spawnedAsteroids.push(createAsteroid('medium', a.x, a.y, 1, rng))
            spawnedAsteroids.push(createAsteroid('medium', a.x, a.y, 1, rng))
            if (rng() < 0.3) {
              powerups.push({
                x: a.x,
                y: a.y,
                type: rng() < 0.5 ? 'triple' : 'shield',
                radius: 12,
                life: 9,
              })
            }
          } else if (a.size === 'medium') {
            spawnedAsteroids.push(createAsteroid('small', a.x, a.y, 1, rng))
            spawnedAsteroids.push(createAsteroid('small', a.x, a.y, 1, rng))
          }
          break
        }
      }
    }
    if (!hit) survivingBullets.push(b)
  }

  if (hitAsteroidIdx.size > 0) {
    asteroids = asteroids.filter((_, idx) => !hitAsteroidIdx.has(idx)).concat(spawnedAsteroids)
  }

  // Ship collects powerups
  let tripleTimer = cur.tripleTimer
  let shieldTimer = cur.shieldTimer
  let ship = cur.ship
  const remainingPowerups = []
  for (const p of powerups) {
    if (Math.hypot(ship.x - p.x, ship.y - p.y) < ship.radius + p.radius + 2) {
      if (p.type === 'triple') tripleTimer = POWERUP_DURATION.triple
      else if (p.type === 'shield') shieldTimer = POWERUP_DURATION.shield
      events.powerup = p.type
    } else {
      remainingPowerups.push(p)
    }
  }
  powerups = remainingPowerups

  // Ship-hazard collisions (asteroids, UFO, UFO lasers)
  let lives = cur.lives
  let status = cur.status

  if (ship.invuln <= 0) {
    let collided = false
    for (const a of asteroids) {
      if (Math.hypot(ship.x - a.x, ship.y - a.y) < a.radius + ship.radius - 3) {
        collided = true
        break
      }
    }
    if (!collided && ufo && Math.hypot(ship.x - ufo.x, ship.y - ufo.y) < ufo.radius + ship.radius - 2) {
      collided = true
      ufo = null
    }
    if (!collided) {
      const idx = ufoBullets.findIndex(ub => Math.hypot(ship.x - ub.x, ship.y - ub.y) < ship.radius + 3)
      if (idx !== -1) {
        collided = true
        ufoBullets = ufoBullets.filter((_, i) => i !== idx)
      }
    }

    if (collided) {
      if (shieldTimer > 0) {
        shieldTimer = 0
        ship = { ...ship, invuln: 1.0 }
        events.shieldBreak = true
      } else {
        lives -= 1
        events.shipHit = true
        if (lives <= 0) {
          status = 'over'
        } else {
          ship = {
            ...ship,
            x: WIDTH / 2,
            y: HEIGHT / 2,
            vx: 0,
            vy: 0,
            angle: -Math.PI / 2,
            invuln: 2.2,
          }
        }
      }
    }
  }

  // Level progression / Endless spawning
  let level = cur.level
  let spawnTimer = cur.spawnTimer

  if (status === 'playing') {
    if (cur.mode === 'classic') {
      if (asteroids.length === 0) {
        level += 1
        events.levelUp = true
        asteroids = spawnWave(level, ship.x, ship.y, rng)
        ship = { ...ship, invuln: Math.max(ship.invuln, 1.5) }
      }
    } else {
      spawnTimer -= clampedDt
      if (asteroids.length === 0 || (spawnTimer <= 0 && asteroids.length < 12)) {
        const edge = Math.floor(rng() * 4)
        const ax = edge === 0 ? 0 : edge === 1 ? WIDTH : rng() * WIDTH
        const ay = edge === 2 ? 0 : edge === 3 ? HEIGHT : rng() * HEIGHT
        const speedScale = 1 + Math.min(0.8, score / 4000)
        asteroids.push(createAsteroid('large', ax, ay, speedScale, rng))
        spawnTimer = Math.max(2.0, 4.5 - score / 2500)
      }
    }
  }

  return {
    state: {
      ...cur,
      status,
      score,
      lives,
      level,
      ship,
      bullets: survivingBullets,
      asteroids,
      ufo,
      ufoTimer,
      ufoBullets,
      powerups,
      tripleTimer,
      shieldTimer,
      spawnTimer,
    },
    events,
  }
}
