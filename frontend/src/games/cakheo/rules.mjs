export const WIDTH = 440
export const HEIGHT = 300
export const RACE_DISTANCE = 100

export const MODES = [
  ['time', 'Đua 100m', 'Chạy một mình lập kỷ lục thời gian nhanh nhất'],
  ['vs', 'Đấu máy 1v1', 'So tài chạy cà kheo trực tiếp cùng đối thủ máy'],
]

export const DIFFS = [
  ['easy', 'Dễ', 'Máy chạy nhịp vừa phải'],
  ['hard', 'Khó', 'Máy chạy đều và rất nhanh'],
]

export const MODE_LABELS = {
  time: 'Đua 100m',
  vs: 'Đấu máy',
}

export const DIFF_LABELS = {
  easy: 'Dễ',
  hard: 'Khó',
}

export function createGame(mode = 'time', diff = 'easy') {
  return {
    mode,
    diff,
    status: 'playing',
    winner: null,
    time: 0,
    player: {
      distance: 0,
      speed: 0,
      tilt: 0,
      lastFoot: null,
      lastStepTime: -1,
      fallenTimer: 0,
      falls: 0,
      stepCount: 0,
    },
    bot:
      mode === 'vs'
        ? {
            distance: 0,
            speed: diff === 'hard' ? 6.6 : 4.7,
            stepPhase: 0,
          }
        : null,
  }
}

export function pressFoot(state, foot) {
  if (state.status !== 'playing') return { state, event: 'ignored' }
  if (foot !== 'left' && foot !== 'right') return { state, event: 'ignored' }

  const p = state.player
  if (p.fallenTimer > 0) return { state, event: 'ignored' }

  let tilt = p.tilt
  let speed = p.speed
  let distance = p.distance
  let fallenTimer = 0
  let falls = p.falls
  let event = 'good'

  if (p.lastFoot === foot) {
    // Stepped with the same foot twice -> loses balance
    tilt += foot === 'left' ? -0.45 : 0.45
    speed = Math.max(0, speed * 0.6)
    event = 'wrong'
  } else {
    const gap = p.lastStepTime >= 0 ? state.time - p.lastStepTime : 0.28
    if (gap >= 0.13 && gap <= 0.48) {
      distance += 2.0
      speed = Math.min(9.5, speed + 2.3)
      tilt *= 0.62
      event = 'good'
    } else {
      distance += 1.15
      speed = Math.min(7.5, speed + 1.1)
      tilt += foot === 'left' ? -0.24 : 0.24
      event = 'offbeat'
    }
  }

  if (Math.abs(tilt) >= 1) {
    fallenTimer = 1.25
    tilt = 0
    speed = 0
    falls += 1
    event = 'fall'
  }

  let status = state.status
  let winner = state.winner
  if (distance >= RACE_DISTANCE) {
    distance = RACE_DISTANCE
    status = 'over'
    winner = 'player'
    event = 'win'
  }

  return {
    state: {
      ...state,
      status,
      winner,
      player: {
        ...p,
        distance,
        speed,
        tilt,
        lastFoot: foot,
        lastStepTime: state.time,
        fallenTimer,
        falls,
        stepCount: p.stepCount + 1,
      },
    },
    event,
  }
}

export function stepGame(state, dt = 0.016) {
  if (state.status !== 'playing') return { state, fell: false, finished: false }
  const clampedDt = Math.min(dt, 0.05)
  const time = state.time + clampedDt

  let p = { ...state.player }
  let fell = false

  if (p.fallenTimer > 0) {
    p.fallenTimer = Math.max(0, p.fallenTimer - clampedDt)
  } else {
    p.speed = Math.max(0, p.speed - 3.8 * clampedDt)
    p.distance = Math.min(RACE_DISTANCE, p.distance + p.speed * clampedDt * 0.42)
    if (Math.abs(p.tilt) > 0.12) {
      p.tilt += Math.sign(p.tilt) * 0.22 * clampedDt
    }
    if (Math.abs(p.tilt) >= 1) {
      p.fallenTimer = 1.25
      p.tilt = 0
      p.speed = 0
      p.falls += 1
      fell = true
    }
  }

  let bot = state.bot ? { ...state.bot } : null
  if (bot) {
    const wave = 1 + Math.sin(time * 2.1) * (state.diff === 'hard' ? 0.06 : 0.12)
    bot.distance = Math.min(RACE_DISTANCE, bot.distance + bot.speed * wave * clampedDt)
    bot.stepPhase += clampedDt * bot.speed * 1.4
  }

  let status = state.status
  let winner = state.winner
  let finished = false

  if (p.distance >= RACE_DISTANCE) {
    status = 'over'
    winner = 'player'
    finished = true
  } else if (bot && bot.distance >= RACE_DISTANCE) {
    status = 'over'
    winner = 'bot'
    finished = true
  }

  return {
    state: {
      ...state,
      time,
      status,
      winner,
      player: p,
      bot,
    },
    fell,
    finished,
  }
}
