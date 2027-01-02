export const HOLE_COUNT = 9
export const TIMED_SECONDS = 60
export const SURVIVAL_LIVES = 3
export const FREEZE_DURATION = 3
export const FREEZE_SLOW_FACTOR = 0.4

export const POINTS = {
  normal: 10,
  gold: 30,
  helmet: 25,
  bomb: -15,
}

export const MODES = {
  timed: {
    id: 'timed',
    label: '60 giây',
    note: 'Đập nhanh ghi điểm cao nhất',
  },
  survival: {
    id: 'survival',
    label: 'Sinh tồn',
    note: '3 mạng · Đừng để chuột trốn hay đập bom',
  },
}

export function createGame(mode = 'timed') {
  const validMode = mode === 'survival' ? 'survival' : 'timed'
  return {
    mode: validMode,
    phase: 'play', // 'play' | 'over'
    score: 0,
    combo: 0,
    maxCombo: 0,
    freezeTime: 0,
    timeLeft: validMode === 'timed' ? TIMED_SECONDS : 0,
    elapsed: 0,
    lives: validMode === 'survival' ? SURVIVAL_LIVES : 0,
    holes: Array.from({ length: HOLE_COUNT }, () => null),
    spawnCooldown: 0.45,
    nextId: 1,
    lastEvent: null,
  }
}

export function getDifficulty(elapsed) {
  // Smoothly ramps up speed over 60+ seconds
  const level = Math.min(1, elapsed / 60)
  return {
    spawnInterval: Math.max(0.32, 0.92 - level * 0.56),
    moleDuration: Math.max(0.62, 1.35 - level * 0.65),
    maxActive: elapsed > 28 ? 3 : 2,
    goldChance: 0.16,
    helmetChance: Math.min(0.18, 0.08 + level * 0.1),
    bombChance: Math.min(0.26, 0.14 + level * 0.12),
  }
}

export function spawnMole(state, rng = Math.random) {
  if (state.phase !== 'play') return false
  const diff = getDifficulty(state.elapsed)
  const activeCount = state.holes.filter(Boolean).length
  if (activeCount >= diff.maxActive) return false

  const emptyIndices = []
  for (let i = 0; i < state.holes.length; i++) {
    if (!state.holes[i]) emptyIndices.push(i)
  }
  if (emptyIndices.length === 0) return false

  const index = emptyIndices[Math.floor(rng() * emptyIndices.length)]
  const r = rng()
  let kind = 'normal'
  if (r < diff.bombChance) kind = 'bomb'
  else if (r < diff.bombChance + diff.goldChance) kind = 'gold'
  else if (r < diff.bombChance + diff.goldChance + diff.helmetChance) kind = 'helmet'

  const duration =
    kind === 'gold'
      ? diff.moleDuration * 0.8
      : kind === 'helmet'
        ? diff.moleDuration * 1.25
        : diff.moleDuration
  state.holes[index] = {
    id: state.nextId++,
    kind,
    hp: kind === 'helmet' ? 2 : 1,
    maxHp: kind === 'helmet' ? 2 : 1,
    ttl: duration,
    maxTtl: duration,
    whacked: false,
  }
  return true
}

export function stepGame(state, dt, rng = Math.random) {
  if (state.phase !== 'play') return state
  const step = Math.min(Math.max(dt, 0), 0.1)
  state.lastEvent = null
  state.elapsed += step

  const isFrozen = (state.freezeTime || 0) > 0
  if (isFrozen) {
    state.freezeTime = Math.max(0, state.freezeTime - step)
  }

  if (state.mode === 'timed' && !isFrozen) {
    state.timeLeft = Math.max(0, state.timeLeft - step)
    if (state.timeLeft <= 0) {
      state.phase = 'over'
      state.holes = state.holes.map(() => null)
      state.lastEvent = 'over'
      return state
    }
  }

  // Update active holes
  for (let i = 0; i < state.holes.length; i++) {
    const hole = state.holes[i]
    if (!hole) continue
    hole.ttl -= !hole.whacked && isFrozen ? step * FREEZE_SLOW_FACTOR : step
    if (hole.ttl <= 0) {
      const escapedGood =
        !hole.whacked && (hole.kind === 'normal' || hole.kind === 'gold' || hole.kind === 'helmet')
      state.holes[i] = null
      if (escapedGood) {
        state.combo = 0
        if (state.mode === 'survival') {
          state.lives = Math.max(0, state.lives - 1)
          state.lastEvent = 'miss'
          if (state.lives <= 0) {
            state.phase = 'over'
            state.holes = state.holes.map(() => null)
            state.lastEvent = 'over'
            return state
          }
        }
      }
    }
  }

  // Spawn timer
  state.spawnCooldown -= step
  if (state.spawnCooldown <= 0) {
    spawnMole(state, rng)
    const diff = getDifficulty(state.elapsed)
    state.spawnCooldown = diff.spawnInterval * (0.8 + rng() * 0.4)
  }

  return state
}

export function whackHole(state, index) {
  if (state.phase !== 'play') return { hit: false, delta: 0, kind: null }
  const hole = state.holes[index]
  if (!hole || hole.whacked) {
    state.combo = 0
    return { hit: false, delta: 0, kind: null }
  }

  if (hole.kind === 'helmet' && (hole.hp ?? 2) > 1) {
    hole.hp = 1
    hole.ttl = Math.max(hole.ttl, 0.55)
    state.lastEvent = 'helmet-crack'
    return { hit: true, delta: 0, kind: 'helmet-crack', combo: state.combo, cracked: true }
  }

  hole.whacked = true
  hole.ttl = Math.min(hole.ttl, 0.16)

  if (hole.kind === 'bomb') {
    state.combo = 0
    let delta = 0
    if (state.mode === 'timed') {
      delta = POINTS.bomb
      state.score = Math.max(0, state.score + delta)
    } else {
      state.lives = Math.max(0, state.lives - 1)
      if (state.lives <= 0) {
        state.phase = 'over'
        state.holes = state.holes.map(() => null)
      }
    }
    state.lastEvent = 'bomb'
    return { hit: true, delta, kind: 'bomb', combo: 0 }
  }

  state.combo += 1
  if (state.combo > state.maxCombo) state.maxCombo = state.combo
  let freezeTriggered = false
  if (state.combo > 0 && state.combo % 10 === 0) {
    state.freezeTime = FREEZE_DURATION
    freezeTriggered = true
  }
  const base =
    hole.kind === 'gold'
      ? POINTS.gold
      : hole.kind === 'helmet'
        ? POINTS.helmet
        : POINTS.normal
  const comboBonus = state.combo >= 3 ? Math.min(20, (state.combo - 2) * 5) : 0
  const delta = base + comboBonus
  state.score += delta
  state.lastEvent = freezeTriggered ? 'freeze' : hole.kind
  return { hit: true, delta, kind: hole.kind, combo: state.combo, freezeTriggered }
}
