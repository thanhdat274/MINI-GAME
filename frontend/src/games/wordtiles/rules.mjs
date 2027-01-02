// Xếp chữ: ghép chữ cái thành tiếng trên bàn 9×9. Ô chữ không mang thanh điệu, tiếng nào có dấu đều tính.
export const N = 9, CENTRE = 40, RACK = 7, TURNS = 10
export const POINTS = { a: 1, ă: 3, â: 2, b: 3, c: 1, d: 3, đ: 2, e: 2, ê: 2, g: 1, h: 1, i: 1, k: 3, l: 2, m: 2, n: 1, o: 1, ô: 2, ơ: 2, p: 4, q: 4, r: 4, s: 3, t: 1, u: 1, ư: 2, v: 3, x: 4, y: 2 }
const COUNTS = { a: 8, ă: 2, â: 3, b: 3, c: 6, d: 2, đ: 3, e: 2, ê: 3, g: 6, h: 8, i: 8, k: 2, l: 3, m: 4, n: 10, o: 6, ô: 3, ơ: 3, p: 2, q: 1, r: 2, s: 2, t: 7, u: 6, ư: 3, v: 2, x: 2, y: 3 }

// Bỏ thanh điệu, giữ dấu mũ và móc.
export const plain = s => s.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '').normalize('NFC')
export function dictionary(text) {
  const map = new Map()
  for (const syllable of text.toLowerCase().split(/\s+/)) {
    const key = plain(syllable)
    if (key.length > 1 && [...key].every(c => POINTS[c]) && !map.has(key)) map.set(key, syllable.normalize('NFC'))
  }
  return map
}

export function createGame(players, rng = Math.random) {
  const bag = Object.entries(COUNTS).flatMap(([c, n]) => Array(n).fill(c)).sort(() => rng() - 0.5)
  const racks = Array.from({ length: players }, () => bag.splice(0, RACK))
  return { board: Array(N * N).fill(''), bag, racks, scores: Array(players).fill(0), turn: 0, moves: 0, passes: 0, last: [], words: [], over: false }
}

// Dãy chữ liền nhau đi qua ô i theo bước 1 (ngang) hoặc N (dọc).
function run(board, i, step) {
  const row = Math.floor(i / N), ok = j => j >= 0 && j < N * N && board[j] && (step === N || Math.floor(j / N) === row)
  let a = i
  while (ok(a - step)) a -= step
  const cells = []
  for (let j = a; ok(j); j += step) cells.push(j)
  return cells
}

// placed: [[ô, chữ]]. Trả về { score, words } hoặc { error }.
export function judge(game, placed, dict) {
  if (!placed.length) return { error: 'Chưa đặt chữ nào.' }
  const cells = placed.map(p => p[0]).sort((a, b) => a - b)
  const row = cells.every(c => Math.floor(c / N) === Math.floor(cells[0] / N)), col = cells.every(c => c % N === cells[0] % N)
  if (!row && !col) return { error: 'Các chữ phải nằm trên một hàng hoặc một cột.' }
  const board = [...game.board]
  for (const [i, c] of placed) { if (board[i]) return { error: 'Ô đã có chữ.' }; board[i] = c }
  const main = row && col ? 1 : row ? 1 : N
  for (let i = cells[0]; i < cells.at(-1); i += main) if (!board[i]) return { error: 'Các chữ phải liền nhau.' }
  const runs = new Map()
  for (const i of cells) for (const step of [1, N]) {
    const line = run(board, i, step)
    if (line.length > 1) runs.set(step + ':' + line[0], line)
  }
  if (!runs.size) return { error: 'Tiếng phải có ít nhất 2 chữ.' }
  const empty = game.board.every(c => !c)
  if (empty && !cells.includes(CENTRE)) return { error: 'Tiếng đầu tiên phải đi qua ô giữa.' }
  if (!empty && ![...runs.values()].some(line => line.some(i => game.board[i]))) return { error: 'Phải nối với chữ đã có trên bàn.' }
  let score = placed.length === RACK ? 20 : 0
  const words = []
  for (const line of runs.values()) {
    const text = line.map(i => board[i]).join('')
    if (!dict.has(text)) return { error: '“' + text + '” không phải một tiếng.' }
    words.push(dict.get(text))
    score += line.reduce((s, i) => s + POINTS[board[i]], 0)
  }
  return { score, words }
}

function finish(game, changes) {
  const next = { ...game, ...changes, turn: (game.turn + 1) % game.racks.length, moves: game.moves + 1 }
  next.over = next.moves >= TURNS * game.racks.length || next.passes >= 2 * game.racks.length || next.racks.some(r => !r.length)
  return next
}
export function play(game, placed, dict) {
  const result = judge(game, placed, dict)
  if (game.over || result.error) return game
  const board = [...game.board], rack = [...game.racks[game.turn]], bag = [...game.bag]
  for (const [i, c] of placed) { const at = rack.indexOf(c); if (at < 0) return game; rack.splice(at, 1); board[i] = c }
  rack.push(...bag.splice(0, RACK - rack.length))
  return finish(game, { board, bag, passes: 0, last: placed.map(p => p[0]), words: result.words,
    racks: game.racks.map((r, i) => i === game.turn ? rack : r), scores: game.scores.map((s, i) => i === game.turn ? s + result.score : s) })
}
// Đổi cả khay chữ, mất lượt.
export function swap(game, rng = Math.random) {
  if (game.over) return game
  const bag = [...game.bag, ...game.racks[game.turn]].sort(() => rng() - 0.5), rack = bag.splice(0, RACK)
  return finish(game, { bag, passes: game.passes + 1, last: [], words: [], racks: game.racks.map((r, i) => i === game.turn ? rack : r) })
}

// Mọi nước đặt được bằng khay hiện tại.
export function search(game, dict) {
  const rack = game.racks[game.turn], empty = game.board.every(c => !c), found = []
  for (const text of dict.keys()) {
    for (const step of [1, N]) for (let start = 0; start < N * N; start++) {
      const end = start + step * (text.length - 1)
      if (end >= N * N || (step === 1 && Math.floor(start / N) !== Math.floor(end / N))) continue
      const left = [...rack], placed = []
      let ok = true, touches = false
      for (let k = 0; k < text.length && ok; k++) {
        const i = start + step * k
        if (game.board[i]) { ok = game.board[i] === text[k]; touches = true; continue }
        const at = left.indexOf(text[k])
        if (at < 0) ok = false
        else { left.splice(at, 1); placed.push([i, text[k]]) }
        touches ||= empty ? i === CENTRE : Boolean(game.board[i - 1] || game.board[i + 1] || game.board[i - N] || game.board[i + N])
      }
      if (!ok || !touches || !placed.length) continue
      const result = judge(game, placed, dict)
      if (!result.error) found.push({ placed, score: result.score })
    }
  }
  return found.sort((a, b) => b.score - a.score)
}
// Máy dễ chọn nước ở khoảng giữa bảng, máy khó chọn nước điểm cao nhất.
export function choose(game, dict, level, rng = Math.random) {
  const moves = search(game, dict)
  if (!moves.length) return null
  return level === 'hard' ? moves[0] : moves[Math.floor(moves.length * (0.4 + rng() * 0.5))]
}
