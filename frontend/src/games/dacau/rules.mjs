// Pure JS physics & game logic for "Đá cầu" (Vietnamese Shuttlecock Kicking)
// No React or DOM dependencies.

export const COURT_W = 800
export const COURT_H = 500
export const GROUND_Y = 440
export const CEILING_Y = 24

export const NET_X = COURT_W / 2
export const NET_H = 126
export const NET_TOP_Y = GROUND_Y - NET_H
export const NET_HALF_W = 6

export const PLAYER_R = 26
export const PLAYER_SPEED = 380
export const SHUTTLE_R = 13

// Authentic shuttlecock aerodynamics: strong quadratic drag + light linear drag
// causes fast initial launch, sharp parabolic/steep arc, and clean nose-down drop.
export const GRAVITY = 740
export const DRAG_QUAD = 0.00225
export const DRAG_LIN = 0.52
export const MAX_FALL_SPEED = 480

export const WIN_SCORE = 11
export const WIN_SCORES = [11, 21]

// Phải hơn 2 điểm mới thắng; giằng co quá mốc 4 điểm thì ai tới trước là thắng (21 thì dừng ở 25).
export function duelWinner([a, b], winScore) {
  const top = Math.max(a, b)
  if (top < winScore || (Math.abs(a - b) < 2 && top < winScore + 4)) return null
  return a > b ? 0 : 1
}
export const SERVE_PAUSE = 1.05

export const KICK_TYPES = {
  foot: {
    id: 'foot',
    name: 'Đá mu',
    reach: 78,
    offsetY: -28,
    cooldown: 0.24,
    duration: 0.22,
    basePoints: 1,
  },
  knee: {
    id: 'knee',
    name: 'Đỡ gối',
    reach: 90,
    offsetY: -46,
    cooldown: 0.22,
    duration: 0.22,
    basePoints: 1,
  },
  // Đánh đầu: vùng chạm hẹp ngay trên đỉnh đầu, đổi lại được điểm như móc cầu mà ít lộn nhào.
  head: {
    id: 'head',
    name: 'Đánh đầu',
    reach: 44,
    offsetY: -98,
    cooldown: 0.26,
    duration: 0.24,
    basePoints: 2,
  },
  overhead: {
    id: 'overhead',
    name: 'Móc cầu',
    reach: 84,
    offsetY: -72,
    cooldown: 0.36,
    duration: 0.32,
    basePoints: 2,
  },
}

export const DIFFICULTIES = {
  de: {
    id: 'de',
    name: 'Dễ',
    speedFactor: 0.62,
    reactionDelay: 0.24,
    aimError: 54,
    overheadChance: 0.12,
    kneeChance: 0.48,
  },
  vua: {
    id: 'vua',
    name: 'Vừa',
    speedFactor: 0.84,
    reactionDelay: 0.12,
    aimError: 26,
    overheadChance: 0.32,
    kneeChance: 0.34,
  },
  master: {id:'master',name:'Cao thủ',speedFactor:1.08,reactionDelay:0.025,aimError:5,overheadChance:0.64,kneeChance:0.24},
  kho: {
    id: 'kho',
    name: 'Khó',
    speedFactor: 1.02,
    reactionDelay: 0.04,
    aimError: 8,
    overheadChance: 0.56,
    kneeChance: 0.22,
  },
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v
}

function nextRand(seed) {
  // Mulberry32 step (deterministic pure PRNG)
  const s = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(s ^ (s >>> 15), 1 | s)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return {
    seed: s,
    value: ((t ^ (t >>> 14)) >>> 0) / 4294967296,
  }
}

export function playerBounds(mode, playerIdx) {
  if (mode === 'juggle') {
    return { minX: 38, maxX: COURT_W - 38 }
  }
  if (playerIdx === 0) {
    return { minX: 38, maxX: NET_X - NET_HALF_W - PLAYER_R - 4 }
  }
  return { minX: NET_X + NET_HALF_W + PLAYER_R + 4, maxX: COURT_W - 38 }
}

export function comboMultiplier(combo) {
  if (combo <= 0) return 1
  return Math.min(5, 1 + Math.floor(combo / 5))
}

function makePlayer(idx, x) {
  return {
    idx,
    x,
    y: GROUND_Y,
    vx: 0,
    facing: idx === 0 ? 1 : -1,
    kickType: null,
    kickTimer: 0,
    kickCooldown: 0,
    kickHit: false,
    stepPhase: 0,
  }
}

function spawnRing(seed, avoidX = COURT_W / 2) {
  const r1 = nextRand(seed)
  const r2 = nextRand(r1.seed)
  let x = 140 + r1.value * (COURT_W - 280)
  if (Math.abs(x - avoidX) < 110) {
    x = avoidX < COURT_W / 2 ? clamp(avoidX + 180, 140, COURT_W - 140) : clamp(avoidX - 180, 140, COURT_W - 140)
  }
  const y = 115 + r2.value * 145
  return {
    seed: r2.seed,
    ring: { x, y, r: 30, pulse: 0 },
  }
}

function makeServeShuttle(mode, serverIdx) {
  if (mode === 'juggle') {
    return {
      x: COURT_W / 2,
      y: 170,
      vx: 0,
      vy: -80,
      angle: Math.PI / 2,
      radius: SHUTTLE_R,
      lastTouch: -1,
      trail: [],
    }
  }
  const x = serverIdx === 0 ? 185 : COURT_W - 185
  return {
    x,
    y: 225,
    vx: 0,
    vy: -120,
    angle: Math.PI / 2,
    radius: SHUTTLE_R,
    lastTouch: -1,
    trail: [],
  }
}

export function freshMatch({
  mode = 'juggle',
  opponent = 'bot',
  difficulty = 'vua',
  winScore = WIN_SCORE,
  seed = 1337,
} = {}) {
  const safeMode = mode === 'duel' ? 'duel' : 'juggle'
  const safeOpp = opponent === 'local' ? 'local' : 'bot'
  const safeDiff = DIFFICULTIES[difficulty] ? difficulty : 'vua'

  const players =
    safeMode === 'juggle'
      ? [makePlayer(0, COURT_W / 2)]
      : [makePlayer(0, 185), makePlayer(1, COURT_W - 185)]

  let rngSeed = seed | 0
  let ring = null
  if (safeMode === 'juggle') {
    const spawned = spawnRing(rngSeed, COURT_W / 2)
    rngSeed = spawned.seed
    ring = spawned.ring
  }

  return {
    mode: safeMode,
    opponent: safeOpp,
    difficulty: safeDiff,
    winScore,
    phase: 'play', // 'play' | 'serve' | 'over'
    done: false,
    winner: null, // null | 0 | 1
    time: 0,
    serveTimer: 0,
    server: 0,
    seed: rngSeed,

    // Scoring
    score: 0, // juggle points
    combo: 0,
    maxCombo: 0,
    kicks: 0,
    overheadCount: 0,
    ringsCollected: 0,
    scores: [0, 0], // duel scores
    rally: 0,
    bestRally: 0,

    // Environment
    wind: 0,
    windTarget: 0,
    windTimer: 4.5,
    ring,

    // Entities
    players,
    shuttle: makeServeShuttle(safeMode, 0),

    // AI internal memory
    ai: {
      timer: 0,
      targetX: COURT_W - 185,
      wantKick: null,
    },

    // Ephemeral events from the latest step/kick for UI/audio
    events: [],
  }
}

function cloneState(state) {
  return {
    ...state,
    scores: [state.scores[0], state.scores[1]],
    players: state.players.map(p => ({ ...p })),
    shuttle: {
      ...state.shuttle,
      trail: state.shuttle.trail.map(pt => ({ ...pt })),
    },
    ring: state.ring ? { ...state.ring } : null,
    ai: { ...state.ai },
    events: [],
  }
}

function canHitShuttle(player, shuttle, spec) {
  const cx = player.x + player.facing * (spec.id === 'foot' ? 14 : spec.id === 'knee' ? 8 : 0)
  const cy = player.y + spec.offsetY
  const dx = shuttle.x - cx
  const dy = shuttle.y - cy
  const dist = Math.hypot(dx, dy)
  return dist <= spec.reach + shuttle.radius
}

function applyKickImpulse(state, player, spec) {
  const s = state.shuttle
  const dx = s.x - player.x

  if (state.mode === 'juggle') {
    if (spec.id === 'knee') {
      // High control: dampens horizontal speed and lifts cleanly
      s.vx = clamp(s.vx * 0.22 + dx * 2.4 + player.vx * 0.25, -240, 240)
      s.vy = -575
    } else if (spec.id === 'head') {
      // Nảy thẳng, gần như triệt tốc độ ngang
      s.vx = clamp(s.vx * 0.15 + dx * 2 + player.vx * 0.2, -200, 200)
      s.vy = -600
    } else if (spec.id === 'overhead') {
      // Acrobatic bicycle/overhead kick: higher loft & thrilling pace
      s.vx = clamp(dx * 3.2 + player.vx * 0.32, -340, 340)
      s.vy = -760
    } else {
      // Foot (Đá mu): crisp standard kick
      s.vx = clamp(dx * 4.0 + player.vx * 0.42, -320, 320)
      s.vy = -665
    }
    state.kicks += 1
    state.combo += 1
    if (state.combo > state.maxCombo) state.maxCombo = state.combo
    if (spec.id === 'overhead') state.overheadCount += 1

    const mult = comboMultiplier(state.combo)
    const gained = spec.basePoints * mult
    state.score += gained

    state.events.push({
      type: 'kick',
      kickType: spec.id,
      playerIdx: player.idx,
      x: s.x,
      y: s.y,
      points: gained,
      multiplier: mult,
      combo: state.combo,
    })
  } else {
    // Duel 1v1 across the net
    const dir = player.idx === 0 ? 1 : -1
    const distToNet = Math.abs(NET_X - player.x)
    const netFactor = clamp(distToNet / 240, 0.45, 1.35)

    if (spec.id === 'knee') {
      // High defensive lob over the net
      s.vx = dir * (270 + netFactor * 145)
      s.vy = -770
    } else if (spec.id === 'head') {
      // Gật đầu đưa cầu lướt nhanh qua mép lưới
      s.vx = dir * (470 + netFactor * 150)
      s.vy = -540
    } else if (spec.id === 'overhead') {
      // Fast, steep overhead smash over the net
      const highEnough = s.y < NET_TOP_Y + 30
      s.vx = dir * (560 + netFactor * 165)
      s.vy = highEnough ? -470 : -625
    } else {
      // Foot (Đá mu): crisp medium arc across the net
      const aimOffset = clamp((dx * dir) * 1.4 + player.vx * dir * 0.2, -70, 90)
      s.vx = dir * (380 + netFactor * 155 + aimOffset)
      s.vy = -685
    }

    state.kicks += 1
    state.rally += 1
    if (state.rally > state.bestRally) state.bestRally = state.rally

    state.events.push({
      type: 'kick',
      kickType: spec.id,
      playerIdx: player.idx,
      x: s.x,
      y: s.y,
      rally: state.rally,
    })
  }

  s.lastTouch = player.idx
  s.angle = Math.atan2(s.vy, s.vx)
}

export function triggerKick(state, playerIdx = 0, type = 'foot') {
  const next = cloneState(state)
  if (next.done || next.phase !== 'play') return next
  const spec = KICK_TYPES[type] || KICK_TYPES.foot
  const player = next.players[playerIdx]
  if (!player || player.kickCooldown > 0) return next

  player.kickType = spec.id
  player.kickTimer = spec.duration
  player.kickCooldown = spec.cooldown
  player.kickHit = false

  if (canHitShuttle(player, next.shuttle, spec)) {
    player.kickHit = true
    applyKickImpulse(next, player, spec)
  } else {
    next.events.push({
      type: 'whiff',
      kickType: spec.id,
      playerIdx,
      x: player.x,
      y: player.y + spec.offsetY,
    })
  }

  return next
}

function predictLandingX(shuttle, wind) {
  let x = shuttle.x
  let y = shuttle.y
  let vx = shuttle.vx
  let vy = shuttle.vy
  const step = 0.03
  for (let i = 0; i < 65; i++) {
    const speed = Math.hypot(vx, vy)
    const drag = DRAG_QUAD * speed + DRAG_LIN
    vx += (-vx * drag + wind) * step
    vy += (GRAVITY - vy * drag) * step
    if (vy > MAX_FALL_SPEED) vy = MAX_FALL_SPEED
    x += vx * step
    y += vy * step
    if (x < SHUTTLE_R) { x = SHUTTLE_R; vx = Math.abs(vx) * 0.65 }
    if (x > COURT_W - SHUTTLE_R) { x = COURT_W - SHUTTLE_R; vx = -Math.abs(vx) * 0.65 }
    if (y >= GROUND_Y - 50) break
  }
  return x
}

function computeAiInput(state, dt) {
  const diff = DIFFICULTIES[state.difficulty] || DIFFICULTIES.vua
  const ai = state.players[1]
  const s = state.shuttle
  const bounds = playerBounds('duel', 1)

  state.ai.timer -= dt
  if (state.ai.timer <= 0) {
    state.ai.timer = diff.reactionDelay
    const r = nextRand(state.seed)
    state.seed = r.seed
    const err = (r.value * 2 - 1) * diff.aimError

    const comingRight = s.vx > 20 || s.x > NET_X - 15
    if (comingRight) {
      const predX = predictLandingX(s, state.wind)
      state.ai.targetX = clamp(predX + err, bounds.minX, bounds.maxX)
    } else {
      // Return to ready position on right side
      state.ai.targetX = clamp(COURT_W * 0.74 + err * 0.4, bounds.minX, bounds.maxX)
    }
  }

  let move = 0
  const dxTarget = state.ai.targetX - ai.x
  if (Math.abs(dxTarget) > 10) {
    move = Math.sign(dxTarget) * diff.speedFactor
  }

  // Decide whether to kick if shuttle is in reach on AI's side
  let kick = null
  if (ai.kickCooldown <= 0 && s.x >= NET_X - 12 && s.vy > -180) {
    const canOver = canHitShuttle(ai, s, KICK_TYPES.overhead) && s.y < GROUND_Y - 62
    const canFoot = canHitShuttle(ai, s, KICK_TYPES.foot)
    const canKnee = canHitShuttle(ai, s, KICK_TYPES.knee)
    const canHead = canHitShuttle(ai, s, KICK_TYPES.head)

    if (canOver || canFoot || canKnee || canHead) {
      const r = nextRand(state.seed)
      state.seed = r.seed
      if (canHead && r.value > 0.86) {
        kick = 'head'
      } else if (canOver && r.value < diff.overheadChance) {
        kick = 'overhead'
      } else if (canKnee && r.value < diff.overheadChance + diff.kneeChance) {
        kick = 'knee'
      } else if (canFoot) {
        kick = 'foot'
      } else if (canKnee) {
        kick = 'knee'
      } else if (canOver) {
        kick = 'overhead'
      } else {
        kick = 'head'
      }
    }
  }

  return { move, kick }
}

function updateAngle(shuttle, dt) {
  const speed = Math.hypot(shuttle.vx, shuttle.vy)
  const target = speed > 28 ? Math.atan2(shuttle.vy, shuttle.vx) : Math.PI / 2
  let diff = target - shuttle.angle
  while (diff > Math.PI) diff -= Math.PI * 2
  while (diff < -Math.PI) diff += Math.PI * 2
  shuttle.angle += diff * Math.min(1, dt * 14)
}

export function stepMatch(state, rawDt, input = {}) {
  const next = cloneState(state)
  const dt = clamp(Number(rawDt) || 0, 0, 0.05)
  if (next.done || dt === 0) return next

  next.time += dt

  // Serve pause phase in duel mode
  if (next.phase === 'serve') {
    next.serveTimer -= dt
    if (next.serveTimer <= 0) {
      next.phase = 'play'
      next.shuttle = makeServeShuttle('duel', next.server)
    }
    return next
  }

  // Update wind gusts in juggle mode
  if (next.mode === 'juggle') {
    next.windTimer -= dt
    if (next.windTimer <= 0) {
      const r1 = nextRand(next.seed)
      const r2 = nextRand(r1.seed)
      next.seed = r2.seed
      // Wind gusts range smoothly between -115 and +115 px/s^2
      next.windTarget = (r1.value * 2 - 1) * 115
      next.windTimer = 4.2 + r2.value * 3.8
    }
    next.wind += (next.windTarget - next.wind) * Math.min(1, dt * 1.4)
    if (next.ring) {
      next.ring.pulse = (next.ring.pulse + dt * 3.2) % (Math.PI * 2)
    }
  }

  // Prepare per-player input
  const pInputs = [
    input.p0 || { move: input.move || 0, kick: input.kick || null },
  ]
  if (next.mode === 'duel') {
    if (next.opponent === 'bot') {
      pInputs.push(computeAiInput(next, dt))
    } else {
      pInputs.push(input.p1 || { move: 0, kick: null })
    }
  }

  // Update players movement & cooldowns
  for (let i = 0; i < next.players.length; i++) {
    const p = next.players[i]
    const pin = pInputs[i] || { move: 0, kick: null }
    const move = clamp(Number(pin.move) || 0, -1, 1)
    const bounds = playerBounds(next.mode, i)

    p.vx = move * PLAYER_SPEED
    p.x = clamp(p.x + p.vx * dt, bounds.minX, bounds.maxX)

    if (next.mode === 'juggle') {
      if (Math.abs(move) > 0.1) p.facing = move > 0 ? 1 : -1
    } else {
      p.facing = i === 0 ? 1 : -1
    }

    if (Math.abs(p.vx) > 20) {
      p.stepPhase += dt * 11
    }

    if (p.kickCooldown > 0) p.kickCooldown = Math.max(0, p.kickCooldown - dt)
    if (p.kickTimer > 0) {
      p.kickTimer = Math.max(0, p.kickTimer - dt)
      if (p.kickTimer === 0) {
        p.kickType = null
        p.kickHit = false
      }
    }

    // Trigger kick if requested in input
    if (pin.kick && p.kickCooldown <= 0) {
      const spec = KICK_TYPES[pin.kick] || KICK_TYPES.foot
      p.kickType = spec.id
      p.kickTimer = spec.duration
      p.kickCooldown = spec.cooldown
      p.kickHit = false
      if (canHitShuttle(p, next.shuttle, spec)) {
        p.kickHit = true
        applyKickImpulse(next, p, spec)
      } else {
        next.events.push({
          type: 'whiff',
          kickType: spec.id,
          playerIdx: i,
          x: p.x,
          y: p.y + spec.offsetY,
        })
      }
    } else if (p.kickTimer > 0 && !p.kickHit && p.kickType) {
      // Active kick frame window: catch shuttle entering hitbox mid-swing
      const spec = KICK_TYPES[p.kickType]
      if (spec && canHitShuttle(p, next.shuttle, spec)) {
        p.kickHit = true
        applyKickImpulse(next, p, spec)
      }
    }
  }

  // Integrate shuttlecock physics with authentic aerodynamic drag
  const s = next.shuttle
  const prevX = s.x
  const prevY = s.y

  const speed = Math.hypot(s.vx, s.vy)
  const dragCoeff = DRAG_QUAD * speed + DRAG_LIN
  const ax = -s.vx * dragCoeff + next.wind
  const ay = GRAVITY - s.vy * dragCoeff

  s.vx += ax * dt
  s.vy += ay * dt
  if (s.vy > MAX_FALL_SPEED) s.vy = MAX_FALL_SPEED

  s.x += s.vx * dt
  s.y += s.vy * dt

  // Ceiling & side wall bounces
  if (s.y < CEILING_Y + s.radius) {
    s.y = CEILING_Y + s.radius
    s.vy = Math.abs(s.vy) * 0.45
  }
  if (s.x < s.radius) {
    s.x = s.radius
    s.vx = Math.abs(s.vx) * 0.65
  } else if (s.x > COURT_W - s.radius) {
    s.x = COURT_W - s.radius
    s.vx = -Math.abs(s.vx) * 0.65
  }

  // Net collision in duel mode
  if (next.mode === 'duel') {
    const netLeft = NET_X - NET_HALF_W - s.radius
    const netRight = NET_X + NET_HALF_W + s.radius
    if (s.y >= NET_TOP_Y - s.radius && s.x >= netLeft && s.x <= netRight) {
      if (prevY < NET_TOP_Y - s.radius * 0.4 && s.vy > 0) {
        // Hit top tape of the net: pop gently upward
        s.y = NET_TOP_Y - s.radius
        s.vy = -Math.max(180, Math.abs(s.vy) * 0.52)
        s.vx *= 0.55
      } else if (prevX < NET_X) {
        // Hit left side of net: bounce back left
        s.x = netLeft
        s.vx = -Math.max(120, Math.abs(s.vx) * 0.55)
      } else {
        // Hit right side of net: bounce back right
        s.x = netRight
        s.vx = Math.max(120, Math.abs(s.vx) * 0.55)
      }
      next.events.push({ type: 'net', x: NET_X, y: Math.max(NET_TOP_Y, s.y) })
    }
  }

  updateAngle(s, dt)

  // Keep short motion trail
  s.trail.push({ x: s.x, y: s.y })
  if (s.trail.length > 14) s.trail.shift()

  // Golden ring check in juggle mode
  if (next.mode === 'juggle' && next.ring) {
    const dist = Math.hypot(s.x - next.ring.x, s.y - next.ring.y)
    if (dist <= next.ring.r + s.radius) {
      const mult = comboMultiplier(next.combo)
      const bonus = 10 * mult
      next.score += bonus
      next.ringsCollected += 1
      next.events.push({
        type: 'ring',
        x: next.ring.x,
        y: next.ring.y,
        points: bonus,
        multiplier: mult,
      })
      const spawned = spawnRing(next.seed, next.ring.x)
      next.seed = spawned.seed
      next.ring = spawned.ring
    }
  }

  // Ground drop detection
  if (s.y >= GROUND_Y - s.radius) {
    s.y = GROUND_Y - s.radius
    s.vx = 0
    s.vy = 0

    if (next.mode === 'juggle') {
      next.phase = 'over'
      next.done = true
      next.events.push({ type: 'drop', x: s.x, y: GROUND_Y })
    } else {
      // Duel scoring: ground on left (x < NET_X) -> Player 2 scores; right -> Player 1 scores
      const scorer = s.x < NET_X ? 1 : 0
      next.scores[scorer] += 1
      next.rally = 0
      next.server = scorer
      next.events.push({ type: 'point', scorer, x: s.x, y: GROUND_Y, scores: [...next.scores] })

      if (duelWinner(next.scores, next.winScore) !== null) {
        next.phase = 'over'
        next.done = true
        next.winner = scorer
        next.events.push({ type: 'win', winner: scorer })
      } else {
        next.phase = 'serve'
        next.serveTimer = SERVE_PAUSE
      }
    }
  }

  return next
}
