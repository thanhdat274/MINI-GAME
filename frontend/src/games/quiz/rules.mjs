import { QUESTIONS, TOPICS } from './questions.mjs'

export const TOTAL_QUESTIONS = 15
export const SAFE_MILESTONES = [5, 10]
export const LADDER_PRIZES = [
  100, 200, 300, 500, 1000,
  1500, 2000, 3000, 4500, 6000,
  8000, 10000, 12500, 15000, 20000,
]
export const QUESTION_TIME = { arena: 15, ladder: 20 }
export const OPTION_LETTERS = ['A', 'B', 'C', 'D']

const BOT_PROFILES = [
  { name: 'Thỏ Bông', icon: '🐰', skill: 0.72 },
  { name: 'Gấu Mây', icon: '🐻', skill: 0.78 },
  { name: 'Mèo Mít', icon: '🐱', skill: 0.75 },
  { name: 'Cáo Kem', icon: '🦊', skill: 0.83 },
  { name: 'Cú Đêm', icon: '🦉', skill: 0.87 },
  { name: 'Vịt Xoài', icon: '🐥', skill: 0.68 },
  { name: 'Nai Khoai', icon: '🦌', skill: 0.74 },
  { name: 'Rồng Lửa', icon: '🐲', skill: 0.85 },
  { name: 'Kỳ Lân', icon: '🦄', skill: 0.84 },
  { name: 'Sóc Nâu', icon: '🐿️', skill: 0.76 },
  { name: 'Ếch Xanh', icon: '🐸', skill: 0.70 },
  { name: 'Gà Trống', icon: '🐓', skill: 0.71 },
  { name: 'Cún Bông', icon: '🐶', skill: 0.73 },
  { name: 'Gấu Trúc', icon: '🐼', skill: 0.80 },
  { name: 'Hổ Vằn', icon: '🐯', skill: 0.79 },
  { name: 'Chim Cánh Cụt', icon: '🐧', skill: 0.77 },
  { name: 'Ong Vàng', icon: '🐝', skill: 0.82 },
  { name: 'Bạch Tuộc', icon: '🐙', skill: 0.81 },
  { name: 'Cá Heo', icon: '🐬', skill: 0.78 },
]

function shuffle(list, rng = Math.random) {
  const arr = [...list]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function poolForTopic(topic = 'all') {
  if (!topic || topic === 'all') return QUESTIONS
  const filtered = QUESTIONS.filter(q => q.topic === topic)
  return filtered.length ? filtered : QUESTIONS
}

// Tạo bộ 15 câu hỏi tăng dần độ khó: 5 câu Dễ (1), 5 câu Vừa (2), 5 câu Khó (3).
export function buildQuestionDeck(topic = 'all', rng = Math.random) {
  const pool = poolForTopic(topic)
  const used = new Set()
  const deck = []

  for (const level of [1, 2, 3]) {
    const candidates = shuffle(pool.filter(q => q.level === level && !used.has(q.id)), rng)
    for (const q of candidates.slice(0, 5)) {
      deck.push(q)
      used.add(q.id)
    }
  }

  // Nếu một chủ đề thiếu câu ở mức nào đó, bổ sung từ phần còn lại cùng chủ đề rồi toàn bộ ngân hàng.
  if (deck.length < TOTAL_QUESTIONS) {
    const extra = shuffle(pool.filter(q => !used.has(q.id)), rng)
    for (const q of extra) {
      if (deck.length >= TOTAL_QUESTIONS) break
      deck.push(q)
      used.add(q.id)
    }
  }
  if (deck.length < TOTAL_QUESTIONS) {
    const fallback = shuffle(QUESTIONS.filter(q => !used.has(q.id)), rng)
    for (const q of fallback) {
      if (deck.length >= TOTAL_QUESTIONS) break
      deck.push(q)
      used.add(q.id)
    }
  }

  return deck.slice(0, TOTAL_QUESTIONS)
}

function makeContestants(playerName = 'Bạn') {
  const player = {
    id: 'player',
    name: playerName || 'Bạn',
    icon: '⭐',
    isPlayer: true,
    skill: 1,
    alive: true,
    lastAnswer: null,
    eliminatedAt: null,
  }
  const bots = BOT_PROFILES.map((b, i) => ({
    id: `bot-${i + 1}`,
    name: b.name,
    icon: b.icon,
    isPlayer: false,
    skill: b.skill,
    alive: true,
    lastAnswer: null,
    eliminatedAt: null,
  }))
  return [player, ...bots]
}

export function freshQuiz({ mode = 'arena', topic = 'all', playerName = 'Bạn', rng = Math.random } = {}) {
  const validMode = mode === 'ladder' ? 'ladder' : 'arena'
  const validTopic = TOPICS.some(t => t.id === topic) ? topic : 'all'
  const questions = buildQuestionDeck(validTopic, rng)
  const seenIds = questions.map(q => q.id)

  return {
    mode: validMode,
    topic: validTopic,
    questions,
    seenIds,
    at: 0,
    phase: 'question', // 'question' | 'reveal' | 'done'
    status: 'playing', // 'playing' | 'won' | 'lost'
    bellWon: false,
    winReason: null,
    score: 0,
    safeScore: 0,
    streak: 0,
    bestStreak: 0,
    correctCount: 0,
    selected: null,
    timedOut: false,
    lastCorrect: null,
    hiddenOptions: [],
    audiencePoll: null,
    rescueShield: false,
    rescuedThisRound: false,
    canRescue: false,
    eliminatedThisRound: [],
    lastBotChoices: null,
    lifelines: validMode === 'ladder'
      ? { '50:50': true, audience: true, skip: true }
      : { rescue: true },
    contestants: validMode === 'arena' ? makeContestants(playerName) : [],
    history: [],
  }
}

// Tính đáp án của các thí sinh máy còn trụ lại trong Đấu trường.
export function botAnswers(question, contestants, rng = Math.random) {
  const penaltyByLevel = { 1: 0.08, 2: -0.06, 3: -0.22 }
  const shift = penaltyByLevel[question.level] ?? 0
  const choices = {}
  const wrongIndices = [0, 1, 2, 3].filter(i => i !== question.answer)

  for (const c of contestants) {
    if (c.isPlayer || !c.alive) continue
    const chance = Math.max(0.22, Math.min(0.95, c.skill + shift))
    if (rng() < chance) {
      choices[c.id] = question.answer
    } else {
      choices[c.id] = wrongIndices[Math.floor(rng() * wrongIndices.length)]
    }
  }
  return choices
}

function resolveArenaRound(state, choiceIndex, timedOut, timeLeft, rng) {
  const q = state.questions[state.at]
  const isRight = !timedOut && choiceIndex === q.answer
  const botMap = botAnswers(q, state.contestants, rng)
  const eliminatedThisRound = []
  let rescuedThisRound = false
  let rescueShield = state.rescueShield

  const contestants = state.contestants.map(c => {
    if (!c.alive) return c
    if (c.isPlayer) {
      if (isRight) {
        return { ...c, lastAnswer: choiceIndex }
      }
      if (rescueShield) {
        rescuedThisRound = true
        rescueShield = false
        return { ...c, alive: true, lastAnswer: timedOut ? null : choiceIndex }
      }
      eliminatedThisRound.push(c.id)
      return { ...c, alive: false, lastAnswer: timedOut ? null : choiceIndex, eliminatedAt: state.at + 1 }
    }
    const pick = botMap[c.id]
    if (pick === q.answer) {
      return { ...c, lastAnswer: pick }
    }
    eliminatedThisRound.push(c.id)
    return { ...c, alive: false, lastAnswer: pick, eliminatedAt: state.at + 1 }
  })

  const playerAlive = contestants[0].alive
  const streak = isRight ? state.streak + 1 : 0
  const bestStreak = Math.max(state.bestStreak, streak)
  const speedBonus = isRight ? Math.max(0, Math.round(timeLeft * 15)) : 0
  const levelPoints = isRight ? q.level * 150 + streak * 40 + speedBonus : 0
  const canRescue = !playerAlive && Boolean(state.lifelines.rescue)

  return {
    ...state,
    phase: 'reveal',
    selected: timedOut ? null : choiceIndex,
    timedOut,
    lastCorrect: isRight,
    score: state.score + levelPoints,
    streak,
    bestStreak,
    correctCount: state.correctCount + (isRight ? 1 : 0),
    contestants,
    eliminatedThisRound,
    lastBotChoices: botMap,
    rescueShield,
    rescuedThisRound,
    canRescue,
    history: [...state.history, { id: q.id, choice: timedOut ? null : choiceIndex, right: isRight }],
  }
}

function resolveLadderRound(state, choiceIndex, timedOut, timeLeft) {
  const q = state.questions[state.at]
  const isRight = !timedOut && choiceIndex === q.answer
  const step = state.at + 1

  if (isRight) {
    const streak = state.streak + 1
    const bestStreak = Math.max(state.bestStreak, streak)
    const speedBonus = Math.max(0, Math.round(timeLeft * 10))
    const streakBonus = streak >= 2 ? (streak - 1) * 50 : 0
    const rungPrize = LADDER_PRIZES[state.at] ?? LADDER_PRIZES[LADDER_PRIZES.length - 1]
    const safeScore = SAFE_MILESTONES.includes(step) ? rungPrize : state.safeScore
    const score = rungPrize + streakBonus + speedBonus

    return {
      ...state,
      phase: 'reveal',
      selected: choiceIndex,
      timedOut: false,
      lastCorrect: true,
      score,
      safeScore,
      streak,
      bestStreak,
      correctCount: state.correctCount + 1,
      history: [...state.history, { id: q.id, choice: choiceIndex, right: true }],
    }
  }

  return {
    ...state,
    phase: 'reveal',
    selected: timedOut ? null : choiceIndex,
    timedOut,
    lastCorrect: false,
    score: state.safeScore,
    streak: 0,
    history: [...state.history, { id: q.id, choice: timedOut ? null : choiceIndex, right: false }],
  }
}

export function selectAnswer(state, choiceIndex, timeLeft = 0, rng = Math.random) {
  if (state.status !== 'playing' || state.phase !== 'question') return state
  if (choiceIndex < 0 || choiceIndex > 3) return state
  if (state.hiddenOptions.includes(choiceIndex)) return state

  if (state.mode === 'arena') {
    return resolveArenaRound(state, choiceIndex, false, timeLeft, rng)
  }
  return resolveLadderRound(state, choiceIndex, false, timeLeft)
}

export function timeoutQuestion(state, rng = Math.random) {
  if (state.status !== 'playing' || state.phase !== 'question') return state
  if (state.mode === 'arena') {
    return resolveArenaRound(state, null, true, 0, rng)
  }
  return resolveLadderRound(state, null, true, 0)
}

export function useLifeline(state, lifeline, rng = Math.random) {
  if (state.status !== 'playing') return state
  if (!state.lifelines[lifeline]) return state

  const q = state.questions[state.at]

  // Đấu trường: Cứu trợ (dùng ngay khi bị loại ở màn kết quả câu, hoặc bật lá chắn trước khi trả lời).
  if (lifeline === 'rescue' && state.mode === 'arena') {
    if (state.phase === 'reveal' && state.contestants[0] && !state.contestants[0].alive) {
      const contestants = state.contestants.map(c =>
        c.isPlayer ? { ...c, alive: true, eliminatedAt: null } : c
      )
      return {
        ...state,
        contestants,
        lifelines: { ...state.lifelines, rescue: false },
        canRescue: false,
        rescuedThisRound: true,
        eliminatedThisRound: state.eliminatedThisRound.filter(id => id !== 'player'),
      }
    }
    if (state.phase === 'question') {
      return {
        ...state,
        rescueShield: true,
        lifelines: { ...state.lifelines, rescue: false },
      }
    }
    return state
  }

  // Các quyền trợ giúp của chế độ Leo mốc chỉ dùng khi đang ở pha câu hỏi.
  if (state.phase !== 'question') return state

  if (lifeline === '50:50') {
    const wrong = [0, 1, 2, 3].filter(i => i !== q.answer)
    const toHide = shuffle(wrong, rng).slice(0, 2).sort((a, b) => a - b)
    return {
      ...state,
      hiddenOptions: toHide,
      lifelines: { ...state.lifelines, '50:50': false },
    }
  }

  if (lifeline === 'audience') {
    const available = [0, 1, 2, 3].filter(i => !state.hiddenOptions.includes(i))
    const baseRight = q.level === 1 ? 62 : q.level === 2 ? 50 : 40
    const rightPct = Math.min(82, baseRight + Math.floor(rng() * 18))
    let rem = 100 - rightPct
    const poll = [0, 0, 0, 0]
    poll[q.answer] = rightPct
    const others = available.filter(i => i !== q.answer)
    others.forEach((idx, pos) => {
      if (pos === others.length - 1) {
        poll[idx] = rem
      } else {
        const share = Math.floor(rng() * (rem + 1))
        poll[idx] = share
        rem -= share
      }
    })
    return {
      ...state,
      audiencePoll: poll,
      lifelines: { ...state.lifelines, audience: false },
    }
  }

  if (lifeline === 'skip') {
    const seen = new Set(state.seenIds)
    const topicPool = poolForTopic(state.topic)
    const pickFrom = list => {
      const fresh = list.filter(item => !seen.has(item.id))
      return fresh.length ? fresh[Math.floor(rng() * fresh.length)] : null
    }
    const replacement =
      pickFrom(topicPool.filter(item => item.level === q.level)) ||
      pickFrom(topicPool) ||
      pickFrom(QUESTIONS.filter(item => item.level === q.level)) ||
      pickFrom(QUESTIONS)

    if (!replacement) return state
    const questions = state.questions.map((item, idx) => (idx === state.at ? replacement : item))
    return {
      ...state,
      questions,
      seenIds: [...state.seenIds, replacement.id],
      hiddenOptions: [],
      audiencePoll: null,
      lifelines: { ...state.lifelines, skip: false },
    }
  }

  return state
}

export function nextQuestion(state) {
  if (state.status !== 'playing' || state.phase !== 'reveal') return state

  if (state.mode === 'arena') {
    const player = state.contestants[0]
    if (!player?.alive) {
      return { ...state, phase: 'done', status: 'lost', bellWon: false, canRescue: false }
    }
    const aliveBots = state.contestants.filter(c => !c.isPlayer && c.alive).length
    if (aliveBots === 0) {
      return {
        ...state,
        phase: 'done',
        status: 'won',
        bellWon: true,
        winReason: 'last-standing',
        score: state.score + 500,
      }
    }
    if (state.at + 1 >= state.questions.length) {
      return {
        ...state,
        phase: 'done',
        status: 'won',
        bellWon: true,
        winReason: 'completed',
        score: state.score + 300,
      }
    }
    return {
      ...state,
      at: state.at + 1,
      phase: 'question',
      selected: null,
      timedOut: false,
      lastCorrect: null,
      rescuedThisRound: false,
      canRescue: false,
      eliminatedThisRound: [],
      lastBotChoices: null,
    }
  }

  // Chế độ Leo mốc 15 câu
  if (!state.lastCorrect) {
    return { ...state, phase: 'done', status: 'lost', bellWon: false }
  }
  if (state.at + 1 >= state.questions.length) {
    return { ...state, phase: 'done', status: 'won', bellWon: true, winReason: 'ladder-clear' }
  }
  return {
    ...state,
    at: state.at + 1,
    phase: 'question',
    selected: null,
    timedOut: false,
    lastCorrect: null,
    hiddenOptions: [],
    audiencePoll: null,
  }
}

export function survivorsCount(state) {
  return state.contestants.filter(c => c.alive).length
}
