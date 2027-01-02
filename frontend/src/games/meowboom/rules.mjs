// Mèo Nổ — Pure game logic (no React/DOM dependencies)

export const CARD_TYPES = {
  bomb: { type: 'bomb', icon: '💣', name: 'Mèo Nổ', short: 'Mèo Nổ', desc: 'Rút phải sẽ nổ ngay nếu không có Gỡ Bom!', tone: 'bomb' },
  defuse: { type: 'defuse', icon: '🛡️', name: 'Gỡ Bom', short: 'Gỡ Bom', desc: 'Vô hiệu hóa Mèo Nổ và nhét lại vào bộ bài.', tone: 'defuse' },
  skip: { type: 'skip', icon: '⏭️', name: 'Bỏ Lượt', short: 'Bỏ Lượt', desc: 'Kết thúc lượt ngay mà không cần rút bài.', tone: 'skip' },
  attack: { type: 'attack', icon: '⚡', name: 'Tấn Công', short: 'Tấn Công', desc: 'Không cần rút bài, ép người kế tiếp đi +2 lượt (cộng dồn!).', tone: 'attack' },
  see: { type: 'see', icon: '👁️', name: 'Tiên Tri', short: 'Tiên Tri', desc: 'Xem lén 3 lá trên cùng của bộ bài rút.', tone: 'see' },
  shuffle: { type: 'shuffle', icon: '🔀', name: 'Xáo Bài', short: 'Xáo Bài', desc: 'Trộn ngẫu nhiên lại bộ bài rút.', tone: 'shuffle' },
  favor: { type: 'favor', icon: '🎁', name: 'Xin Bài', short: 'Xin Bài', desc: 'Chọn một đối thủ, người đó tự chọn 1 lá đưa cho bạn.', tone: 'favor' },
  nope: { type: 'nope', icon: '🚫', name: 'Chặn Đòn', short: 'Chặn Đòn', desc: 'Chặn lá của bất kỳ ai, kể cả một lá Chặn Đòn khác. Không chặn được Mèo Nổ và Gỡ Bom. Có người đánh bài là bạn được hỏi.', tone: 'nope' },
  cat1: { type: 'cat1', icon: '🐱', name: 'Mèo Mướp', short: 'Mèo Mướp', desc: 'Đánh 1 đôi cùng loại để cướp ngẫu nhiên 1 lá từ đối thủ.', tone: 'cat1' },
  cat2: { type: 'cat2', icon: '🦁', name: 'Mèo Cam', short: 'Mèo Cam', desc: 'Đánh 1 đôi cùng loại để cướp ngẫu nhiên 1 lá từ đối thủ.', tone: 'cat2' },
  cat3: { type: 'cat3', icon: '🐼', name: 'Mèo Mực', short: 'Mèo Mực', desc: 'Đánh 1 đôi cùng loại để cướp ngẫu nhiên 1 lá từ đối thủ.', tone: 'cat3' },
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
    quiet: false,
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

// Máy cân nhắc có dùng Chặn Đòn không. Lá đang có hiệu lực thì người bị nhắm muốn chặn,
// lá đang bị chặn thì người đánh ra nó muốn chặn lại.
function botWantsNope(state, bot, pending, rng) {
  const hard = state.difficulty === 'kho'
  if (pending.noped) return bot.id === pending.actor && rng() < (hard ? 0.75 : 0.4)
  if (pending.target === bot.id) return rng() < (pending.kind === 'favor' ? 0.5 : hard ? 0.95 : 0.65)
  if (bot.id === pending.actor) return false
  // Biết lá trên cùng là bom thì không cho người khác thoát.
  const sawBomb = state.botMemory[bot.id]?.knownTop?.[0] === 'bomb'
  if (hard && sawBomb && ['skip', 'attack', 'shuffle'].includes(pending.kind)) return rng() < 0.9
  return rng() < 0.05
}

// Lá ít quý nhất đứng trước: máy bị xin bài sẽ đưa lá này.
const GIVE_ORDER = ['cat1', 'cat2', 'cat3', 'shuffle', 'see', 'favor', 'skip', 'attack', 'nope', 'defuse']

export function leastValuable(hand) {
  const pairs = findPairs(hand)
  const rank = card => GIVE_ORDER.indexOf(card.type) + (pairs.includes(card.type) ? 3.5 : 0)
  return hand.reduce((low, card) => (low && rank(low) <= rank(card) ? low : card), null)
}

function moveCard(players, cardId, from, to) {
  const card = players[from].hand.find(c => c.id === cardId)
  return players.map((p, idx) => {
    if (idx === from) return { ...p, hand: p.hand.filter(c => c.id !== cardId) }
    if (idx === to) return { ...p, hand: [...p.hand, card] }
    return p
  })
}

// Chỉ hiện tên lá bài khi người chơi là một trong hai bên.
function cardDetail(card, ...people) {
  return people.includes(0) ? ` (${CARD_TYPES[card.type].icon} ${CARD_TYPES[card.type].name})` : ''
}

function settle(state, pending, blocked, msg, extra = {}) {
  return {
    ...state,
    phase: 'play',
    pending: null,
    peekCards: null,
    lastAction: { actor: pending.actor, target: pending.target, type: pending.kind, blocked, text: msg },
    log: pushLog(state.log, msg),
    stepCount: state.stepCount + 1,
    ...extra,
  }
}

const pendingLabel = pending =>
  pending.kind === 'pair'
    ? `đôi ${CARD_TYPES[pending.catType].icon} ${CARD_TYPES[pending.catType].name}`
    : CARD_TYPES[pending.kind].name

// Đánh một lá (hoặc một đôi): mọi người còn sống đều được Chặn trước khi lá có tác dụng.
function declare(state, pending, rng) {
  return askAround(state, { ...pending, noped: false, lastBy: pending.actor, passed: [] }, rng)
}

// Hỏi lần lượt từng người còn lá Chặn Đòn, trừ người vừa đánh.
// Ai đó chặn thì hỏi lại từ đầu, vì lá Chặn cũng chặn được.
function askAround(state, pending, rng) {
  const n = state.players.length
  const passed = [...pending.passed]
  for (let step = 1; step < n; step++) {
    const p = state.players[(pending.lastBy + step) % n]
    if (!p.alive || passed.includes(p.id) || !p.hand.some(c => c.type === 'nope')) continue
    if (p.isBot) {
      if (botWantsNope(state, p, pending, rng)) return playNope(state, pending, p.id, rng)
      passed.push(p.id)
      continue
    }
    const mine = pending.actor === p.id || pending.target === p.id
    if (state.quiet && !mine) continue
    const msg = pending.noped
      ? `❓ ${pendingLabel(pending)} của ${state.players[pending.actor].name} vừa bị ${state.players[pending.lastBy].name} chặn. Chặn lại không?`
      : `❓ ${state.players[pending.actor].name} đánh ${pendingLabel(pending)}${pending.target != null ? ` vào ${state.players[pending.target].name}` : ''}. Chặn không?`
    return settle(state, pending, false, msg, { phase: 'nope', pending: { ...pending, passed, responder: p.id } })
  }
  if (!pending.noped) return resolve(state, pending, rng)
  const msg = `🚫 ${pendingLabel(pending)} của ${state.players[pending.actor].name} bị chặn, không có tác dụng.`
  return settle(state, pending, true, msg)
}

function playNope(state, pending, by, rng) {
  const nope = state.players[by].hand.find(c => c.type === 'nope')
  const players = state.players.map(p => (p.id === by ? { ...p, hand: p.hand.filter(c => c !== nope) } : p))
  const noped = !pending.noped
  const msg = noped
    ? `🚫 ${players[by].name} dùng Chặn Đòn lên ${pendingLabel(pending)} của ${players[pending.actor].name}!`
    : `↩️ ${players[by].name} chặn lại lá Chặn Đòn, ${pendingLabel(pending)} có hiệu lực trở lại!`
  const next = { ...state, players, discard: [...state.discard, nope], log: pushLog(state.log, msg) }
  return askAround(next, { ...pending, noped, lastBy: by, passed: [] }, rng)
}

function resolve(state, pending, rng) {
  const actor = state.players[pending.actor]

  if (pending.kind === 'skip') {
    const msg = `⏭️ ${actor.name} đánh Bỏ Lượt — thoát rút bài!`
    return advanceTurn({ ...state, phase: 'play', pending: null }, msg, { actor: actor.id, type: 'skip', text: msg })
  }

  if (pending.kind === 'see') {
    const top3 = state.deck.slice(0, 3)
    const msg = `👁️ ${actor.name} dùng Tiên Tri xem lén ${top3.length} lá trên cùng.`
    return settle(
      state,
      pending,
      false,
      msg,
      actor.isBot
        ? { botMemory: { ...state.botMemory, [actor.id]: { knownTop: top3.map(c => c.type) } } }
        : { peekCards: top3 }
    )
  }

  if (pending.kind === 'shuffle') {
    return settle(state, pending, false, `🔀 ${actor.name} xáo tung bộ bài rút!`, {
      deck: shuffleArray(state.deck, rng),
      botMemory: {},
    })
  }

  const target = state.players[pending.target]

  if (pending.kind === 'attack') {
    const stackedTurns = (state.turnsLeft > 1 ? state.turnsLeft : 0) + 2
    const msg = `⚡ ${actor.name} Tấn Công ${target.name}! ${target.name} phải đi ${stackedTurns} lượt liên tiếp!`
    return settle(state, pending, false, msg, { turn: target.id, turnsLeft: stackedTurns, quiet: false })
  }

  // Người bị nhắm có thể vừa dùng lá cuối cùng để chặn.
  if (!target.hand.length) return settle(state, pending, false, `🐾 ${target.name} hết bài, không lấy được lá nào.`)

  if (pending.kind === 'favor') {
    if (!target.isBot && target.hand.length > 1) {
      const msg = `🎁 ${actor.name} xin ${target.name} 1 lá. ${target.name} chọn lá để đưa.`
      return settle(state, pending, false, msg, { phase: 'give', pending })
    }
    return give(state, pending, leastValuable(target.hand))
  }

  const stolen = target.hand[Math.floor(rng() * target.hand.length)]
  const meta = CARD_TYPES[pending.catType]
  const msg = `${meta.icon} ${actor.name} đánh đôi ${meta.name}, cướp 1 lá từ ${target.name}${cardDetail(stolen, actor.id, target.id)}!`
  return settle(state, pending, false, msg, { players: moveCard(state.players, stolen.id, target.id, actor.id) })
}

function give(state, pending, card) {
  const actor = state.players[pending.actor]
  const target = state.players[pending.target]
  const msg = `🎁 ${target.name} đưa ${actor.name} 1 lá${cardDetail(card, actor.id, target.id)}.`
  return settle(state, pending, false, msg, { players: moveCard(state.players, card.id, target.id, actor.id) })
}

// Người chơi trả lời câu hỏi có dùng Chặn Đòn không.
// quiet: hết lượt này chỉ hỏi lại khi lá nhắm vào người chơi hoặc do người chơi đánh ra.
export function answerNope(state, use, rng = Math.random, quiet = false) {
  if (state.phase !== 'nope') return state
  const { pending } = state
  const me = pending.responder ?? state.players.find(p => !p.isBot).id
  if (use) return playNope({ ...state, phase: 'play', pending: null }, pending, me, rng)
  return askAround({ ...state, quiet: state.quiet || quiet }, { ...pending, passed: [...pending.passed, me] }, rng)
}

// Người chơi bị xin bài chọn lá để đưa.
export function giveCard(state, cardId) {
  if (state.phase !== 'give') return state
  const card = state.players[state.pending.target].hand.find(c => c.id === cardId)
  return card ? give(state, state.pending, card) : state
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
    pending: null,
    quiet: false,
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

  if (['bomb', 'defuse', 'nope'].includes(card.type) || CAT_TYPES.includes(card.type)) return state

  const played = {
    ...state,
    players: state.players.map(p => (p.id === playerId ? { ...p, hand: p.hand.filter(c => c.id !== cardId) } : p)),
    discard: [...state.discard, card],
  }

  if (card.type === 'attack') {
    return declare(played, { kind: 'attack', actor: playerId, target: nextAlivePlayer(state, playerId) }, rng)
  }

  if (card.type === 'favor') {
    const validTargets = state.players.filter(p => p.alive && p.id !== playerId && p.hand.length > 0)
    if (validTargets.length === 0) return state
    const target = validTargets.find(p => p.id === targetId) || validTargets[0]
    return declare(played, { kind: 'favor', actor: playerId, target: target.id }, rng)
  }

  return declare(played, { kind: card.type, actor: playerId }, rng)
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
  const players = state.players.map((p, idx) =>
    idx === playerId ? { ...p, hand: p.hand.filter(c => !pairIds.has(c.id)) } : p
  )
  const discard = [...state.discard, matching[0], matching[1]]
  return declare({ ...state, players, discard }, { kind: 'pair', actor: playerId, target: target.id, catType }, rng)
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
      quiet: false,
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
  // Đang chờ người chơi trả lời thì máy đứng yên.
  if (['over', 'nope', 'give'].includes(state.phase)) return state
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
