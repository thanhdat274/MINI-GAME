// Luật Tiến lên miền Nam, Tiến lên miền Bắc và Sâm lốc. Hàm thuần: nhận ván cũ, trả ván mới.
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
const SAM_INSTANT = { dragon: 'Sảnh rồng', pigs: 'Tứ quý heo', color: 'Đồng màu', triples: 'Ba bộ ba lá', fives: 'Năm đôi' }
export const instantName = kind => INSTANT[kind] || SAM_INSTANT[kind]

// Ba kiểu bài. Bộ bài của miền Bắc và Sâm mang theo `law` để so lớn nhỏ đúng luật.
export const LAWS = { nam: 'Miền Nam', bac: 'Miền Bắc', sam: 'Sâm lốc' }
export const lawOf = game => game.rules.law || 'nam'
// Điểm của Sâm: báo sâm hoặc ăn trắng 20, cóng 15, về bằng heo 10.
export const SAM = { call: 20, frozen: 15, foul: 10 }
const colorOf = card => card & 2
// Chỗ của lá trong sảnh Sâm: có heo thì A, 2 đứng trước 3 (A-2-3 là sảnh nhỏ nhất).
const placeOf = (card, low) => low && rankOf(card) > 10 ? rankOf(card) - 13 : rankOf(card)

// Nhận dạng một nhóm lá. Không hợp lệ thì trả null. `size` là số lá, hoặc số đôi của đôi thông.
export function comboOf(list, law = 'nam') {
  if (law !== 'nam') return otherCombo(list, law)
  const cards = sortCards(list), n = cards.length
  if (!n || new Set(cards).size !== n) return null
  const ranks = cards.map(rankOf), top = cards[n - 1]
  if (ranks.every(r => r === ranks[0])) return n > 4 ? null : { kind: ['single','pair','triple','quad'][n - 1], size: n, top, cards }
  if (ranks[n - 1] === PIG) return null
  if (n >= 3 && ranks.every((r, i) => r === ranks[0] + i)) return { kind: 'run', size: n, top, cards }
  if (n >= 6 && n % 2 === 0 && ranks.every((r, i) => r === ranks[0] + (i >> 1))) return { kind: 'pairs', size: n / 2, top, cards }
  return null
}
function otherCombo(list, law) {
  const sam = law === 'sam', low = sam && list.some(card => rankOf(card) === PIG)
  const cards = [...list].sort((a, b) => placeOf(a, low) - placeOf(b, low) || a - b), n = cards.length
  if (!n || new Set(cards).size !== n) return null
  const spots = cards.map(card => placeOf(card, low)), top = cards[n - 1]
  if (spots.every(r => r === spots[0])) {
    if (n > 4 || (!sam && n === 2 && colorOf(cards[0]) !== colorOf(cards[1]))) return null
    return { law, kind: ['single','pair','triple','quad'][n - 1], size: n, top, high: rankOf(top), cards }
  }
  if (n < 3 || !spots.every((r, i) => r === spots[0] + i) || (!sam && (rankOf(top) === PIG || cards.some(card => suitOf(card) !== suitOf(top))))) return null
  return { law, kind: 'run', size: n, top, high: spots[n - 1], cards }
}
export function comboName(combo) {
  const { kind, size, top } = combo, high = rankOf(top) === PIG ? 'heo' : RANKS[rankOf(top)]
  if (kind === 'single') return nameOf(top)
  if (kind === 'run') return 'Sảnh ' + size + ' lá'
  if (kind === 'pairs') return size + ' đôi thông'
  return kinds[kind] + ' ' + high
}

const isPigs = c => rankOf(c.top) === PIG && c.kind !== 'quad' && c.kind !== 'run'
// Sức của hàng: 3 đôi thông < tứ quý < 4 đôi thông < 5 đôi thông.
const power = c => c.kind === 'quad' ? 2 : c.kind === 'pairs' ? (c.size === 3 ? 1 : c.size - 1) : 0
export const isBomb = c => power(c) > 0

// Hàng `a` có chặt được `b` không (chặt heo hoặc chặt hàng).
export function chops(a, b) {
  const strong = power(a)
  if (!strong) return false
  if (power(b)) return strong > power(b) || (strong === power(b) && a.top > b.top)
  if (!isPigs(b)) return false
  return b.kind === 'single' || (b.kind === 'pair' && strong >= 2 && a.law !== 'sam')
}
export function beats(a, b) {
  if (!b) return true
  if (a.kind !== b.kind || a.size !== b.size || !a.law) return (a.kind === b.kind && a.size === b.size && a.top > b.top) || chops(a, b)
  if (a.law === 'sam') return a.high > b.high
  // Miền Bắc: lá lẻ và sảnh phải cùng chất, đôi phải cùng màu. Heo chặn được mọi chất.
  if (a.top <= b.top) return false
  if (a.kind === 'triple' || a.kind === 'quad' || rankOf(a.top) === PIG) return true
  return a.kind === 'pair' ? colorOf(a.top) === colorOf(b.top) && a.high > b.high : suitOf(a.top) === suitOf(b.top)
}

const groupsOf = hand => {
  const groups = Array.from({ length: 13 }, () => [])
  for (const card of sortCards(hand)) groups[rankOf(card)].push(card)
  return groups
}
// Mọi cách đánh đáng kể từ tay bài. Các lá không quyết định lớn nhỏ thì lấy chất nhỏ nhất.
export function combosOf(hand, law = 'nam') {
  const g = groupsOf(hand), out = []
  if (law === 'sam') {
    // Sâm không so chất nên mỗi hạng chỉ cần một đại diện.
    for (const cards of g) for (let n = 1; n <= cards.length; n++) out.push(cards.slice(0, n))
    for (let r = -2; r < 10; r++) for (let end = r; end < Math.min(PIG, r + 13) && g[(end + 13) % 13].length; end++)
      if (end - r > 1) out.push(Array.from({ length: end - r + 1 }, (_, i) => g[(r + i + 13) % 13][0]))
    return out.map(list => comboOf(list, law))
  }
  if (law === 'bac') {
    const own = new Set(hand)
    for (const cards of g) {
      for (const card of cards) {
        out.push([card])
        if (!(card & 1) && own.has(card + 1)) out.push([card, card + 1])
        const run = [card]
        for (let next = card + 4; rankOf(next) < PIG && own.has(next); next += 4) { run.push(next); if (run.length > 2) out.push([...run]) }
      }
      if (cards.length === 3) out.push([...cards])
      if (cards.length === 4) out.push(...cards.map(skip => cards.filter(c => c !== skip)), [...cards])
    }
    return out.map(list => comboOf(list, law))
  }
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
  return out.map(list => comboOf(list))
}

export function instantOf(hand, law = 'nam') {
  if (law === 'sam' && hand.length === 10) {
    const g = groupsOf(hand), sizes = g.map(list => list.length)
    if (comboOf(hand, 'sam')?.kind === 'run') return 'dragon'
    if (sizes[PIG] === 4) return 'pigs'
    if (hand.every(card => colorOf(card) === colorOf(hand[0]))) return 'color'
    if (sizes.filter(n => n > 2).length === 3) return 'triples'
    return sizes.reduce((sum, n) => sum + (n >> 1), 0) === 5 ? 'fives' : null
  }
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

// Sâm: mỗi heo 5, tứ quý 10.
// Giá của lá bị chặt hoặc bị thối: heo đen 1, heo đỏ 2, ba đôi thông 3, tứ quý 4, bốn đôi thông trở lên 5.
export function priceOf(combo) {
  if (combo.law === 'sam') return combo.kind === 'quad' ? 10 : rankOf(combo.top) === PIG ? 5 * combo.size : 0
  if (combo.cards.every(card => rankOf(card) === PIG)) return combo.cards.reduce((sum, card) => sum + (isRed(card) ? 2 : 1), 0)
  return [0, 3, 4, 5][Math.min(3, power(combo))]
}
// Heo và hàng còn trên tay khi hết ván. Mỗi lá chỉ tính một lần.
export function rotten(hand, law = 'nam') {
  const items = [], pigs = hand.filter(card => rankOf(card) === PIG)
  let rest = hand.filter(card => rankOf(card) !== PIG)
  if (pigs.length) items.push(comboOf(pigs, law) || { law, kind: 'pair', size: 2, top: pigs[1], cards: pigs })
  for (;;) {
    const bomb = combosOf(rest, law).filter(isBomb).sort((a, b) => priceOf(b) - priceOf(a) || b.size - a.size)[0]
    if (!bomb) return items
    items.push(bomb)
    rest = rest.filter(card => !bomb.cards.includes(card))
  }
}

export const MODES = { rank: 'Nhất nhì ba bét', count: 'Đếm lá' }
export const PLACES = { 2: [2, -2], 3: [2, 0, -2], 4: [2, 1, -1, -2] }
export const RULES = { law: 'nam', mode: 'rank', stack: true, instant: true }
// Miền Bắc luôn đánh tới người cuối và không có tới trắng. Sâm luôn đếm lá.
export const cleanRules = rules => {
  const r = { ...RULES, ...rules }
  return r.law === 'bac' ? { ...r, mode: 'rank', stack: true, instant: false } : r.law === 'sam' ? { ...r, mode: 'count', stack: true } : r
}
// Đếm lá dùng đơn vị là lá, nên heo và hàng nhân ba.
const unit = game => game.rules.mode === 'count' && lawOf(game) !== 'sam' ? 3 : 1

export function shuffled(random = Math.random) {
  const deck = Array.from({ length: 52 }, (_, i) => i)
  for (let i = 51; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}
export function deal(count, rules = RULES, { random, deck = shuffled(random), scores = Array(count).fill(0), leader = null, round = 1 } = {}) {
  rules = cleanRules(rules)
  const sam = rules.law === 'sam', size = sam ? 10 : 13
  const hands = Array.from({ length: count }, (_, i) => sortCards(deck.slice(i * size, i * size + size)))
  // Ván đầu: ai giữ lá nhỏ nhất thì đánh trước và phải đánh lá đó.
  const lowest = Math.min(...hands.flat())
  const first = leader ?? hands.findIndex(hand => hand.includes(lowest))
  const game = {
    v: 1, count, rules, round, hands, turn: first, need: leader === null && !sam ? lowest : null,
    top: null, pile: [], passed: Array(count).fill(false), played: Array(count).fill(false), out: [],
    pot: null, gain: Array(count).fill(0), notes: [], scores: [...scores], phase: 'play', move: 0, last: null, result: null,
    // asking: đang hỏi báo sâm, giữ ghế được hỏi đầu tiên. sam: ghế đã báo. foul: ghế về bằng heo ở miền Bắc.
    asking: sam ? first : null, sam: null, foul: []
  }
  if (!game.rules.instant) return game
  const order = Object.keys(sam ? SAM_INSTANT : INSTANT)
  const wins = hands.map((hand, seat) => ({ seat, kind: instantOf(hand, rules.law) })).filter(w => w.kind)
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || (a.seat - first + count) % count - (b.seat - first + count) % count)
  if (!wins.length) return game
  const { seat, kind } = wins[0], price = sam ? SAM.call : game.rules.mode === 'count' ? 26 : 4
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
  game.asking = null
  game.scores = game.scores.map((n, i) => n + game.gain[i])
  game.result = { winner: order[0], order, gain: [...game.gain], notes: game.notes, ...extra }
  return game
}

// Đã bỏ lượt vẫn được chặt nếu có bốn đôi thông trở lên.
const freeCut = (hand, top) => !top.law && combosOf(hand).some(c => c.kind === 'pairs' && c.size > 3 && chops(c, top))

const isAsking = game => game.asking !== null && game.asking !== undefined
// Lá cuối cùng là heo thì không được tính là về. Miền Bắc cấm cả tứ quý.
export const foulEnd = combo => Boolean(combo.law) && (isPigs(combo) || (combo.kind === 'quad' && (combo.law === 'bac' || rankOf(combo.top) === PIG)))
// Sâm: người đánh kế chỉ còn một lá thì phải ra lá lẻ lớn nhất.
function mustBlock(game, seat) {
  if (lawOf(game) !== 'sam' || (game.sam ?? null) !== null) return false
  for (let i = 1; i < game.count; i++) {
    const next = (seat + i) % game.count
    if (!game.passed[next]) return game.hands[next].length === 1
  }
  return false
}

// Trả về câu báo lỗi, hoặc '' khi đánh được.
export function whyNot(game, cards, seat = game.turn) {
  if (game.phase !== 'play' || seat !== game.turn) return 'Chưa tới lượt bạn.'
  if (isAsking(game)) return 'Hãy chọn báo sâm hoặc không báo.'
  const law = lawOf(game)
  if (!cards.length) return 'Chọn lá muốn đánh.'
  if (cards.some(card => !game.hands[seat].includes(card))) return 'Lá này không có trên tay.'
  const combo = comboOf(cards, law)
  if (!combo && law === 'bac') return cards.length === 2 && rankOf(cards[0]) === rankOf(cards[1]) ? 'Đôi phải cùng màu đỏ hoặc cùng màu đen.' : cards.length > 2 && comboOf(cards)?.kind === 'run' ? 'Sảnh phải cùng một chất.' : 'Các lá này không thành bộ.'
  if (!combo && law === 'sam') return 'Các lá này không thành bộ.'
  if (!combo) return cards.length > 2 && cards.some(card => rankOf(card) === PIG) ? 'Heo không nằm trong sảnh hay đôi thông.' : 'Các lá này không thành bộ.'
  if (game.need !== null && !cards.includes(game.need)) return 'Lượt đầu phải có ' + nameOf(game.need) + '.'
  if (law === 'bac' && game.top && !beats(combo, game.top.combo) && combo.kind === game.top.combo.kind && combo.size === game.top.combo.size && combo.top > game.top.combo.top && combo.kind !== 'triple')
    return combo.kind === 'pair' ? 'Đôi phải cùng màu với đôi trên bàn.' : 'Phải cùng chất ' + suitNames[suitOf(game.top.combo.top)] + '.'
  if (game.top && !beats(combo, game.top.combo)) return combo.kind === game.top.combo.kind && combo.size === game.top.combo.size ? 'Bộ này nhỏ hơn bài trên bàn.' : 'Phải đánh cùng loại với ' + comboName(game.top.combo).replace(/^[^\s](?!\s)/, c => c.toLowerCase()) + '.'
  if (combo.kind === 'single' && mustBlock(game, seat) && combo.high < Math.max(...game.hands[seat].map(rankOf))) return 'Người kế còn 1 lá, phải đánh lá lớn nhất.'
  if (game.passed[seat] && !(combo.kind === 'pairs' && combo.size > 3)) return 'Đã bỏ lượt thì chỉ được chặt bằng bốn đôi thông.'
  return ''
}
export const legalMoves = (game, seat = game.turn) =>
  combosOf(game.hands[seat], lawOf(game)).filter(combo => !whyNot(game, combo.cards, seat))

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
  const game = structuredClone(old), seat = game.turn, combo = comboOf(cards, lawOf(old)), before = game.top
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
  if ((game.sam ?? null) !== null && seat !== game.sam) return endSam(game, seat)
  if (!game.hands[seat].length) {
    game.out.push(seat)
    if (foulEnd(combo)) {
      if (combo.law === 'sam') return endFoul(game, seat)
      game.foul.push(seat)
    }
    if ((game.sam ?? null) !== null) return endSam(game, null)
    if (game.rules.mode === 'count' || game.out.length === game.count - 1) return close(game)
  }
  advance(game)
  return game
}
// Báo sâm: người báo đánh trước và phải về mà không ai chặn được lần nào.
export function callSam(old) {
  if (old.phase !== 'play' || !isAsking(old)) return old
  const game = structuredClone(old)
  Object.assign(game, { asking: null, sam: game.turn, move: game.move + 1, last: { seat: game.turn, type: 'sam' } })
  return game
}
// Bỏ lượt. Khi đang hỏi báo sâm thì nghĩa là không báo.
export function pass(old) {
  if (old.phase === 'play' && isAsking(old)) {
    const game = structuredClone(old)
    game.turn = (game.turn + 1) % game.count
    game.move++
    if (game.turn === game.asking) game.asking = null
    return game
  }
  if (old.phase !== 'play' || !old.top) return old
  const game = structuredClone(old)
  game.passed[game.turn] = true
  game.move++
  game.last = { seat: game.turn, type: 'pass' }
  advance(game)
  return game
}

const byLeft = (game, skip) => game.hands.map((hand, seat) => ({ seat, left: hand.length })).filter(p => p.seat !== skip).sort((a, b) => a.left - b.left)
// Hết ván báo sâm: `blocker` là người chặn được, null là báo thành công.
function endSam(game, blocker) {
  game.pot = null
  const seat = game.sam, rest = byLeft(game, seat).map(p => p.seat)
  if (blocker === null) { for (const other of rest) pay(game, other, seat, SAM.call); return finish(game, [seat, ...rest], { sam: { seat, win: true } }) }
  pay(game, seat, blocker, SAM.call * (game.count - 1))
  return finish(game, [blocker, ...rest.filter(other => other !== blocker), seat], { sam: { seat, win: false } })
}
// Sâm: về bằng heo là thua, trả cho từng người. Đang báo sâm thì trả bằng giá báo sâm.
function endFoul(game, seat) {
  settle(game)
  const rest = byLeft(game, seat).map(p => p.seat), price = game.sam === seat ? SAM.call : SAM.foul
  for (const other of rest) pay(game, seat, other, price)
  return finish(game, [...rest, seat], { foul: [seat], ...(game.sam === seat && { sam: { seat, win: false } }) })
}
function close(game) {
  settle(game)
  const winner = game.out[0]
  if (game.rules.mode === 'count') {
    const rest = byLeft(game, winner)
    const frozen = rest.filter(p => !game.played[p.seat]).map(p => p.seat)
    for (const { seat, left } of rest) {
      pay(game, seat, winner, frozen.includes(seat) ? lawOf(game) === 'sam' ? SAM.frozen : 26 : left)
      rot(game, seat, winner)
    }
    return finish(game, [winner, ...rest.map(p => p.seat)], { frozen })
  }
  const last = game.hands.findIndex((_, seat) => !game.out.includes(seat)), foul = game.foul || []
  // Miền Bắc: về bằng heo hoặc tứ quý thì xếp chót.
  const order = [...game.out.filter(seat => !foul.includes(seat)), last, ...[...foul].reverse()]
  order.forEach((seat, i) => { game.gain[seat] += PLACES[game.count][i] })
  if (order.at(-1) === last) rot(game, last, order.at(-2))
  return finish(game, order, foul.length ? { foul } : {})
}
function rot(game, from, to) {
  for (const combo of rotten(game.hands[from], lawOf(game))) pay(game, from, to, priceOf(combo) * unit(game), 'rot')
}

export const nextRound = (game, options) => deal(game.count, game.rules, { ...options, scores: game.scores, leader: game.result.winner, round: game.round + 1 })

// Số giây mỗi lượt ở phòng online.
export const TIMES = [15, 30, 60]
// Ván nhìn từ một ghế, dùng để gửi cho người chơi ở phòng: xoay bàn cho người đó thành ghế 0,
// bài người khác chỉ còn số lá cho tới khi hết ván.
export function seatView(game, seat) {
  const { count } = game, at = i => i === null || i === undefined ? i : (i - seat + count) % count
  const turned = list => list.map((_, i) => list[(i + seat) % count])
  const { hands, turn, need, top, pile, passed, played, out, scores, last, result, rules, round, phase, move, asking = null, sam = null, foul = [] } = game
  return {
    count, rules, round, phase, move, asking: at(asking), sam: at(sam), foul: foul.map(at), turn: at(turn), need: turn === seat ? need : null,
    hands: turned(hands).map((hand, i) => i && phase === 'play' ? hand.map(() => null) : hand),
    top: top && { ...top, seat: at(top.seat) }, pile: pile.map(item => ({ ...item, seat: at(item.seat) })),
    passed: turned(passed), played: turned(played), out: out.map(at), scores: turned(scores),
    last: last && { ...last, seat: at(last.seat), ...(last.victim !== undefined && { victim: at(last.victim) }) },
    result: result && {
      ...result, winner: at(result.winner), order: result.order.map(at), gain: turned(result.gain),
      notes: result.notes.map(n => ({ ...n, from: at(n.from), to: at(n.to) })), ...(result.frozen && { frozen: result.frozen.map(at) }),
      ...(result.foul && { foul: result.foul.map(at) }), ...(result.sam && { sam: { ...result.sam, seat: at(result.sam.seat) } })
    }
  }
}

// Phần một người được biết: tay mình, số lá của người khác, các lá đã đánh.
export function viewOf(game, seat, seen = []) {
  return {
    seat, count: game.count, mode: game.rules.mode, law: lawOf(game), sam: game.sam ?? null, asking: isAsking(game), hand: game.hands[seat], left: game.hands.map(hand => hand.length),
    top: game.top, seen, moves: legalMoves(game, seat)
  }
}
