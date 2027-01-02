import test from 'node:test'
import assert from 'node:assert/strict'
import { ALPHABET, CATEGORIES, PUZZLES, normalizePhrase, stripTone } from './puzzles.mjs'
import {
  BONUS_POINTS,
  COMPLETE_BONUS,
  SOLVE_BONUS,
  WHEEL_SEGMENTS,
  botTurn,
  countOccurrences,
  freshGame,
  getWinners,
  guessLetter,
  nextRound,
  solvePuzzle,
  spinWheel,
} from './rules.mjs'

test('stripTone normalizes Vietnamese vowels and Đ to base A-Z', () => {
  const cases = [
    ['Ă', 'A'], ['Â', 'A'], ['Á', 'A'], ['À', 'A'], ['Ả', 'A'], ['Ã', 'A'], ['Ạ', 'A'],
    ['Ắ', 'A'], ['Ặ', 'A'], ['Ấ', 'A'], ['Ậ', 'A'], ['ă', 'A'], ['ấ', 'A'],
    ['Đ', 'D'], ['đ', 'D'],
    ['Ê', 'E'], ['É', 'E'], ['Ẹ', 'E'], ['Ề', 'E'], ['Ể', 'E'], ['ệ', 'E'],
    ['Í', 'I'], ['Ì', 'I'], ['Ỉ', 'I'], ['Ĩ', 'I'], ['Ị', 'I'],
    ['Ô', 'O'], ['Ơ', 'O'], ['Ó', 'O'], ['Ọ', 'O'], ['Ố', 'O'], ['Ờ', 'O'], ['Ở', 'O'], ['ợ', 'O'],
    ['Ư', 'U'], ['Ú', 'U'], ['Ụ', 'U'], ['Ứ', 'U'], ['Ừ', 'U'], ['ữ', 'U'],
    ['Ý', 'Y'], ['Ỳ', 'Y'], ['Ỷ', 'Y'], ['Ỹ', 'Y'], ['Ỵ', 'Y'],
    [' ', ' '],
  ]
  for (const [input, expected] of cases) {
    assert.equal(stripTone(input), expected, `stripTone(${input})`)
  }
  assert.equal(normalizePhrase('  Phở   bò Hà Nội  '), 'PHO BO HA NOI')
})

test('puzzle bank has >= 60 valid unique puzzles across all 6 categories', () => {
  assert.ok(PUZZLES.length >= 60, `Expected >= 60 puzzles, got ${PUZZLES.length}`)
  const seen = new Set()
  const byCategory = new Map(CATEGORIES.map(c => [c, 0]))
  for (const p of PUZZLES) {
    assert.ok(CATEGORIES.includes(p.category), `Unknown category: ${p.category}`)
    assert.ok(p.answer && p.answer.trim().length >= 4, `Invalid answer: ${p.answer}`)
    assert.ok(p.hint && p.hint.trim().length >= 10, `Invalid hint for ${p.answer}`)
    const norm = normalizePhrase(p.answer)
    assert.ok(!seen.has(norm), `Duplicate puzzle: ${p.answer}`)
    seen.add(norm)
    // Only letters and spaces allowed
    for (const ch of p.answer) {
      if (ch === ' ') continue
      const base = stripTone(ch)
      assert.ok(ALPHABET.includes(base), `Non-letter character "${ch}" in "${p.answer}"`)
    }
    byCategory.set(p.category, byCategory.get(p.category) + 1)
  }
  for (const cat of CATEGORIES) {
    assert.ok(byCategory.get(cat) >= 8, `Category ${cat} has too few puzzles: ${byCategory.get(cat)}`)
  }
})

test('wheel has 16 segments covering all required values and specials', () => {
  assert.equal(WHEEL_SEGMENTS.length, 16)
  const pointValues = new Set(WHEEL_SEGMENTS.filter(s => s.type === 'points').map(s => s.value))
  for (const v of [100, 200, 300, 400, 500, 600, 800, 1000]) {
    assert.ok(pointValues.has(v), `Missing point value ${v}`)
  }
  const types = new Set(WHEEL_SEGMENTS.map(s => s.type))
  for (const t of ['x2', 'half', 'lose', 'bankrupt', 'bonus']) {
    assert.ok(types.has(t), `Missing special segment ${t}`)
  }
})

const fixedPuzzles = [
  { category: 'Ẩm thực', answer: 'BÁNH MÌ', hint: 'Món ăn đường phố' },
  { category: 'Địa danh', answer: 'ĐÀ LẠT', hint: 'Thành phố ngàn hoa' },
  { category: 'Văn hóa', answer: 'ÁO DÀI', hint: 'Trang phục truyền thống' },
]
const fixedRng = () => 0 // deterministic shuffle

test('spinWheel handles points, x2, lose, bankrupt, half, and bonus', () => {
  const segIdx = type => WHEEL_SEGMENTS.findIndex(s => s.type === type)
  let s = freshGame({ mode: 'local', playerCount: 2, puzzles: fixedPuzzles, rng: fixedRng })

  // Points segment -> guess phase
  const pIdx = WHEEL_SEGMENTS.findIndex(seg => seg.type === 'points' && seg.value === 500)
  const sPoints = spinWheel(s, pIdx)
  assert.equal(sPoints.phase, 'guess')
  assert.equal(sPoints.wheelSegment.value, 500)

  // Lose turn -> passes turn to player 1
  const sLose = spinWheel(s, segIdx('lose'))
  assert.equal(sLose.phase, 'spin')
  assert.equal(sLose.turn, 1)

  // Bankrupt -> zeroes roundScore and passes turn
  const sRich = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, roundScore: 1200 } : p)) }
  const sBankrupt = spinWheel(sRich, segIdx('bankrupt'))
  assert.equal(sBankrupt.players[0].roundScore, 0)
  assert.equal(sBankrupt.turn, 1)
  assert.equal(sBankrupt.phase, 'spin')

  // Half -> halves roundScore and passes turn
  const sHalf = spinWheel(sRich, segIdx('half'))
  assert.equal(sHalf.players[0].roundScore, 600)
  assert.equal(sHalf.turn, 1)
  assert.equal(sHalf.phase, 'spin')

  // Bonus -> adds BONUS_POINTS, sets extraTurn, enters guess phase
  const sBonus = spinWheel(s, segIdx('bonus'))
  assert.equal(sBonus.players[0].roundScore, BONUS_POINTS)
  assert.equal(sBonus.extraTurn, true)
  assert.equal(sBonus.phase, 'guess')
})

test('guessLetter awards k * wheelValue, handles x2, extraTurn, and round completion', () => {
  const p500 = WHEEL_SEGMENTS.findIndex(seg => seg.type === 'points' && seg.value === 500)
  const x2Idx = WHEEL_SEGMENTS.findIndex(seg => seg.type === 'x2')
  const bonusIdx = WHEEL_SEGMENTS.findIndex(seg => seg.type === 'bonus')

  // Pick a puzzle with repeated letter: 'ĐÀ LẠT' has 2 'A's (À and Ạ)
  let s = freshGame({
    mode: 'local',
    playerCount: 2,
    puzzles: [{ category: 'Địa danh', answer: 'ĐÀ LẠT', hint: 'Ngàn hoa' }, ...fixedPuzzles],
    totalRounds: 2,
    rng: () => 0.99, // no-op shuffle leaves index 0 at index 0
  })
  assert.equal(s.puzzle.answer, 'ĐÀ LẠT')
  assert.equal(countOccurrences(s.puzzle.answer, 'A'), 2)

  // Spin 500 and guess 'A' -> 2 * 500 = 1000
  s = spinWheel(s, p500)
  s = guessLetter(s, 'A')
  assert.equal(s.players[0].roundScore, 1000)
  assert.equal(s.turn, 0)
  assert.equal(s.phase, 'spin')

  // Duplicate guess is ignored
  const sDup = guessLetter(spinWheel(s, p500), 'A')
  assert.equal(sDup.phase, 'guess')

  // Spin x2 and guess 'D' (matches Đ) -> doubles 1000 to 2000
  s = spinWheel(s, x2Idx)
  s = guessLetter(s, 'D')
  assert.equal(s.players[0].roundScore, 2000)
  assert.equal(s.turn, 0)

  // Spin bonus (+300 & extraTurn), then miss 'Z' -> keeps turn!
  s = spinWheel(s, bonusIdx)
  assert.equal(s.players[0].roundScore, 2300)
  s = guessLetter(s, 'Z')
  assert.equal(s.turn, 0)
  assert.equal(s.extraTurn, false)

  // Miss without extraTurn -> advances turn to player 1
  s = spinWheel(s, p500)
  s = guessLetter(s, 'Q')
  assert.equal(s.turn, 1)

  // Player 1 reveals 'L' and 'T' to complete 'ĐÀ LẠT'
  s = spinWheel(s, p500)
  s = guessLetter(s, 'L')
  assert.equal(s.players[1].roundScore, 500)
  s = spinWheel(s, p500)
  s = guessLetter(s, 'T')
  assert.equal(s.phase, 'roundEnd')
  assert.equal(s.roundWinner, 1)
  assert.equal(s.players[1].totalScore, 1000 + COMPLETE_BONUS)
  // Người không giải được ô chữ mất 2300 điểm vòng này.
  assert.equal(s.players[0].totalScore, 0)
  assert.equal(s.players[0].roundScore, 0)
})

test('solvePuzzle awards round bonus, accepts toneless input, and nextRound advances cleanly', () => {
  let s = freshGame({
    mode: 'solo',
    puzzles: fixedPuzzles,
    totalRounds: 2,
    rng: () => 0.99,
  })
  assert.equal(s.puzzle.answer, 'BÁNH MÌ')

  // Wrong solve does not end round
  const sWrong = solvePuzzle(s, 'PHỞ BÒ')
  assert.equal(sWrong.phase, 'spin')
  assert.equal(sWrong.lastEvent.type, 'wrongSolve')

  // Correct toneless solve ends round 1 with SOLVE_BONUS
  s = solvePuzzle(s, 'banh mi')
  assert.equal(s.phase, 'roundEnd')
  assert.equal(s.players[0].totalScore, SOLVE_BONUS)

  // Advance to round 2
  s = nextRound(s)
  assert.equal(s.round, 2)
  assert.equal(s.phase, 'spin')
  assert.equal(s.players[0].roundScore, 0)
  assert.equal(s.players[0].totalScore, SOLVE_BONUS)
  assert.equal(s.guessed.length, 0)

  // Solve final round -> gameover
  s = solvePuzzle(s, s.puzzle.answer)
  assert.equal(s.phase, 'gameover')
  assert.equal(s.players[0].totalScore, SOLVE_BONUS * 2)
  assert.equal(getWinners(s)[0].id, 0)
})

test('botTurn spins, guesses valid letters, and solves when puzzle is mostly revealed', () => {
  let s = freshGame({
    mode: 'bot',
    puzzles: fixedPuzzles,
    totalRounds: 2,
    rng: () => 0.99,
  })
  // Hand turn to bot (player 1)
  s = { ...s, turn: 1 }

  // Bot spins (use rng that lands on index 0 = 1000 points)
  const s1 = botTurn(s, () => 0)
  assert.equal(s1.phase, 'guess')
  assert.equal(s1.wheelIndex, 0)

  // Bot guesses an unguessed A-Z letter
  const s2 = botTurn(s1, () => 0.1)
  assert.equal(s2.guessed.length, 1)
  assert.ok(ALPHABET.includes(s2.guessed[0]))

  // When almost all letters are revealed, bot solves directly
  const almostDone = { ...s, phase: 'spin', guessed: ['B', 'A', 'N', 'H', 'M'] }
  const sSolved = botTurn(almostDone, () => 0.1)
  assert.equal(sSolved.phase, 'roundEnd')
  assert.equal(sSolved.roundWinner, 1)
})
