export const MODES = {
  festival: { id: 'festival', name: 'Lễ hội', note: '10 lượt đập', rounds: 10, lives: null },
  endless: { id: 'endless', name: 'Vô tận', note: '3 mạng, càng chơi càng khó', rounds: null, lives: 3 },
  versus: { id: 'versus', name: '2 người', note: 'Chuyền máy, mỗi người 5 lượt', rounds: 10, lives: null },
}

export const PEEK_MS = 2000

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

export function makePot(round, rng = Math.random) {
  const baseX = 16 + rng() * 68
  const gold = round >= 2 && rng() < 0.25
  const swayAmp = round >= 4 ? Math.min(18, 4 + (round - 3) * 2.2) : 0
  const swaySpeed = round >= 4 ? Math.min(3.2, 1.1 + (round - 3) * 0.25) : 0
  const swayPhase = rng() * Math.PI * 2
  const windDir = round >= 3 ? (rng() < 0.5 ? -1 : 1) : 0
  const windStrength = round >= 3 ? Math.round((2 + rng() * Math.min(6, round - 1)) * 10) / 10 : 0
  const wind = windDir * windStrength
  return { baseX, gold, swayAmp, swaySpeed, swayPhase, wind }
}

export function getPotX(pot, elapsedMs = 0) {
  const wind = pot.wind || 0
  if (!pot.swayAmp && !wind) return clamp(pot.baseX, 8, 92)
  const t = elapsedMs / 1000
  const sway = pot.swayAmp && pot.swaySpeed ? Math.sin(t * pot.swaySpeed + pot.swayPhase) * pot.swayAmp : 0
  const windShift = wind ? wind * (0.45 + 0.55 * Math.sin(t * 1.6)) : 0
  return clamp(pot.baseX + sway + windShift, 8, 92)
}

export function createGame(modeId = 'festival', rng = Math.random) {
  const mode = MODES[modeId] || MODES.festival
  const pot = makePot(1, rng)
  // Place player away from pot so movement is needed
  const playerX = pot.baseX > 50 ? 22 : 78
  return {
    mode: mode.id,
    round: 1,
    maxRounds: mode.rounds,
    lives: mode.lives,
    score: 0,
    scores: [0, 0],
    turnPlayer: 0,
    streak: 0,
    bestStreak: 0,
    hits: 0,
    goldHits: 0,
    phase: 'peek',
    pot,
    playerX,
    power: 50,
    powerDir: 1,
    lastResult: null,
  }
}

export function movePlayer(state, dx) {
  return { ...state, playerX: clamp(state.playerX + dx, 6, 94) }
}

export function getProximity(playerX, potX) {
  const dist = Math.abs(playerX - potX)
  return clamp(1 - dist / 42, 0, 1)
}

export function getBeepInterval(proximity) {
  const p = clamp(proximity, 0, 1)
  return Math.round(920 - p * 790)
}

export function getCompassSignal(playerX, potX) {
  const diff = potX - playerX
  const abs = Math.abs(diff)
  const proximity = getProximity(playerX, potX)
  const direction = abs <= 4 ? 'center' : diff < 0 ? 'left' : 'right'
  return { proximity, direction, distance: abs }
}

export function evaluateStrike(state, potXAtStrike, power) {
  const dist = Math.abs(state.playerX - potXAtStrike)
  const powerClamped = clamp(power, 0, 100)
  // Sweet spot for power is around 50..85
  const powerQuality =
    powerClamped >= 50 && powerClamped <= 85
      ? 1
      : powerClamped >= 30 && powerClamped <= 95
        ? 0.78
        : 0.45

  const hitRadius = 11 * powerQuality
  const hit = dist <= hitRadius
  const perfect = hit && dist <= 4.5 && powerQuality === 1

  if (hit) {
    const nextStreak = state.streak + 1
    const base = perfect ? 150 : 100
    const streakBonus = Math.min(100, (nextStreak - 1) * 20)
    const mult = state.pot.gold ? 2 : 1
    const gained = (base + streakBonus) * mult
    const nextScores = state.scores ? [...state.scores] : [0, 0]
    if (state.mode === 'versus') {
      nextScores[state.turnPlayer || 0] += gained
    }
    return {
      ...state,
      score: state.score + gained,
      scores: nextScores,
      streak: nextStreak,
      bestStreak: Math.max(state.bestStreak, nextStreak),
      hits: state.hits + 1,
      goldHits: state.goldHits + (state.pot.gold ? 1 : 0),
      phase: 'result',
      lastResult: {
        hit: true,
        perfect,
        gold: state.pot.gold,
        gained,
        dist: Math.round(dist * 10) / 10,
        potX: potXAtStrike,
        power: Math.round(powerClamped),
      },
    }
  }

  const nextLives = state.lives === null ? null : Math.max(0, state.lives - 1)
  return {
    ...state,
    streak: 0,
    lives: nextLives,
    phase: 'result',
    lastResult: {
      hit: false,
      perfect: false,
      gold: state.pot.gold,
      gained: 0,
      dist: Math.round(dist * 10) / 10,
      potX: potXAtStrike,
      power: Math.round(powerClamped),
    },
  }
}

export function isGameOver(state) {
  if (state.mode === 'festival' || state.mode === 'versus') return state.round >= state.maxRounds
  return state.lives !== null && state.lives <= 0
}

export function nextRound(state, rng = Math.random) {
  if (isGameOver(state)) {
    return { ...state, phase: 'over' }
  }
  const round = state.round + 1
  const pot = makePot(round, rng)
  const playerX = pot.baseX > 50 ? 18 + rng() * 16 : 66 + rng() * 16
  const nextTurnPlayer = state.mode === 'versus' ? (state.turnPlayer === 0 ? 1 : 0) : 0
  return {
    ...state,
    round,
    turnPlayer: nextTurnPlayer,
    streak: state.mode === 'versus' ? 0 : state.streak,
    pot,
    playerX,
    power: 50,
    powerDir: 1,
    phase: 'peek',
    lastResult: null,
  }
}
