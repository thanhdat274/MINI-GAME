import test from 'node:test'
import assert from 'node:assert/strict'
import { WORDS, TAG_CLUES, normalizeText } from './words.mjs'
import {
  RED,
  BLUE,
  NEUTRAL,
  BLACK,
  freshBoard,
  giveClue,
  clueTouches,
  pickCard,
  endTurn,
  botGiveClue,
  botPickCard,
  remainingCounts,
} from './rules.mjs'

function seededRng(seed = 42) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
}

test('word bank has at least 120 distinct Vietnamese words with valid tags', () => {
  assert.ok(WORDS.length >= 120, `Expected >= 120 words, got ${WORDS.length}`)
  const seen = new Set()
  for (const entry of WORDS) {
    const norm = normalizeText(entry.word)
    assert.ok(norm.length > 0, 'Word must be non-empty')
    assert.ok(!seen.has(norm), `Duplicate word found: ${entry.word}`)
    seen.add(norm)
    assert.ok(Array.isArray(entry.tags) && entry.tags.length > 0, `Word ${entry.word} missing tags`)
    for (const tag of entry.tags) {
      assert.ok(TAG_CLUES[tag], `Missing TAG_CLUES entry for tag "${tag}" on "${entry.word}"`)
    }
  }
})

test('freshBoard creates 25 unique cards with 9 Red, 8 Blue, 7 Neutral, 1 Black', () => {
  const board = freshBoard(seededRng(101), 'guesser', RED)
  assert.equal(board.cards.length, 25)
  assert.equal(board.turn, RED)
  assert.equal(board.phase, 'clue')
  assert.equal(board.winner, null)

  const counts = remainingCounts(board)
  assert.equal(counts[RED], 9)
  assert.equal(counts[BLUE], 8)
  assert.equal(counts[NEUTRAL], 7)
  assert.equal(counts[BLACK], 1)

  const uniqueWords = new Set(board.cards.map(c => c.word))
  assert.equal(uniqueWords.size, 25)
})

test('giveClue validates input and enters guess phase', () => {
  const board = freshBoard(seededRng(7), 'spymaster', RED)

  const empty = giveClue(board, '   ', 2)
  assert.equal(empty.phase, 'clue')
  assert.ok(empty.error)

  const duplicate = giveClue(board, board.cards[0].word, 2)
  assert.equal(duplicate.phase, 'clue')
  assert.ok(duplicate.error)

  const ok = giveClue(board, 'Bí mật', 2)
  assert.equal(ok.phase, 'guess')
  assert.equal(ok.error, null)
  assert.equal(ok.clue.word, 'Bí mật')
  assert.equal(ok.clue.count, 2)
  assert.equal(ok.clue.guessesLeft, 3)
  assert.equal(ok.log.length, 1)
})

test('picking black card causes instant loss for active team', () => {
  let state = freshBoard(seededRng(12), 'guesser', RED)
  state = giveClue(state, 'Thử nghiệm', 2)
  const blackIdx = state.cards.findIndex(c => c.role === BLACK)

  const after = pickCard(state, blackIdx)
  assert.equal(after.phase, 'over')
  assert.equal(after.winner, BLUE)
  assert.equal(after.winReason, 'assassin')
  assert.equal(after.cards[blackIdx].revealed, true)
})

test('picking neutral or enemy card switches turn immediately', () => {
  const base = freshBoard(seededRng(33), 'pass', RED)

  // Neutral pick switches from RED to BLUE
  let s1 = giveClue(base, 'Gợi ý một', 2)
  const neutralIdx = s1.cards.findIndex(c => c.role === NEUTRAL)
  s1 = pickCard(s1, neutralIdx)
  assert.equal(s1.phase, 'clue')
  assert.equal(s1.turn, BLUE)
  assert.equal(s1.clue, null)
  assert.equal(s1.cards[neutralIdx].revealed, true)

  // Enemy pick switches from RED to BLUE
  let s2 = giveClue(base, 'Gợi ý hai', 2)
  const blueIdx = s2.cards.findIndex(c => c.role === BLUE)
  s2 = pickCard(s2, blueIdx)
  assert.equal(s2.phase, 'clue')
  assert.equal(s2.turn, BLUE)
  assert.equal(s2.cards[blueIdx].revealed, true)
})

test('picking all own cards wins immediately', () => {
  let state = freshBoard(seededRng(55), 'guesser', RED)
  const redIndices = state.cards.filter(c => c.role === RED).map(c => c.id)

  state = giveClue(state, 'Tổng lực', 9)
  for (let i = 0; i < redIndices.length - 1; i++) {
    state = pickCard(state, redIndices[i])
    assert.equal(state.phase, 'guess')
    assert.equal(state.winner, null)
  }

  state = pickCard(state, redIndices[redIndices.length - 1])
  assert.equal(state.phase, 'over')
  assert.equal(state.winner, RED)
  assert.equal(state.winReason, 'all_found')
})

test('endTurn switches active team and clears clue', () => {
  let state = freshBoard(seededRng(88), 'pass', RED)
  state = giveClue(state, 'Đại dương', 2)
  assert.equal(state.turn, RED)
  assert.equal(state.phase, 'guess')

  const next = endTurn(state)
  assert.equal(next.turn, BLUE)
  assert.equal(next.phase, 'clue')
  assert.equal(next.clue, null)
})

test('botGiveClue and botPickCard produce valid moves and avoid assassin tags', () => {
  const rng = seededRng(2026)
  for (let round = 0; round < 10; round++) {
    const board = freshBoard(rng, 'guesser', RED)
    const clue = botGiveClue(board, rng)

    assert.ok(typeof clue.word === 'string' && clue.word.trim().length > 0)
    assert.ok(Number.isInteger(clue.count) && clue.count >= 1 && clue.count <= 9)

    const withClue = giveClue(board, clue.word, clue.count, clue.tag)
    assert.equal(withClue.phase, 'guess', `Bot gave invalid clue "${clue.word}": ${withClue.error}`)

    // Verify assassin does not share the chosen tag when safe tags existed
    if (clue.tag) {
      const blackCard = board.cards.find(c => c.role === BLACK)
      const safeTagExists = board.cards.some(
        c =>
          c.role === RED &&
          c.tags.some(t => !blackCard.tags.includes(t) && TAG_CLUES[t] && normalizeText(TAG_CLUES[t]) !== normalizeText(c.word))
      )
      if (safeTagExists) {
        assert.ok(
          !blackCard.tags.includes(clue.tag),
          `Bot chose tag "${clue.tag}" that collides with black card "${blackCard.word}"`
        )
      }
    }

    const decision = botPickCard(withClue, rng)
    assert.ok(decision.action === 'pick' || decision.action === 'end')
    if (decision.action === 'pick') {
      assert.ok(decision.index >= 0 && decision.index < 25)
      assert.equal(withClue.cards[decision.index].revealed, false)
    }
  }
})

test('gợi ý không được chứa chữ của thẻ chưa lật', () => {
  assert.equal(clueTouches('Nước ngọt', 'Nước'), true)
  assert.equal(clueTouches('Nước', 'Nước mắm'), true)
  assert.equal(clueTouches('Ban đêm', 'Bàn'), false)
  assert.equal(clueTouches('Biển cả', 'Biên'), false)
})

test('đội đi trước được bốc ngẫu nhiên và có 9 thẻ, đội kia 8 thẻ', () => {
  const rng = seededRng(5)
  const seen = { [RED]: 0, [BLUE]: 0 }
  for (let i = 0; i < 200; i++) {
    const board = freshBoard(rng, 'guesser')
    const counts = remainingCounts(board)
    seen[board.first]++
    assert.equal(board.turn, board.first)
    assert.equal(counts[board.first], 9)
    assert.equal(counts[board.first === RED ? BLUE : RED], 8)
  }
  assert.ok(seen[RED] > 60 && seen[BLUE] > 60)
})
