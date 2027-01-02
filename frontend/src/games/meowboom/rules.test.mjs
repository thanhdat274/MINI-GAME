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
  answerNope,
  giveCard,
  leastValuable,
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
    const next = playCard(state, 0, 930, null, () => 0.99)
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
    const next = playCard(state, 0, 950, null, () => 0.99)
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

describe('Xin Bài và Chặn Đòn', () => {
  const hands = (list, extra = {}) => {
    const base = freshGame('bot3', 'kho', makeRng(20))
    return { ...base, ...extra, players: base.players.map((p, i) => ({ ...p, hand: list[i] })) }
  }
  const c = (id, type) => ({ id, type })

  it('máy bị xin bài đưa lá ít quý nhất, không đưa Gỡ Bom', () => {
    const state = hands([[c(1, 'favor')], [c(2, 'defuse'), c(3, 'skip'), c(4, 'cat2')], [c(5, 'see')]])
    const next = playCard(state, 0, 1, 1)
    assert.deepEqual(next.players[0].hand.map(x => x.id), [4])
    assert.equal(next.phase, 'play')
    assert.equal(leastValuable([c(1, 'cat1'), c(2, 'cat1'), c(3, 'shuffle')]).type, 'shuffle', 'giữ lại đôi mèo')
  })

  it('người chơi bị xin bài tự chọn lá đưa, máy chờ', () => {
    const state = hands([[c(1, 'defuse'), c(2, 'see')], [c(3, 'favor')], [c(4, 'see')]], { turn: 1 })
    const ask = playCard(state, 1, 3, 0)
    assert.equal(ask.phase, 'give')
    assert.equal(botStep(ask), ask)
    assert.equal(giveCard(ask, 99), ask)
    const next = giveCard(ask, 2)
    assert.equal(next.phase, 'play')
    assert.equal(next.turn, 1)
    assert.deepEqual(next.players.map(p => p.hand.map(x => x.id)), [[1], [2], [4]])
  })

  it('người chơi được hỏi trước khi dùng Chặn Đòn', () => {
    const state = hands([[c(1, 'nope'), c(2, 'see')], [c(3, 'skip')], [c(4, 'attack')]], { turn: 2 })
    const ask = playCard(state, 2, 4)
    assert.equal(ask.phase, 'nope')
    assert.ok(ask.players[0].hand.some(x => x.type === 'nope'))
    assert.equal(botStep(ask), ask)

    const yes = answerNope(ask, true)
    assert.equal(yes.turn, 2)
    assert.equal(yes.lastAction.blocked, true)
    assert.deepEqual(yes.players[0].hand.map(x => x.id), [2])

    const no = answerNope(ask, false)
    assert.equal(no.turn, 0)
    assert.equal(no.turnsLeft, 2)
    assert.equal(no.players[0].hand.length, 2)
  })

  it('không chặn đôi mèo thì bị cướp ngẫu nhiên một lá', () => {
    const state = hands([[c(1, 'nope')], [c(2, 'cat1'), c(3, 'cat1')], [c(4, 'see')]], { turn: 1 })
    const next = answerNope(playPair(state, 1, 'cat1', 0), false, makeRng(1))
    assert.deepEqual(next.players[1].hand.map(x => x.id), [1])
  })

  it('chơi trọn ván: không mất lá nào và luôn có người thắng', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const rng = makeRng(seed)
      let state = freshGame(seed % 2 ? 'bot3' : 'bot5', seed % 3 ? 'kho' : 'de', rng)
      const total = s =>
        s.deck.length + s.discard.length + (s.pendingBomb ? 1 : 0) + s.players.reduce((n, p) => n + p.hand.length, 0)
      const start = total(state)
      for (let i = 0; i < 2000 && state.phase !== 'over'; i++) {
        if (state.phase === 'nope') state = answerNope(state, rng() < 0.5, rng)
        else if (state.phase === 'give') state = giveCard(state, state.players[0].hand[0].id)
        else if (state.turn === 0) state = state.phase === 'play' ? drawCard(state, 0, rng) : reinsertBomb(state, 0, 'random', rng)
        else state = botStep(state, rng)
        assert.equal(total(state), start)
      }
      assert.equal(state.phase, 'over')
    }
  })
})

describe('Ai cũng Chặn được', () => {
  const c = (id, type) => ({ id, type })
  const hands = (list, extra = {}) => {
    const base = freshGame('bot3', 'kho', makeRng(20))
    return { ...base, ...extra, players: base.players.map((p, i) => ({ ...p, hand: list[i] })) }
  }
  const yes = () => 0
  const no = () => 0.99

  it('người ngoài cuộc chặn được Bỏ Lượt, lá bị chặn mất tác dụng', () => {
    const state = hands([[c(1, 'nope')], [c(2, 'skip')], [c(3, 'see')]], { turn: 1 })
    const ask = playCard(state, 1, 2, null, no)
    assert.equal(ask.phase, 'nope')
    const next = answerNope(ask, true, no)
    assert.equal(next.turn, 1)
    assert.equal(next.phase, 'play')
    assert.equal(next.lastAction.blocked, true)
    assert.deepEqual(next.discard.map(x => x.id), [2, 1])
  })

  it('chặn lại lá Chặn thì lá đầu có hiệu lực trở lại', () => {
    const state = hands([[c(1, 'attack'), c(2, 'nope')], [c(3, 'nope')], [c(4, 'see')]])
    const ask = playCard(state, 0, 1, null, yes)
    assert.equal(ask.phase, 'nope', 'máy đã chặn, hỏi người chơi có chặn lại không')
    assert.equal(ask.pending.noped, true)
    const back = answerNope(ask, true, no)
    assert.equal(back.turn, 1)
    assert.equal(back.turnsLeft, 2)
    assert.equal(answerNope(ask, false, no).turn, 0)
  })

  it('không chặn được khi tới lượt mình, và lá Chặn không đánh ra một mình', () => {
    const state = hands([[c(1, 'nope')], [c(2, 'see')], [c(3, 'see')]], { turnsLeft: 2 })
    assert.equal(playCard(state, 0, 1), state)
  })

  it('bỏ qua hết lượt: chỉ hỏi lại khi lá nhắm vào mình', () => {
    const state = hands([[c(1, 'nope'), c(9, 'see')], [c(2, 'see'), c(3, 'shuffle'), c(4, 'favor')], [c(5, 'see')]], { turn: 1 })
    let s = answerNope(playCard(state, 1, 2, null, no), false, no, true)
    assert.equal(s.phase, 'play')
    s = playCard(s, 1, 3, null, no)
    assert.equal(s.phase, 'play')
    assert.equal(s.turn, 1)
    assert.equal(playCard(s, 1, 4, 0, no).phase, 'nope')
  })

  it('người bị nhắm hết bài sau khi chặn thì không mất gì', () => {
    const state = hands([[c(1, 'nope')], [c(2, 'cat1'), c(3, 'cat1'), c(4, 'nope')], [c(5, 'see')]], { turn: 1 })
    const next = answerNope(playPair(state, 1, 'cat1', 0, yes), true, yes)
    assert.equal(next.phase, 'play')
    assert.equal(next.players[0].hand.length, 0)
    assert.equal(next.players[1].hand.length, 0)
  })

  it('máy biết trên cùng là bom thì chặn đường thoát', () => {
    const state = hands([[c(1, 'skip')], [c(2, 'nope')], [c(3, 'see')]], { botMemory: { 1: { knownTop: ['bomb'] } } })
    assert.equal(playCard(state, 0, 1, null, () => 0.5).turn, 0)
  })
})
