// Luật Đuổi hình bắt chữ, dùng chung cho trình duyệt và máy chủ.
import { byId, levels, puzzles } from './puzzles.mjs'
export { byId, levels, puzzles }

export const fold = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd').replace(/[^a-z0-9]/g, '')
export const isRight = (puzzle, text) => [puzzle.answer, ...puzzle.also].some(answer => fold(answer) === fold(text))

export function shuffle(list, random = Math.random) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// Đáp án ngắn thì ghép từng chữ cái không dấu, đáp án dài thì ghép từng tiếng có dấu.
const LETTERS = 12
export const unitsOf = puzzle => {
  const words = puzzle.answer.split(' ')
  const byLetter = fold(puzzle.answer).length <= LETTERS
  return { byLetter, groups: words.map(word => byLetter ? [...fold(word).toUpperCase()] : [word]) }
}
// Bộ ô của một câu: số ô trống theo từng tiếng và các mảnh đã trộn, có thêm mảnh gây nhiễu.
export function board(puzzle, random = Math.random) {
  const { byLetter, groups } = unitsOf(puzzle)
  const units = groups.flat()
  let extra
  if (byLetter) extra = shuffle('AABCDEGHIKLMNNOPRSTUVXY', random).slice(0, Math.max(3, 14 - units.length))
  else {
    const others = new Set(puzzles.filter(p => p.level === puzzle.level && p !== puzzle).flatMap(p => p.answer.split(' ')))
    for (const word of units) others.delete(word)
    extra = shuffle([...others], random).slice(0, 4)
  }
  return { byLetter, sizes: groups.map(g => g.length), tiles: shuffle([...units, ...extra], random) }
}
// Thứ tự mở ô khi xin gợi ý: ô đầu mỗi tiếng trước, rồi tới các ô còn lại.
export function openOrder(puzzle) {
  const first = [], rest = []
  let at = 0
  for (const group of unitsOf(puzzle).groups) for (let i = 0; i < group.length; i++) (i ? rest : first).push(at++)
  return [...first, ...rest]
}
export const unitAt = (puzzle, index) => unitsOf(puzzle).groups.flat()[index]

// ——— Vượt ải ———
export const AHEAD = 3 // Luôn mở sẵn 3 câu chưa giải để không bị kẹt.
export const starsFor = hints => Math.max(1, 3 - hints)
export const packOf = level => puzzles.filter(p => p.level === level)
// `done`: { [id]: số sao }, 0 sao là đã xem đáp án.
export function openIds(level, done) {
  let left = AHEAD
  return new Set(packOf(level).filter(p => p.id in done || left-- > 0).map(p => p.id))
}
export const totalStars = (done, level) => packOf(level).reduce((sum, p) => sum + (done[p.id] || 0), 0)
// Dữ liệu trong trình duyệt có thể hỏng hoặc bị sửa tay.
export function cleanProgress(raw) {
  try {
    return Object.fromEntries(Object.entries(JSON.parse(raw) || {}).filter(([id, n]) => byId.has(id) && [0, 1, 2, 3].includes(n)))
  } catch { return {} }
}

// ——— Tính giờ ———
export const BLITZ = { seconds: 90, right: 6, skip: 5 }
export const blitzPoints = (level, combo) => ({ de: 10, vua: 15, kho: 20 })[level] + Math.min(5, combo) * 2
// Khởi động bằng câu dễ, càng về sau càng khó.
export function blitzQueue(random = Math.random) {
  const [easy, medium, hard] = levels.map(l => shuffle(packOf(l.id), random))
  return [...easy.splice(0, 5), ...shuffle([...easy.splice(0, 10), ...medium.splice(0, 10)], random), ...shuffle([...easy, ...medium, ...hard], random)]
}

// ——— Mỗi ngày ———
// Mỗi câu được đoán ba lần, đúng càng sớm càng nhiều điểm.
export const DAILY_REBUS = { picks: [['de', 2], ['vua', 2], ['kho', 1]], points: [10, 7, 4], total: 5 }

// ——— Phòng online ———
export const ROOM = { capacity: 8, rounds: [5, 10, 15], seconds: [20, 30, 45], reveal: 5 }
export const DEFAULT_ROOM = { rounds: 10, seconds: 30, level: 'mix', open: false }
export const cleanSettings = s => {
  const { rounds, seconds, level, open } = { ...DEFAULT_ROOM, ...s }
  return ROOM.rounds.includes(rounds) && ROOM.seconds.includes(seconds) && ['mix', ...levels.map(l => l.id)].includes(level) && typeof open === 'boolean'
    ? { rounds, seconds, level, open } : null
}
export function roomQueue({ rounds, level }, random = Math.random) {
  if (level !== 'mix') return shuffle(packOf(level), random).slice(0, rounds).map(p => p.id)
  // Trộn đều ba bậc, xếp từ dễ tới khó.
  const share = Math.floor(rounds / 3)
  const counts = [rounds - 2 * share, share, share]
  return levels.flatMap((l, i) => shuffle(packOf(l.id), random).slice(0, counts[i])).map(p => p.id)
}
// Đúng thì được 5 điểm, cộng tối đa 5 điểm theo thời gian còn lại.
export const roomPoints = (left, total) => 5 + Math.ceil(5 * Math.max(0, Math.min(1, left / total)))
// Số ô tự mở theo thời gian đã qua: sau nửa giờ mở một ô, sau ba phần tư mở thêm một ô. Không bao giờ mở hết.
export const autoOpen = (passed, total, cells) => Math.min(cells - 1, passed >= total * .75 ? 2 : passed >= total / 2 ? 1 : 0)

// Vị trí các mảnh gây nhiễu, để bỏ bớt khi xin gợi ý.
export function extraTiles(puzzle, tiles) {
  const need = unitsOf(puzzle).groups.flat()
  return tiles.flatMap((tile, i) => {
    const at = need.indexOf(tile)
    if (at < 0) return [i]
    need.splice(at, 1)
    return []
  })
}
