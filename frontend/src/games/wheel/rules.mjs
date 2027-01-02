// Luật chơi thuần JS (không phụ thuộc React/DOM) cho Chiếc nón kỳ diệu.
import { ALPHABET, PUZZLES, normalizePhrase, stripTone } from './puzzles.mjs'

export const TOTAL_ROUNDS = 3
export const SOLVE_BONUS = 1000
export const COMPLETE_BONUS = 500
export const BONUS_POINTS = 300

// 16 ô trên chiếc nón kỳ diệu (mỗi ô 22.5 độ).
export const WHEEL_SEGMENTS = [
  { id: 'p1000', type: 'points', value: 1000, label: '1000', color: '#e11d48', ink: '#ffffff' },
  { id: 'p200a', type: 'points', value: 200, label: '200', color: '#2563eb', ink: '#ffffff' },
  { id: 'lose', type: 'lose', value: 0, label: 'Mất lượt', color: '#475569', ink: '#ffffff' },
  { id: 'p500a', type: 'points', value: 500, label: '500', color: '#16a34a', ink: '#ffffff' },
  { id: 'p300', type: 'points', value: 300, label: '300', color: '#d97706', ink: '#ffffff' },
  { id: 'x2', type: 'x2', value: 0, label: '×2', color: '#9333ea', ink: '#ffffff' },
  { id: 'p400a', type: 'points', value: 400, label: '400', color: '#0891b2', ink: '#ffffff' },
  { id: 'bankrupt', type: 'bankrupt', value: 0, label: 'Mất điểm', color: '#18181b', ink: '#fde047' },
  { id: 'p800', type: 'points', value: 800, label: '800', color: '#db2777', ink: '#ffffff' },
  { id: 'p100', type: 'points', value: 100, label: '100', color: '#0284c7', ink: '#ffffff' },
  { id: 'bonus', type: 'bonus', value: BONUS_POINTS, label: '+300★', color: '#eab308', ink: '#1e1b4b' },
  { id: 'p600', type: 'points', value: 600, label: '600', color: '#059669', ink: '#ffffff' },
  { id: 'p200b', type: 'points', value: 200, label: '200', color: '#ea580c', ink: '#ffffff' },
  { id: 'half', type: 'half', value: 0, label: 'Chia đôi', color: '#64748b', ink: '#ffffff' },
  { id: 'p400b', type: 'points', value: 400, label: '400', color: '#7c3aed', ink: '#ffffff' },
  { id: 'p500b', type: 'points', value: 500, label: '500', color: '#0d9488', ink: '#ffffff' },
]

// Tần suất chữ cái tiếng Việt (không dấu) giúp máy đoán tự nhiên.
const LETTER_FREQ = 'ANHTOICGUMEDRLBPVKSYQXFWJZ'

function shuffle(list, rng) {
  const arr = [...list]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

// Tập chữ cái gốc A-Z xuất hiện trong đáp án.
export function puzzleLetters(answer) {
  const set = new Set()
  for (const ch of answer) {
    const base = stripTone(ch)
    if (base >= 'A' && base <= 'Z') set.add(base)
  }
  return set
}

// Kiểm tra toàn bộ ô chữ đã được mở hết chưa.
export function isAllRevealed(answer, guessed) {
  const guessedSet = new Set(guessed)
  for (const letter of puzzleLetters(answer)) {
    if (!guessedSet.has(letter)) return false
  }
  return true
}

// Đếm số lần chữ cái (không dấu) xuất hiện trong đáp án.
export function countOccurrences(answer, letter) {
  const target = stripTone(letter)
  let count = 0
  for (const ch of answer) {
    if (stripTone(ch) === target) count++
  }
  return count
}

function makePlayers(mode, playerCount) {
  if (mode === 'solo') {
    return [{ id: 0, name: 'Bạn', bot: false, roundScore: 0, totalScore: 0 }]
  }
  if (mode === 'bot') {
    return [
      { id: 0, name: 'Bạn', bot: false, roundScore: 0, totalScore: 0 },
      { id: 1, name: 'Máy', bot: true, roundScore: 0, totalScore: 0 },
    ]
  }
  const n = playerCount === 3 ? 3 : 2
  return Array.from({ length: n }, (_, i) => ({
    id: i,
    name: `Người ${i + 1}`,
    bot: false,
    roundScore: 0,
    totalScore: 0,
  }))
}

export function freshGame({
  mode = 'bot',
  playerCount = 2,
  totalRounds = TOTAL_ROUNDS,
  rng = Math.random,
  puzzles = PUZZLES,
} = {}) {
  const queue = shuffle(puzzles, rng).slice(0, Math.max(1, totalRounds))
  const players = makePlayers(mode, playerCount)
  return {
    mode,
    round: 1,
    totalRounds: queue.length,
    puzzleQueue: queue,
    puzzle: queue[0],
    guessed: [],
    players,
    turn: 0,
    phase: 'spin', // 'spin' | 'guess' | 'roundEnd' | 'gameover'
    wheelIndex: 0,
    wheelSegment: null,
    extraTurn: false,
    roundWinner: null,
    lastEvent: { type: 'start', text: `Vòng 1/${queue.length} · Chủ đề: ${queue[0].category}` },
  }
}

function nextTurnIndex(state) {
  return (state.turn + 1) % state.players.length
}

// Chỉ người giải được ô chữ giữ điểm vòng, những người khác mất điểm vòng đó.
function bankScores(players, winnerId, bonus) {
  return players.map(p => {
    const roundTotal = p.id === winnerId ? p.roundScore + bonus : 0
    return {
      ...p,
      roundScore: roundTotal,
      totalScore: p.totalScore + roundTotal,
    }
  })
}

// Quay chiếc nón: trả về state mới cùng kết quả ô trúng.
export function spinWheel(state, rngOrIndex = Math.random) {
  if (state.phase !== 'spin') return state
  const index = typeof rngOrIndex === 'number'
    ? ((rngOrIndex % WHEEL_SEGMENTS.length) + WHEEL_SEGMENTS.length) % WHEEL_SEGMENTS.length
    : Math.floor(rngOrIndex() * WHEEL_SEGMENTS.length)
  const seg = WHEEL_SEGMENTS[index]
  const current = state.players[state.turn]

  if (seg.type === 'lose') {
    const turn = state.extraTurn ? state.turn : nextTurnIndex(state)
    return {
      ...state,
      wheelIndex: index,
      wheelSegment: seg,
      turn,
      extraTurn: false,
      phase: 'spin',
      lastEvent: {
        type: 'lose',
        segment: seg,
        player: current.id,
        text: state.extraTurn
          ? `${current.name} quay vào Mất lượt nhưng dùng Thêm lượt để quay tiếp!`
          : `${current.name} quay vào Mất lượt!`,
      },
    }
  }

  if (seg.type === 'bankrupt') {
    const players = state.players.map((p, i) => (i === state.turn ? { ...p, roundScore: 0 } : p))
    const turn = nextTurnIndex(state)
    return {
      ...state,
      players,
      wheelIndex: index,
      wheelSegment: seg,
      turn,
      extraTurn: false,
      phase: 'spin',
      lastEvent: {
        type: 'bankrupt',
        segment: seg,
        player: current.id,
        text: `${current.name} quay vào Mất điểm! Điểm vòng về 0.`,
      },
    }
  }

  if (seg.type === 'half') {
    const halved = Math.floor(current.roundScore / 2)
    const players = state.players.map((p, i) => (i === state.turn ? { ...p, roundScore: halved } : p))
    const turn = state.extraTurn ? state.turn : nextTurnIndex(state)
    return {
      ...state,
      players,
      wheelIndex: index,
      wheelSegment: seg,
      turn,
      extraTurn: false,
      phase: 'spin',
      lastEvent: {
        type: 'half',
        segment: seg,
        player: current.id,
        text: `${current.name} quay vào Chia đôi! Còn ${halved} điểm vòng.`,
      },
    }
  }

  if (seg.type === 'bonus') {
    const players = state.players.map((p, i) =>
      i === state.turn ? { ...p, roundScore: p.roundScore + seg.value } : p
    )
    return {
      ...state,
      players,
      wheelIndex: index,
      wheelSegment: seg,
      extraTurn: true,
      phase: 'guess',
      lastEvent: {
        type: 'bonus',
        segment: seg,
        player: current.id,
        text: `${current.name} nhận +${seg.value} điểm và Thêm lượt! Hãy chọn một chữ cái.`,
      },
    }
  }

  // 'points' hoặc 'x2'
  return {
    ...state,
    wheelIndex: index,
    wheelSegment: seg,
    phase: 'guess',
    lastEvent: {
      type: 'spin',
      segment: seg,
      player: current.id,
      text: seg.type === 'x2'
        ? `${current.name} quay vào Nhân đôi! Chọn đúng chữ để nhân đôi điểm vòng.`
        : `${current.name} quay vào ô ${seg.value} điểm! Hãy chọn một chữ cái.`,
    },
  }
}

// Đoán một chữ cái A-Z sau khi quay nón.
export function guessLetter(state, rawLetter) {
  if (state.phase !== 'guess') return state
  const letter = stripTone(rawLetter)
  if (!ALPHABET.includes(letter) || state.guessed.includes(letter)) return state

  const current = state.players[state.turn]
  const guessed = [...state.guessed, letter]
  const hits = countOccurrences(state.puzzle.answer, letter)
  const seg = state.wheelSegment

  if (hits === 0) {
    const keepTurn = state.extraTurn
    const turn = keepTurn ? state.turn : nextTurnIndex(state)
    return {
      ...state,
      guessed,
      turn,
      extraTurn: false,
      phase: 'spin',
      lastEvent: {
        type: 'miss',
        letter,
        hits: 0,
        player: current.id,
        text: keepTurn
          ? `Không có chữ ${letter}, nhưng ${current.name} được giữ lượt nhờ Thêm lượt!`
          : `Không có chữ ${letter}. ${state.players.length > 1 ? `Đến lượt ${state.players[turn].name}.` : 'Quay tiếp nào!'}`,
      },
    }
  }

  // Có chữ cái khớp!
  let gain = 0
  let nextRoundScore = current.roundScore
  if (seg?.type === 'x2') {
    if (current.roundScore > 0) {
      gain = current.roundScore
      nextRoundScore = current.roundScore * 2
    } else {
      gain = hits * 400
      nextRoundScore = gain
    }
  } else {
    const value = seg?.value || 200
    gain = hits * value
    nextRoundScore = current.roundScore + gain
  }

  let players = state.players.map((p, i) =>
    i === state.turn ? { ...p, roundScore: nextRoundScore } : p
  )

  const finished = isAllRevealed(state.puzzle.answer, guessed)
  if (finished) {
    players = bankScores(players, current.id, COMPLETE_BONUS)
    const isLast = state.round >= state.totalRounds
    return {
      ...state,
      players,
      guessed,
      phase: isLast ? 'gameover' : 'roundEnd',
      roundWinner: current.id,
      extraTurn: false,
      lastEvent: {
        type: 'complete',
        letter,
        hits,
        gain: gain + COMPLETE_BONUS,
        player: current.id,
        text: `${current.name} mở hết ô chữ với ${hits} chữ ${letter} (+${gain + COMPLETE_BONUS} điểm)!`,
      },
    }
  }

  return {
    ...state,
    players,
    guessed,
    phase: 'spin',
    lastEvent: {
      type: 'hit',
      letter,
      hits,
      gain,
      player: current.id,
      text: `Có ${hits} chữ ${letter}! ${current.name} được +${gain} điểm và tiếp tục quay.`,
    },
  }
}

// Giải toàn bộ ô chữ (chấp nhận có dấu hoặc không dấu).
export function solvePuzzle(state, attempt) {
  if (state.phase !== 'spin' && state.phase !== 'guess') return state
  const current = state.players[state.turn]
  const cleanAttempt = normalizePhrase(attempt)
  const cleanAnswer = normalizePhrase(state.puzzle.answer)

  if (!cleanAttempt) return state

  if (cleanAttempt === cleanAnswer) {
    const allLetters = [...puzzleLetters(state.puzzle.answer)]
    const guessed = [...new Set([...state.guessed, ...allLetters])]
    const players = bankScores(state.players, current.id, SOLVE_BONUS)
    const isLast = state.round >= state.totalRounds
    return {
      ...state,
      players,
      guessed,
      phase: isLast ? 'gameover' : 'roundEnd',
      roundWinner: current.id,
      extraTurn: false,
      lastEvent: {
        type: 'solve',
        player: current.id,
        bonus: SOLVE_BONUS,
        text: `Chính xác! ${current.name} giải ô chữ thành công (+${SOLVE_BONUS} điểm thưởng)!`,
      },
    }
  }

  // Đoán sai ô chữ -> mất lượt.
  const keepTurn = state.extraTurn
  const turn = keepTurn ? state.turn : nextTurnIndex(state)
  return {
    ...state,
    turn,
    extraTurn: false,
    phase: 'spin',
    lastEvent: {
      type: 'wrongSolve',
      player: current.id,
      attempt: attempt.trim(),
      text: `${current.name} đoán sai ô chữ! ${state.players.length > 1 && !keepTurn ? `Đến lượt ${state.players[turn].name}.` : 'Hãy thử lại.'}`,
    },
  }
}

// Chuyển sang vòng tiếp theo.
export function nextRound(state) {
  if (state.phase !== 'roundEnd') return state
  const next = state.round + 1
  if (next > state.totalRounds) return { ...state, phase: 'gameover' }
  const puzzle = state.puzzleQueue[next - 1]
  const players = state.players.map(p => ({ ...p, roundScore: 0 }))
  const starter = (next - 1) % players.length
  return {
    ...state,
    round: next,
    puzzle,
    guessed: [],
    players,
    turn: starter,
    phase: 'spin',
    wheelSegment: null,
    extraTurn: false,
    roundWinner: null,
    lastEvent: {
      type: 'start',
      text: `Vòng ${next}/${state.totalRounds} · Chủ đề: ${puzzle.category}`,
    },
  }
}

// Xác định người chiến thắng chung cuộc (hoặc hòa).
export function getWinners(state) {
  const max = Math.max(...state.players.map(p => p.totalScore))
  return state.players.filter(p => p.totalScore === max)
}

// Một bước đi của máy (quay nón, đoán chữ, hoặc giải ô chữ khi đã mở phần lớn).
export function botTurn(state, rng = Math.random) {
  const current = state.players[state.turn]
  if (!current?.bot) return state

  const needed = [...puzzleLetters(state.puzzle.answer)]
  const guessedSet = new Set(state.guessed)
  const remaining = needed.filter(l => !guessedSet.has(l))
  const revealRatio = needed.length ? (needed.length - remaining.length) / needed.length : 0

  if (state.phase === 'spin') {
    // Nếu đã mở >= 75% số chữ cái (hoặc còn <= 2 chữ), máy có cơ hội giải thẳng ô chữ.
    if ((revealRatio >= 0.75 || remaining.length <= 2) && rng() < 0.7) {
      return solvePuzzle(state, state.puzzle.answer)
    }
    return spinWheel(state, rng)
  }

  if (state.phase === 'guess') {
    // Chọn chữ cái chưa đoán: ưu tiên chữ phổ biến trong tiếng Việt + 45% biết chữ có trong đáp án để chơi hấp dẫn.
    const available = ALPHABET.filter(l => !guessedSet.has(l))
    if (!available.length) return solvePuzzle(state, state.puzzle.answer)

    let pick
    if (remaining.length && rng() < 0.48) {
      pick = remaining[Math.floor(rng() * remaining.length)]
    } else {
      const topPool = [...LETTER_FREQ].filter(l => !guessedSet.has(l)).slice(0, 6)
      const pool = topPool.length ? topPool : available
      pick = pool[Math.floor(rng() * pool.length)]
    }
    return guessLetter(state, pick)
  }

  return state
}
