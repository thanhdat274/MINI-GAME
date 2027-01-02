export const FIELD = {
  width: 700,
  height: 380,
  playerHomeX: 72,
  botHomeX: 628,
  flagX: 350,
  flagY: 190,
  playerRadius: 18,
  flagRadius: 15,
}

export const DIFFICULTIES = {
  easy: { id: 'easy', name: 'Dễ', note: 'Máy chạy vừa phải', botSpeed: 182, botReact: 0.42 },
  hard: { id: 'hard', name: 'Khó', note: 'Máy phản xạ nhanh', botSpeed: 232, botReact: 0.16 },
}

export function bestKey(player, difficulty, totalRounds) {
  return `cuopco:${player?.type || 'guest'}:${player?.name || 'anon'}:${difficulty}:${totalRounds}:wins`
}

function makeRoundPositions() {
  return {
    player: { x: FIELD.playerHomeX - 8, y: FIELD.flagY },
    bot: { x: FIELD.botHomeX + 8, y: FIELD.flagY },
    flagHolder: null,
  }
}

export function createMatch(difficulty = 'easy', totalRounds = 5, rand = Math.random) {
  const cfg = DIFFICULTIES[difficulty] || DIFFICULTIES.easy
  return {
    difficulty: cfg.id,
    totalRounds,
    round: 1,
    playerScore: 0,
    botScore: 0,
    phase: 'ready', // 'ready' | 'go' | 'round_end' | 'match_end'
    readyTimer: 1.4 + rand() * 1.4,
    botDelay: cfg.botReact,
    roundPause: 0,
    banner: 'CHUẨN BỊ...',
    winner: null,
    lastEvent: null,
    ...makeRoundPositions(),
  }
}

export function startNextRound(state, rand = Math.random) {
  const cfg = DIFFICULTIES[state.difficulty] || DIFFICULTIES.easy
  return {
    ...state,
    round: state.round + 1,
    phase: 'ready',
    readyTimer: 1.35 + rand() * 1.45,
    botDelay: cfg.botReact,
    roundPause: 0,
    banner: 'CHUẨN BỊ...',
    lastEvent: null,
    ...makeRoundPositions(),
  }
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function finishRound(state, scorer, banner, event) {
  const playerScore = state.playerScore + (scorer === 'player' ? 1 : 0)
  const botScore = state.botScore + (scorer === 'bot' ? 1 : 0)
  const needed = Math.floor(state.totalRounds / 2) + 1
  const matchOver = playerScore >= needed || botScore >= needed || state.round >= state.totalRounds
  const winner = matchOver
    ? playerScore > botScore
      ? 'player'
      : botScore > playerScore
        ? 'bot'
        : 'draw'
    : null

  return {
    ...state,
    playerScore,
    botScore,
    phase: matchOver ? 'match_end' : 'round_end',
    roundPause: matchOver ? 0 : 1.6,
    banner,
    winner,
    lastEvent: event,
  }
}

export function stepMatch(state, dt, input = { dx: 0, dy: 0 }, rand = Math.random) {
  const safeDt = Math.min(0.05, Math.max(0, dt))
  if (state.phase === 'match_end') return { ...state, lastEvent: null }

  if (state.phase === 'round_end') {
    const pause = state.roundPause - safeDt
    if (pause <= 0) {
      return startNextRound(state, rand)
    }
    return { ...state, roundPause: pause, lastEvent: null }
  }

  const cfg = DIFFICULTIES[state.difficulty] || DIFFICULTIES.easy

  if (state.phase === 'ready') {
    if (Math.abs(input.dx) > 0.1 || Math.abs(input.dy) > 0.1) {
      return finishRound(state, 'bot', 'Phạm quy! Chạy trước lệnh trọng tài!', 'miss')
    }
    const nextTimer = state.readyTimer - safeDt
    if (nextTimer <= 0) {
      return {
        ...state,
        phase: 'go',
        readyTimer: 0,
        botDelay: cfg.botReact,
        banner: 'CƯỚP!',
        lastEvent: 'flip',
      }
    }
    return { ...state, readyTimer: nextTimer, lastEvent: null }
  }

  // phase === 'go'
  let { player, bot, flagHolder, botDelay } = state
  const pSpeed = flagHolder === 'player' ? 218 : 238
  const len = Math.hypot(input.dx, input.dy)
  const pdx = len > 0 ? input.dx / len : 0
  const pdy = len > 0 ? input.dy / len : 0

  player = {
    x: clamp(player.x + pdx * pSpeed * safeDt, 26, FIELD.width - 26),
    y: clamp(player.y + pdy * pSpeed * safeDt, 28, FIELD.height - 28),
  }

  botDelay = Math.max(0, botDelay - safeDt)
  if (botDelay <= 0) {
    const bSpeed = flagHolder === 'bot' ? cfg.botSpeed * 0.94 : cfg.botSpeed
    let tx = FIELD.flagX
    let ty = FIELD.flagY
    if (flagHolder === 'bot') {
      tx = FIELD.botHomeX + 12
      // Né nhẹ lên/xuống nếu người chơi chặn trước mặt
      const dToPlayer = dist(bot, player)
      if (dToPlayer < 110 && player.x > bot.x - 20) {
        ty = player.y > bot.y ? Math.max(46, bot.y - 80) : Math.min(FIELD.height - 46, bot.y + 80)
      } else {
        ty = bot.y
      }
    } else if (flagHolder === 'player') {
      tx = player.x
      ty = player.y
    }
    const bdx = tx - bot.x
    const bdy = ty - bot.y
    const blen = Math.hypot(bdx, bdy)
    if (blen > 1) {
      bot = {
        x: clamp(bot.x + (bdx / blen) * bSpeed * safeDt, 26, FIELD.width - 26),
        y: clamp(bot.y + (bdy / blen) * bSpeed * safeDt, 28, FIELD.height - 28),
      }
    }
  }

  let lastEvent = null
  const flagPos = { x: FIELD.flagX, y: FIELD.flagY }
  const pickDist = FIELD.playerRadius + FIELD.flagRadius
  if (!flagHolder) {
    const dp = dist(player, flagPos)
    const db = dist(bot, flagPos)
    if (dp <= pickDist && dp <= db) {
      flagHolder = 'player'
      lastEvent = 'match'
    } else if (db <= pickDist) {
      flagHolder = 'bot'
      lastEvent = 'flip'
    }
  }

  const nextState = { ...state, player, bot, flagHolder, botDelay, lastEvent }
  const tagDist = FIELD.playerRadius * 2 - 2

  if (flagHolder === 'player') {
    if (player.x <= FIELD.playerHomeX) {
      return finishRound(nextState, 'player', 'Bạn mang cờ về vạch! +1 điểm', 'win')
    }
    if (dist(player, bot) <= tagDist) {
      return finishRound(nextState, 'bot', 'Bị đội máy chạm vào! Máy +1 điểm', 'miss')
    }
  } else if (flagHolder === 'bot') {
    if (bot.x >= FIELD.botHomeX) {
      return finishRound(nextState, 'bot', 'Đội máy mang cờ về vạch! Máy +1 điểm', 'miss')
    }
    if (dist(player, bot) <= tagDist) {
      return finishRound(nextState, 'player', 'Chạm được đối thủ! Bạn +1 điểm', 'win')
    }
  }

  return nextState
}
