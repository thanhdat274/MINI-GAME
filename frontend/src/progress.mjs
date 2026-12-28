// Tiến trình chung của cả trang, dùng cho máy chủ và giao diện: cấp độ, nhiệm vụ mỗi ngày, tên các trò.
import { dayOf, dayStart, streakOf, streakStars, weekStart } from './games/ship/progress.mjs'
import { XP, levelOf, xpFor } from './hall/levels.mjs'
export { XP, levelOf, xpFor }
export { dayOf, dayStart, streakOf, streakStars, weekStart }

// Kinh nghiệm mỗi ván giống bảng xếp hạng. Cấp chung của trang cộng mọi trò, mỗi ngày tối đa DAY_CAP để không ai cày một trò lấy hạng.
export const DAY_CAP = 600

const titles = [[1, '🌱', 'Tân binh'], [3, '🎈', 'Tay chơi'], [6, '🎯', 'Cao thủ'], [10, '🔥', 'Siêu sao'], [15, '💎', 'Huyền thoại'], [25, '👑', 'Vua trò chơi']]
export const titleOf = level => {
  const [, icon, name] = titles.findLast(([from]) => level >= from)
  return { icon, name }
}

export const GAMES = {
  memory: { name: 'Lật ảnh', icon: '🃏', path: 'lat-anh' },
  caro: { name: 'Cờ caro', icon: '❌', path: 'co-caro' },
  mandarin: { name: 'Ô ăn quan', icon: '🪨', path: 'o-an-quan' },
  marbles: { name: 'Bắn bi', icon: '🔮', path: 'ban-bi' },
  chain: { name: 'Nối từ', icon: '💬', path: 'noi-tu' },
  ship: { name: 'Bắn tàu', icon: '🚢', path: 'ban-tau' },
  ludo: { name: 'Cờ cá ngựa', icon: '🐴', path: 'ca-ngua-2d' },
  chess: { name: 'Cờ vua', icon: '♞', path: 'co-vua-2d' },
  xiangqi: { name: 'Cờ tướng', icon: '🐘', path: 'co-tuong' },
  sudoku: { name: 'Sudoku', icon: '🔢', path: 'sudoku' },
  snake: { name: 'Rắn săn mồi', icon: '🐍', path: 'ran-san-moi' },
  bomb: { name: 'Đặt bom mê cung', icon: '💣', path: 'dat-bom' },
  rebus: { name: 'Đuổi hình bắt chữ', icon: '🖼️', path: 'duoi-hinh-bat-chu' },
  tug: { name: 'Kéo co', icon: '🪢', path: 'keo-co' },
  daily: { name: 'Thử thách ngày', icon: '📅', path: 'thu-thach' }
}
export const roomLink = (game, code) => `/${GAMES[game].path}?${game === 'chain' ? 'room' : 'phong'}=${code}`

// Mỗi dòng: { src, res: -1|0|1, online }
const count = test => rows => rows.filter(test).length
const missions = [
  { key: 'variety', label: 'Chơi 2 trò khác nhau', goal: 2, value: rows => new Set(rows.map(r => r.src)).size },
  { key: 'win', label: 'Thắng 2 ván', goal: 2, value: count(r => r.res === 1 && r.src !== 'daily') },
  { key: 'online', label: 'Chơi 1 ván online với người khác', goal: 1, value: count(r => r.online) },
  { key: 'three', label: 'Chơi xong 3 ván', goal: 3, value: count(r => r.src !== 'daily') },
  { key: 'brain', label: 'Chơi 1 ván Lật ảnh hoặc Nối từ', goal: 1, value: count(r => r.src === 'memory' || r.src === 'chain') },
  { key: 'board', label: 'Chơi 1 ván cờ bất kỳ', goal: 1, value: count(r => ['caro', 'chess', 'xiangqi', 'ludo'].includes(r.src)) }
]
const daily = { key: 'daily', label: 'Làm 1 thử thách mỗi ngày', goal: 1, value: count(r => r.src === 'daily') }
// Thử thách luôn có mặt, hai nhiệm vụ còn lại đổi theo ngày.
export const missionsOf = day => [daily, ...[0, 1].map(n => missions[(day * 2 + n) % missions.length])]

export const DAILY = {
  mate: { name: 'Chiếu hết sau 2 nước', icon: '♛', about: 'Tìm đúng nước đầu tiên. Đi sai là hết lượt.' },
  xiangqi: { name: 'Cờ thế Cờ tướng', icon: '🐘', about: 'Đỏ đi trước chiếu bí trong 1 nước. Đi sai là hết lượt.' },
  memory: { name: 'Lật ảnh 8 cặp', icon: '🃏', about: 'Cùng một bàn cho mọi người. Càng ít lượt càng cao hạng.' },
  words: { name: 'Nối từ 90 giây', icon: '💬', about: 'Cùng một từ mở đầu. Nối được càng nhiều càng tốt.' },
  rebus: { name: 'Đuổi hình 5 câu', icon: '🖼️', about: 'Cùng năm hình cho mọi người. Đoán đúng ngay lần đầu được nhiều điểm nhất.' }
}
export const WORD_SECONDS = 90
export const PARTY_GAMES = ['caro', 'mandarin', 'chess', 'xiangqi', 'ship', 'ludo', 'chain']
export const PARTY_POINTS = { win: 3, draw: 1, bye: 1 }

export function scoreText(kind, { score, seconds }) {
  const time = seconds >= 60 ? `${Math.floor(seconds / 60)} phút ${seconds % 60} giây` : `${seconds} giây`
  if (kind === 'mate' || kind === 'xiangqi') return score ? 'Giải đúng · ' + time : 'Chưa giải được'
  if (kind === 'memory') return `${-score} lượt · ${time}`
  if (kind === 'rebus') return `${score}/50 điểm · ${time}`
  return score + ' từ'
}
