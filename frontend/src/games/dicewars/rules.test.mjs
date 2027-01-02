import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_DICE,
  MODES,
  createRng,
  freshMap,
  isConnected,
  largestCluster,
  canAttack,
  attackTerritory,
  endTurn,
  botChooseAttack,
  checkWinner,
  factionStats,
} from './rules.mjs'

test('freshMap produces connected hex maps for all modes and seeds', () => {
  for (const modeId of Object.keys(MODES)) {
    const cfg = MODES[modeId]
    for (let seed = 1; seed <= 5; seed++) {
      const state = freshMap(modeId, { seed, difficulty: 'kho' })
      assert.equal(state.tiles.length, cfg.targetLand)
      assert.equal(state.factions.length, cfg.factions)
      assert.equal(isConnected(state.tiles), true, `mode=${modeId} seed=${seed} should be connected`)
      assert.equal(checkWinner(state), null)

      for (const tile of state.tiles) {
        assert.ok(tile.dice >= 1 && tile.dice <= MAX_DICE)
        for (const nb of tile.neighbors) {
          assert.ok(state.tiles[nb].neighbors.includes(tile.id), 'adjacency must be symmetric')
        }
      }

      // Every faction has at least one territory
      const stats = factionStats(state)
      for (const s of stats) {
        assert.ok(s.tiles > 0, `faction ${s.id} should have territories`)
      }
    }
  }
})

test('largestCluster computes largest connected component via BFS', () => {
  // 0 - 1 - 2   (cluster size 3 for faction 0)
  // 3 - 4       (cluster size 2 for faction 0, separated by tile 5 owned by faction 1)
  const state = {
    tiles: [
      { id: 0, owner: 0, dice: 2, neighbors: [1] },
      { id: 1, owner: 0, dice: 2, neighbors: [0, 2] },
      { id: 2, owner: 0, dice: 2, neighbors: [1, 5] },
      { id: 3, owner: 0, dice: 2, neighbors: [4, 5] },
      { id: 4, owner: 0, dice: 2, neighbors: [3] },
      { id: 5, owner: 1, dice: 3, neighbors: [2, 3] },
    ],
  }

  assert.equal(largestCluster(state, 0), 3)
  assert.equal(largestCluster(state, 1), 1)
  assert.equal(largestCluster(state, 2), 0)

  // Capturing bridge tile 5 merges both clusters into size 6
  const merged = {
    tiles: state.tiles.map(t => (t.id === 5 ? { ...t, owner: 0 } : t)),
  }
  assert.equal(largestCluster(merged, 0), 6)
  assert.equal(largestCluster(merged, 1), 0)
})

test('combat win moves A-1 dice and leaves 1; combat loss or tie leaves attacker with 1', () => {
  const baseState = {
    mode: 'mapSmall',
    difficulty: 'de',
    cols: 2,
    rows: 1,
    factions: [0, 1],
    turn: 0,
    round: 1,
    winner: null,
    tiles: [
      { id: 0, col: 0, row: 0, owner: 0, dice: 5, neighbors: [1] },
      { id: 1, col: 1, row: 0, owner: 1, dice: 2, neighbors: [0] },
    ],
  }

  assert.equal(canAttack(baseState, 0, 1), true)
  assert.equal(canAttack(baseState, 1, 0), false) // not faction 1's turn

  // Deterministic RNG: attacker rolls all 6s (sum=30), defender rolls all 1s (sum=2) -> win
  const highThenLow = (() => {
    let i = 0
    return () => (i++ < 5 ? 0.99 : 0.0)
  })()
  const winRes = attackTerritory(baseState, 0, 1, highThenLow)
  assert.equal(winRes.ok, true)
  assert.equal(winRes.battle.won, true)
  assert.equal(winRes.battle.atkSum, 30)
  assert.equal(winRes.battle.defSum, 2)
  assert.equal(winRes.state.tiles[0].dice, 1)
  assert.equal(winRes.state.tiles[1].owner, 0)
  assert.equal(winRes.state.tiles[1].dice, 4)
  assert.equal(winRes.state.winner, 0)

  // Tie case: attacker rolls 5×1 = 5, defender rolls 2+3 = 5 -> defender wins tie
  const tieSeq = [0.0, 0.0, 0.0, 0.0, 0.0, 0.2, 0.4] // 1,1,1,1,1 vs 2,3
  let ti = 0
  const tieRes = attackTerritory(baseState, 0, 1, () => tieSeq[ti++])
  assert.equal(tieRes.ok, true)
  assert.equal(tieRes.battle.atkSum, 5)
  assert.equal(tieRes.battle.defSum, 5)
  assert.equal(tieRes.battle.won, false)
  assert.equal(tieRes.state.tiles[0].dice, 1)
  assert.equal(tieRes.state.tiles[1].owner, 1)
  assert.equal(tieRes.state.tiles[1].dice, 2)
  assert.equal(tieRes.state.winner, null)
})

test('endTurn reinforces by largestCluster and caps every tile at MAX_DICE (8)', () => {
  const state = {
    mode: 'mapSmall',
    difficulty: 'de',
    cols: 3,
    rows: 1,
    factions: [0, 1],
    turn: 0,
    round: 1,
    winner: null,
    tiles: [
      { id: 0, col: 0, row: 0, owner: 0, dice: 7, neighbors: [1] },
      { id: 1, col: 1, row: 0, owner: 0, dice: 8, neighbors: [0, 2] },
      { id: 2, col: 2, row: 0, owner: 1, dice: 3, neighbors: [1] },
    ],
  }

  // Faction 0 has largest cluster = 2, but only 1 slot left before both tiles hit 8
  const { state: next, reinforce } = endTurn(state, createRng(42))
  assert.equal(reinforce.bonus, 2)
  assert.equal(reinforce.added, 1)
  assert.equal(reinforce.wasted, 1)
  assert.equal(next.tiles[0].dice, MAX_DICE)
  assert.equal(next.tiles[1].dice, MAX_DICE)
  assert.equal(next.turn, 1)
  assert.equal(next.round, 1)
})

test('elimination skips dead factions and checkWinner detects sole survivor', () => {
  // Faction 1 is already eliminated (0 tiles); turn moves from 0 -> 2 -> 0 (round increments)
  const state = {
    mode: 'mapSmall',
    difficulty: 'de',
    cols: 2,
    rows: 1,
    factions: [0, 1, 2],
    turn: 0,
    round: 1,
    winner: null,
    tiles: [
      { id: 0, col: 0, row: 0, owner: 0, dice: 4, neighbors: [1] },
      { id: 1, col: 1, row: 0, owner: 2, dice: 2, neighbors: [0] },
    ],
  }

  const r1 = endTurn(state, createRng(7))
  assert.equal(r1.state.turn, 2)
  assert.equal(r1.state.round, 1)

  const r2 = endTurn(r1.state, createRng(8))
  assert.equal(r2.state.turn, 0)
  assert.equal(r2.state.round, 2)
  assert.equal(checkWinner(r2.state), null)
})

test('botChooseAttack only picks valid attacks and respects favorable matchups', () => {
  for (const level of ['de', 'kho']) {
    const state = freshMap('mapMedium', { seed: 99, difficulty: level })
    state.turn = 1 // bot's turn
    const move = botChooseAttack(state, level, createRng(123))
    if (move) {
      assert.equal(canAttack(state, move.fromId, move.toId), true)
      const from = state.tiles[move.fromId]
      const to = state.tiles[move.toId]
      assert.ok(from.dice >= to.dice, 'bot should not make negative-odds attacks')
    }
  }

  // When bot is outnumbered everywhere, botChooseAttack returns null
  const hopeless = {
    mode: 'mapSmall',
    difficulty: 'kho',
    factions: [0, 1],
    turn: 1,
    round: 1,
    winner: null,
    tiles: [
      { id: 0, owner: 0, dice: 6, neighbors: [1] },
      { id: 1, owner: 1, dice: 2, neighbors: [0] },
    ],
  }
  assert.equal(botChooseAttack(hopeless, 'de', createRng(1)), null)
  assert.equal(botChooseAttack(hopeless, 'kho', createRng(1)), null)
})
