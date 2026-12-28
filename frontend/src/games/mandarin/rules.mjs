// Bàn là một vòng 12 ô. Ô 0 và 6 là ô quan, 1–5 của người 0 (hàng dưới), 7–11 của người 1 (hàng trên).
// Đi theo chiều +1: hàng dưới sang phải, hàng trên sang trái.
export const QUAN = 10 // Một quan bằng 10 dân.
export const YOUNG = 5 // Ô quan còn dưới 5 dân là quan non.
const MAX_TURNS = 200 // Hai bên đi vòng mãi thì dừng lại tính điểm.

export const isQuan = at => at % 6 === 0
export const rowOf = side => side ? [7, 8, 9, 10, 11] : [1, 2, 3, 4, 5]
const step = (at, dir) => (at + dir + 12) % 12

export const newGame = ({ first = 0, protect = true } = {}) => ({
  dan: Array.from({ length: 12 }, (_, i) => isQuan(i) ? 0 : 5),
  quan: Array.from({ length: 12 }, (_, i) => isQuan(i) ? 1 : 0),
  taken: [{ quan: 0, dan: 0 }, { quan: 0, dan: 0 }], // dan âm là đang nợ dân.
  turn: first, turns: 0, protect, done: false
})

export const points = ({ quan, dan }) => quan * QUAN + dan
export const winner = game => Math.sign(points(game.taken[0]) - points(game.taken[1])) // 1: người 0 thắng, -1: người 1, 0: hòa
export const moves = game => game.done ? [] : rowOf(game.turn).filter(at => game.dan[at]).flatMap(at => [[at, 1], [at, -1]])

// Trả về ván mới, hoặc null nếu nước đi sai. Có `frames` thì ghi lại từng bước để vẽ hoạt ảnh.
export function play(game, from, dir, frames) {
  if (game.done || Math.abs(dir) !== 1 || !rowOf(game.turn).includes(from) || !game.dan[from]) return null
  const dan = [...game.dan], quan = [...game.quan], taken = game.taken.map(t => ({ ...t })), side = game.turn
  const empty = at => !dan[at] && !quan[at]
  let hand = 0
  const shoot = (kind, at, more) => frames?.push({ kind, at, hand, dan: [...dan], quan: [...quan], taken: taken.map(t => ({ ...t })), ...more })

  let at = from
  // Luôn dừng: mỗi vòng rải bỏ lại dân trong ô quan, mà dân ở ô quan không được bốc lên rải tiếp.
  do {
    hand = dan[at]
    dan[at] = 0
    shoot('pick', at)
    while (hand) {
      at = step(at, dir)
      dan[at]++
      hand--
      shoot('drop', at)
    }
    at = step(at, dir)
  } while (!isQuan(at) && dan[at])

  let chain = 0
  while (empty(at)) {
    const prey = step(at, dir)
    if (empty(prey) || (game.protect && quan[prey] && dan[prey] < YOUNG)) break
    const gain = { quan: quan[prey], dan: dan[prey] }
    taken[side].quan += gain.quan
    taken[side].dan += gain.dan
    quan[prey] = dan[prey] = 0
    shoot('capture', prey, { gain: points(gain), chain: ++chain })
    at = step(prey, dir)
  }

  if (frames) frames.at(-1).reason = empty(at)
    ? empty(step(at, dir)) ? 'Hai ô trống liền nhau nên hết lượt.' : 'Quan non có dưới 5 dân nên chưa được ăn.'
    : isQuan(at) ? 'Gặp ô quan còn quân nên dừng.' : 'Sau khi ăn, cần thêm một ô trống để ăn tiếp.'
  const turns = game.turns + 1, turn = 1 - side
  const done = (empty(0) && empty(6)) || turns >= MAX_TURNS
  if (done) {
    // Hết quan, tàn dân, thu quân kéo về.
    for (const who of [0, 1]) for (const i of rowOf(who)) { taken[who].dan += dan[i]; dan[i] = 0 }
    shoot('collect', -1)
  } else if (rowOf(turn).every(i => !dan[i])) {
    // Hết dân trên hàng nhà: bỏ ra mỗi ô một dân, thiếu thì vay.
    for (const i of rowOf(turn)) dan[i] = 1
    taken[turn].dan -= 5
    shoot('refill', -1, { side: turn })
  }
  return { ...game, dan, quan, taken, turn, turns, done }
}

// Xoay bàn nửa vòng để người ngồi ghế `side` thấy hàng nhà mình ở dưới. Chiều đi quanh vòng giữ nguyên.
const half = cells => [...cells.slice(6), ...cells.slice(0, 6)]
export const turned = (game, side) => side ? { ...game, dan: half(game.dan), quan: half(game.quan), taken: [game.taken[1], game.taken[0]], turn: 1 - game.turn } : game
turned.at = (at, side) => side ? (at + 6) % 12 : at

const lead = (game, side) => points(game.taken[side]) - points(game.taken[1 - side])
function worth(game, side) {
  const score = lead(game, side)
  if (game.done) return score * 100
  // Dân còn trên hàng nhà là của mình khi tàn ván, nhưng vẫn có thể bị ăn.
  const mine = rowOf(side).reduce((n, i) => n + game.dan[i], 0), theirs = rowOf(1 - side).reduce((n, i) => n + game.dan[i], 0)
  return score + (mine - theirs) * .15
}

const LATE = Symbol('late')
function search(game, depth, alpha, beta, until) {
  if (!depth || game.done) return worth(game, game.turn)
  if (Date.now() > until) throw LATE
  const next = moves(game).map(([at, dir]) => play(game, at, dir))
  if (depth > 1) next.sort((a, b) => lead(b, game.turn) - lead(a, game.turn))
  for (const g of next) {
    const value = -search(g, depth - 1, -beta, -alpha, until)
    if (value > alpha) alpha = value
    if (alpha >= beta) break
  }
  return alpha
}

function rank(game, depth, order, until = Infinity) {
  return order.map(move => ({ move, value: -search(play(game, ...move), depth - 1, -Infinity, Infinity, until) }))
    .sort((a, b) => b.value - a.value)
}

// Dễ: hay đi bừa, không nhìn nước đáp trả. Vừa: tính cả nước đáp. Khó: tính sâu nhất có thể trong `budget` mili giây.
export function computerMove(game, level, { random = Math.random, budget = 300 } = {}) {
  const all = moves(game).map(move => [random(), move]).sort((a, b) => a[0] - b[0]).map(([, move]) => move)
  if (!all.length) return null
  if (level === 'easy') return random() < .45 ? all[0] : rank(game, 1, all)[0].move
  let best = rank(game, 2, all)
  if (level !== 'hard') return best[0].move
  const until = Date.now() + budget
  try {
    for (let depth = 3; depth <= 12; depth++) best = rank(game, depth, best.map(b => b.move), until)
  } catch (err) { if (err !== LATE) throw err }
  return best[0].move
}
