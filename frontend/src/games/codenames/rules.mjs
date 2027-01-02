// Luật chơi thuần JS cho trò chơi Mật danh (Codenames) — không phụ thuộc React/DOM.
import { TAG_CLUES, WORDS, normalizeText } from './words.mjs'

export const RED = 'red'
export const BLUE = 'blue'
export const NEUTRAL = 'neutral'
export const BLACK = 'black'

export const GRID_SIZE = 25
// Đội đi trước có 9 thẻ, đội đi sau có 8.
export const FIRST_COUNT = 9
export const SECOND_COUNT = 8
export const NEUTRAL_COUNT = 7
export const BLACK_COUNT = 1

export const TEAM_LABEL = {
  [RED]: 'Đội Đỏ',
  [BLUE]: 'Đội Xanh',
  [NEUTRAL]: 'Dân thường',
  [BLACK]: 'Sát thủ',
}

export function otherTeam(team) {
  return team === RED ? BLUE : RED
}

function shuffle(list, rng = Math.random) {
  const arr = [...list]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function remainingCounts(state) {
  const counts = { [RED]: 0, [BLUE]: 0, [NEUTRAL]: 0, [BLACK]: 0 }
  for (const card of state.cards) {
    if (!card.revealed) counts[card.role]++
  }
  return counts
}

// first: đội đi trước, mặc định bốc ngẫu nhiên.
export function freshBoard(rng = Math.random, mode = 'guesser', first = rng() < 0.5 ? RED : BLUE) {
  const chosenWords = shuffle(WORDS, rng).slice(0, GRID_SIZE)
  const roles = shuffle(
    [
      ...Array(FIRST_COUNT).fill(first),
      ...Array(SECOND_COUNT).fill(otherTeam(first)),
      ...Array(NEUTRAL_COUNT).fill(NEUTRAL),
      ...Array(BLACK_COUNT).fill(BLACK),
    ],
    rng
  )

  const cards = chosenWords.map((entry, id) => ({
    id,
    word: entry.word,
    tags: [...entry.tags],
    role: roles[id],
    revealed: false,
    revealedBy: null,
  }))

  return {
    mode,
    cards,
    first,
    turn: first,
    phase: 'clue', // 'clue' | 'guess' | 'over'
    clue: null,
    log: [],
    winner: null,
    winReason: null, // 'all_found' | 'assassin' | null
    lastPick: null,
    error: null,
  }
}

export function giveClue(state, clueWord, count, tag = null) {
  if (state.phase !== 'clue') {
    return { ...state, error: 'Hiện không phải lượt ra gợi ý.' }
  }
  const trimmed = String(clueWord || '').trim()
  if (!trimmed) {
    return { ...state, error: 'Hãy nhập từ gợi ý trước khi gửi.' }
  }
  const normClue = normalizeText(trimmed)
  if (!normClue) {
    return { ...state, error: 'Từ gợi ý không hợp lệ.' }
  }

  const conflict = state.cards.some(
    card => !card.revealed && clueTouches(trimmed, card.word)
  )
  if (conflict) {
    return { ...state, error: 'Gợi ý không được chứa chữ của thẻ chưa lật trên bàn.' }
  }

  const parsed = Math.floor(Number(count))
  const safeCount = Number.isFinite(parsed) ? Math.max(1, Math.min(9, parsed)) : 1

  const clue = {
    word: trimmed,
    count: safeCount,
    team: state.turn,
    tag: tag || null,
    guessesLeft: safeCount + 1, // Luật chuẩn: được đoán tối đa số lượng + 1
    guessesMade: 0,
  }

  return {
    ...state,
    phase: 'guess',
    clue,
    log: [...state.log, { type: 'clue', team: state.turn, word: trimmed, count: safeCount }],
    error: null,
  }
}

export function pickCard(state, index) {
  if (state.phase !== 'guess' || !state.clue) return state
  if (index < 0 || index >= state.cards.length) return state
  const target = state.cards[index]
  if (!target || target.revealed) return state

  const team = state.turn
  const enemy = otherTeam(team)
  const cards = state.cards.map((card, i) =>
    i === index ? { ...card, revealed: true, revealedBy: team } : card
  )

  const logEntry = {
    type: 'pick',
    team,
    word: target.word,
    role: target.role,
    index,
  }
  const nextLog = [...state.log, logEntry]
  const lastPick = { index, word: target.word, role: target.role, team }

  // 1. Trúng thẻ Đen (Sát thủ) -> thua ngay lập tức
  if (target.role === BLACK) {
    return {
      ...state,
      cards,
      phase: 'over',
      clue: null,
      winner: enemy,
      winReason: 'assassin',
      lastPick,
      log: nextLog,
      error: null,
    }
  }

  // 2. Kiểm tra điều kiện thắng (đội nào hết thẻ chưa lật trước sẽ thắng ngay)
  const left = { [RED]: 0, [BLUE]: 0 }
  for (const card of cards) {
    if (!card.revealed && (card.role === RED || card.role === BLUE)) {
      left[card.role]++
    }
  }
  if (left[RED] === 0 || left[BLUE] === 0) {
    const winner = left[RED] === 0 ? RED : BLUE
    return {
      ...state,
      cards,
      phase: 'over',
      clue: null,
      winner,
      winReason: 'all_found',
      lastPick,
      log: nextLog,
      error: null,
    }
  }

  // 3. Đoán đúng thẻ của đội mình
  if (target.role === team) {
    const guessesLeft = state.clue.guessesLeft - 1
    const guessesMade = state.clue.guessesMade + 1
    if (guessesLeft <= 0) {
      return {
        ...state,
        cards,
        turn: enemy,
        phase: 'clue',
        clue: null,
        lastPick,
        log: nextLog,
        error: null,
      }
    }
    return {
      ...state,
      cards,
      clue: { ...state.clue, guessesLeft, guessesMade },
      lastPick,
      log: nextLog,
      error: null,
    }
  }

  // 4. Đoán trúng Dân thường hoặc thẻ đối thủ -> mất lượt ngay
  return {
    ...state,
    cards,
    turn: enemy,
    phase: 'clue',
    clue: null,
    lastPick,
    log: nextLog,
    error: null,
  }
}

export function endTurn(state) {
  if (state.phase !== 'guess') return state
  const team = state.turn
  return {
    ...state,
    turn: otherTeam(team),
    phase: 'clue',
    clue: null,
    log: [...state.log, { type: 'pass', team }],
    error: null,
  }
}

// Luật gốc cấm gợi ý chứa chữ trên thẻ chưa lật, và cấm cả một phần của thẻ. So có dấu để "Ban đêm" không đụng thẻ "Bàn".
export function clueTouches(clue, word) {
  const a = ` ${clue.toLowerCase().normalize('NFC').split(/\s+/).join(' ').trim()} `
  const b = ` ${word.toLowerCase().normalize('NFC')} `
  return normalizeText(clue) === normalizeText(word) || a.includes(b) || b.includes(a)
}

// Gợi ý danh sách thẻ chủ đề phổ biến trên bàn hiện tại cho người chơi khi làm Đội trưởng
export function suggestTagsForBoard(state, team = state.turn) {
  const unrevealed = state.cards.filter(c => !c.revealed)
  const usedWords = new Set(
    state.log.filter(e => e.type === 'clue').map(e => normalizeText(e.word))
  )

  const tagMap = new Map()
  for (const card of unrevealed) {
    if (card.role !== team) continue
    for (const tag of card.tags) {
      const clueWord = TAG_CLUES[tag]
      if (!clueWord) continue
      const norm = normalizeText(clueWord)
      if (unrevealed.some(c => clueTouches(clueWord, c.word))) continue
      if (!tagMap.has(tag)) {
        tagMap.set(tag, {
          tag,
          word: clueWord,
          own: 0,
          enemy: 0,
          neutral: 0,
          black: 0,
          used: usedWords.has(norm),
        })
      }
      tagMap.get(tag).own++
    }
  }

  for (const card of unrevealed) {
    if (card.role === team) continue
    for (const tag of card.tags) {
      const info = tagMap.get(tag)
      if (!info) continue
      if (card.role === BLACK) info.black++
      else if (card.role === NEUTRAL) info.neutral++
      else info.enemy++
    }
  }

  return [...tagMap.values()]
    .map(item => ({
      ...item,
      score:
        item.own * 3.2 +
        (item.own >= 2 ? 1.4 : 0) +
        (item.own >= 3 ? 0.9 : 0) -
        item.black * 100 -
        item.enemy * 3.8 -
        item.neutral * 1.4 -
        (item.used ? 8 : 0),
    }))
    .sort((a, b) => b.score - a.score)
}

export function botGiveClue(state, rng = Math.random) {
  const team = state.turn
  const candidates = suggestTagsForBoard(state, team)

  if (candidates.length > 0) {
    // Ưu tiên mạnh các gợi ý không dính thẻ Đen và chưa dùng
    let pool = candidates.filter(c => c.black === 0 && !c.used)
    if (!pool.length) pool = candidates.filter(c => c.black === 0)
    if (!pool.length) pool = candidates

    // Thêm chút ngẫu nhiên nhỏ trong top ứng viên để ván chơi đa dạng
    let best = pool[0]
    let bestScore = -Infinity
    for (const c of pool.slice(0, 6)) {
      const s = c.score + rng() * 0.4
      if (s > bestScore) {
        bestScore = s
        best = c
      }
    }

    const targets = state.cards
      .filter(c => !c.revealed && c.role === team && c.tags.includes(best.tag))
      .map(c => c.id)

    return {
      word: best.word,
      count: Math.max(1, Math.min(targets.length || best.own, 9)),
      tag: best.tag,
      targets,
    }
  }

  // Dự phòng hiếm gặp nếu mọi tag đều trùng chữ trên bàn
  const fallbackWords = ['Bí mật', 'Liên kết', 'Ký hiệu', 'Mật mã', 'Dấu vết']
  const unrevealedWords = new Set(
    state.cards.filter(c => !c.revealed).map(c => normalizeText(c.word))
  )
  const word = fallbackWords.find(w => !unrevealedWords.has(normalizeText(w))) || 'Mật hiệu'
  return { word, count: 1, tag: null, targets: [] }
}

// Đoán thẻ dựa trên gợi ý hiện tại (dùng cho Bot đồng đội ở chế độ Đội trưởng hoặc Đội Xanh AI)
export function botPickCard(state, rng = Math.random) {
  if (state.phase !== 'guess' || !state.clue) {
    return { action: 'end' }
  }

  const unrevealed = state.cards.filter(c => !c.revealed)
  if (!unrevealed.length) return { action: 'end' }

  const clue = state.clue
  const normClue = normalizeText(clue.word)
  const clueTokens = normClue.split(' ').filter(t => t.length >= 2)

  // Suy luận các tag khớp với gợi ý văn bản (khi người chơi tự gõ gợi ý)
  const matchedTags = new Set()
  if (clue.tag) matchedTags.add(clue.tag)
  for (const [tag, label] of Object.entries(TAG_CLUES)) {
    const normLabel = normalizeText(label)
    const normTag = tag.replace(/_/g, ' ')
    if (
      normLabel === normClue ||
      normTag === normClue ||
      normLabel.includes(normClue) ||
      normClue.includes(normLabel)
    ) {
      matchedTags.add(tag)
    } else if (clueTokens.length > 0) {
      const labelTokens = normLabel.split(' ')
      if (clueTokens.some(t => labelTokens.includes(t))) {
        matchedTags.add(tag)
      }
    }
  }

  // Nếu bot đã đoán đủ số lượng gợi ý (chỉ còn 1 lượt bonus), chỉ đoán tiếp khi có thẻ cực kỳ chắc chắn
  const isBonusGuess = clue.guessesLeft <= 1

  const scored = unrevealed.map(card => {
    let score = 0
    // Khớp tag trực tiếp
    for (const tag of card.tags) {
      if (clue.tag && tag === clue.tag) score += 6.0
      else if (matchedTags.has(tag)) score += 4.5
    }

    // Khớp một phần từ ngữ (người chơi gõ từ liên quan)
    const normCard = normalizeText(card.word)
    const cardTokens = normCard.split(' ')
    for (const tok of clueTokens) {
      if (cardTokens.includes(tok)) score += 3.2
      else if (normCard.includes(tok) && tok.length >= 3) score += 1.6
    }

    // Nếu đây là lượt của Bot địch (đội Xanh trong chế độ guesser), cho Bot độ chính xác thực tế
    // (không gian lận xem toàn bộ đáp án nhưng tránh đoán bừa vào thẻ Đen khi đã khớp tag)
    if (score > 0 && state.mode === 'guesser' && state.turn === BLUE && card.role === BLACK) {
      score -= 2.0
    }

    score += rng() * 0.65
    return { id: card.id, score, strong: score >= 3.5 }
  })

  scored.sort((a, b) => b.score - a.score)
  const best = scored[0]

  // Dừng lượt nếu đã đoán hết số lượng gợi ý và không có ứng viên rõ ràng
  if (isBonusGuess && !best.strong) {
    return { action: 'end' }
  }

  // Nếu đã đoán ít nhất 1 thẻ và không còn thẻ nào có liên hệ với gợi ý -> dừng để tránh mất điểm oan
  if (clue.guessesMade > 0 && best.score < 2.2) {
    return { action: 'end' }
  }

  return { action: 'pick', index: best.id }
}
