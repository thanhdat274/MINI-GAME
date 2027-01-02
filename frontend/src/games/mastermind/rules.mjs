export const COLORS = [
  { id: 'red', name: 'Đỏ', hex: '#ef4444', symbol: '1' },
  { id: 'orange', name: 'Cam', hex: '#f97316', symbol: '2' },
  { id: 'yellow', name: 'Vàng', hex: '#eab308', symbol: '3' },
  { id: 'green', name: 'Lục', hex: '#22c55e', symbol: '4' },
  { id: 'blue', name: 'Lam', hex: '#3b82f6', symbol: '5' },
  { id: 'purple', name: 'Tím', hex: '#a855f7', symbol: '6' },
  { id: 'pink', name: 'Hồng', hex: '#ec4899', symbol: '7' },
  { id: 'teal', name: 'Ngọc', hex: '#14b8a6', symbol: '8' },
]

export const MODES = [
  { id: 'easy', name: 'Dễ', note: '4 ô · 6 màu không trùng', slots: 4, colorCount: 6, allowDuplicates: false, maxTurns: 10 },
  { id: 'normal', name: 'Thường', note: '4 ô · 6 màu có trùng', slots: 4, colorCount: 6, allowDuplicates: true, maxTurns: 10 },
  { id: 'hard', name: 'Khó', note: '5 ô · 8 màu có trùng', slots: 5, colorCount: 8, allowDuplicates: true, maxTurns: 10 },
]

export function getMode(modeId) {
  return MODES.find(m => m.id === modeId) || MODES[0]
}

export function generateSecret(mode, rng = Math.random) {
  const pool = COLORS.slice(0, mode.colorCount).map(c => c.id)
  if (!mode.allowDuplicates) {
    const copy = [...pool]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    return copy.slice(0, mode.slots)
  }
  const secret = []
  for (let i = 0; i < mode.slots; i++) {
    secret.push(pool[Math.floor(rng() * pool.length)])
  }
  return secret
}

export function evaluateGuess(secret, guess) {
  let black = 0
  const secretCounts = Object.create(null)
  const guessCounts = Object.create(null)

  for (let i = 0; i < secret.length; i++) {
    if (secret[i] === guess[i]) {
      black++
    } else {
      secretCounts[secret[i]] = (secretCounts[secret[i]] || 0) + 1
      guessCounts[guess[i]] = (guessCounts[guess[i]] || 0) + 1
    }
  }

  let white = 0
  for (const color of Object.keys(guessCounts)) {
    if (secretCounts[color]) {
      white += Math.min(secretCounts[color], guessCounts[color])
    }
  }

  return { black, white }
}

export function createGame(modeId = 'easy', rng = Math.random) {
  const mode = getMode(modeId)
  return {
    modeId: mode.id,
    mode,
    secret: generateSecret(mode, rng),
    rows: [],
    current: Array(mode.slots).fill(null),
    cursor: 0,
    status: 'playing', // 'playing' | 'won' | 'lost'
  }
}

function nextEmptySlot(current, startFrom) {
  for (let i = startFrom; i < current.length; i++) {
    if (current[i] === null) return i
  }
  for (let i = 0; i < startFrom; i++) {
    if (current[i] === null) return i
  }
  return Math.min(startFrom, current.length - 1)
}

export function pickColor(state, colorId) {
  if (state.status !== 'playing') return state
  const current = [...state.current]
  const idx = current[state.cursor] === null ? state.cursor : nextEmptySlot(current, state.cursor)
  current[idx] = colorId
  const next = nextEmptySlot(current, (idx + 1) % current.length)
  return { ...state, current, cursor: next }
}

export function selectSlot(state, index) {
  if (state.status !== 'playing') return state
  if (index < 0 || index >= state.current.length) return state
  if (state.cursor === index && state.current[index] !== null) {
    const current = [...state.current]
    current[index] = null
    return { ...state, current, cursor: index }
  }
  return { ...state, cursor: index }
}

export function backspace(state) {
  if (state.status !== 'playing') return state
  const current = [...state.current]
  if (current[state.cursor] !== null) {
    current[state.cursor] = null
    return { ...state, current }
  }
  for (let i = current.length - 1; i >= 0; i--) {
    if (current[i] !== null) {
      current[i] = null
      return { ...state, current, cursor: i }
    }
  }
  return state
}

export function submitGuess(state) {
  if (state.status !== 'playing') return { state, ok: false, reason: 'ended' }
  if (state.current.some(c => c === null)) {
    return { state, ok: false, reason: 'incomplete' }
  }
  if (!state.mode.allowDuplicates) {
    const unique = new Set(state.current)
    if (unique.size !== state.current.length) {
      return { state, ok: false, reason: 'duplicate' }
    }
  }

  const guess = [...state.current]
  const { black, white } = evaluateGuess(state.secret, guess)
  const rows = [...state.rows, { guess, black, white }]
  let status = 'playing'
  if (black === state.mode.slots) {
    status = 'won'
  } else if (rows.length >= state.mode.maxTurns) {
    status = 'lost'
  }

  return {
    ok: true,
    black,
    white,
    state: {
      ...state,
      rows,
      current: Array(state.mode.slots).fill(null),
      cursor: 0,
      status,
    },
  }
}
