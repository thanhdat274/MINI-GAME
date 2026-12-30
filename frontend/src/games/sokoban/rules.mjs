// Luật Đẩy thùng vào kho. Hàm thuần, không đụng React hay DOM.
// Bản đồ: # tường, dấu cách là nền, . chỗ đặt thùng, $ thùng, @ người. * và + là thùng, người đứng trên chỗ đặt.
import { levels } from './levels.mjs'
export { levels }

export const tiers = [
  { id: 'easy', name: 'Dễ', note: '2 thùng' },
  { id: 'medium', name: 'Vừa', note: '3 thùng' },
  { id: 'hard', name: 'Khó', note: '4 thùng' }
]
export const levelsOf = tier => levels.filter(level => level.tier === tier)
export const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }
export const MAX_MOVES = 5000

const maps = new Map()
export function mapOf(level) {
  if (maps.has(level.id)) return maps.get(level.id)
  const cols = Math.max(...level.rows.map(row => row.length)), rows = level.rows.length
  const text = level.rows.map(row => row.padEnd(cols)).join('')
  const find = chars => [...text].flatMap((c, i) => chars.includes(c) ? [i] : [])
  const map = { cols, rows, walls: new Set(find('#')), goals: new Set(find('.*+')), boxes: find('$*'), player: find('@+')[0] }
  // Nền là các ô đi tới được, phần ngoài tường để trống.
  map.floor = new Set([map.player])
  for (const at of map.floor) for (const [x, y] of Object.values(DIRS)) {
    const next = at + x + y * cols
    if (!map.walls.has(next)) map.floor.add(next)
  }
  // Ô nào kéo ngược từ chỗ đặt tới được thì thùng ở đó còn cứu được.
  map.alive = new Set(map.goals)
  for (const at of map.alive) for (const [x, y] of Object.values(DIRS)) {
    const next = at + x + y * cols
    if (map.floor.has(next) && map.floor.has(next + x + y * cols)) map.alive.add(next)
  }
  maps.set(level.id, map)
  return map
}

// Hai người: mỗi thùng có chủ (0 hoặc 1), chỉ chủ mới đẩy được.
export function create(level, coop = false) {
  const map = mapOf(level)
  return { level, coop, at: coop ? [map.player, level.coop.at] : [map.player], boxes: map.boxes, moves: '' }
}
export const ownerOf = (game, box) => game.coop ? Number(game.level.coop.owners[box]) : null
export const isWon = game => game.boxes.every(box => mapOf(game.level).goals.has(box))
export const placed = game => game.boxes.filter(box => mapOf(game.level).goals.has(box)).length

// Trả về chính `game` khi không đi được.
export function step(game, who, dir) {
  if (!DIRS[dir] || game.at[who] === undefined || isWon(game) || game.moves.length >= MAX_MOVES) return game
  const { cols, floor } = mapOf(game.level)
  const move = DIRS[dir][0] + DIRS[dir][1] * cols
  const next = game.at[who] + move
  if (!floor.has(next) || game.at.includes(next)) return game
  const hit = game.boxes.indexOf(next)
  let boxes = game.boxes
  if (hit >= 0) {
    const to = next + move
    if (game.coop && ownerOf(game, hit) !== who) return game
    if (!floor.has(to) || boxes.includes(to) || game.at.includes(to)) return game
    boxes = boxes.with(hit, to)
  }
  return { ...game, at: game.at.with(who, next), boxes, moves: game.moves + (who ? dir.toUpperCase() : dir) }
}

// Đi lại từ đầu theo chuỗi nước đi. Trả về null khi chuỗi sai. Chữ hoa là người 2.
export function replay(level, coop, moves) {
  if (typeof moves !== 'string' || moves.length > MAX_MOVES) return null
  let game = create(level, coop)
  for (const char of moves) {
    const dir = char.toLowerCase(), next = step(game, char === dir ? 0 : 1, dir)
    if (next === game) return null
    game = next
  }
  return game
}
export const undo = game => game.moves ? replay(game.level, game.coop, game.moves.slice(0, -1)) : game
export const stuck = game => game.boxes.some(box => !mapOf(game.level).alive.has(box))

export const facing = (game, who) => {
  const last = [...game.moves].findLast(char => (char === char.toLowerCase() ? 0 : 1) === who)
  return last ? last.toLowerCase() : 'd'
}

export const parOf = (level, coop) => coop ? level.coop.par : level.par
export const starLimits = (level, coop) => [Math.ceil(parOf(level, coop) * 1.15), Math.ceil(parOf(level, coop) * 1.6)]
export function starsOf(level, coop, count) {
  const [three, two] = starLimits(level, coop)
  return count <= three ? 3 : count <= two ? 2 : 1
}

// Đường đi ngắn nhất tới một ô, không đẩy thùng. Trả về chuỗi hướng, hoặc null nếu bị chặn.
export function walk(game, who, target) {
  const { cols, floor } = mapOf(game.level), paths = new Map([[game.at[who], '']])
  for (const [at, path] of paths) {
    if (at === target) return path
    for (const dir in DIRS) {
      const next = at + DIRS[dir][0] + DIRS[dir][1] * cols
      if (floor.has(next) && !paths.has(next) && !game.boxes.includes(next) && !game.at.includes(next)) paths.set(next, path + dir)
    }
  }
  return null
}

// Tiến độ: { [id màn]: số bước ít nhất }. Bỏ qua dữ liệu hỏng.
export function readProgress(text) {
  try {
    const saved = JSON.parse(text)
    return Object.fromEntries(levels.filter(({ id }) => Number.isSafeInteger(saved[id]) && saved[id] > 0).map(({ id }) => [id, saved[id]]))
  } catch { return {} }
}
export const isOpen = (level, best) => {
  const list = levelsOf(level.tier), i = list.indexOf(level)
  return i === 0 || Boolean(best[list[i - 1].id])
}
