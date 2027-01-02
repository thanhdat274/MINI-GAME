export const WIDTH = 360
export const HEIGHT = 500
export const VISIBLE_SEGMENTS = 7
export const FEVER_TARGET = 15
export const FEVER_DURATION = 4
export const COMBO_WINDOW = 0.75

export const CHARACTERS = {
  lumberjack: { id: 'lumberjack', label: 'Tiều phu' },
  panda: { id: 'panda', label: 'Gấu trúc' },
  robot: { id: 'robot', label: 'Robot Cưa' },
}

export const MODES = {
  classic: {
    id: 'classic',
    label: 'Cổ điển',
    baseDrain: 0.22,
    drainPerLevel: 0.035,
    maxDrain: 0.65,
    chopBonus: 0.088,
  },
  turbo: {
    id: 'turbo',
    label: 'Siêu tốc',
    baseDrain: 0.34,
    drainPerLevel: 0.05,
    maxDrain: 0.85,
    chopBonus: 0.075,
  },
}

function nextSegment(prev, rng = Math.random) {
  // Never place an opposite branch directly after a branch to guarantee a safe move
  if (prev === 'left') {
    const r = rng()
    if (r < 0.55) return 'none'
    return 'left'
  }
  if (prev === 'right') {
    const r = rng()
    if (r < 0.55) return 'none'
    return 'right'
  }
  const r = rng()
  if (r < 0.38) return 'left'
  if (r < 0.76) return 'right'
  return 'none'
}

export function createGame(mode = 'classic', rng = Math.random) {
  const cfg = MODES[mode] || MODES.classic
  const segments = ['none', 'none']
  while (segments.length < VISIBLE_SEGMENTS) {
    segments.push(nextSegment(segments[segments.length - 1], rng))
  }
  return {
    mode: cfg.id,
    status: 'ready', // 'ready' | 'playing' | 'over'
    side: 'left',
    segments,
    score: 0,
    level: 1,
    timeLeft: 0.65,
    reason: null,
    chopCount: 0,
    combo: 0,
    comboTimer: 0,
    feverTimer: 0,
  }
}

export function chopTree(state, side, rng = Math.random) {
  if (state.status === 'over') {
    return { state, events: { chopped: false, hitBranch: false } }
  }
  const cfg = MODES[state.mode] || MODES.classic
  const nextSide = side === 'right' ? 'right' : 'left'

  // Check if moving into a branch at current bottom segment
  if (state.segments[0] === nextSide) {
    return {
      state: {
        ...state,
        status: 'over',
        side: nextSide,
        reason: 'branch',
      },
      events: { chopped: false, hitBranch: true },
    }
  }

  // Chop bottom segment and shift tree down
  const nextSegments = state.segments.slice(1)
  nextSegments.push(nextSegment(nextSegments[nextSegments.length - 1], rng))

  const inFever = (state.feverTimer || 0) > 0
  let feverTimer = state.feverTimer || 0
  let combo = state.combo || 0
  let comboTimer = state.comboTimer || 0
  let feverStarted = false

  if (!inFever) {
    combo += 1
    if (combo >= FEVER_TARGET) {
      feverTimer = FEVER_DURATION
      combo = 0
      comboTimer = 0
      feverStarted = true
    } else {
      comboTimer = COMBO_WINDOW
    }
  }

  const points = inFever || feverStarted ? 2 : 1
  const score = state.score + points
  const level = 1 + Math.floor(score / 20)
  const timeLeft = Math.min(1, state.timeLeft + cfg.chopBonus)

  // Check if the newly fallen segment hits the player
  if (nextSegments[0] === nextSide) {
    return {
      state: {
        ...state,
        status: 'over',
        side: nextSide,
        segments: nextSegments,
        score,
        level,
        timeLeft,
        reason: 'branch',
        chopCount: state.chopCount + 1,
        combo,
        comboTimer,
        feverTimer,
      },
      events: { chopped: true, hitBranch: true, feverStarted },
    }
  }

  return {
    state: {
      ...state,
      status: 'playing',
      side: nextSide,
      segments: nextSegments,
      score,
      level,
      timeLeft,
      reason: null,
      chopCount: state.chopCount + 1,
      combo,
      comboTimer,
      feverTimer,
    },
    events: { chopped: true, hitBranch: false, feverStarted },
  }
}

export function stepGame(state, dt) {
  const events = { timeout: false }
  if (state.status !== 'playing') {
    return { state, events }
  }
  const clampedDt = Math.min(Math.max(dt, 0), 0.05)
  const cfg = MODES[state.mode] || MODES.classic

  if ((state.feverTimer || 0) > 0) {
    const feverTimer = Math.max(0, state.feverTimer - clampedDt)
    return {
      state: {
        ...state,
        feverTimer,
      },
      events,
    }
  }

  let combo = state.combo || 0
  let comboTimer = state.comboTimer || 0
  if (comboTimer > 0) {
    comboTimer = Math.max(0, comboTimer - clampedDt)
    if (comboTimer === 0) combo = 0
  }

  const drain = Math.min(cfg.maxDrain, cfg.baseDrain + (state.level - 1) * cfg.drainPerLevel)
  const timeLeft = state.timeLeft - drain * clampedDt

  if (timeLeft <= 0) {
    events.timeout = true
    return {
      state: {
        ...state,
        status: 'over',
        timeLeft: 0,
        combo: 0,
        comboTimer: 0,
        reason: 'timeout',
      },
      events,
    }
  }

  return {
    state: {
      ...state,
      timeLeft,
      combo,
      comboTimer,
    },
    events,
  }
}
