export const LANGS = {
  vi_plain: { id: 'vi_plain', name: 'Tiếng Việt', note: 'Không dấu · Gõ nhanh' },
  vi_tone: { id: 'vi_tone', name: 'Việt có dấu', note: 'Luyện gõ dấu chuẩn' },
  en: { id: 'en', name: 'Tiếng Anh', note: 'Từ vựng thông dụng' },
}

export const DIFFS = {
  easy: { id: 'easy', name: 'Dễ', note: 'Rơi chậm', speed: 7.5, spawnMs: 2600 },
  normal: { id: 'normal', name: 'Thường', note: 'Nhịp vừa', speed: 11, spawnMs: 2000 },
  hard: { id: 'hard', name: 'Khó', note: 'Dồn dập', speed: 15, spawnMs: 1450 },
}

export const WORDS = {
  vi_plain: {
    normal: [
      'nha', 'cay', 'hoa', 'may', 'gio', 'mua', 'nang', 'bien', 'song', 'nui',
      'rung', 'sao', 'trang', 'chim', 'meo', 'cho', 'voi', 'ho', 'tho', 'rua',
      'banh', 'pho', 'com', 'tra', 'sua', 'xoai', 'cam', 'nho', 'tao', 'dua',
      'sach', 'but', 'den', 'ban', 'ghe', 'cua', 'duong', 'cau', 'thuyen', 'xe',
    ],
    boss: ['thienha', 'mattrang', 'cauthang', 'dongho', 'khunglong', 'phuonghoang', 'maybay'],
  },
  vi_tone: {
    normal: [
      'nhà', 'cây', 'hoa', 'mây', 'gió', 'mưa', 'nắng', 'biển', 'sông', 'núi',
      'rừng', 'sao', 'trăng', 'chim', 'mèo', 'chó', 'voi', 'hổ', 'thỏ', 'rùa',
      'bánh', 'phở', 'cơm', 'trà', 'sữa', 'xoài', 'cam', 'nho', 'táo', 'dứa',
      'sách', 'bút', 'đèn', 'bàn', 'ghế', 'cửa', 'đường', 'cầu', 'thuyền', 'xe',
    ],
    boss: ['thiênhà', 'mặttrăng', 'cầuvồng', 'đồnghồ', 'khủnglong', 'phượnghoàng', 'máybay'],
  },
  en: {
    normal: [
      'sun', 'sky', 'star', 'moon', 'wind', 'rain', 'fire', 'wave', 'rock', 'tree',
      'bird', 'wolf', 'bear', 'lion', 'frog', 'fish', 'ship', 'code', 'game', 'play',
      'fast', 'jump', 'glow', 'beam', 'hero', 'city', 'nova', 'orb', 'zen', 'bolt',
      'pixel', 'laser', 'orbit', 'spark', 'comet', 'cloud', 'storm', 'light', 'earth', 'space',
    ],
    boss: ['asteroid', 'supernova', 'starship', 'galaxy', 'meteorite', 'constellation', 'hyperdrive'],
  },
}

export const EMP_MAX = 8

export function createGame(lang = 'vi_plain', diff = 'normal') {
  const l = LANGS[lang] ? lang : 'vi_plain'
  const d = DIFFS[diff] ? diff : 'normal'
  return {
    lang: l,
    diff: d,
    wave: 1,
    score: 0,
    hp: 5,
    maxHp: 5,
    combo: 0,
    bestCombo: 0,
    correctChars: 0,
    totalChars: 0,
    destroyed: 0,
    empCharge: 0,
    elapsedMs: 0,
    meteors: [],
    lockedId: null,
    nextId: 1,
    over: false,
  }
}

export function spawnMeteor(state, rng = Math.random, forceBoss = false) {
  if (state.over) return state
  const bank = WORDS[state.lang] || WORDS.vi_plain
  const hasBoss = state.meteors.some(m => m.boss)
  const isBoss = forceBoss || (!hasBoss && state.destroyed > 0 && state.destroyed % 8 === 0 && rng() < 0.65)
  const pool = isBoss ? bank.boss : bank.normal

  const usedFirst = new Set(state.meteors.map(m => m.word[0]?.toLowerCase()))
  const filtered = pool.filter(w => !usedFirst.has(w[0].toLowerCase()))
  const list = filtered.length > 0 ? filtered : pool
  const word = list[Math.floor(rng() * list.length)]

  const cfg = DIFFS[state.diff] || DIFFS.normal
  const waveMult = 1 + (state.wave - 1) * 0.1
  const speed = cfg.speed * waveMult * (isBoss ? 0.62 : 0.88 + rng() * 0.28)
  const x = 14 + rng() * 72

  const meteor = {
    id: state.nextId,
    word,
    typed: 0,
    x,
    y: 4,
    speed,
    boss: isBoss,
  }

  return {
    ...state,
    nextId: state.nextId + 1,
    meteors: [...state.meteors, meteor],
  }
}

export function stepGame(state, dtMs) {
  if (state.over) return state
  const dtSec = Math.max(0, dtMs) / 1000
  let hp = state.hp
  let combo = state.combo
  let lockedId = state.lockedId
  const alive = []

  for (const m of state.meteors) {
    const ny = m.y + m.speed * dtSec
    if (ny >= 96) {
      hp = Math.max(0, hp - (m.boss ? 2 : 1))
      combo = 0
      if (lockedId === m.id) lockedId = null
    } else {
      alive.push({ ...m, y: ny })
    }
  }

  return {
    ...state,
    elapsedMs: state.elapsedMs + Math.max(0, dtMs),
    meteors: alive,
    hp,
    combo,
    lockedId,
    over: hp <= 0,
  }
}

export function typeChar(state, rawChar) {
  if (state.over || !rawChar) return { state, event: 'none', target: null }
  const ch = rawChar.toLowerCase()
  const totalChars = state.totalChars + 1

  let target = state.lockedId ? state.meteors.find(m => m.id === state.lockedId) : null

  if (!target) {
    // Pick the lowest (closest to city) meteor matching first character
    const candidates = state.meteors
      .filter(m => m.word[0]?.toLowerCase() === ch)
      .sort((a, b) => b.y - a.y)
    target = candidates[0] || null
  }

  if (!target || target.word[target.typed]?.toLowerCase() !== ch) {
    return {
      state: { ...state, totalChars, combo: 0 },
      event: 'miss',
      target: null,
    }
  }

  const nextTyped = target.typed + 1
  const nextCombo = state.combo + 1
  const bestCombo = Math.max(state.bestCombo, nextCombo)
  const correctChars = state.correctChars + 1

  if (nextTyped >= target.word.length) {
    const mult = target.boss ? 2 : 1
    const gained = (target.word.length * 10 + Math.min(50, nextCombo * 2)) * mult
    const destroyed = state.destroyed + 1
    const wave = 1 + Math.floor(destroyed / 6)
    const empCharge = Math.min(EMP_MAX, (state.empCharge || 0) + 1)
    return {
      state: {
        ...state,
        score: state.score + gained,
        combo: nextCombo,
        bestCombo,
        correctChars,
        totalChars,
        destroyed,
        empCharge,
        wave,
        lockedId: null,
        meteors: state.meteors.filter(m => m.id !== target.id),
      },
      event: 'destroy',
      target: { ...target, typed: nextTyped },
      gained,
    }
  }

  const updated = { ...target, typed: nextTyped }
  return {
    state: {
      ...state,
      combo: nextCombo,
      bestCombo,
      correctChars,
      totalChars,
      lockedId: target.id,
      meteors: state.meteors.map(m => (m.id === target.id ? updated : m)),
    },
    event: 'hit',
    target: updated,
  }
}

export function triggerEmp(state) {
  if (state.over || (state.empCharge || 0) < EMP_MAX) {
    return { state, fired: false, cleared: 0, bossHit: 0 }
  }
  let score = state.score
  let destroyed = state.destroyed
  let cleared = 0
  let bossHit = 0
  const remaining = []

  for (const m of state.meteors) {
    if (!m.boss) {
      cleared++
      destroyed++
      score += m.word.length * 10
    } else {
      bossHit++
      const rem = m.word.length - m.typed
      const dmg = Math.max(4, Math.ceil(rem / 2))
      const nextTyped = m.typed + dmg
      if (nextTyped >= m.word.length) {
        cleared++
        destroyed++
        score += m.word.length * 20
      } else {
        remaining.push({ ...m, typed: nextTyped })
      }
    }
  }

  const stillLocked = remaining.some(m => m.id === state.lockedId)
  return {
    state: {
      ...state,
      score,
      destroyed,
      wave: 1 + Math.floor(destroyed / 6),
      empCharge: 0,
      lockedId: stillLocked ? state.lockedId : null,
      meteors: remaining,
    },
    fired: true,
    cleared,
    bossHit,
  }
}

export function calcWpm(correctChars, elapsedMs) {
  if (elapsedMs < 1000 || correctChars <= 0) return 0
  return Math.round(correctChars / 5 / (elapsedMs / 60000))
}

export function calcAccuracy(correctChars, totalChars) {
  if (totalChars <= 0) return 100
  return Math.round((correctChars / totalChars) * 100)
}
