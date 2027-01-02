// Mèo Nổ — Pure game logic (no React/DOM dependencies)

export const CARD_TYPES = {
  bomb: { type: 'bomb', icon: '💣', name: 'Mèo Nổ', short: 'Mèo Nổ', desc: 'Rút phải sẽ nổ ngay nếu không có Gỡ Bom!', tone: 'bomb' },
  defuse: { type: 'defuse', icon: '🛡️', name: 'Gỡ Bom', short: 'Gỡ Bom', desc: 'Vô hiệu hóa Mèo Nổ và nhét lại vào bộ bài.', tone: 'defuse' },
  skip: { type: 'skip', icon: '⏭️', name: 'Bỏ Lượt', short: 'Bỏ Lượt', desc: 'Kết thúc lượt ngay mà không cần rút bài.', tone: 'skip' },
  attack: { type: 'attack', icon: '⚡', name: 'Tấn Công', short: 'Tấn Công', desc: 'Không cần rút bài, ép người kế tiếp đi +2 lượt (cộng dồn!).', tone: 'attack' },
  see: { type: 'see', icon: '👁️', name: 'Tiên Tri', short: 'Tiên Tri', desc: 'Xem lén 3 lá trên cùng của bộ bài rút.', tone: 'see' },
  shuffle: { type: 'shuffle', icon: '🔀', name: 'Xáo Bài', short: 'Xáo Bài', desc: 'Trộn ngẫu nhiên lại bộ bài rút.', tone: 'shuffle' },
  favor: { type: 'favor', icon: '🎁', name: 'Cướp Bài', short: 'Cướp Bài', desc: 'Cướp ngẫu nhiên 1 lá từ một đối thủ còn sống.', tone: 'favor' },
  nope: { type: 'nope', icon: '🚫', name: 'Chặn Đòn', short: 'Chặn Đòn', desc: 'Tự động chặn Cướp Bài / Tấn Công, hoặc đánh ra để xóa lượt bị Tấn Công.', tone: 'nope' },
  cat1: { type: 'cat1', icon: '🐱', name: 'Mèo Mướp', short: 'Mèo Mướp', desc: 'Đánh 1 đôi cùng loại để cướp 1 lá từ đối thủ.', tone: 'cat1' },
  cat2: { type: 'cat2', icon: '🦁', name: 'Mèo Cam', short: 'Mèo Cam', desc: 'Đánh 1 đôi cùng loại để cướp 1 lá từ đối thủ.', tone: 'cat2' },
  cat3: { type: 'cat3', icon: '🐼', name: 'Mèo Mực', short: 'Mèo Mực', desc: 'Đánh 1 đôi cùng loại để cướp 1 lá từ đối thủ.', tone: 'cat3' },
}

export const CAT_TYPES = ['cat1', 'cat2', 'cat3']

const BOT_PROFILES = [
  { name: 'Mèo Béo', avatar: '😺' },
  { name: 'Mèo Quạu', avatar: '😾' },
  { name: 'Mèo Mơ', avatar: '😸' },
  { name: 'Mèo Đen', avatar: '😼' },
]

function shuffleArray(list, rng = Math.random) {
  const arr = list.slice()
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function parsePlayerCount(mode) {
  if (mode === 'bot3' || mode === 3) return 3
  if (mode === 'bot5' || mode === 5) return 5
  return 4
}

function normalizeMode(mode) {
  const count = parsePlayerCount(mode)
  return `bot${count}`
}

export function alivePlayers(state) {
  return state.players.filter(p => p.alive)
}

export function nextAlivePlayer(state, fromId = state.turn) {
  const n = state.players.length
  for (let step = 1; step <= n; step++) {
    const idx = (fromId + step) % n
    if (state.players[idx].alive) return idx
  }
  return fromId
}

export function findPairs(hand) {
  const counts = {}
  for (const card of hand) {
    if (CAT_TYPES.includes(card.type)) {
      counts[card.type] = (counts[card.type] || 0) + 1
    }
  }
  return CAT_TYPES.filter(t => (counts[t] || 0) >= 2)
}

export function bombChance(state) {
  const total = state.deck.length
  const bombs = state.deck.filter(c => c.type === 'bomb').length
  const percent = total > 0 ? Math.round((bombs / total) * 100) : 0
  return { bombs, total, percent }
}

export function dismissPeek(state) {
  if (!state.peekCards) return state
  return { ...state, peekCards: null }
}

function pushLog(log, msg) {
  const next = [msg, ...log]
  return next.length > 30 ? next.slice(0, 30) : next
}

function advanceTurn(state, logMsg, lastAction) {
  const remaining = state.turnsLeft - 1
  if (remaining > 0 && state.players[state.turn].alive) {
    return {
      ...state,
      turnsLeft: remaining,
      peekCards: null,
      lastAction,
      log: logMsg ? pushLog(state.log, logMsg) : state.log,
      stepCount: state.stepCount + 1,
    }
  }
  const nextTurn = nextAlivePlayer(state, state.turn)
  return {
    ...state,
    turn: nextTurn,
    turnsLeft: 1,
    peekCards: null,
    lastAction,
    log: logMsg ? pushLog(state.log, logMsg) : state.log,
    stepCount: state.stepCount + 1,
  }
}

function shiftBotMemory(botMemory) {
  const next = {}
  for (const [id, mem] of Object.entries(botMemory || {})) {
    if (mem?.knownTop?.length > 1) {
      next[id] = { knownTop: mem.knownTop.slice(1) }
    }
  }
  return next
}

function shouldTargetNope(target, difficulty, rng) {
  const nopeIdx = target.hand.findIndex(c => c.type === 'nope')
  if (nopeIdx === -1) return -1
  if (!target.isBot) return nopeIdx
  if (difficulty === 'kho') return nopeIdx
  return rng() < 0.65 ? nopeIdx : -1
}

export function freshGame(mode = 'bot4', difficulty = 'de', rng = Math.random) {
  const count = parsePlayerCount(mode)
  const normMode = normalizeMode(mode)
  const diff = difficulty === 'kho' ? 'kho' : 'de'

  let nextId = 1
  const makeCard = type => ({ id: nextId++, type })

  const baseCounts = {
    skip: count === 5 ? 5 : 4,
    attack: count === 5 ? 5 : 4,
    see: 5,
    shuffle: 4,
    favor: 4,
    nope: 4,
    cat1: 4,
    cat2: 4,
    cat3: 4,
  }

  let pool = []
  for (const [type, qty] of Object.entries(baseCounts)) {
    for (let i = 0; i < qty; i++) pool.push(makeCard(type))
  }
  pool = shuffleArray(pool, rng)

  const players = []
  for (let i = 0; i < count; i++) {
    const hand = pool.splice(0, 4)
    hand.push(makeCard('defuse'))
    const profile = i === 0 ? { name: 'Bạn', avatar: '😎' } : BOT_PROFILES[i - 1]
    players.push({
      id: i,
      name: profile.name,
      avatar: profile.avatar,
      isBot: i !== 0,
      alive: true,
      hand,
    })
  }

  const extraDefuse = count === 3 ? 1 : 2
  for (let i = 0; i < extraDefuse; i++) pool.push(makeCard('defuse'))

  const bombCount = count - 1
  for (let i = 0; i < bombCount; i++) pool.push(makeCard('bomb'))

  const deck = shuffleArray(pool, rng)

  return {
    mode: normMode,
    difficulty: diff,
    players,
    deck,
    discard: [],
    turn: 0,
    turnsLeft: 1,
    phase: 'play',
    pendingBomb: null,
    peekCards: null,
    botMemory: {},
    winner: null,
    lastAction: null,
    log: [`🎮 Ván mới bắt đầu! Có ${bombCount} lá 💣 Mèo Nổ đang ẩn trong bộ bài.`],
    stepCount: 0,
  }
}

export function playCard(state, playerId, cardId, targetId = null, rng = Math.random) {
  if (state.phase !== 'play' || state.turn !== playerId) return state
  const actor = state.players[playerId]
  if (!actor || !actor.alive) return state

  const cardIdx = actor.hand.findIndex(c => c.id === cardId)
  if (cardIdx === -1) return state
  const card = actor.hand[cardIdx]

  if (card.type === 'bomb' || card.type === 'defuse' || CAT_TYPES.includes(card.type)) {
    return state
  }

  // Proactive nope: only playable when stacked under Attack (turnsLeft > 1)
  if (card.type === 'nope') {
    if (state.turnsLeft <= 1) return state
    const players = state.players.map((p, idx) =>
      idx === playerId ? { ...p, hand: p.hand.filter(c => c.id !== cardId) } : p
    )
    const msg = `🚫 ${actor.name} dùng Chặn Đòn hóa giải đòn Tấn Công! Còn 1 lượt.`
    return {
      ...state,
      players,
      discard: [...state.discard, card],
      turnsLeft: 1,
      peekCards: null,
      lastAction: { actor: playerId, type: 'nope', text: msg },
      log: pushLog(state.log, msg),
      stepCount: state.stepCount + 1,
    }
  }

  const removePlayedCard = players =>
    players.map((p, idx) =>
      idx === playerId ? { ...p, hand: p.hand.filter(c => c.id !== cardId) } : p
    )

  if (card.type === 'skip') {
    const players = removePlayedCard(state.players)
    const msg = `⏭️ ${actor.name} đánh Bỏ Lượt — thoát rút bài!`
    const nextState = { ...state, players, discard: [...state.discard, card] }
    return advanceTurn(nextState, msg, { actor: playerId, type: 'skip', text: msg })
  }

  if (card.type === 'attack') {
    const nextId = nextAlivePlayer(state, playerId)
    const target = state.players[nextId]
    const nopeIdx = shouldTargetNope(target, state.difficulty, rng)

    let players = removePlayedCard(state.players)
    const discard = [...state.discard, card]

    if (nopeIdx !== -1) {
      const nopeCard = target.hand[nopeIdx]
      players = players.map((p, idx) =>
        idx === nextId ? { ...p, hand: p.hand.filter((_, i) => i !== nopeIdx) } : p
      )
      discard.push(nopeCard)
      const msg = `🚫 ${target.name} dùng Chặn Đòn phá tan Tấn Công của ${actor.name}!`
      return {
        ...state,
        players,
        discard,
        peekCards: null,
        lastAction: { actor: playerId, target: nextId, type: 'attack', blocked: true, text: msg },
        log: pushLog(state.log, msg),
        stepCount: state.stepCount + 1,
      }
    }

    const stackedTurns = (state.turnsLeft > 1 ? state.turnsLeft : 0) + 2
    const msg = `⚡ ${actor.name} Tấn Công ${target.name}! ${target.name} phải đi ${stackedTurns} lượt liên tiếp!`
    return {
      ...state,
      players,
      discard,
      turn: nextId,
      turnsLeft: stackedTurns,
      peekCards: null,
      lastAction: { actor: playerId, target: nextId, type: 'attack', blocked: false, text: msg },
      log: pushLog(state.log, msg),
      stepCount: state.stepCount + 1,
    }
  }

  if (card.type === 'see') {
    const players = removePlayedCard(state.players)
    const top3 = state.deck.slice(0, 3)
    const botMemory = { ...state.botMemory }
    if (actor.isBot) {
      botMemory[playerId] = { knownTop: top3.map(c => c.type) }
    }
    const msg = `👁️ ${actor.name} dùng Tiên Tri xem lén ${top3.length} lá trên cùng.`
    return {
      ...state,
      players,
      discard: [...state.discard, card],
      peekCards: actor.isBot ? state.peekCards : top3,
      botMemory,
      lastAction: { actor: playerId, type: 'see', text: msg },
      log: pushLog(state.log, msg),
      stepCount: state.stepCount + 1,
    }
  }

  if (card.type === 'shuffle') {
    const players = removePlayedCard(state.players)
    const deck = shuffleArray(state.deck, rng)
    const msg = `🔀 ${actor.name} xáo tung bộ bài rút!`
    return {
      ...state,
      players,
      deck,
      discard: [...state.discard, card],
      peekCards: null,
      botMemory: {},
      lastAction: { actor: playerId, type: 'shuffle', text: msg },
      log: pushLog(state.log, msg),
      stepCount: state.stepCount + 1,
    }
  }

  if (card.type === 'favor') {
    const validTargets = state.players.filter(p => p.alive && p.id !== playerId && p.hand.length > 0)
    if (validTargets.length === 0) return state
    const target = validTargets.find(p => p.id === targetId) || validTargets[0]
    const nopeIdx = shouldTargetNope(target, state.difficulty, rng)

    let players = removePlayedCard(state.players)
    const discard = [...state.discard, card]

    if (nopeIdx !== -1) {
      const nopeCard = target.hand[nopeIdx]
      players = players.map((p, idx) =>
        idx === target.id ? { ...p, hand: p.hand.filter((_, i) => i !== nopeIdx) } : p
      )
      discard.push(nopeCard)
      const msg = `🚫 ${target.name} dùng Chặn Đòn bảo vệ bài trước Cướp Bài của ${actor.name}!`
      return {
        ...state,
        players,
        discard,
        peekCards: null,
        lastAction: { actor: playerId, target: target.id, type: 'favor', blocked: true, text: msg },
        log: pushLog(state.log, msg),
        stepCount: state.stepCount + 1,
      }
    }

    const stealIdx = Math.floor(rng() * target.hand.length)
    const stolen = target.hand[stealIdx]
    players = players.map((p, idx) => {
      if (idx === target.id) return { ...p, hand: p.hand.filter((_, i) => i !== stealIdx) }
      if (idx === playerId) return { ...p, hand: [...p.hand, stolen] }
      return p
    })
    const stealDetail = playerId === 0 ? ` (${CARD_TYPES[stolen.type].icon} ${CARD_TYPES[stolen.type].name})` : ''
    const msg = `🎁 ${actor.name} cướp 1 lá bài từ ${target.name}${stealDetail}!`
    return {
      ...state,
      players,
      discard,
      peekCards: null,
      lastAction: { actor: playerId, target: target.id, type: 'favor', blocked: false, text: msg },
      log: pushLog(state.log, msg),
      stepCount: state.stepCount + 1,
    }
  }

  return state
}

export function playPair(state, playerId, catType, targetId = null, rng = Math.random) {
  if (state.phase !== 'play' || state.turn !== playerId) return state
  if (!CAT_TYPES.includes(catType)) return state
  const actor = state.players[playerId]
  if (!actor || !actor.alive) return state

  const matching = actor.hand.filter(c => c.type === catType)
  if (matching.length < 2) return state

  const validTargets = state.players.filter(p => p.alive && p.id !== playerId && p.hand.length > 0)
  if (validTargets.length === 0) return state
  const target = validTargets.find(p => p.id === targetId) || validTargets[0]

  const pairIds = new Set([matching[0].id, matching[1].id])
  let players = state.players.map((p, idx) =>
    idx === playerId ? { ...p, hand: p.hand.filter(c => !pairIds.has(c.id)) } : p
  )
  const discard = [...state.discard, matching[0], matching[1]]
  const meta = CARD_TYPES[catType]

  const nopeIdx = shouldTargetNope(target, state.difficulty, rng)
  if (nopeIdx !== -1) {
    const nopeCard = target.hand[nopeIdx]
    players = players.map((p, idx) =>
      idx === target.id ? { ...p, hand: p.hand.filter((_, i) => i !== nopeIdx) } : p
    )
    discard.push(nopeCard)
    const msg = `🚫 ${target.name} dùng Chặn Đòn chặn đôi ${meta.icon} ${meta.name} của ${actor.name}!`
    return {
      ...state,
      players,
      discard,
      peekCards: null,
      lastAction: { actor: playerId, target: target.id, type: 'pair', blocked: true, text: msg },
      log: pushLog(state.log, msg),
      stepCount: state.stepCount + 1,
    }
  }

  const stealIdx = Math.floor(rng() * target.hand.length)
  const stolen = target.hand[stealIdx]
  players = players.map((p, idx) => {
    if (idx === target.id) return { ...p, hand: p.hand.filter((_, i) => i !== stealIdx) }
    if (idx === playerId) return { ...p, hand: [...p.hand, stolen] }
    return p
  })
  const stealDetail = playerId === 0 ? ` (${CARD_TYPES[stolen.type].icon} ${CARD_TYPES[stolen.type].name})` : ''
  const msg = `${meta.icon} ${actor.name} đánh đôi ${meta.name}, cướp 1 lá từ ${target.name}${stealDetail}!`
  return {
    ...state,
    players,
    discard,
    peekCards: null,
    lastAction: { actor: playerId, target: target.id, type: 'pair', blocked: false, text: msg },
    log: pushLog(state.log, msg),
    stepCount: state.stepCount + 1,
  }
}

export function drawCard(state, playerId, rng = Math.random) {
  if (state.phase !== 'play' || state.turn !== playerId) return state
  const actor = state.players[playerId]
  if (!actor || !actor.alive) return state
  if (state.deck.length === 0) return state

  const [drawn, ...restDeck] = state.deck
  const botMemory = shiftBotMemory(state.botMemory)

  if (drawn.type === 'bomb') {
    const defuseIdx = actor.hand.findIndex(c => c.type === 'defuse')
    if (defuseIdx !== -1) {
      const defuseCard = actor.hand[defuseIdx]
      const players = state.players.map((p, idx) =>
        idx === playerId ? { ...p, hand: p.hand.filter((_, i) => i !== defuseIdx) } : p
      )
      const msg = `💣 ${actor.name} rút trúng Mèo Nổ nhưng kịp dùng 🛡️ Gỡ Bom!`
      return {
        ...state,
        players,
        deck: restDeck,
        discard: [...state.discard, defuseCard],
        phase: 'defuse_place',
        pendingBomb: drawn,
        peekCards: null,
        botMemory,
        lastAction: { actor: playerId, type: 'defuse', text: msg },
        log: pushLog(state.log, msg),
        stepCount: state.stepCount + 1,
      }
    }

    // No defuse -> eliminated!
    const players = state.players.map((p, idx) =>
      idx === playerId ? { ...p, alive: false } : p
    )
    const msg = `💥 BÙM! ${actor.name} rút trúng Mèo Nổ và không có Gỡ Bom — bị loại!`
    const alive = players.filter(p => p.alive)
    if (alive.length <= 1) {
      const winner = alive[0]?.id ?? null
      const winMsg = winner !== null ? `🏆 ${players[winner].name} là người sống sót cuối cùng!` : 'Ván kết thúc!'
      return {
        ...state,
        players,
        deck: restDeck,
        discard: [...state.discard, drawn],
        phase: 'over',
        winner,
        peekCards: null,
        botMemory,
        lastAction: { actor: playerId, type: 'explode', text: msg },
        log: pushLog(pushLog(state.log, msg), winMsg),
        stepCount: state.stepCount + 1,
      }
    }

    const nextTurn = nextAlivePlayer({ ...state, players }, playerId)
    return {
      ...state,
      players,
      deck: restDeck,
      discard: [...state.discard, drawn],
      turn: nextTurn,
      turnsLeft: 1,
      peekCards: null,
      botMemory,
      lastAction: { actor: playerId, type: 'explode', text: msg },
      log: pushLog(state.log, msg),
      stepCount: state.stepCount + 1,
    }
  }

  // Safe card drawn
  const players = state.players.map((p, idx) =>
    idx === playerId ? { ...p, hand: [...p.hand, drawn] } : p
  )
  const detail = playerId === 0 ? ` (${CARD_TYPES[drawn.type].icon} ${CARD_TYPES[drawn.type].name})` : ''
  const msg = `🃏 ${actor.name} rút 1 lá an toàn${detail}.`
  const nextState = { ...state, players, deck: restDeck, botMemory }
  return advanceTurn(nextState, msg, { actor: playerId, type: 'draw', text: msg })
}

export function reinsertBomb(state, playerId, position = 'random', rng = Math.random) {
  if (state.phase !== 'defuse_place' || state.turn !== playerId || !state.pendingBomb) return state
  const actor = state.players[playerId]
  const len = state.deck.length

  let idx
  if (typeof position === 'number' && Number.isFinite(position)) {
    idx = Math.max(0, Math.min(len, Math.floor(position)))
  } else if (position === 'top') {
    idx = 0
  } else if (position === 'second') {
    idx = Math.min(1, len)
  } else if (position === 'third') {
    idx = Math.min(2, len)
  } else if (position === 'bottom') {
    idx = len
  } else {
    idx = Math.floor(rng() * (len + 1))
  }

  const deck = state.deck.slice()
  deck.splice(idx, 0, state.pendingBomb)

  // Clear other bots' memory since deck shifted; if bot placed at top/second, remember it!
  const botMemory = {}
  if (actor.isBot && idx <= 2) {
    const knownTop = []
    for (let i = 0; i <= idx; i++) {
      knownTop.push(i === idx ? 'bomb' : 'unknown')
    }
    botMemory[playerId] = { knownTop }
  }

  const posLabel =
    playerId === 0
      ? idx === 0
        ? 'ngay trên cùng'
        : idx === len
          ? 'dưới đáy bộ bài'
          : `vị trí thứ ${idx + 1}`
      : 'vào một vị trí bí mật trong bộ bài'
  const msg = `😈 ${actor.name} đã nhét lại 💣 Mèo Nổ ${posLabel}!`

  const nextState = {
    ...state,
    deck,
    phase: 'play',
    pendingBomb: null,
    botMemory,
  }
  return advanceTurn(nextState, msg, { actor: playerId, type: 'reinsert', text: msg })
}

function pickBotTarget(state, botId, rng) {
  const candidates = state.players.filter(p => p.alive && p.id !== botId && p.hand.length > 0)
  if (candidates.length === 0) return null
  if (state.difficulty === 'kho') {
    // Prefer human or player with most cards (likely holding defuse/actions)
    const sorted = candidates.slice().sort((a, b) => b.hand.length - a.hand.length)
    return sorted[0].id
  }
  return candidates[Math.floor(rng() * candidates.length)].id
}

export function botStep(state, rng = Math.random) {
  if (state.phase === 'over') return state
  const bot = state.players[state.turn]
  if (!bot || !bot.isBot || !bot.alive) return state

  if (state.phase === 'defuse_place') {
    if (state.difficulty === 'kho') {
      // If bot still has another turn after this, don't put bomb on top!
      if (state.turnsLeft > 1) return reinsertBomb(state, bot.id, 'bottom', rng)
      const pos = rng() < 0.7 ? 'top' : 'second'
      return reinsertBomb(state, bot.id, pos, rng)
    }
    return reinsertBomb(state, bot.id, 'random', rng)
  }

  const hand = bot.hand
  const findCard = type => hand.find(c => c.type === type)
  const pairs = findPairs(hand)
  const targetId = pickBotTarget(state, bot.id, rng)

  if (state.difficulty === 'kho') {
    const knownTop = state.botMemory[bot.id]?.knownTop || []
    const topCard = knownTop[0]

    // Cancel stacked Attack with Nope first
    if (state.turnsLeft > 1) {
      const nope = findCard('nope')
      if (nope) return playCard(state, bot.id, nope.id, null, rng)
    }

    // If bot KNOWS the top card is a bomb -> escape!
    if (topCard === 'bomb') {
      const attack = findCard('attack')
      if (attack) return playCard(state, bot.id, attack.id, null, rng)
      const skip = findCard('skip')
      if (skip) return playCard(state, bot.id, skip.id, null, rng)
      const shuf = findCard('shuffle')
      if (shuf) return playCard(state, bot.id, shuf.id, null, rng)
      // Last resort: try stealing a defuse if we don't have one
      if (!findCard('defuse') && targetId !== null) {
        const favor = findCard('favor')
        if (favor) return playCard(state, bot.id, favor.id, targetId, rng)
        if (pairs.length > 0) return playPair(state, bot.id, pairs[0], targetId, rng)
      }
      return drawCard(state, bot.id, rng)
    }

    // If top card is NOT known, peek first if possible
    if (!topCard || topCard === 'unknown') {
      const see = findCard('see')
      if (see) return playCard(state, bot.id, see.id, null, rng)
    }

    // Use pair or favor opportunistically
    if (targetId !== null && pairs.length > 0 && rng() < 0.7) {
      return playPair(state, bot.id, pairs[0], targetId, rng)
    }
    if (targetId !== null && findCard('favor') && (!findCard('defuse') || rng() < 0.45)) {
      return playCard(state, bot.id, findCard('favor').id, targetId, rng)
    }

    // If top card is known safe, draw without wasting Skip/Attack/Shuffle!
    if (topCard && topCard !== 'unknown' && topCard !== 'bomb') {
      return drawCard(state, bot.id, rng)
    }

    // Otherwise check bomb risk
    const { bombs, total } = bombChance(state)
    const risk = total > 0 ? bombs / total : 0
    if (risk >= 0.3 || (state.turnsLeft > 1 && risk >= 0.18)) {
      const attack = findCard('attack')
      if (attack) return playCard(state, bot.id, attack.id, null, rng)
      const skip = findCard('skip')
      if (skip) return playCard(state, bot.id, skip.id, null, rng)
    }

    return drawCard(state, bot.id, rng)
  }

  // Easy bot ('de'): casual play
  if (state.turnsLeft > 1 && findCard('nope') && rng() < 0.5) {
    return playCard(state, bot.id, findCard('nope').id, null, rng)
  }
  if (rng() < 0.35) {
    if (pairs.length > 0 && targetId !== null && rng() < 0.5) {
      return playPair(state, bot.id, pairs[0], targetId, rng)
    }
    const playable = hand.filter(c => ['skip', 'attack', 'see', 'shuffle', 'favor'].includes(c.type))
    if (playable.length > 0) {
      const chosen = playable[Math.floor(rng() * playable.length)]
      if (chosen.type === 'favor' && targetId === null) {
        return drawCard(state, bot.id, rng)
      }
      return playCard(state, bot.id, chosen.id, targetId, rng)
    }
  }
  return drawCard(state, bot.id, rng)
}
