// Luật Tiến lên miền Nam. Hàm thuần: nhận ván cũ, trả ván mới.
// Lá bài là số 0–51: hạng = lá >> 2 (0 là 3, 11 là A, 12 là heo), chất = lá & 3 (bích, chuồn, rô, cơ).
export const RANKS = ['3','4','5','6','7','8','9','10','J','Q','K','A','2']
export const SUITS = ['♠','♣','♦','♥']
const suitNames = ['bích','chuồn','rô','cơ']
export const PIG = 12
export const rankOf = card => card >> 2
export const suitOf = card => card & 3
export const isRed = card => suitOf(card) > 1
export const nameOf = card => (rankOf(card) === PIG ? 'Heo' : RANKS[rankOf(card)]) + ' ' + suitNames[suitOf(card)]
export const sortCards = cards => [...cards].sort((a, b) => a - b)

const kinds = { single: 'Lá lẻ', pair: 'Đôi', triple: 'Ba lá', quad: 'Tứ quý', run: 'Sảnh', pairs: 'Đôi thông' }
export const INSTANT = { dragon: 'Sảnh rồng', pigs: 'Tứ quý heo', pairs5: 'Năm đôi thông', pairs6: 'Sáu đôi' }

// Nhận dạng một nhóm lá. Không hợp lệ thì trả null. `size` là số lá, hoặc số đôi của đôi thông.
export function comboOf(list) {
  const cards = sortCards(list), n = cards.length
  if (!n || new Set(cards).size !== n) return null
  const ranks = cards.map(rankOf), top = cards[n - 1]
  if (ranks.every(r => r === ranks[0])) return n > 4 ? null : { kind: ['single','pair','triple','quad'][n - 1], size: n, top, cards }
  if (ranks[n - 1] === PIG) return null
  if (n >= 3 && ranks.every((r, i) => r === ranks[0] + i)) return { kind: 'run', size: n, top, cards }
  if (n >= 6 && n % 2 === 0 && ranks.every((r, i) => r === ranks[0] + (i >> 1))) return { kind: 'pairs', size: n / 2, top, cards }
  return null
}
export function comboName(combo) {
  const { kind, size, top } = combo, high = rankOf(top) === PIG ? 'heo' : RANKS[rankOf(top)]
  if (kind === 'single') return nameOf(top)
  if (kind === 'run') return 'Sảnh ' + size + ' lá'
  if (kind === 'pairs') return size + ' đôi thông'
  return kinds[kind] + ' ' + high
}

const isPigs = c => rankOf(c.top) === PIG && c.kind !== 'quad'
// Sức của hàng: 3 đôi thông < tứ quý < 4 đôi thông < 5 đôi thông.
const power = c => c.kind === 'quad' ? 2 : c.kind === 'pairs' ? (c.size === 3 ? 1 : c.size - 1) : 0
export const isBomb = c => power(c) > 0

// Hàng `a` có chặt được `b` không (chặt heo hoặc chặt hàng).
export function chops(a, b) {
  const strong = power(a)
  if (!strong) return false
  if (power(b)) return strong > power(b) || (strong === power(b) && a.top > b.top)
  if (!isPigs(b)) return false
  return b.kind === 'single' || (b.kind === 'pair' && strong >= 2)
}
export function beats(a, b) {
  if (!b) return true
  return (a.kind === b.kind && a.size === b.size && a.top > b.top) || chops(a, b)
}

const groupsOf = hand => {
  const groups = Array.from({ length: 13 }, () => [])
  for (const card of sortCards(hand)) groups[rankOf(card)].push(card)
  return groups
}
// Mọi cách đánh đáng kể từ tay bài. Các lá không quyết định lớn nhỏ thì lấy chất nhỏ nhất.
export function combosOf(hand) {
  const g = groupsOf(hand), out = []
  for (let r = 0; r < 13; r++) {
    const cards = g[r]
    for (const card of cards) out.push([card])
    for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) out.push([cards[i], cards[j]])
    if (cards.length === 3) out.push([...cards])
    if (cards.length === 4) out.push(...cards.map(skip => cards.filter(c => c !== skip)), [...cards])
    if (r === PIG) continue
    for (let end = r; end < PIG && g[end].length; end++) {
      if (end - r < 2) continue
      const low = g.slice(r, end).map(list => list[0])
      for (const top of g[end]) out.push([...low, top])
    }
    for (let end = r; end < PIG && g[end].length > 1; end++) {
      if (end - r < 2) continue
      const low = g.slice(r, end).flatMap(list => list.slice(0, 2))
      for (const top of g[end].slice(1)) out.push([...low, g[end][0], top])
    }
  }
  return out.map(comboOf)
}

export function instantOf(hand) {
  if (hand.length !== 13) return null
  const g = groupsOf(hand)
  if (g.slice(0, PIG).every(list => list.length)) return 'dragon'
  if (g[PIG].length === 4) return 'pigs'
  for (let r = 0, row = 0; r < PIG; r++) {
    row = g[r].length > 1 ? row + 1 : 0
    if (row === 5) return 'pairs5'
  }
  return g.reduce((sum, list) => sum + (list.length >> 1), 0) >= 6 ? 'pairs6' : null
}

// Giá của lá bị chặt hoặc bị thối: heo đen 1, heo đỏ 2, ba đôi thông 3, tứ quý 4, bốn đôi thông trở lên 5.
export function priceOf(combo) {
  if (combo.cards.every(card => rankOf(card) === PIG)) return combo.cards.reduce((sum, card) => sum + (isRed(card) ? 2 : 1), 0)
  return [0, 3, 4, 5][Math.min(3, power(combo))]
}
// Heo và hàng còn trên tay khi hết ván. Mỗi lá chỉ tính một lần.
export function rotten(hand) {
  const items = [], pigs = hand.filter(card => rankOf(card) === PIG)
  let rest = hand.filter(card => rankOf(card) !== PIG)
  if (pigs.length) items.push(comboOf(pigs))
  for (;;) {
    const bomb = combosOf(rest).filter(isBomb).sort((a, b) => priceOf(b) - priceOf(a) || b.size - a.size)[0]
    if (!bomb) return items
    items.push(bomb)
    rest = rest.filter(card => !bomb.cards.includes(card))
  }
}

export const MODES = { rank: 'Nhất nhì ba bét', count: 'Đếm lá' }
export const PLACES = { 2: [2, -2], 3: [2, 0, -2], 4: [2, 1, -1, -2] }
export const RULES = { mode: 'rank', stack: true, instant: true }
// Đếm lá dùng đơn vị là lá, nên heo và hàng nhân ba.
const unit = game => game.rules.mode === 'count' ? 3 : 1

export function shuffled(random = Math.random) {
  const deck = Array.from({ length: 52 }, (_, i) => i)
  for (let i = 51; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}
export function deal(count, rules = RULES, { random, deck = shuffled(random), scores = Array(count).fill(0), leader = null, round = 1 } = {}) {
  const hands = Array.from({ length: count }, (_, i) => sortCards(deck.slice(i * 13, i * 13 + 13)))
  // Ván đầu: ai giữ lá nhỏ nhất thì đánh trước và phải đánh lá đó.
  const lowest = Math.min(...hands.flat())
  const first = leader ?? hands.findIndex(hand => hand.includes(lowest))
  const game = {
    v: 1, count, rules: { ...RULES, ...rules }, round, hands, turn: first, need: leader === null ? lowest : null,
    top: null, pile: [], passed: Array(count).fill(false), played: Array(count).fill(false), out: [],
    pot: null, gain: Array(count).fill(0), notes: [], scores: [...scores], phase: 'play', move: 0, last: null, result: null
  }
  if (!game.rules.instant) return game
  const order = Object.keys(INSTANT)
  const wins = hands.map((hand, seat) => ({ seat, kind: instantOf(hand) })).filter(w => w.kind)
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || (a.seat - first + count) % count - (b.seat - first + count) % count)
  if (!wins.length) return game
  const { seat, kind } = wins[0], price = game.rules.mode === 'count' ? 26 : 4
  hands.forEach((_, i) => { if (i !== seat) pay(game, i, seat, price) })
  return finish(game, [seat], { instant: kind })
}

function pay(game, from, to, amount, why) {
  game.gain[from] -= amount
  game.gain[to] += amount
  if (why) game.notes.push({ from, to, amount, why })
}
function settle(game) {
  if (game.pot) pay(game, game.pot.from, game.pot.to, game.pot.amount, 'chop')
  game.pot = null
}
function finish(game, order, extra = {}) {
  game.phase = 'over'
  game.scores = game.scores.map((n, i) => n + game.gain[i])
  game.result = { winner: order[0], order, gain: [...game.gain], notes: game.notes, ...extra }
  return game
}

// Đã bỏ lượt vẫn được chặt nếu có bốn đôi thông trở lên.
const freeCut = (hand, top) => combosOf(hand).some(c => c.kind === 'pairs' && c.size > 3 && chops(c, top))

// Trả về câu báo lỗi, hoặc '' khi đánh được.
export function whyNot(game, cards, seat = game.turn) {
  if (game.phase !== 'play' || seat !== game.turn) return 'Chưa tới lượt bạn.'
  if (!cards.length) return 'Chọn lá muốn đánh.'
  if (cards.some(card => !game.hands[seat].includes(card))) return 'Lá này không có trên tay.'
  const combo = comboOf(cards)
  if (!combo) return cards.length > 2 && cards.some(card => rankOf(card) === PIG) ? 'Heo không nằm trong sảnh hay đôi thông.' : 'Các lá này không thành bộ.'
  if (game.need !== null && !cards.includes(game.need)) return 'Lượt đầu phải có ' + nameOf(game.need) + '.'
  if (game.top && !beats(combo, game.top.combo)) return combo.kind === game.top.combo.kind && combo.size === game.top.combo.size ? 'Bộ này nhỏ hơn bài trên bàn.' : 'Phải đánh cùng loại với ' + comboName(game.top.combo).replace(/^[^\s](?!\s)/, c => c.toLowerCase()) + '.'
  if (game.passed[seat] && !(combo.kind === 'pairs' && combo.size > 3)) return 'Đã bỏ lượt thì chỉ được chặt bằng bốn đôi thông.'
  return ''
}
export const legalMoves = (game, seat = game.turn) =>
  combosOf(game.hands[seat]).filter(combo => !whyNot(game, combo.cards, seat))

function advance(game) {
  for (let i = 1; i <= game.count; i++) {
    const seat = (game.turn + i) % game.count
    if (seat === game.top.seat) {
      // Không ai chặn được: hết vòng. Chủ bài đã hết lá thì người ngồi kế đánh tiếp.
      settle(game)
      game.top = null
      game.pile = []
      game.passed.fill(false)
      let next = seat
      while (game.out.includes(next)) next = (next + 1) % game.count
      game.turn = next
      return
    }
    if (game.out.includes(seat)) continue
    if (!game.passed[seat] || freeCut(game.hands[seat], game.top.combo)) { game.turn = seat; return }
  }
}

export function play(old, cards) {
  if (whyNot(old, cards)) return old
  const game = structuredClone(old), seat = game.turn, combo = comboOf(cards), before = game.top
  const chopped = Boolean(before && chops(combo, before.combo))
  if (chopped) {
    const amount = priceOf(before.combo) * unit(game)
    // Chặt chồng: người bị chặt sau cùng trả cho cả chuỗi.
    if (game.rules.stack) game.pot = { from: before.seat, to: seat, amount: amount + (game.pot?.amount || 0) }
    else pay(game, before.seat, seat, amount, 'chop')
  }
  game.hands[seat] = game.hands[seat].filter(card => !cards.includes(card))
  game.played[seat] = true
  game.need = null
  game.top = { seat, combo }
  game.pile = [...game.pile, { seat, cards: combo.cards }].slice(-3)
  game.move++
  game.last = { seat, type: chopped ? 'chop' : 'play', combo, victim: chopped ? before.seat : null }
  if (!game.hands[seat].length) {
    game.out.push(seat)
    if (game.rules.mode === 'count' || game.out.length === game.count - 1) return close(game)
  }
  advance(game)
  return game
}
export function pass(old) {
  if (old.phase !== 'play' || !old.top) return old
  const game = structuredClone(old)
  game.passed[game.turn] = true
  game.move++
  game.last = { seat: game.turn, type: 'pass' }
  advance(game)
  return game
}

function close(game) {
  settle(game)
  const winner = game.out[0]
  if (game.rules.mode === 'count') {
    const rest = game.hands.map((hand, seat) => ({ seat, left: hand.length })).filter(p => p.seat !== winner).sort((a, b) => a.left - b.left)
    const frozen = rest.filter(p => !game.played[p.seat]).map(p => p.seat)
    for (const { seat, left } of rest) {
      pay(game, seat, winner, frozen.includes(seat) ? 26 : left)
      rot(game, seat, winner)
    }
    return finish(game, [winner, ...rest.map(p => p.seat)], { frozen })
  }
  const last = game.hands.findIndex((_, seat) => !game.out.includes(seat)), order = [...game.out, last]
  order.forEach((seat, i) => { game.gain[seat] += PLACES[game.count][i] })
  rot(game, last, order.at(-2))
  return finish(game, order)
}
function rot(game, from, to) {
  for (const combo of rotten(game.hands[from])) pay(game, from, to, priceOf(combo) * unit(game), 'rot')
}

export const nextRound = (game, options) => deal(game.count, game.rules, { ...options, scores: game.scores, leader: game.result.winner, round: game.round + 1 })

// Số giây mỗi lượt ở phòng online.
export const TIMES = [15, 30, 60]
// Ván nhìn từ một ghế, dùng để gửi cho người chơi ở phòng: xoay bàn cho người đó thành ghế 0,
// bài người khác chỉ còn số lá cho tới khi hết ván.
export function seatView(game, seat) {
  const { count } = game, at = i => i === null || i === undefined ? i : (i - seat + count) % count
  const turned = list => list.map((_, i) => list[(i + seat) % count])
  const { hands, turn, need, top, pile, passed, played, out, scores, last, result, rules, round, phase, move } = game
  return {
    count, rules, round, phase, move, turn: at(turn), need: turn === seat ? need : null,
    hands: turned(hands).map((hand, i) => i && phase === 'play' ? hand.map(() => null) : hand),
    top: top && { ...top, seat: at(top.seat) }, pile: pile.map(item => ({ ...item, seat: at(item.seat) })),
    passed: turned(passed), played: turned(played), out: out.map(at), scores: turned(scores),
    last: last && { ...last, seat: at(last.seat), ...(last.victim !== undefined && { victim: at(last.victim) }) },
    result: result && {
      ...result, winner: at(result.winner), order: result.order.map(at), gain: turned(result.gain),
      notes: result.notes.map(n => ({ ...n, from: at(n.from), to: at(n.to) })), ...(result.frozen && { frozen: result.frozen.map(at) })
    }
  }
}

// Phần một người được biết: tay mình, số lá của người khác, các lá đã đánh.
export function viewOf(game, seat, seen = []) {
  return {
    seat, count: game.count, mode: game.rules.mode, hand: game.hands[seat], left: game.hands.map(hand => hand.length),
    top: game.top, seen, moves: legalMoves(game, seat)
  }
}
