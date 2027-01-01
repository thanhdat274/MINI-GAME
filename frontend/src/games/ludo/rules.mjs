import { COLORS, TRACK_LEN, HOME_STEPS, PAWNS_PER_PLAYER, BOLT_CELLS, SHIELD_CELLS } from './board.mjs'

export const DOOR_PROGRESS = TRACK_LEN - 2 // 50 steps from start to reach own door

export const QUICK_PAWNS = 2
export const QUICK_ROUNDS = 25 // turns per player, then whoever got furthest wins

export const DEFAULT_OPTIONS = {
  quick: false,            // 2 horses, one already out, first horse home wins, limited turns
  pawns: PAWNS_PER_PLAYER, // 4 or 2
  strictHome: false,       // pawns must fill the top steps (6-5-4-3)
  fullRank: false,         // keep playing until only one player is left
  special: false,          // bolt and shield cells
  vnBonus: true,           // VN Cá ngựa: rolling 1 or 6 both grant a bonus turn
  allowJump: false,        // false = VN strict blockade, true = allow jumping over pawns
  botLevel: 'medium'       // 'easy' | 'medium' | 'hard'
}

export function createGame(playersConfig, options = {}) {
  const rules = { ...DEFAULT_OPTIONS, ...options }
  if (rules.quick) Object.assign(rules, { pawns: QUICK_PAWNS, strictHome: false, fullRank: false })
  // playersConfig: array of { colorIdx, name, isBot }
  const players = playersConfig.map((cfg, idx) => ({
    id: idx,
    colorIdx: cfg.colorIdx,
    color: COLORS[cfg.colorIdx],
    name: cfg.name,
    isBot: Boolean(cfg.isBot),
    hat: cfg.hat || '', // emoji worn by this player's horses
    stats: { kicks: 0, kicked: 0, sixes: 0 },
    pawns: Array.from({ length: rules.pawns }, (_, pIdx) => rules.quick && !pIdx ? {
      id: 0, zone: 'track', pos: COLORS[cfg.colorIdx].start, progress: 0, step: 0
    } : ({
      id: pIdx,
      zone: 'yard', // 'yard' | 'track' | 'home'
      pos: -1,      // 0..51 when on track
      progress: -1, // 0..50 when on track
      step: 0       // 1..6 when in home
    }))
  }))

  return {
    players,
    options: rules,
    finished: [], // player indexes in finishing order
    skipped: false, // the last roll had no legal move
    turn: 0,
    turnsLeft: rules.quick ? QUICK_ROUNDS * players.length : null,
    dice: null,
    phase: 'roll', // 'roll' | 'move' | 'over'
    winner: null,
    consecutiveSixes: 0,
    message: `Lượt của ${players[0].name} — Hãy tung xúc xắc!`
  }
}

export const deploysOn = options => (options.quick ? [1, 5, 6] : [1, 6])

// A quick match also ends when the turns run out
function countTurn(before, after) {
  if (!before.turnsLeft || after.phase === 'over' || after.turn === before.turn) return after
  if (before.turnsLeft > 1) return { ...after, turnsLeft: before.turnsLeft - 1 }
  const order = standings(after)
  return {
    ...after, turnsLeft: 0, phase: 'over', winner: order[0], finished: [order[0]], skipped: false,
    message: `⏱ Hết lượt! ${after.players[order[0]].name} đi được xa nhất và chiến thắng!`
  }
}

export function trackPosFor(colorIdx, progress) {
  return (COLORS[colorIdx].start + progress) % TRACK_LEN
}

export function isShielded(state, pos) {
  return state.options.special && SHIELD_CELLS.includes(pos)
}

function nextTurnAfter(state, finished) {
  let turn = state.turn
  do turn = (turn + 1) % state.players.length
  while (finished.includes(turn))
  return turn
}

function isDone(player, options) {
  if (options.quick) return player.pawns.some(p => p.zone === 'home')
  // Steps are unique, so "all at or above this step" means the top steps are filled
  const minStep = options.strictHome ? HOME_STEPS - player.pawns.length + 1 : 1
  return player.pawns.every(p => p.zone === 'home' && p.step >= minStep)
}

// Every cell a pawn passes through, for step-by-step animation
export function movePath(state, move) {
  const player = state.players[state.turn]
  const pawn = player.pawns[move.pawnIdx]
  const home = step => ({ ...pawn, zone: 'home', pos: -1, progress: -1, step })
  const track = progress => ({
    ...pawn, zone: 'track', pos: trackPosFor(player.colorIdx, progress), progress, step: 0
  })
  const path = []
  if (move.type === 'deploy') path.push(track(0))
  if (move.type === 'advance' || (move.type === 'enter_home' && move.targetProgress)) {
    for (let p = pawn.progress + 1; p <= move.targetProgress; p++) path.push(track(p))
  }
  if (move.targetZone === 'home') {
    for (let s = pawn.step + 1; s <= move.targetStep; s++) path.push(home(s))
  }
  return path
}

function pawnDistance(pawn) {
  if (pawn.zone === 'yard') return 0
  return pawn.zone === 'track' ? pawn.progress + 1 : DOOR_PROGRESS + 1 + pawn.step
}

export function progressOf(player) {
  const total = player.pawns.reduce((sum, p) => sum + pawnDistance(p), 0)
  return total / (player.pawns.length * (DOOR_PROGRESS + 1 + HOME_STEPS))
}

// Finishers first, then everyone else by distance covered
export function standings(state) {
  const rest = state.players.map((_, i) => i).filter(i => !state.finished.includes(i))
  rest.sort((a, b) => progressOf(state.players[b]) - progressOf(state.players[a]))
  return [...state.finished, ...rest]
}

function findPawnAtTrack(state, pos) {
  for (let pi = 0; pi < state.players.length; pi++) {
    const p = state.players[pi]
    for (let qi = 0; qi < p.pawns.length; qi++) {
      const pawn = p.pawns[qi]
      if (pawn.zone === 'track' && pawn.pos === pos) {
        return { playerIdx: pi, pawnIdx: qi, pawn }
      }
    }
  }
  return null
}

function hasOwnPawnAtHome(player, step) {
  return player.pawns.some(p => p.zone === 'home' && p.step === step)
}

export function getLegalMoves(state, dice) {
  const player = state.players[state.turn]
  const moves = []

  for (let qi = 0; qi < player.pawns.length; qi++) {
    const pawn = player.pawns[qi]

    // 1. Deploy from yard on 1 or 6 (also 5 in a quick match)
    if (pawn.zone === 'yard') {
      if (deploysOn(state.options).includes(dice)) {
        const startPos = COLORS[player.colorIdx].start
        const occ = findPawnAtTrack(state, startPos)
        if (!occ || occ.playerIdx !== state.turn) {
          moves.push({
            pawnIdx: qi,
            type: 'deploy',
            targetZone: 'track',
            targetPos: startPos,
            targetProgress: 0,
            kick: occ ? { playerIdx: occ.playerIdx, pawnIdx: occ.pawnIdx } : null
          })
        }
      }
      continue
    }

    // 2. Move on outer track
    if (pawn.zone === 'track') {
      if (pawn.progress === DOOR_PROGRESS) {
        // Enter home column directly to step = dice (1..6) if no own pawn blocks
        let blocked = false
        for (let s = 1; s <= dice; s++) {
          if (hasOwnPawnAtHome(player, s)) {
            blocked = true
            break
          }
        }
        if (!blocked && dice <= HOME_STEPS) {
          moves.push({
            pawnIdx: qi,
            type: 'enter_home',
            targetZone: 'home',
            targetStep: dice,
            kick: null
          })
        }
        continue
      }

      const nextProgress = pawn.progress + dice
      const over = nextProgress - DOOR_PROGRESS
      if (over > 0 && !state.options.quick) continue // Must stop at door first

      // Check intermediate cells for any blocking pawn
      let blocked = false
      if (!state.options.allowJump) {
        for (let d = 1; d < dice + (over > 0) && pawn.progress + d <= DOOR_PROGRESS; d++) {
          const midPos = trackPosFor(player.colorIdx, pawn.progress + d)
          if (findPawnAtTrack(state, midPos)) {
            blocked = true
            break
          }
        }
      }
      for (let s = 1; s <= over; s++) blocked ||= hasOwnPawnAtHome(player, s)
      if (blocked) continue

      if (over > 0) {
        moves.push({ pawnIdx: qi, type: 'enter_home', targetZone: 'home', targetProgress: DOOR_PROGRESS, targetStep: over, kick: null })
        continue
      }

      const destPos = trackPosFor(player.colorIdx, nextProgress)
      const occ = findPawnAtTrack(state, destPos)
      if (occ && occ.playerIdx === state.turn) continue // Own pawn at dest
      if (occ && isShielded(state, destPos)) continue

      moves.push({
        pawnIdx: qi,
        type: 'advance',
        targetZone: 'track',
        targetPos: destPos,
        targetProgress: nextProgress,
        kick: occ ? { playerIdx: occ.playerIdx, pawnIdx: occ.pawnIdx } : null
      })
      continue
    }

    // 3. Move inside home column
    if (pawn.zone === 'home') {
      const nextStep = pawn.step + dice
      if (nextStep > HOME_STEPS) continue
      let blocked = false
      for (let s = pawn.step + 1; s <= nextStep; s++) {
        if (hasOwnPawnAtHome(player, s)) {
          blocked = true
          break
        }
      }
      if (!blocked) {
        moves.push({
          pawnIdx: qi,
          type: 'home_advance',
          targetZone: 'home',
          targetStep: nextStep,
          kick: null
        })
      }
    }
  }

  return moves
}

export function applyRoll(state, dice) {
  if (state.phase !== 'roll') return state
  const player = state.players[state.turn]
  const players = dice !== 6 ? state.players : state.players.map(p =>
    p === player ? { ...p, stats: { ...p.stats, sixes: p.stats.sixes + 1 } } : p
  )

  // Three consecutive 6s forfeits the turn
  if (dice === 6 && state.consecutiveSixes >= 2) {
    const nextTurn = nextTurnAfter(state, state.finished)
    const nextPlayer = state.players[nextTurn]
    return countTurn(state, {
      ...state,
      players,
      skipped: true,
      dice,
      turn: nextTurn,
      phase: 'roll',
      consecutiveSixes: 0,
      message: `${player.name} tung được 6 lần thứ 3 liên tiếp — Hủy lượt! Đến lượt ${nextPlayer.name}.`
    })
  }

  const moves = getLegalMoves(state, dice)

  if (moves.length === 0) {
    const nextTurn = nextTurnAfter(state, state.finished)
    const nextPlayer = state.players[nextTurn]
    return countTurn(state, {
      ...state,
      players,
      skipped: true,
      dice,
      turn: nextTurn,
      phase: 'roll',
      consecutiveSixes: 0,
      message: `${player.name} tung được ${dice} — Không có nước đi. Đến lượt ${nextPlayer.name}!`
    })
  }

  return {
    ...state,
    players,
    skipped: false,
    dice,
    phase: 'move',
    message: `${player.name} tung được ${dice} — Chọn quân để đi!`
  }
}

export function applyMove(state, move) {
  if (state.phase !== 'move') return state

  const players = state.players.map(p => ({
    ...p,
    stats: { ...p.stats },
    pawns: p.pawns.map(q => ({ ...q }))
  }))

  const activePlayer = players[state.turn]
  const pawn = activePlayer.pawns[move.pawnIdx]

  if (move.targetZone === 'track') {
    pawn.zone = 'track'
    pawn.pos = move.targetPos
    pawn.progress = move.targetProgress
    pawn.step = 0
  } else if (move.targetZone === 'home') {
    pawn.zone = 'home'
    pawn.pos = -1
    pawn.progress = -1
    pawn.step = move.targetStep
  }

  let kickedName = null
  if (move.kick) {
    const victimPlayer = players[move.kick.playerIdx]
    const victimPawn = victimPlayer.pawns[move.kick.pawnIdx]
    victimPawn.zone = 'yard'
    victimPawn.pos = -1
    victimPawn.progress = -1
    victimPawn.step = 0
    kickedName = victimPlayer.name
    activePlayer.stats.kicks++
    victimPlayer.stats.kicked++
  }

  const done = isDone(activePlayer, state.options)
  const finished = done ? [...state.finished, state.turn] : state.finished
  const winner = finished.length ? finished[0] : null
  if (done && (!state.options.fullRank || finished.length >= players.length - 1)) {
    const last = players.findIndex((_, i) => !finished.includes(i))
    return {
      ...state,
      players,
      finished: state.options.fullRank ? [...finished, last] : finished,
      skipped: false,
      phase: 'over',
      winner,
      message: `🏆 ${players[winner].name} ${state.options.quick ? 'đưa ngựa về chuồng đầu tiên' : `đã đưa đủ ${activePlayer.pawns.length} quân về chuồng`} và chiến thắng!`
    }
  }

  const bolt = state.options.special && move.targetZone === 'track' && BOLT_CELLS.includes(move.targetPos)
  const diceBonus = state.dice === 6 || (state.options.vnBonus !== false && state.dice === 1)
  const bonusTurn = !done && (diceBonus || Boolean(move.kick) || bolt)
  const nextTurn = bonusTurn ? state.turn : nextTurnAfter(state, finished)
  const nextPlayer = players[nextTurn]

  let msg = ''
  if (done) {
    msg = `🏁 ${activePlayer.name} về đích hạng ${finished.length}!`
  } else if (kickedName) {
    msg = `💥 ${activePlayer.name} đá quân của ${kickedName} về chuồng!`
  } else if (move.type === 'enter_home') {
    msg = `🏠 ${activePlayer.name} đưa quân vào chuồng bậc ${move.targetStep}!`
  } else if (move.type === 'deploy') {
    msg = `🐎 ${activePlayer.name} xuất quân ra bàn!`
  } else if (bolt) {
    msg = `⚡ ${activePlayer.name} dẫm trúng ô tia chớp!`
  } else {
    msg = `${activePlayer.name} di chuyển quân.`
  }

  if (bonusTurn) {
    msg += ` Được thưởng thêm lượt!`
  } else {
    msg += ` Đến lượt ${nextPlayer.name}.`
  }

  return countTurn(state, {
    ...state,
    players,
    finished,
    winner,
    skipped: false,
    turn: nextTurn,
    phase: 'roll',
    consecutiveSixes: bonusTurn && state.dice === 6 ? state.consecutiveSixes + 1 : 0, // Chỉ đếm mặt 6, không đếm mặt 1 hay lượt thưởng vì đá ngựa
    message: msg
  })
}

// A player who leaves an online match is replaced by the computer, or hands the win to `winner`
export function dropPlayer(state, seat, winner = null) {
  const players = state.players.map((p, i) => (i === seat ? { ...p, isBot: true } : p))
  const { name } = players[seat]
  if (winner === null) return { ...state, players, message: `${name} đã rời ván. Máy đi thay.` }
  return {
    ...state, players, winner, finished: [winner], phase: 'over', skipped: false,
    message: `🏆 ${name} đã rời ván. ${players[winner].name} chiến thắng!`
  }
}

// Weighted count of enemy rolls that could kick a pawn standing on this cell
function threatsAt(state, pos) {
  if (isShielded(state, pos)) return 0
  let threats = 0
  state.players.forEach((enemy, i) => {
    if (i === state.turn || state.finished.includes(i)) return
    if (COLORS[enemy.colorIdx].start === pos && enemy.pawns.some(p => p.zone === 'yard')) threats += 2
    for (const p of enemy.pawns) {
      if (p.zone !== 'track') continue
      const gap = (pos - p.pos + TRACK_LEN) % TRACK_LEN
      if (gap >= 1 && gap <= 6 && p.progress + gap <= DOOR_PROGRESS) threats++
    }
  })
  return threats
}

function scoreMove(state, m) {
  const pawn = state.players[state.turn].pawns[m.pawnIdx]
  let score = 0
  if (m.type === 'enter_home') score += 120 + m.targetStep * 5
  if (m.kick) score += 100
  if (m.type === 'deploy') score += 60
  if (m.type === 'home_advance') score += 40 + m.targetStep * 4
  if (m.type === 'advance') {
    score += 20 + pawn.progress
    if (m.targetProgress === DOOR_PROGRESS) score += 35
  }
  return score
}

// Weights were tuned by simulated games against scoreMove
function scoreHardMove(state, m) {
  const player = state.players[state.turn]
  const pawn = player.pawns[m.pawnIdx]
  let score = 0
  if (m.type === 'enter_home') score += 440 + m.targetStep * 8
  if (m.type === 'home_advance') score += 76
  if (m.type === 'deploy') score += 88
  if (m.type === 'advance') {
    score += 20 + pawn.progress
    if (m.targetProgress === DOOR_PROGRESS) score += 44
    // Free the start cell so the next pawn can come out
    if (pawn.progress === 0 && player.pawns.some(p => p.zone === 'yard')) score += 64
  }
  if (m.kick) score += 168 + 1.4 * state.players[m.kick.playerIdx].pawns[m.kick.pawnIdx].progress
  if (pawn.zone === 'track') score += threatsAt(state, pawn.pos) * (pawn.progress + 8) * 0.27
  if (m.targetZone === 'track') {
    score -= threatsAt(state, m.targetPos) * (m.targetProgress + 8) * 0.27
    if (state.options.special && BOLT_CELLS.includes(m.targetPos)) score += 30
  }
  return score
}

export function chooseBotMove(state, moves, level = state.options.botLevel) {
  if (!moves.length) return null
  // Easy always moves at random, medium only now and then
  if (level === 'easy' || (level === 'medium' && Math.random() < 0.25)) {
    return moves[Math.floor(Math.random() * moves.length)]
  }
  const rate = level === 'hard' ? scoreHardMove : scoreMove
  let best = moves[0]
  let bestScore = -Infinity
  for (const m of moves) {
    const score = rate(state, m)
    if (score > bestScore) {
      bestScore = score
      best = m
    }
  }
  return best
}
