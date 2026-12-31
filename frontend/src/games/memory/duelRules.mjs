// Lật ảnh hai người hoặc đấu máy. Lật trúng cặp thì được đi tiếp, trượt thì mất lượt.
export const specials = {
  eye: ['👁️', 'Mắt thần', 'soi 4 thẻ trong chốc lát'],
  mix: ['🌀', 'Lốc xoáy', 'đảo các thẻ chưa mở'],
  gold: ['⭐', 'Sao vàng', 'cặp kế tiếp trong lượt được 2 điểm']
}
export const minds = [
  { id: 'easy', name: 'Dễ', note: 'Máy hay quên', keep: .3 },
  { id: 'medium', name: 'Vừa', note: 'Nhớ hơn nửa', keep: .65 },
  { id: 'hard', name: 'Khó', note: 'Gần như nhớ hết', keep: .95 }
]

function mix(items, random) {
  const list = [...items]
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

// group: số thẻ của một bộ, 2 là cặp đôi, 3 là bộ ba. deck: số là hình, chữ là thẻ đặc biệt. owner: null là chưa mở, 0 hoặc 1 là người ăn, -1 là thẻ đặc biệt đã dùng.
export function deal(size, special, first = 0, random = Math.random, group = 2) {
  const pictures = Array.from({ length: size * group }, (_, i) => Math.floor(i / group))
  const deck = mix([...pictures, ...special ? ['eye', 'mix', 'gold', 'gold'] : []], random)
  return { size, group, deck, owner: deck.map(() => null), open: [], peek: [], turn: first, scores: [0, 0], gold: false, memory: {}, event: null, moves: 0 }
}
export const over = game => game.deck.every((card, i) => typeof card === 'string' || game.owner[i] !== null)
export const winner = game => game.scores[0] === game.scores[1] ? null : game.scores[0] > game.scores[1] ? 0 : 1
const closed = game => game.deck.flatMap((_, i) => game.owner[i] === null && !game.open.includes(i) ? [i] : [])

export function flip(game, i, keep = 0, random = Math.random) {
  if (over(game) || game.open.length === game.group || game.peek.length || !closed(game).includes(i)) return game
  const card = game.deck[i]
  const next = { ...game, moves: game.moves + 1 }
  const see = list => list.reduce((memory, j) => random() < keep ? { ...memory, [j]: game.deck[j] } : memory, game.memory)
  if (typeof card === 'string') {
    next.owner = game.owner.map((v, j) => j === i ? -1 : v)
    next.event = card
    if (card === 'gold') return { ...next, gold: true }
    const rest = closed(next)
    if (card === 'eye') {
      const peek = mix(rest, random).slice(0, 4)
      return { ...next, peek, memory: see(peek) }
    }
    const moved = mix(rest.map(j => game.deck[j]), random)
    next.deck = [...game.deck]
    rest.forEach((j, n) => { next.deck[j] = moved[n] })
    // Đảo xong thì mọi điều máy nhớ về thẻ úp đều sai, chỉ còn thẻ đang ngửa.
    return { ...next, memory: {} }
  }
  next.memory = see([i])
  const open = [...game.open, i]
  if (open.length < game.group) return { ...next, open, event: 'flip' }
  if (open.some(j => game.deck[j] !== card)) return { ...next, open, event: 'miss' }
  return { ...next, open: [], gold: false, event: 'match',
    owner: next.owner.map((v, j) => open.includes(j) ? game.turn : v),
    scores: game.scores.map((n, t) => t === game.turn ? n + (game.gold ? 2 : 1) : n) }
}

// Úp lại: hết giờ soi thì vẫn giữ lượt, lật trượt thì sang người kia.
export function settle(game) {
  if (game.peek.length) return { ...game, peek: [] }
  if (game.open.length < game.group) return game
  return { ...game, open: [], gold: false, turn: 1 - game.turn, event: null }
}

export function botPick(game, random = Math.random) {
  const free = closed(game), known = free.filter(i => typeof game.memory[i] === 'number' && game.memory[i] === game.deck[i])
  const any = list => list[Math.floor(random() * list.length)]
  const unknown = free.filter(i => !(i in game.memory))
  if (game.open.length) {
    const card = game.deck[game.open[0]]
    // Bộ đã hỏng thì dùng lượt lật còn lại để xem thẻ mới.
    const twin = game.open.every(i => game.deck[i] === card) ? known.find(i => game.deck[i] === card) : undefined
    return twin ?? any(unknown.length ? unknown : free)
  }
  const pair = known.find(i => known.filter(j => game.deck[j] === game.deck[i]).length >= game.group)
  return pair ?? any(unknown.length ? unknown : free)
}
