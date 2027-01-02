import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  freshGame,
  playCard,
  playPair,
  drawCard,
  reinsertBomb,
  botStep,
  alivePlayers,
} from './rules.mjs'

function makeRng(seed = 42) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
}

describe('Mèo Nổ rules', () => {
  it('freshGame initializes players, hands, defuse, and n-1 bombs', () => {
    for (const [mode, expectedCount] of [['bot3', 3], ['bot4', 4], ['bot5', 5]]) {
      const g = freshGame(mode, 'de', makeRng(1))
      assert.equal(g.players.length, expectedCount)
      assert.equal(alivePlayers(g).length, expectedCount)
      assert.equal(g.phase, 'play')
      assert.equal(g.turn, 0)
      assert.equal(g.turnsLeft, 1)
      for (const p of g.players) {
        assert.equal(p.hand.length, 5)
        assert.ok(p.hand.some(c => c.type === 'defuse'), 'each player starts with a defuse')
      }
      const bombsInDeck = g.deck.filter(c => c.type === 'bomb').length
      assert.equal(bombsInDeck, expectedCount - 1)
    }
  })

  it('drawCard bomb with defuse enters defuse_place and consumes defuse', () => {
    const base = freshGame('bot3', 'de', makeRng(2))
    const bomb = { id: 901, type: 'bomb' }
    const defuse = { id: 902, type: 'defuse' }
    const state = {
      ...base,
      players: base.players.map((p, i) =>
        i === 0 ? { ...p, hand: [defuse, { id: 903, type: 'cat1' }] } : p
      ),
      deck: [bomb, { id: 904, type: 'cat2' }, { id: 905, type: 'skip' }],
    }

    const next = drawCard(state, 0)
    assert.equal(next.phase, 'defuse_place')
    assert.equal(next.pendingBomb.id, 901)
    assert.equal(next.players[0].alive, true)
    assert.equal(next.players[0].hand.some(c => c.type === 'defuse'), false)
    assert.equal(next.discard.at(-1).id, 902)
  })

  it('reinsertBomb places bomb at exact index and advances turn', () => {
    const base = freshGame('bot3', 'de', makeRng(3))
    const bomb = { id: 910, type: 'bomb' }
    const state = {
      ...base,
      phase: 'defuse_place',
      pendingBomb: bomb,
      turn: 0,
      turnsLeft: 1,
      deck: [
        { id: 101, type: 'cat1' },
        { id: 102, type: 'cat2' },
        { id: 103, type: 'cat3' },
      ],
    }

    const topState = reinsertBomb(state, 0, 'top')
    assert.equal(topState.phase, 'play')
    assert.equal(topState.pendingBomb, null)
    assert.equal(topState.deck[0].id, 910)
    assert.equal(topState.turn, 1)

    const exactState = reinsertBomb(state, 0, 2)
    assert.equal(exactState.deck[2].id, 910)
    assert.equal(exactState.deck.length, 4)

    const bottomState = reinsertBomb(state, 0, 'bottom')
    assert.equal(bottomState.deck.at(-1).id, 910)
  })

  it('drawCard bomb without defuse eliminates player and detects last-player-standing win', () => {
    const base = freshGame('bot3', 'de', makeRng(4))
    const bomb = { id: 920, type: 'bomb' }
    // Eliminate player 2 already so only 0 and 1 remain
    const state = {
      ...base,
      players: base.players.map((p, i) => {
        if (i === 0) return { ...p, hand: [{ id: 1, type: 'cat1' }] } // no defuse
        if (i === 2) return { ...p, alive: false }
        return p
      }),
      deck: [bomb, { id: 921, type: 'cat2' }],
    }

    const next = drawCard(state, 0)
    assert.equal(next.players[0].alive, false)
    assert.equal(alivePlayers(next).length, 1)
    assert.equal(next.phase, 'over')
    assert.equal(next.winner, 1)
  })

  it('skip ends turn without drawing a card', () => {
    const base = freshGame('bot3', 'de', makeRng(5))
    const skipCard = { id: 930, type: 'skip' }
    const state = {
      ...base,
      players: base.players.map((p, i) =>
        i === 0 ? { ...p, hand: [skipCard, { id: 931, type: 'cat1' }] } : p
      ),
    }
    const deckBefore = state.deck.length
    const next = playCard(state, 0, 930)
    assert.equal(next.deck.length, deckBefore)
    assert.equal(next.turn, 1)
    assert.equal(next.turnsLeft, 1)
    assert.equal(next.discard.at(-1).id, 930)
  })

  it('attack stacks turns across consecutive attacks', () => {
    const base = freshGame('bot3', 'de', makeRng(6))
    const atk0 = { id: 940, type: 'attack' }
    const atk1 = { id: 941, type: 'attack' }
    const state = {
      ...base,
      players: base.players.map((p, i) => {
        if (i === 0) return { ...p, hand: [atk0] }
        if (i === 1) return { ...p, hand: [atk1] } // no nope
        return { ...p, hand: [{ id: 942, type: 'cat1' }] } // no nope
      }),
    }

    const after1 = playCard(state, 0, 940)
    assert.equal(after1.turn, 1)
    assert.equal(after1.turnsLeft, 2)

    const after2 = playCard(after1, 1, 941)
    assert.equal(after2.turn, 2)
    assert.equal(after2.turnsLeft, 4)
  })

  it('see-the-future reveals top 3 cards to human player without changing deck', () => {
    const base = freshGame('bot3', 'de', makeRng(7))
    const seeCard = { id: 950, type: 'see' }
    const state = {
      ...base,
      players: base.players.map((p, i) =>
        i === 0 ? { ...p, hand: [seeCard] } : p
      ),
    }
    const next = playCard(state, 0, 950)
    assert.equal(next.turn, 0)
    assert.equal(next.peekCards.length, 3)
    assert.deepEqual(next.peekCards.map(c => c.id), state.deck.slice(0, 3).map(c => c.id))
  })

  it('shuffle preserves deck multiset and clears botMemory', () => {
    const base = freshGame('bot3', 'kho', makeRng(8))
    const shufCard = { id: 960, type: 'shuffle' }
    const state = {
      ...base,
      botMemory: { 1: { knownTop: ['bomb', 'cat1', 'skip'] } },
      players: base.players.map((p, i) =>
        i === 0 ? { ...p, hand: [shufCard] } : p
      ),
    }
    const next = playCard(state, 0, 960, null, makeRng(99))
    assert.equal(next.deck.length, state.deck.length)
    assert.deepEqual(
      next.deck.map(c => c.id).sort((a, b) => a - b),
      state.deck.map(c => c.id).sort((a, b) => a - b)
    )
    assert.deepEqual(next.botMemory, {})
  })

  it('playPair steals a random card from chosen opponent when not blocked by nope', () => {
    const base = freshGame('bot3', 'de', makeRng(9))
    const state = {
      ...base,
      players: base.players.map((p, i) => {
        if (i === 0) return { ...p, hand: [{ id: 1, type: 'cat1' }, { id: 2, type: 'cat1' }] }
        if (i === 2) return { ...p, hand: [{ id: 3, type: 'defuse' }] }
        return p
      }),
    }
    const next = playPair(state, 0, 'cat1', 2, makeRng(10))
    assert.equal(next.players[0].hand.length, 1)
    assert.equal(next.players[0].hand[0].id, 3)
    assert.equal(next.players[2].hand.length, 0)
    assert.equal(next.discard.length, 2)
  })

  it('hard bot uses remembered peeked bomb to play skip instead of drawing', () => {
    const base = freshGame('bot3', 'kho', makeRng(11))
    const state = {
      ...base,
      turn: 1,
      botMemory: { 1: { knownTop: ['bomb', 'cat1', 'cat2'] } },
      deck: [{ id: 800, type: 'bomb' }, { id: 801, type: 'cat1' }],
      players: base.players.map((p, i) =>
        i === 1 ? { ...p, hand: [{ id: 810, type: 'skip' }, { id: 811, type: 'cat2' }] } : p
      ),
    }
    const next = botStep(state, makeRng(12))
    assert.equal(next.turn, 2)
    assert.equal(next.deck[0].id, 800, 'bot skipped instead of drawing the known bomb')
  })
})
