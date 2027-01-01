// Luật Phỏm (tá lả), 2–4 người. Hàm thuần: nhận ván cũ, trả ván mới.
// Lá bài dùng chung cách đánh số 0–51 với Tiến lên, nhưng ở đây A nhỏ nhất (1 điểm) và K lớn nhất (13 điểm).
import { LAWS, rankOf, shuffled, suitOf } from './rules.mjs'

// Kiểu bài chọn được trong phòng online.
export const ROOM_LAWS = { ...LAWS, phom: 'Phỏm' }
export const HAND = 9, TURNS = 4, MOM = 4, KNOCK = 5
export const valueOf = card => (rankOf(card) + 2) % 13 + 1
export const sortPhom = cards => [...cards].sort((a, b) => valueOf(a) - valueOf(b) || suitOf(a) - suitOf(b))
export const sumOf = cards => cards.reduce((sum, card) => sum + valueOf(card), 0)
const has = (list, card) => list.includes(card)

// Phỏm: ba hoặc bốn lá cùng số, hoặc từ ba lá liên tiếp cùng chất. K không nối với A.
export function isPhom(cards) {
  if (cards.length < 3) return false
  const list = sortPhom(cards)
  return list.every(c => valueOf(c) === valueOf(list[0])) || list.every((c, i) => suitOf(c) === suitOf(list[0]) && valueOf(c) === valueOf(list[0]) + i)
}
export function phomsOf(hand) {
  const list = sortPhom(hand), out = []
  for (let v = 1; v < 14; v++) {
    const same = list.filter(c => valueOf(c) === v)
    if (same.length > 2) out.push(same)
    if (same.length > 3) for (const skip of same) out.push(same.filter(c => c !== skip))
  }
  for (let s = 0; s < 4; s++) {
    const suit = list.filter(c => suitOf(c) === s)
    for (let i = 0; i < suit.length; i++) for (let j = i + 1; j < suit.length && valueOf(suit[j]) === valueOf(suit[i]) + j - i; j++)
      if (j - i > 1) out.push(suit.slice(i, j + 1))
  }
  return out
}
// Mọi cách chia bài thành phỏm và lá rác mà lá đã ăn nào cũng nằm trong phỏm.
function splits(hand, eaten, visit) {
  const sets = phomsOf(hand)
  const go = (from, melds, used) => {
    if (eaten.every(c => used.has(c))) visit(melds, hand.filter(c => !used.has(c)))
    for (let i = from; i < sets.length; i++) if (!sets[i].some(c => used.has(c))) go(i + 1, [...melds, sets[i]], new Set([...used, ...sets[i]]))
  }
  go(0, [], new Set())
}
// Gửi lá rác vào phỏm đã hạ của người khác. Trả về các lá gửi được và chỗ gửi.
export function sendOff(rest, laid) {
  const sent = [], board = laid.map(l => l ? l.melds.map(m => [...m]) : [])
  let left = [...rest]
  for (let again = true; again;) {
    again = false
    for (const card of sortPhom(left).reverse()) {
      const seat = board.findIndex(melds => melds.some(m => isPhom([...m, card])))
      if (seat < 0) continue
      const at = board[seat].findIndex(m => isPhom([...m, card]))
      board[seat][at].push(card)
      sent.push({ card, seat, at })
      left = left.filter(c => c !== card)
      again = true
      break
    }
  }
  return { sent, left }
}
// Cách chia tốt nhất: ít điểm lá rác nhất, tính cả lá gửi được nếu đã có phỏm. Không chia được thì trả null.
export function arrange(hand, eaten = [], laid = []) {
  let best = null
  splits(hand, eaten, (melds, rest) => {
    const off = melds.length && laid.some(Boolean) ? sendOff(rest, laid) : { sent: [], left: rest }
    const points = sumOf(off.left)
    if (!best || points < best.points || (points === best.points && off.sent.length < best.sent.length)) best = { melds, rest: off.left, sent: off.sent, points }
  })
  return best && { ...best, melds: best.melds.map(sortPhom) }
}

export function deal(count, { random, deck = shuffled(random), scores = Array(count).fill(0), first = 0, round = 1 } = {}) {
  const hands = Array.from({ length: count }, (_, i) => deck.slice(i * HAND, i * HAND + HAND)), at = count * HAND
  hands[first].push(deck[at])
  const zero = () => Array(count).fill(0)
  const game = {
    v: 1, kind: 'phom', count, round, first, hands: hands.map(sortPhom),
    // Mỗi người đánh bốn lần nên nọc chỉ cần vừa đủ bài để bốc.
    stock: deck.slice(at + 1, at + count * TURNS),
    eaten: hands.map(() => []), thrown: hands.map(() => []), laid: hands.map(() => null), turns: zero(),
    fed: hands.map(zero), gain: zero(), notes: [], scores: [...scores],
    turn: first, stage: 'drop', pile: null, phase: 'play', move: 0, last: null, result: null
  }
  return whole(game, first) ? knock(game, first) : game
}
const clone = game => ({ ...game, hands: game.hands.map(h => [...h]), stock: [...game.stock], eaten: game.eaten.map(e => [...e]), thrown: game.thrown.map(t => [...t]),
  laid: game.laid.map(l => l && { ...l, melds: l.melds.map(m => [...m]) }), turns: [...game.turns], fed: game.fed.map(f => [...f]), gain: [...game.gain], notes: [...game.notes], move: game.move + 1 })
const before = (game, seat) => (seat - 1 + game.count) % game.count
export const lastTurn = (game, seat = game.turn) => game.turns[seat] === TURNS - 1

// Lá vừa đánh có ăn được không: phải ghép thành phỏm mà không phá phỏm đã ăn.
export const canEat = (game, seat = game.turn) => game.phase === 'play' && game.turn === seat && game.stage === 'take' && game.pile !== null &&
  Boolean(arrange([...game.hands[seat], game.pile], [...game.eaten[seat], game.pile]))
// Đánh lá này được không: lá đã ăn phải giữ lại, và bài còn lại vẫn đủ phỏm cho chúng.
export const canDrop = (game, card, seat = game.turn) => game.phase === 'play' && game.turn === seat && game.stage === 'drop' && has(game.hands[seat], card) &&
  !has(game.eaten[seat], card) && Boolean(arrange(game.hands[seat].filter(c => c !== card), game.eaten[seat]))
// Ù: bỏ nhiều nhất một lá thì mọi lá còn lại đều nằm trong phỏm.
function whole(game, seat) {
  const hand = game.hands[seat], eaten = game.eaten[seat]
  return arrange(hand, eaten)?.rest.length === 0 || hand.some(card => !has(eaten, card) && arrange(hand.filter(c => c !== card), eaten)?.rest.length === 0)
}

function pay(game, from, to, amount, why) {
  game.gain[from] -= amount
  game.gain[to] += amount
  if (why) game.notes.push({ from, to, amount, why })
}
export function eat(old) {
  const seat = old.turn
  if (!canEat(old, seat)) return old
  const game = clone(old), from = before(game, seat), card = game.pile
  game.hands[seat] = sortPhom([...game.hands[seat], card])
  game.eaten[seat].push(card)
  game.thrown[from].pop()
  const times = ++game.fed[from][seat]
  // Ăn lá cuối cùng người trước đánh ra là ăn chốt.
  const chot = game.turns[from] === TURNS
  pay(game, from, seat, chot ? MOM : times, chot ? 'chot' : 'eat')
  return took(game, { type: 'eat', seat, card, from, chot })
}
export function draw(old) {
  if (old.phase !== 'play' || old.stage !== 'take') return old
  const game = clone(old), seat = game.turn, card = game.stock.shift()
  game.hands[seat] = sortPhom([...game.hands[seat], card])
  return took(game, { type: 'draw', seat })
}
function took(game, last) {
  Object.assign(game, { last, stage: 'drop', pile: null })
  return whole(game, game.turn) ? knock(game, game.turn) : game
}
// Có người ù: mọi người trả 5. Ai để người đó ăn ba lá thì đền thay cả bàn.
function knock(game, seat) {
  const feeder = game.fed.findIndex(f => f[seat] > 2)
  for (let i = 0; i < game.count; i++) if (i !== seat) pay(game, feeder < 0 ? i : feeder, seat, KNOCK)
  const hand = game.hands[seat], full = arrange(hand, game.eaten[seat])
  const melds = full.rest.length ? hand.filter(c => !has(game.eaten[seat], c)).map(c => arrange(hand.filter(x => x !== c), game.eaten[seat])).find(a => a && !a.rest.length).melds : full.melds
  game.laid[seat] = { melds, rest: [], points: 0 }
  return finish(game, [seat, ...game.hands.map((_, i) => i).filter(i => i !== seat)], { knock: true, feeder: feeder < 0 ? null : feeder })
}
// Lượt thứ tư: đánh lá cuối rồi tự hạ phỏm và gửi bài.
export function drop(old, card) {
  const seat = old.turn
  if (!canDrop(old, card, seat)) return old
  const game = clone(old), final = lastTurn(game, seat)
  const hand = game.hands[seat] = game.hands[seat].filter(c => c !== card)
  if (final) {
    const plan = arrange(hand, game.eaten[seat], game.laid)
    for (const { card: c, seat: s, at } of plan.sent) game.laid[s].melds[at] = sortPhom([...game.laid[s].melds[at], c])
    game.laid[seat] = { melds: plan.melds, rest: plan.rest, points: plan.points, sent: plan.sent.map(s => s.card), at: game.laid.filter(Boolean).length }
    game.hands[seat] = plan.rest
  }
  game.thrown[seat].push(card)
  game.turns[seat]++
  Object.assign(game, { pile: card, stage: 'take', turn: (seat + 1) % game.count, last: { type: final ? 'lay' : 'drop', seat, card } })
  if (game.turns.every(n => n === TURNS)) return settle(game)
  return game
}
// Ai ít điểm hơn thì xếp trên, bằng nhau thì ai hạ trước xếp trên. Không có phỏm nào là móm, luôn xếp dưới.
function settle(game) {
  const mom = seat => !game.laid[seat].melds.length
  const order = game.hands.map((_, i) => i).sort((a, b) => mom(a) - mom(b) || (mom(a) ? 0 : game.laid[a].points - game.laid[b].points) || game.laid[a].at - game.laid[b].at)
  order.forEach((seat, place) => { if (place) pay(game, seat, order[0], mom(seat) ? MOM : place) })
  return finish(game, order, { mom: order.filter(mom) })
}
function finish(game, order, extra) {
  game.phase = 'over'
  game.scores = game.scores.map((n, i) => n + game.gain[i])
  game.result = { order, winner: order[0], gain: game.gain, notes: game.notes, ...extra }
  return game
}
export const nextRound = (game, options) => deal(game.count, { ...options, scores: game.scores, first: game.result.winner, round: game.round + 1 })

// Phần một ghế được nhìn thấy.
export const viewOf = (game, seat = game.turn) => ({ ...game, seat, hand: game.hands[seat], hands: game.hands.map((h, i) => i === seat ? h : h.length), stock: game.stock.length })

// Góc nhìn gửi cho một ghế ở phòng online: ghế đó thành số 0, bài người khác và nọc chỉ còn số lá.
export function seatPhom(game, seat) {
  const { count, result, last, phase } = game, at = i => i === null || i === undefined ? i : (i - seat + count) % count
  const turned = list => list.map((_, i) => list[(i + seat) % count]), notes = list => list.map(n => ({ ...n, from: at(n.from), to: at(n.to) }))
  return {
    kind: 'phom', count, round: game.round, phase, move: game.move, stage: game.stage, pile: game.pile, turn: at(game.turn), first: at(game.first),
    hands: turned(game.hands).map((hand, i) => i && phase === 'play' ? hand.map(() => null) : hand), stock: game.stock.map(() => null),
    eaten: turned(game.eaten), thrown: turned(game.thrown), laid: turned(game.laid), turns: turned(game.turns), gain: turned(game.gain), scores: turned(game.scores),
    notes: notes(game.notes), last: last && { ...last, seat: at(last.seat), ...(last.from !== undefined && { from: at(last.from) }) },
    result: result && { ...result, order: result.order.map(at), winner: at(result.winner), gain: turned(result.gain), notes: notes(result.notes),
      ...(result.mom && { mom: result.mom.map(at) }), ...(result.feeder !== undefined && { feeder: at(result.feeder) }) }
  }
}

// ---- Máy chơi: chỉ dùng phần nhìn thấy ----
// Bài càng gần thành phỏm càng đáng giữ: trừ bớt điểm cho hai lá có thể chờ lá thứ ba.
function hopeOf(rest, gone) {
  let hope = 0
  for (const [i, a] of rest.entries()) for (const b of rest.slice(i + 1)) {
    const gap = Math.abs(valueOf(a) - valueOf(b)), low = Math.min(valueOf(a), valueOf(b)), cardAt = (v, s) => v > 0 && v < 14 ? ((v + 10) % 13) * 4 + s : -1
    let waits = []
    if (!gap) waits = [0, 1, 2, 3].map(s => cardAt(valueOf(a), s)).filter(c => c !== a && c !== b)
    else if (suitOf(a) === suitOf(b) && gap < 3) waits = gap === 1 ? [cardAt(low - 1, suitOf(a)), cardAt(low + 2, suitOf(a))] : [cardAt(low + 1, suitOf(a))]
    hope += waits.filter(c => c >= 0 && !gone.has(c)).length
  }
  return hope
}
export function botTake(view, level = 1, random = Math.random) {
  const all = [...view.hand, view.pile], plan = view.pile === null ? null : arrange(all, [...view.eaten[view.seat], view.pile])
  if (!plan) return 'draw'
  return level || random() < .6 ? 'eat' : 'draw'
}
export function botDrop(view, level = 1, random = Math.random) {
  const { hand, seat, count } = view, mine = view.eaten[seat], final = view.turns[seat] === TURNS - 1, left = TURNS - 1 - view.turns[seat], next = (seat + 1) % count
  const gone = new Set([...hand, ...view.thrown.flat(), ...view.eaten.flat(), ...view.laid.flatMap(l => l ? l.melds.flat() : [])])
  let best = null
  for (const card of hand) {
    if (has(mine, card)) continue
    const plan = arrange(hand.filter(c => c !== card), mine, final ? view.laid : [])
    if (!plan) continue
    let cost = plan.points + (plan.melds.length ? 0 : 25)
    if (level && !final) cost -= hopeOf(plan.rest, gone) * (level > 1 ? 1.2 : .8) * left
    // Giỏi: tránh đánh lá người kế dễ ăn. Lá cùng số hoặc kề bên đã lộ nhiều thì an toàn.
    if (level > 1 && view.turns[next] < TURNS) {
      const v = valueOf(card), near = Array.from({ length: 52 }, (_, c) => c).filter(c => c !== card && !gone.has(c) && (valueOf(c) === v || (suitOf(c) === suitOf(card) && Math.abs(valueOf(c) - v) < 3))).length
      cost += near * (left ? .7 : 1.4)
    }
    if (!level) cost += random() * 16
    if (!best || cost < best.cost) best = { card, cost }
  }
  return best.card
}
