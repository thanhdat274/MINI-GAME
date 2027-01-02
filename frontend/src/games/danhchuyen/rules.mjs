export const TOTAL_STICKS = 10
export const MAX_STAGE = 10
export const MAX_HEARTS = 3

export const RHYMES = [
  'Cái mốt, cái mai, con trai, con hến...',
  'Đôi tôi, đôi bạn, đôi vạn, đôi ngàn...',
  'Ba tôi, ba bạn, ba vạn, ba ngàn...',
  'Bốn đồng, bốn cốt, bốn cột, bốn kèo...',
  'Năm ngoái, năm nay, nắm tay lên bàn...',
  'Sáu chị, sáu em, đi xem hội làng...',
  'Bảy nổi, ba chìm, đi tìm que chuyền...',
  'Tám lạng, nửa cân, chơi xuân sân đình...',
  'Chín chín, mười mươi, tươi cười bắt banh...',
  'Mười que trọn vẹn, chuyền lên tay vàng!'
]

export const DIFFICULTIES = {
  de: {
    label: 'Dễ',
    baseAir: 2.4,
    perStick: 0.42,
    catchStart: 0.60,
    catchEnd: 0.98
  },
  vua: {
    label: 'Vừa',
    baseAir: 1.9,
    perStick: 0.34,
    catchStart: 0.66,
    catchEnd: 0.96
  },
  master: {label:'Cao thủ',baseAir:1.38,perStick:0.25,catchStart:0.76,catchEnd:0.94},
  kho: {
    label: 'Khó',
    baseAir: 1.5,
    perStick: 0.27,
    catchStart: 0.72,
    catchEnd: 0.95
  }
}

const STICK_BANDS = ['#d9383a', '#2e86de', '#22a06b', '#e67e22', '#8e44ad']

function nextRand(seed) {
  const s = (Math.imul(seed >>> 0, 1664525) + 1013904223) >>> 0
  return [s, s / 4294967296]
}

export function rhymeForStage(stage) {
  const idx = ((Math.max(1, stage) - 1) % RHYMES.length)
  return RHYMES[idx]
}

export function pickTargetForStage(stage) {
  return ((Math.max(1, stage) - 1) % TOTAL_STICKS) + 1
}

export function createSticks(seed = 1) {
  // 2 hàng x 5 ô giúp 10 que trải tự nhiên trên chiếu mà không chồng lấp vùng chạm.
  let s = (seed >>> 0) || 1
  const sticks = []
  for (let i = 0; i < TOTAL_STICKS; i++) {
    const col = i % 5
    const row = Math.floor(i / 5)
    let r1, r2, r3
    ;[s, r1] = nextRand(s)
    ;[s, r2] = nextRand(s)
    ;[s, r3] = nextRand(s)
    const x = Math.round((14 + col * 17.5 + (r1 - 0.5) * 6.5) * 10) / 10
    const y = Math.round((27 + row * 44 + (r2 - 0.5) * 12) * 10) / 10
    const angle = Math.round((r3 - 0.5) * 52)
    sticks.push({
      id: i,
      x,
      y,
      angle,
      band: STICK_BANDS[i % STICK_BANDS.length],
      picked: false,
      pickedInToss: false
    })
  }
  return { sticks, seed: s }
}

export function remainingSticks(state) {
  return state.sticks.reduce((n, st) => n + (st.picked ? 0 : 1), 0)
}

export function inCatchWindow(state) {
  return state.phase === 'air' && state.ballT >= state.catchStart && state.ballT <= state.catchEnd
}

export function airDurationFor(difficulty, need, stage = 1, mode = 'classic') {
  const cfg = DIFFICULTIES[difficulty] || DIFFICULTIES.vua
  const round = Math.floor((Math.max(1, stage) - 1) / TOTAL_STICKS) + 1
  const speedScale = mode === 'endless' ? Math.max(0.68, 1 - (round - 1) * 0.06) : 1
  return Math.round((cfg.baseAir + need * cfg.perStick) * speedScale * 1000) / 1000
}

export function freshGame({ mode = 'classic', difficulty = 'vua', seed = 101 } = {}) {
  const safeMode = mode === 'endless' ? 'endless' : 'classic'
  const safeDiff = DIFFICULTIES[difficulty] ? difficulty : 'vua'
  const cfg = DIFFICULTIES[safeDiff]
  const { sticks, seed: nextSeed } = createSticks(seed)
  const pickTarget = 1
  return {
    mode: safeMode,
    difficulty: safeDiff,
    stage: 1,
    pickTarget,
    need: pickTarget,
    hearts: MAX_HEARTS,
    score: 0,
    combo: 0,
    maxCombo: 0,
    tosses: 0,
    phase: 'ready', // 'ready' | 'air' | 'won' | 'lost'
    elapsed: 0,
    airDuration: airDurationFor(safeDiff, pickTarget, 1, safeMode),
    catchStart: cfg.catchStart,
    catchEnd: cfg.catchEnd,
    ballT: 0,
    ballHeight: 0,
    pickedThisToss: 0,
    sticks,
    seed: nextSeed,
    rhyme: rhymeForStage(1),
    lastEvent: { type: 'start', stage: 1, rhyme: rhymeForStage(1) }
  }
}

function applyPenalty(state, reason) {
  const hearts = Math.max(0, state.hearts - 1)
  const sticks = state.sticks.map(st =>
    st.pickedInToss ? { ...st, picked: false, pickedInToss: false } : st
  )
  const rem = sticks.reduce((n, st) => n + (st.picked ? 0 : 1), 0)
  const need = Math.min(state.pickTarget, rem)
  return {
    ...state,
    hearts,
    combo: 0,
    phase: hearts === 0 ? 'lost' : 'ready',
    elapsed: 0,
    ballT: 0,
    ballHeight: 0,
    pickedThisToss: 0,
    need,
    sticks,
    lastEvent: { type: 'miss', reason, hearts }
  }
}

export function tossBall(state) {
  if (state.phase !== 'ready') return state
  const rem = remainingSticks(state)
  if (rem <= 0) return state
  const need = Math.min(state.pickTarget, rem)
  const cfg = DIFFICULTIES[state.difficulty] || DIFFICULTIES.vua
  const airDuration = airDurationFor(state.difficulty, need, state.stage, state.mode)
  return {
    ...state,
    phase: 'air',
    need,
    elapsed: 0,
    airDuration,
    catchStart: cfg.catchStart,
    catchEnd: cfg.catchEnd,
    ballT: 0,
    ballHeight: 0,
    pickedThisToss: 0,
    tosses: state.tosses + 1,
    lastEvent: { type: 'toss', need, stage: state.stage }
  }
}

export function pickStick(state, stickId) {
  if (state.phase !== 'air') return state
  const target = state.sticks.find(st => st.id === stickId)
  if (!target || target.picked) return state

  if (state.pickedThisToss + 1 > state.need) {
    return applyPenalty(state, 'over_pick')
  }

  const sticks = state.sticks.map(st =>
    st.id === stickId ? { ...st, picked: true, pickedInToss: true } : st
  )
  const pickedThisToss = state.pickedThisToss + 1
  return {
    ...state,
    sticks,
    pickedThisToss,
    lastEvent: { type: 'pick', stickId, pickedThisToss, need: state.need }
  }
}

export function catchBall(state) {
  if (state.phase !== 'air') return state

  if (state.pickedThisToss < state.need) {
    return applyPenalty(state, 'under_pick')
  }
  if (!inCatchWindow(state)) {
    return applyPenalty(state, 'early_catch')
  }

  const sticks = state.sticks.map(st =>
    st.pickedInToss ? { ...st, pickedInToss: false } : st
  )
  const rem = sticks.reduce((n, st) => n + (st.picked ? 0 : 1), 0)
  const combo = state.combo + 1
  const maxCombo = Math.max(state.maxCombo, combo)
  const center = (state.catchStart + state.catchEnd) / 2
  const halfSpan = (state.catchEnd - state.catchStart) / 2
  const perfect = Math.abs(state.ballT - center) <= halfSpan * 0.4
  const catchPoints = state.need * 15 + state.stage * 10 + combo * 10 + (perfect ? 20 : 0)

  if (rem === 0) {
    const stageBonus = state.stage * 50
    const score = state.score + catchPoints + stageBonus

    if (state.mode === 'classic' && state.stage >= MAX_STAGE) {
      return {
        ...state,
        sticks,
        score,
        combo,
        maxCombo,
        phase: 'won',
        elapsed: 0,
        ballT: 0,
        ballHeight: 0,
        pickedThisToss: 0,
        lastEvent: { type: 'win', stage: state.stage, score, perfect }
      }
    }

    const nextStage = state.stage + 1
    const nextTarget = pickTargetForStage(nextStage)
    const { sticks: nextSticks, seed: nextSeed } = createSticks(state.seed + nextStage * 31)
    const rhyme = rhymeForStage(nextStage)
    return {
      ...state,
      stage: nextStage,
      pickTarget: nextTarget,
      need: nextTarget,
      score,
      combo,
      maxCombo,
      phase: 'ready',
      elapsed: 0,
      airDuration: airDurationFor(state.difficulty, nextTarget, nextStage, state.mode),
      ballT: 0,
      ballHeight: 0,
      pickedThisToss: 0,
      sticks: nextSticks,
      seed: nextSeed,
      rhyme,
      lastEvent: { type: 'stage_clear', clearedStage: state.stage, nextStage, rhyme, perfect }
    }
  }

  const nextNeed = Math.min(state.pickTarget, rem)
  return {
    ...state,
    sticks,
    need: nextNeed,
    score: state.score + catchPoints,
    combo,
    maxCombo,
    phase: 'ready',
    elapsed: 0,
    ballT: 0,
    ballHeight: 0,
    pickedThisToss: 0,
    lastEvent: { type: 'catch', picked: state.need, remaining: rem, combo, perfect }
  }
}

export function stepGame(state, dt) {
  if (state.phase !== 'air') return state
  if (typeof dt !== 'number' || !Number.isFinite(dt) || dt <= 0) return state

  const elapsed = state.elapsed + dt
  const ballT = elapsed / state.airDuration
  if (ballT >= 1) {
    return applyPenalty(state, 'dropped')
  }
  const ballHeight = Math.max(0, 4 * ballT * (1 - ballT))
  return {
    ...state,
    elapsed,
    ballT,
    ballHeight
  }
}
