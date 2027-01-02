export const MODES = {
  classic: { id: 'classic', name: 'Cổ điển', note: '5 gánh nước', trips: 5 },
  endless: { id: 'endless', name: 'Vô tận', note: '3 tim · càng xa càng khó', trips: Infinity },
}

export const SAFE_TILT = 0.42
export const WARN_TILT = 0.72
export const MAX_TILT = 1

export function tiltZone(tilt) {
  const a = Math.abs(tilt)
  if (a <= SAFE_TILT) return 'safe'
  if (a <= WARN_TILT) return 'warn'
  return 'danger'
}

export function tripScore(water, streak, trip) {
  const base = Math.max(20, Math.round(water))
  const bonus = Math.min(10, streak) * 15 + Math.min(15, trip) * 10
  return base + bonus
}

export function createRun(mode = 'classic', seed = 1) {
  const cfg = MODES[mode] || MODES.classic
  return {
    mode: cfg.id,
    targetTrips: cfg.trips,
    trip: 1,
    delivered: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    lives: 3,
    progress: 0,
    tilt: 0,
    tiltVel: 0,
    water: 100,
    wind: 0,
    time: 0,
    seed: Number(seed) || 1,
    status: 'playing',
    lastGain: 0,
  }
}

export function nextTrip(state) {
  if (state.status !== 'trip_done' && state.status !== 'spilled') return state
  const advanceTrip = state.status === 'trip_done'
  return {
    ...state,
    trip: advanceTrip ? state.trip + 1 : state.trip,
    progress: 0,
    tilt: 0,
    tiltVel: 0,
    water: 100,
    wind: 0,
    status: 'playing',
    lastGain: 0,
  }
}

export function stepTrip(state, dt, input = {}) {
  if (state.status !== 'playing') return state
  const step = Math.max(0, Math.min(0.05, dt))
  if (step === 0) return state

  const steer = input.steer < 0 ? -1 : input.steer > 0 ? 1 : 0
  const boost = Boolean(input.boost)
  const diff = 1 + Math.min(1.4, (state.trip - 1) * 0.14)
  const nextTime = state.time + step

  // Gió miền Tây và nhịp nhún của cầu tre
  const wind =
    (Math.sin(nextTime * 1.15 * diff + state.seed * 1.7) * 0.55 +
      Math.cos(nextTime * 2.35 + state.trip * 1.3) * 0.35) *
    (0.45 + Math.min(0.65, (state.trip - 1) * 0.09))
  const bridgeRock = Math.sin(nextTime * 5.2 + state.progress * 18) * 0.16 * diff

  // Trọng lực kéo nghiêng thêm khi đòn gánh đã lệch + điều khiển của người chơi
  const gravityPull = state.tilt * (0.95 + (diff - 1) * 0.35)
  const controlForce = steer * 2.45
  const damping = -state.tiltVel * 2.1

  const accel = gravityPull + wind + bridgeRock + controlForce + damping
  const tiltVel = Math.max(-2.6, Math.min(2.6, state.tiltVel + accel * step))
  const tilt = state.tilt + tiltVel * step

  // Bước đi trên cầu
  const baseSpeed = 0.095 + Math.min(0.045, (state.trip - 1) * 0.006)
  const speed = baseSpeed * (boost ? 1.55 : 1) * (Math.abs(tilt) > WARN_TILT ? 0.8 : 1)
  const progress = Math.min(1, state.progress + speed * step)

  // Sóng sánh nước khi nghiêng ra ngoài vùng xanh
  let water = state.water
  if (Math.abs(tilt) > SAFE_TILT) {
    const excess = (Math.abs(tilt) - SAFE_TILT) / (MAX_TILT - SAFE_TILT)
    water = Math.max(20, water - excess * 26 * step)
  }

  // Kiểm tra đổ nước
  if (Math.abs(tilt) >= MAX_TILT) {
    const lives = state.lives - 1
    return {
      ...state,
      time: nextTime,
      wind,
      tilt: Math.sign(tilt) * MAX_TILT,
      tiltVel: 0,
      water: 0,
      lives,
      streak: 0,
      status: lives <= 0 ? 'lost' : 'spilled',
      lastGain: 0,
    }
  }

  // Kiểm tra qua cầu thành công
  if (progress >= 1) {
    const streak = state.streak + 1
    const gain = tripScore(water, streak, state.trip)
    const delivered = state.delivered + 1
    const won = state.mode === 'classic' && delivered >= state.targetTrips
    return {
      ...state,
      time: nextTime,
      wind,
      tilt,
      tiltVel,
      progress: 1,
      water,
      delivered,
      streak,
      bestStreak: Math.max(state.bestStreak, streak),
      score: state.score + gain,
      lastGain: gain,
      status: won ? 'won' : 'trip_done',
    }
  }

  return {
    ...state,
    time: nextTime,
    wind,
    tilt,
    tiltVel,
    progress,
    water,
  }
}
