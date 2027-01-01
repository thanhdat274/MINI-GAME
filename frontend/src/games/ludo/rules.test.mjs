import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createGame, getLegalMoves, applyRoll, applyMove, movePath, chooseBotMove, DOOR_PROGRESS, QUICK_PAWNS, QUICK_ROUNDS } from './rules.mjs'
import { BOLT_CELLS, SHIELD_CELLS, getPawnGridPos, nearestMove } from './board.mjs'

const twoPlayers = [
  { colorIdx: 0, name: 'Đỏ', isBot: false },
  { colorIdx: 2, name: 'Vàng', isBot: true }
]

test('a tap near a pawn or its destination picks that pawn', () => {
  const state = { ...createGame(twoPlayers), phase: 'move', dice: 6 }
  const moves = getLegalMoves(state, 6)
  const move = moves.at(-1)
  const [col, row] = getPawnGridPos(0, move.pawnIdx, state.players[0].pawns[move.pawnIdx])
  assert.equal(nearestMove(state, moves, col + 0.5, row - 0.4, 1), move.pawnIdx)
  assert.equal(nearestMove(state, moves, 7, 7, 1), null)
  assert.equal(nearestMove(state, [], col, row, 1), null)
})

test('deploy from yard only on 1 or 6', () => {
  const state = createGame(twoPlayers)
  assert.equal(getLegalMoves(state, 3).length, 0)
  assert.equal(getLegalMoves(state, 1).length, 4)
  assert.equal(getLegalMoves(state, 6).length, 4)
})

test('kicking opponent sends them back to yard and grants bonus turn', () => {
  let state = createGame(twoPlayers)
  // Place Red pawn at progress 2 (pos 2) and Yellow pawn at pos 5
  state.players[0].pawns[0] = { id: 0, zone: 'track', pos: 2, progress: 2, step: 0 }
  state.players[1].pawns[0] = { id: 0, zone: 'track', pos: 5, progress: 31, step: 0 }

  state = applyRoll(state, 3)
  const moves = getLegalMoves(state, 3)
  assert.equal(moves.length, 1)
  assert.ok(moves[0].kick)

  state = applyMove(state, moves[0])
  assert.equal(state.players[1].pawns[0].zone, 'yard')
  assert.equal(state.turn, 0) // bonus turn
})

test('blocking prevents jumping over pawns on track', () => {
  const state = createGame(twoPlayers)
  state.players[0].pawns[0] = { id: 0, zone: 'track', pos: 1, progress: 1, step: 0 }
  state.players[1].pawns[0] = { id: 0, zone: 'track', pos: 3, progress: 29, step: 0 }

  // Rolling 4 would jump over pos 3 -> blocked
  const moves = getLegalMoves(state, 4)
  assert.equal(moves.length, 0)
})

test('entering home from door and winning when all 4 pawns are home', () => {
  let state = createGame(twoPlayers)
  state.players[0].pawns[0] = { id: 0, zone: 'home', pos: -1, progress: -1, step: 6 }
  state.players[0].pawns[1] = { id: 1, zone: 'home', pos: -1, progress: -1, step: 5 }
  state.players[0].pawns[2] = { id: 2, zone: 'home', pos: -1, progress: -1, step: 4 }
  state.players[0].pawns[3] = { id: 3, zone: 'track', pos: 50, progress: DOOR_PROGRESS, step: 0 }

  state = applyRoll(state, 3)
  const moves = getLegalMoves(state, 3)
  assert.equal(moves.length, 1)
  assert.equal(moves[0].type, 'enter_home')

  state = applyMove(state, moves[0])
  assert.equal(state.phase, 'over')
  assert.equal(state.winner, 0)
})

const track = (id, pos, progress) => ({ id, zone: 'track', pos, progress, step: 0 })
const home = (id, step) => ({ id, zone: 'home', pos: -1, progress: -1, step })

test('shield cells protect pawns and bolt cells grant another roll', () => {
  let state = createGame(twoPlayers, { special: true })
  state.players[0].pawns[0] = track(0, SHIELD_CELLS[0] - 2, SHIELD_CELLS[0] - 2)
  state.players[1].pawns[0] = track(0, SHIELD_CELLS[0], 34)
  assert.equal(getLegalMoves(state, 2).length, 0)

  state.players[0].pawns[0] = track(0, BOLT_CELLS[0] - 2, BOLT_CELLS[0] - 2)
  state = applyRoll(state, 2)
  state = applyMove(state, getLegalMoves(state, 2)[0])
  assert.equal(state.turn, 0)
})

test('strict home needs the top steps filled', () => {
  let state = createGame(twoPlayers, { strictHome: true, pawns: 2 })
  state.players[0].pawns = [home(0, 6), track(1, 50, DOOR_PROGRESS)]
  state = applyRoll(state, 4)
  state = applyMove(state, getLegalMoves(state, 4)[0])
  assert.equal(state.phase, 'roll')
  state = applyRoll({ ...state, turn: 0 }, 1)
  state = applyMove(state, getLegalMoves(state, 1)[0])
  assert.equal(state.phase, 'over')
})

test('full ranking skips finished players', () => {
  const three = [0, 1, 2].map(colorIdx => ({ colorIdx, name: String(colorIdx), isBot: true }))
  let state = createGame(three, { fullRank: true, pawns: 2 })
  state.players[0].pawns = [home(0, 6), track(1, 50, DOOR_PROGRESS)]
  state = applyRoll(state, 1)
  state = applyMove(state, getLegalMoves(state, 1)[0])
  assert.deepEqual([state.phase, state.winner, state.turn], ['roll', 0, 1])
  state = applyRoll({ ...state, turn: 2 }, 3) // no legal move
  assert.equal(state.turn, 1)
})

function playOut(options, levels, players = 4) {
  let state = createGame(
    [0, 1, 2, 3].slice(0, players).map(colorIdx => ({ colorIdx, name: String(colorIdx), isBot: true })),
    options
  )
  for (let i = 0; i < 20000 && state.phase !== 'over'; i++) {
    if (state.phase === 'roll') state = applyRoll(state, 1 + Math.floor(Math.random() * 6))
    else {
      const move = chooseBotMove(state, getLegalMoves(state, state.dice), levels[state.turn])
      const path = movePath(state, move)
      const turn = state.turn
      state = applyMove(state, move)
      // The animation must end exactly where the rules put the pawn
      assert.deepEqual(path.at(-1), state.players[turn].pawns[move.pawnIdx])
    }
  }
  assert.equal(state.phase, 'over')
  return state
}

test('every rule combination plays to the end', () => {
  for (let bits = 0; bits < 16; bits++) {
    const options = {
      pawns: bits & 1 ? 2 : 4, strictHome: !!(bits & 2), fullRank: !!(bits & 4), special: !!(bits & 8)
    }
    for (let n = 0; n < 8; n++) {
      const state = playOut(options, ['easy', 'medium', 'hard', 'hard'], 2 + n % 3)
      if (options.fullRank) assert.equal(new Set(state.finished).size, state.players.length)
    }
  }
})

test('harder bots win more often than easy ones', () => {
  let wins = 0
  for (let n = 0; n < 200; n++) {
    const levels = n % 2 ? ['hard', 'easy'] : ['easy', 'hard']
    if (levels[playOut({}, levels, 2).winner] === 'hard') wins++
  }
  assert.ok(wins > 110, `hard won ${wins}/200`)
})

test('quick game: a pawn starts on the track, 5 also deploys', () => {
  const state = createGame(twoPlayers, { quick: true })
  for (const p of state.players) {
    assert.equal(p.pawns.length, QUICK_PAWNS)
    assert.equal(p.pawns.filter(pawn => pawn.zone === 'track').length, 1)
  }
  assert.equal(state.turnsLeft, QUICK_ROUNDS * 2)
  // The start cell must be free first
  assert.ok(!getLegalMoves(state, 5).some(move => move.type === 'deploy'))
  Object.assign(state.players[0].pawns[0], { pos: 3, progress: 3 })
  assert.ok(getLegalMoves(state, 5).some(move => move.type === 'deploy'))
  assert.ok(!getLegalMoves(createGame(twoPlayers), 5).length)
})

test('quick game: first pawn home wins', () => {
  let state = createGame(twoPlayers, { quick: true })
  state.players[0].pawns[0] = { id: 0, zone: 'track', pos: 50, progress: DOOR_PROGRESS, step: 0 }
  state.players[0].pawns[1] = { id: 1, zone: 'yard', pos: -1, progress: -1, step: 0 }
  state = applyRoll(state, 6)
  state = applyMove(state, getLegalMoves(state, 6).find(move => move.type === 'enter_home'))
  assert.equal(state.phase, 'over')
  assert.equal(state.winner, 0)
})

test('quick game always ends within the turn cap', () => {
  let seed = 7
  const roll = () => (seed = seed * 48271 % 2147483647) % 6 + 1
  for (let n = 0; n < 40; n++) {
    let state = createGame(twoPlayers, { quick: true }), steps = 0
    while (state.phase !== 'over') {
      assert.ok(++steps < 1000)
      const dice = roll()
      state = applyRoll(state, dice)
      if (state.phase === 'over' || state.phase === 'roll') continue
      const moves = getLegalMoves(state, dice)
      state = applyMove(state, chooseBotMove(state, moves))
    }
    assert.ok(state.players[state.winner])
  }
})

test('chỉ ba lần mặt 6 liên tiếp mới mất lượt, mặt 1 không tính', () => {
  const start = () => createGame([{ colorIdx: 0, name: 'A' }, { colorIdx: 1, name: 'B' }])
  const roll = (game, dice) => {
    const next = applyRoll(game, dice)
    return next.phase === 'move' ? applyMove(next, getLegalMoves(next, dice)[0]) : next
  }
  let game = [1, 1, 6].reduce(roll, start())
  assert.equal(game.turn, 0)
  assert.equal(game.skipped, false)
  game = [6, 6].reduce(roll, start())
  assert.equal(game.consecutiveSixes, 2)
  assert.equal(applyRoll(game, 6).turn, 1)
})
