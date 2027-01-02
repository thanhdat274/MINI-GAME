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
  bida: { name: 'Bida 8 bóng', icon: '🎱', path: 'bida-8-bong' },
  prism: { name: 'UNO', icon: '🎴', path: 'UNO' },
  guess: { name: 'Đoán từ', icon: '🔤', path: 'doan-tu' },
  stars: { name: '2048', icon: '🔢', path: '2048' },
  mines: { name: 'Dò mìn', icon: '💣', path: 'do-min' },
  link: { name: 'Nối hình', icon: '🧩', path: 'noi-hinh' },
  escape: { name: 'Giải mã căn phòng', icon: '🔐', path: 'giai-ma-can-phong' },
  sokoban: { name: 'Đẩy thùng vào kho', icon: '📦', path: 'day-thung-vao-kho' },
  memory: { name: 'Lật ảnh', icon: '🃏', path: 'lat-anh' },
  caro: { name: 'Cờ caro', icon: '❌', path: 'co-caro' },
  reversi: { name: 'Cờ lật', icon: '⚫', path: 'co-lat' },
  mandarin: { name: 'Ô ăn quan', icon: '🪨', path: 'o-an-quan' },
  typhu: { name:'Cờ tỷ phú', icon:'🏘️', path:'co-ty-phu' },
  marbles: { name: 'Bắn bi', icon: '🔮', path: 'ban-bi' },
  bowling: { name: 'Bowling', icon: '🎳', path: 'bowling' },
  archery: { name: 'Bắn cung', icon: '🏹', path: 'ban-cung' },
  chain: { name: 'Nối từ', icon: '💬', path: 'noi-tu' },
  ship: { name: 'Bắn tàu', icon: '🚢', path: 'ban-tau' },
  ludo: { name: 'Cờ cá ngựa', icon: '🐴', path: 'ca-ngua' },
  chess: { name: 'Cờ vua', icon: '♞', path: 'co-vua' },
  xiangqi: { name: 'Cờ tướng', icon: '🐘', path: 'co-tuong' },
  sudoku: { name: 'Sudoku', icon: '🔢', path: 'sudoku' },
  snake: { name: 'Rắn săn mồi', icon: '🐍', path: 'ran-san-moi' },
  bomb: { name: 'Đặt bom mê cung', icon: '💣', path: 'dat-bom' },
  rebus: { name: 'Đuổi hình bắt chữ', icon: '🖼️', path: 'duoi-hinh-bat-chu' },
  tug: { name: 'Kéo co', icon: '🪢', path: 'keo-co' },
  chicken: { name: 'Bắn gà vũ trụ', icon: '🐔', path: 'ban-ga' },
  claw: { name:'Gắp thú bông 3D', icon:'🧸', path:'gap-thu-bong-3d' },
  auction: { name:'Đấu giá kho hàng bí ẩn', icon:'📦', path:'dau-gia-kho-hang-bi-an' },
  park: { name:'Quản lý công viên giải trí', icon:'🎡', path:'quan-ly-cong-vien-giai-tri' },
  climb: { name:'Leo núi nối dây 3D', icon:'🧗', path:'leo-nui-noi-day' },
  pirates: { name:'Hải tặc săn kho báu 3D', icon:'🏴‍☠️', path:'hai-tac-san-kho-bau' },
  pets: { name:'Thu phục thú cưng', icon:'🐾', path:'thu-phuc-thu-cung' },
  badminton: { name:'Cầu lông siêu cấp', icon:'🏸', path:'cau-long-sieu-cap' },
  siege: {name:'Máy bắn đá công thành',icon:'🏰',path:'may-ban-da'},
  rail: {name:'Điều phối đường sắt 3D',icon:'🚂',path:'dieu-phoi-duong-sat'},
  robot: {name:'Đấu trường robot 3D',icon:'🤖',path:'dau-truong-robot-3d'},
  blind: {name:'Bịt mắt chỉ đường 3D',icon:'🧭',path:'bit-mat-chi-duong-3d'},
  dodge: {name:'Đại chiến bóng né 3D',icon:'☄️',path:'dai-chien-bong-ne-3d'},
  volley: {name:'Bóng chuyền bãi biển 3D',icon:'🏐',path:'bong-chuyen-bai-bien-3d'},
  submarine: {name:'Tàu ngầm gặp nạn 3D',icon:'🚢',path:'tau-ngam-gap-nan-3d'},
  rescue: {name:'Biệt đội cứu hỏa 3D',icon:'🚒',path:'biet-doi-cuu-hoa-3d'},
  moving: {name:'Chuyển nhà siêu quậy 3D',icon:'🚚',path:'chuyen-nha'},
  bridge: {name:'Kỹ sư xây cầu 3D',icon:'🌉',path:'xay-cau'},
  timber: { name:'Rút gỗ 3D', icon:'🪵', path:'rut-go' },
  festival: { name:'Đại hội mini game', icon:'🎪', path:'dai-hoi-mini-game' },
  loto: { name:'Lô tô', icon:'🎱', path:'lo-to' },
  tienlen: { name:'Tiến lên & Sâm lốc', icon:'🃏', path:'tien-len' },
  mind: { name:'Thần giao cách cảm', icon:'🧠', path:'than-giao-cach-cam' },
  relay: { name:'Tam sao thất bản', icon:'🖍️', path:'tam-sao-that-ban' },
  detective: { name:'Thám tử phá án 3D', icon:'🔎', path:'tham-tu-pha-an-3d' },
  defuse: { name:'Biệt đội gỡ bom', icon:'⏱️', path:'biet-doi-go-bom' },
  lion: { name:'Múa lân ngày Tết', icon:'🧧', path:'mua-lan-ngay-tet' },
  haunt: { name:'Trường học ma ám 3D', icon:'👻', path:'truong-hoc-ma-am-3d' },
  spot: { name:'Tìm điểm khác biệt', icon:'🔍', path:'tim-diem-khac-biet' },
  beat: { name:'Đại chiến âm nhạc', icon:'🎧', path:'dai-chien-am-nhac' },
  props: { name:'Trốn tìm hóa vật 3D', icon:'🌵', path:'tron-tim-hoa-vat-3d' },
  chase: { name:'Cảnh sát bắt cướp', icon:'🚓', path:'canh-sat-bat-cuop' },
  stick: { name:'Đấu trường người que', icon:'🥊', path:'dau-truong-nguoi-que' },
  moto: { name:'Đua xe địa hình', icon:'🏍️', path:'dua-xe-dia-hinh' },
  dash: { name:'Vượt chướng ngại vật 3D', icon:'🏃', path:'vuot-chuong-ngai-vat-3d' },
  ink: { name:'Đại chiến sơn màu 3D', icon:'🎨', path:'dai-chien-son-mau-3d' },
  penguin: { name:'Chim cánh cụt đẩy nhau', icon:'🐧', path:'chim-canh-cut-day-nhau' },
  color: { name:'Tô màu theo số', icon:'🖌️', path:'to-mau-theo-so' },
  wolves: { name: 'Ma sói', icon: '🐺', path: 'ma-soi' },
  fishing: { name: 'Câu cá thư giãn', icon: '🎣', path: 'cau-ca-thu-gian' },
  tower: { name: 'Thủ thành', icon: '🏰', path: 'thu-thanh' },
  hotel: { name: 'Quản lý khách sạn', icon: '🏨', path: 'quan-ly-khach-san' },
  kitchen: { name: 'Nhà hàng tốc độ', icon: '🍳', path: 'nha-hang-toc-do' },
  race: { name: 'Đua xe mini 3D', icon: '🏎️', path: 'dua-xe-mini-3d' },
  zombie: { name: 'Sinh tồn Zombie', icon: '🧟', path: 'sinh-ton-zombie' },
  football: { name: 'Bóng đá đầu to', icon: '⚽', path: 'bong-da-dau-to' },
  orchard: { name: 'Thả trái cây', icon: '🍉', path: 'tha-trai-cay' },
  ocean: { name: 'Cá lớn nuốt cá bé', icon: '🐟', path: 'ca-lon-nuot-ca-be' },
  blocks: { name: 'Xếp gạch', icon: '🧱', path: 'xep-gach' },
  danhchuyen: { name: 'Đánh chuyền', icon: '🥢', path: 'danh-chuyen' },
  dacau: { name: 'Đá cầu', icon: '🪶', path: 'da-cau' },
  nemlon: { name: 'Ném lon tuổi thơ', icon: '🥫', path: 'nem-lon' },
  covay: { name: 'Cờ vây mini', icon: '⚪', path: 'co-vay' },
  xidach: { name: 'Xì dách', icon: '🂡', path: 'xi-dach' },
  dicewars: { name: 'Chiếm lãnh thổ', icon: '🎲', path: 'chiem-lanh-tho' },
  deckrogue: { name: 'Hành trình thẻ bài', icon: '🗡️', path: 'hanh-trinh-the-bai' },
  watersort: { name: 'Rót nước phân màu', icon: '🧪', path: 'rot-nuoc-phan-mau' },
  rushhour: { name: 'Giải cứu kẹt xe', icon: '🚗', path: 'giai-cuu-ket-xe' },
  mahjong: { name: 'Mạt chược xếp tầng', icon: '🀄', path: 'mat-chuoc-xep-tang' },
  flowfree: { name: 'Nối dòng màu', icon: '🌈', path: 'noi-dong-mau' },
  basketball: { name: 'Bóng rổ ném rổ', icon: '🏀', path: 'bong-ro' },
  breakout: { name: 'Phá gạch', icon: '🧱', path: 'pha-gach' },
  pinball: { name: 'Bắn bi sắt', icon: '🪩', path: 'ban-bi-sat' },
  crossword: { name: 'Giải ô chữ', icon: '✏️', path: 'giai-o-chu' },
  quiz: { name:'Rung chuông vàng', icon:'🔔', path:'rung-chuong-vang' },
  meowboom: { name:'Mèo nổ', icon:'🐱', path:'meo-no' },
  codenames: { name:'Mật danh', icon:'🕵️', path:'mat-danh' },
  baucua: { name: 'Bầu cua', icon: '🦀', path: 'bau-cua-tom-ca' },
  daily: { name: 'Thử thách ngày', icon: '📅', path: 'thu-thach' }
}
export const roomLink = (game, code) => `/${GAMES[game].path}?${game === 'chain' ? 'room' : 'phong'}=${code}`

// Dùng chung để màn hình gợi ý và máy chủ tính cùng một tập trò.
export const GAME_GROUPS = {
  puzzle: ['detective','defuse','spot','stars','mines','link','sudoku','memory','orchard','color','sokoban','escape','watersort','rushhour','mahjong','flowfree'],
  board: ['meowboom','caro','reversi','chess','xiangqi','ludo','ship','prism','typhu','wolves','tienlen','covay','xidach','dicewars','deckrogue'],
  folk: ['lion','tug','loto','marbles','mandarin','danhchuyen','dacau','nemlon','baucua'],
  action: ['haunt','claw','auction','park','climb','pirates','pets','badminton','siege','rail','robot','blind','dodge','volley','submarine','rescue','moving','bridge','timber','festival','beat','props','chase','stick','moto','dash','ink','penguin','bida','bomb','snake','archery','bowling','chicken','fishing','tower','hotel','kitchen','race','zombie','football','ocean','blocks','basketball','breakout','pinball'],
  word: ['quiz','codenames','mind','relay','guess','rebus','chain','crossword']
}
export const GAME_IDS = Object.keys(GAMES).filter(id=>id!=='daily')

// Mỗi dòng: { src, res: -1|0|1, online }
const count = test => rows => rows.filter(test).length
const missions = [
  { key: 'variety', label: 'Chơi 2 trò khác nhau', goal: 2, value: rows => new Set(rows.filter(r=>r.src!=='daily').map(r => r.src)).size },
  { key: 'win', label: 'Thắng 2 ván', goal: 2, value: count(r => r.res === 1 && r.src !== 'daily') },
  { key: 'online', label: 'Chơi 1 ván online với người khác', goal: 1, value: count(r => r.online) },
  { key: 'three', label: 'Chơi xong 3 ván', goal: 3, value: count(r => r.src !== 'daily') },
  { key: 'puzzle', label: 'Chơi 1 trò giải đố (2048, Dò mìn, Nối hình, Sudoku, Lật ảnh)', goal: 1, value: count(r => GAME_GROUPS.puzzle.includes(r.src)) },
  { key: 'board', label: 'Chơi 1 trò cờ hoặc bài (UNO, Caro, Cờ vua, Cờ tướng, Cá ngựa, Bắn tàu, Cờ tỷ phú)', goal: 1, value: count(r => GAME_GROUPS.board.includes(r.src)) },
  { key: 'folk', label: 'Chơi 1 trò dân gian (Kéo co, Lô tô, Bắn bi, Ô ăn quan)', goal: 1, value: count(r => GAME_GROUPS.folk.includes(r.src)) },
  { key: 'word', label: 'Chơi 1 trò chữ (Đoán từ, Đuổi hình, Nối từ)', goal: 1, value: count(r => GAME_GROUPS.word.includes(r.src)) },
  { key: 'action', label: 'Chơi 1 trò hành động (Đặt bom, Rắn săn mồi, Bắn gà, Bắn cung, Bowling)', goal: 1, value: count(r => GAME_GROUPS.action.includes(r.src)) }
]
const daily = { key: 'daily', label: 'Làm 1 thử thách mỗi ngày', goal: 1, value: count(r => r.src === 'daily') }
// Thử thách luôn có mặt, hai nhiệm vụ còn lại đổi theo ngày.
export const missionsOf = day => [daily, ...[0, 1].map(n => missions[(day * 2 + n) % missions.length])]

export const weeklyMissions = [
  { key: 'discover', label: 'Hoàn thành ván ở 4 trò khác nhau', goal: 4, value: rows => new Set(rows.filter(r=>r.src!=='daily').map(r=>r.src)).size },
  { key: 'victories', label: 'Thắng ở 3 trò khác nhau', goal: 3, value: rows => new Set(rows.filter(r=>r.src!=='daily' && r.res===1).map(r=>r.src)).size },
  { key: 'visits', label: 'Chơi vào 3 ngày khác nhau', goal: 3, value: rows => new Set(rows.map(r=>r.day)).size }
]

export const ACHIEVEMENTS = [
  { id: 'all_rounder', icon: '🎯', name: 'Đa tài', desc: 'Thắng ít nhất 1 ván ở 5 trò khác nhau', stars: 2, goal: 5, value: c => c.winningGames },
  { id: 'online_variety', icon: '🌏', name: 'Kết nối bốn phương', desc: 'Chơi online ở 4 trò khác nhau', stars: 2, goal: 4, value: c => c.onlineGames },
  { id: 'master_many', icon: '💎', name: 'Bộ ba sở trường', desc: 'Đạt cấp 5 ở 3 trò khác nhau', stars: 3, goal: 3, value: c => c.masters },
  { id: 'marathon', icon: '🏁', name: 'Bền bỉ', desc: 'Hoàn thành 100 ván trong kho', stars: 4, goal: 100, value: c => c.games },
  { id: 'first_win', icon: '🏅', name: 'Chiến thắng đầu tiên', desc: 'Thắng 1 ván ở bất kỳ trò nào', stars: 1, goal: 1, value: c => c.wins },
  { id: 'wins_10', icon: '🏆', name: 'Tay chơi quen mặt', desc: 'Thắng 10 ván trên toàn kho', stars: 2, goal: 10, value: c => c.wins },
  { id: 'wins_50', icon: '👑', name: 'Bậc thầy chiến thắng', desc: 'Thắng 50 ván trên toàn kho', stars: 3, goal: 50, value: c => c.wins },
  { id: 'explorer_3', icon: '🧭', name: 'Khám phá kho game', desc: 'Chơi ít nhất 3 trò khác nhau', stars: 1, goal: 3, value: c => c.distinct },
  { id: 'explorer_8', icon: '🗺️', name: 'Nhà thám hiểm', desc: 'Chơi ít nhất 8 trò khác nhau', stars: 2, goal: 8, value: c => c.distinct },
  { id: 'explorer_all', icon: '🌟', name: 'Khám phá 21 trò', desc: 'Hoàn thành ván ở 21 trò khác nhau', stars: 5, goal: 21, value: c => c.distinct },
  { id: 'collection_22', icon: '🌈', name: 'Chinh phục kho game', desc: 'Hoàn thành ván ở 22 trò khác nhau', stars: 3, goal: 22, value: c => c.distinct },
  { id: 'online_5', icon: '🌐', name: 'Gặp gỡ bạn chơi', desc: 'Hoàn thành 5 ván online', stars: 2, goal: 5, value: c => c.online },
  { id: 'streak_3', icon: '🔥', name: 'Giữ lửa 3 ngày', desc: 'Chơi liên tiếp 3 ngày', stars: 1, goal: 3, value: c => c.streak },
  { id: 'streak_7', icon: '⚡', name: 'Tuần lễ rực lửa', desc: 'Chơi liên tiếp 7 ngày', stars: 3, goal: 7, value: c => c.streak },
  { id: 'social_3', icon: '🤝', name: 'Vòng bạn thân', desc: 'Kết bạn với 3 người chơi', stars: 1, goal: 3, value: c => c.friends },
  { id: 'master_5', icon: '🎓', name: 'Tinh thông một trò', desc: 'Đạt cấp 5 ở ít nhất 1 trò', stars: 2, goal: 5, value: c => c.maxLevel },
  { id: 'daily_5', icon: '📅', name: 'Chăm chỉ mỗi ngày', desc: 'Hoàn thành 5 lần Thử thách ngày', stars: 2, goal: 5, value: c => c.dailyCount }
]

// Mã và mốc cố định để lần cập nhật sau không phát lại sao cũ.
const milestones = [
  ['games', 3, 1, 'Nhập cuộc', 'Hoàn thành 3 ván'],
  ['days', 3, 2, 'Bạn thân', 'Chơi vào 3 ngày khác nhau, không cần liên tiếp'],
  ['wins', 10, 1, 'Chinh phục', 'Thắng 10 ván']
]

export function achievementsOf(ctx) {
  return ACHIEVEMENTS.map(({ value, ...a }) => {
    const cur = Math.min(a.goal, Math.max(0, Number(value(ctx)) || 0))
    return { ...a, value: cur, done: cur >= a.goal }
  }).concat(GAME_IDS.flatMap(game => {
    const stats = ctx.byGame?.get(game)
    return milestones.map(([kind,goal,stars,title,desc]) => {
      const value = Math.min(goal,Number(stats?.[kind]) || 0)
      return { id: 'game_'+game+'_'+kind, game, kind, icon:GAMES[game].icon,
        name:title+' · '+GAMES[game].name, desc, stars, goal, value, done:value===goal }
    })
  }))
}

export const DAILY = {
  mate: { name: 'Chiếu hết sau 2 nước', icon: '♛', about: 'Tìm đúng nước đầu tiên. Đi sai là hết lượt.' },
  xiangqi: { name: 'Cờ thế Cờ tướng', icon: '🐘', about: 'Đỏ đi trước chiếu bí trong 1 nước. Đi sai là hết lượt.' },
  memory: { name: 'Lật ảnh 8 cặp', icon: '🃏', about: 'Cùng một bàn cho mọi người. Càng ít lượt càng cao hạng.' },
  words: { name: 'Nối từ 90 giây', icon: '💬', about: 'Cùng một từ mở đầu. Nối được càng nhiều càng tốt.' },
  rebus: { name: 'Đuổi hình 5 câu', icon: '🖼️', about: 'Cùng năm hình cho mọi người. Đoán đúng ngay lần đầu được nhiều điểm nhất.' },
  mines: { name: 'Dò mìn chung', icon: '💣', about: 'Cùng một bàn 9×12, 18 mìn, không cần đoán. Trúng mìn là hết lượt.' },
  sudoku: { name: 'Sudoku mỗi ngày', icon: '🔢', about: 'Cùng một đề cho mọi người, ai giải nhanh hơn thì xếp trên.' },
  nonogram: { name: 'Tranh số mỗi ngày', icon: '🧩', about: 'Cùng một tranh 10×10, không báo ô sai. Ai giải nhanh hơn thì xếp trên.' },
  crossword: { name: 'Ô chữ mỗi ngày', icon: '✏️', about: 'Cùng một bảng ô chữ. Mỗi lần mở gợi ý mất 1 trong 10 điểm.' },
  watersort: { name: 'Rót nước mỗi ngày', icon: '🧪', about: 'Cùng một bàn 7 màu. Càng ít bước càng cao hạng.' }
}
export const DAILY_MINES = { cols: 9, rows: 12, mines: 18 }
export const WORD_SECONDS = 90
export const PARTY_GAMES = ['caro', 'reversi', 'mandarin', 'marbles', 'chess', 'xiangqi', 'ship', 'ludo', 'chain', 'tug', 'rebus', 'bomb', 'prism', 'archery']
export const PARTY_PRESETS = [
  { id: 'party', icon: '🎉', name: 'Tiệc đông người', plan: ['rebus', 'tug', 'chain', 'bomb', 'prism'] },
  { id: 'mind', icon: '🧠', name: 'Đấu trí đỉnh cao', plan: ['caro', 'ship', 'chess'] },
  { id: 'folk', icon: '🪁', name: 'Sân trường tuổi thơ', plan: ['tug', 'marbles', 'mandarin', 'ludo'] }
]
export const PARTY_POINTS = { win: 3, draw: 1, bye: 1 }

// Hệ thống đấu hạng & mùa giải (theo tháng giờ Việt Nam UTC+7).
export const RANK_POINTS = { win: 25, draw: 8, loss: -10 }
export const RANKED_GAMES = ['caro', 'reversi', 'chess', 'xiangqi', 'ship', 'chain', 'prism', 'ludo', 'tug', 'rebus', 'bomb', 'marbles', 'mandarin', 'archery', 'bowling', 'typhu']
export const RANK_TIERS = [
  { id: 'bronze', name: 'Đồng', icon: '🥉', min: 0, stars: 1 },
  { id: 'silver', name: 'Bạc', icon: '🥈', min: 60, stars: 2 },
  { id: 'gold', name: 'Vàng', icon: '🥇', min: 150, stars: 3 },
  { id: 'platinum', name: 'Bạch kim', icon: '💠', min: 300, stars: 4 },
  { id: 'diamond', name: 'Kim cương', icon: '💎', min: 500, stars: 5 },
  { id: 'master', name: 'Cao thủ', icon: '👑', min: 800, stars: 8 }
]
export function rankOf(rp) {
  const pts = Math.max(0, Number(rp) || 0)
  const idx = RANK_TIERS.findLastIndex(t => pts >= t.min)
  const tier = RANK_TIERS[Math.max(0, idx)], next = RANK_TIERS[idx + 1] || null
  return { ...tier, rp: pts, next: next ? next.min : null, done: next ? pts - tier.min : 1, need: next ? next.min - tier.min : 1 }
}
export function eloTierOf(elo) {
  const e = Number(elo) || 0
  if (e >= 1800) return RANK_TIERS[5]
  if (e >= 1600) return RANK_TIERS[4]
  if (e >= 1400) return RANK_TIERS[3]
  if (e >= 1250) return RANK_TIERS[2]
  if (e >= 1100) return RANK_TIERS[1]
  return RANK_TIERS[0]
}
const VN_OFFSET = 7 * 3600000
export function seasonOf(now = Date.now()) {
  const d = new Date(now + VN_OFFSET)
  const y = d.getUTCFullYear(), m = d.getUTCMonth()
  const start = Date.UTC(y, m, 1) - VN_OFFSET
  const end = Date.UTC(y, m + 1, 1) - VN_OFFSET
  const id = `${y}-${String(m + 1).padStart(2, '0')}`
  return { id, label: `Mùa ${m + 1}/${y}`, start, end }
}
export const prevSeasonOf = (now = Date.now()) => seasonOf(seasonOf(now).start - 1000)

// Danh hiệu riêng theo từng trò chơi & hiệu ứng chiến thắng dùng chung.
export const GAME_TITLES = [
  { game: 'festival', wins: 5, icon: '🎪', name: 'Nhà vô địch đại hội' },
  { game: 'claw', wins: 5, icon: '🧸', name: 'Vua gắp thú' },
  { game: 'auction', wins: 5, icon: '🔨', name: 'Trùm đấu giá' },
  { game: 'park', wins: 5, icon: '🎡', name: 'Ông chủ công viên' },
  { game: 'climb', wins: 5, icon: '🧗', name: 'Nhà chinh phục đỉnh núi' },
  { game: 'pirates', wins: 5, icon: '🏴‍☠️', name: 'Vua hải tặc' },
  { game: 'pets', wins: 5, icon: '🐾', name: 'Bậc thầy thú cưng' },
  { game: 'badminton', wins: 5, icon: '🏸', name: 'Tay vợt sấm sét' },
  { game: 'siege', wins: 5, icon: '☄️', name: 'Tướng công thành' },
  { game: 'rail', wins: 5, icon: '🚂', name: 'Trưởng ga lão luyện' },
  { game: 'robot', wins: 5, icon: '🤖', name: 'Bá chủ sàn đấu' },
  { game: 'blind', wins: 5, icon: '🧭', name: 'Hoa tiêu tài ba' },
  { game: 'dodge', wins: 5, icon: '☄️', name: 'Cao thủ bóng né' },
  { game: 'volley', wins: 5, icon: '🏐', name: 'Vua lưới biển' },
  { game: 'submarine', wins: 5, icon: '🚢', name: 'Thuyền trưởng biển sâu' },
  { game: 'rescue', wins: 5, icon: '🚒', name: 'Đội trưởng cứu hỏa' },
  { game: 'moving', wins: 5, icon: '🚚', name: 'Vua dọn nhà' },
  { game: 'bridge', wins: 5, icon: '🌉', name: 'Kỹ sư trưởng' },
  { game: 'timber', wins: 5, icon: '🪵', name: 'Bàn tay vàng rút gỗ' },
  { game: 'loto', wins: 5, icon: '🎱', name: 'Vua hô Kinh' },
  { game: 'tienlen', wins: 5, icon: '🃏', name: 'Trùm chặt heo' },
  { game: 'mind', wins: 5, icon: '🧠', name: 'Đọc vị cả nhóm' },
  { game: 'relay', wins: 5, icon: '🖍️', name: 'Cây hài phòng vẽ' },
  { game: 'detective', wins: 5, icon: '🔎', name: 'Thám tử tài ba' },
  { game: 'defuse', wins: 5, icon: '⏱️', name: 'Chuyên gia đếm ngược' },
  { game: 'lion', wins: 5, icon: '🧧', name: 'Nghệ nhân múa lân' },
  { game: 'haunt', wins: 5, icon: '👻', name: 'Thợ săn ma' },
  { game: 'spot', wins: 5, icon: '🔍', name: 'Đôi mắt tinh tường' },
  { game:'quiz', wins:5, icon:'🔔', name:'Chuông vàng' },
  { game:'meowboom', wins:5, icon:'🐱', name:'Chín mạng' },
  { game:'codenames', wins:5, icon:'🕵️', name:'Giải mã' },
  { game: 'baucua', wins: 5, icon: '🦀', name: 'Vua đoán bầu cua' },
  { game: 'beat', wins: 5, icon: '🎧', name: 'Bậc thầy nhịp điệu' },
  { game: 'props', wins: 5, icon: '🌵', name: 'Bậc thầy ngụy trang' },
  { game: 'chase', wins: 5, icon: '🚓', name: 'Trùm phố đêm' },
  { game: 'stick', wins: 5, icon: '🥊', name: 'Võ sĩ người que' },
  { game: 'moto', wins: 5, icon: '🏍️', name: 'Tay đua địa hình' },
  { game: 'dash', wins: 5, icon: '🏃', name: 'Vua vượt chướng ngại' },
  { game: 'ink', wins: 5, icon: '🎨', name: 'Bậc thầy sơn màu' },
  { game: 'penguin', wins: 5, icon: '🐧', name: 'Chúa tể băng trôi' },
  { game: 'color', wins: 5, icon: '🖌️', name: 'Họa sĩ tí hon' },
  { game: 'wolves', wins: 5, icon: '🐺', name: 'Thợ săn sói' },
  { game: 'fishing', wins: 5, icon: '🎣', name: 'Cần thủ lão luyện' },
  { game: 'tower', wins: 5, icon: '🏰', name: 'Tướng giữ thành' },
  { game: 'hotel', wins: 5, icon: '🏨', name: 'Quản lý 5 sao' },
  { game: 'kitchen', wins: 5, icon: '🍳', name: 'Bếp trưởng' },
  { game: 'race', wins: 5, icon: '🏎️', name: 'Tay đua tốc độ' },
  { game: 'zombie', wins: 5, icon: '🧟', name: 'Người sống sót' },
  { game: 'football', wins: 5, icon: '⚽', name: 'Vua phá lưới' },
  { game: 'orchard', wins: 5, icon: '🍉', name: 'Vua trái cây' },
  { game: 'ocean', wins: 5, icon: '🐟', name: 'Chúa tể đại dương' },
  { game: 'blocks', wins: 5, icon: '🧱', name: 'Bậc thầy xếp gạch' },
  { game: 'danhchuyen', wins: 5, icon: '🥢', name: 'Tay chuyền thoăn thoắt' },
  { game: 'dacau', wins: 5, icon: '🪶', name: 'Chân vàng đá cầu' },
  { game: 'nemlon', wins: 5, icon: '🥫', name: 'Dép thần bách phát' },
  { game: 'covay', wins: 5, icon: '⚪', name: 'Kỳ thủ cờ vây' },
  { game: 'xidach', wins: 5, icon: '🂡', name: 'Thánh ngũ linh' },
  { game: 'dicewars', wins: 5, icon: '🎲', name: 'Bá chủ lãnh thổ' },
  { game: 'deckrogue', wins: 5, icon: '🗡️', name: 'Anh hùng thẻ bài' },
  { game: 'watersort', wins: 5, icon: '🧪', name: 'Nhà pha màu' },
  { game: 'rushhour', wins: 5, icon: '🚗', name: 'Cứu tinh bãi xe' },
  { game: 'mahjong', wins: 5, icon: '🀄', name: 'Cao thủ mạt chược' },
  { game: 'flowfree', wins: 5, icon: '🌈', name: 'Bậc thầy nối màu' },
  { game: 'basketball', wins: 5, icon: '🏀', name: 'Vua ném rổ' },
  { game: 'breakout', wins: 5, icon: '🧱', name: 'Kẻ phá gạch' },
  { game: 'pinball', wins: 5, icon: '🪩', name: 'Huyền thoại bi sắt' },
  { game: 'crossword', wins: 5, icon: '✏️', name: 'Từ điển sống' },
  { game: 'escape', wins: 5, icon: '🔐', name: 'Thám tử mở khóa' },
  { game: 'sokoban', wins: 5, icon: '📦', name: 'Thủ kho tài ba' },
  { game: 'link', wins: 3, icon: '🧩', name: 'Bậc thầy nối hình' },
  { game: 'memory', wins: 5, icon: '🃏', name: 'Trí nhớ siêu phàm' },
  { game: 'guess', wins: 5, icon: '🔤', name: 'Thám tử từ vựng' },
  { game: 'marbles', wins: 5, icon: '🔮', name: 'Tay bi sân trường' },
  { game: 'bida', wins: 5, icon: '🎱', name: 'Cao thủ bida' },
  { game: 'bowling', wins: 5, icon: '🎳', name: 'Vua strike' },
  { game: 'archery', wins: 5, icon: '🏹', name: 'Thần xạ thủ' },
  { game: 'ludo', wins: 5, icon: '🐴', name: 'Kỵ sĩ về đích' },
  { game: 'snake', wins: 5, icon: '🐍', name: 'Chúa tể săn mồi' },
  { game: 'caro', wins: 5, icon: '🎯', name: 'Tay cờ Caro' },
  { game: 'caro', wins: 25, icon: '👑', name: 'Kỳ thủ bất bại' },
  { game: 'reversi', wins: 5, icon: '⚪', name: 'Cao thủ Cờ lật' },
  { game: 'chess', wins: 5, icon: '♞', name: 'Đại kiện tướng' },
  { game: 'xiangqi', wins: 5, icon: '🐘', name: 'Kỳ vương Cờ tướng' },
  { game: 'prism', wins: 5, icon: '🎴', name: 'Vua bài UNO' },
  { game: 'ship', wins: 5, icon: '⚓', name: 'Đô đốc biển cả' },
  { game: 'chain', wins: 5, icon: '💬', name: 'Bậc thầy ngôn từ' },
  { game: 'stars', wins: 3, icon: '✨', name: 'Phù thủy 2048' },
  { game: 'sudoku', wins: 3, icon: '🧠', name: 'Trí tuệ Sudoku' },
  { game: 'mines', wins: 3, icon: '💣', name: 'Thợ gỡ mìn' },
  { game: 'rebus', wins: 5, icon: '🖼️', name: 'Vua đoán hình' },
  { game: 'tug', wins: 5, icon: '🪢', name: 'Lực sĩ kéo co' },
  { game: 'bomb', wins: 5, icon: '💥', name: 'Chuyên gia đặt bom' },
  { game: 'chicken', wins: 5, icon: '🐔', name: 'Phi công diệt gà' },
  { game: 'mandarin', wins: 5, icon: '🪨', name: 'Nghệ nhân Ô ăn quan' },
  { game: 'typhu', wins: 5, icon: '🏘️', name: 'Trùm địa ốc' }
]
export function gameTitlesOf(games = []) {
  const byGame = new Map(games.map(g => [g.game ?? g.src, Number(g.wins) || 0]))
  return GAME_TITLES.filter(t => (byGame.get(t.game) || 0) >= t.wins)
}
export const WIN_EFFECTS = [
  { id: 'default', name: 'Pháo giấy', icon: '🎉', burst: '🎉', stars: 0 },
  { id: 'stars', name: 'Mưa sao băng', icon: '⭐', burst: '⭐', stars: 10 },
  { id: 'fire', name: 'Lửa rồng', icon: '🔥', burst: '🔥', stars: 25 },
  { id: 'crown', name: 'Mưa vương miện', icon: '👑', burst: '👑', stars: 45 },
  { id: 'rainbow', name: 'Cầu vồng', icon: '🌈', burst: '🌈', stars: 70 }
]

export function scoreText(kind, { score, seconds }) {
  const time = seconds >= 60 ? `${Math.floor(seconds / 60)} phút ${seconds % 60} giây` : `${seconds} giây`
  if (kind === 'mate' || kind === 'xiangqi') return score ? 'Giải đúng · ' + time : 'Chưa giải được'
  if (kind === 'memory') return `${-score} lượt · ${time}`
  if (kind === 'rebus') return `${score}/50 điểm · ${time}`
  if (kind === 'mines') return score === 90 ? 'Dò sạch · ' + time : `Mở ${score}/90 ô`
  if (kind === 'crossword') return `${score}/10 điểm · ${time}`
  if (kind === 'watersort') return `${-score} bước · ${time}`
  if (kind === 'sudoku' || kind === 'nonogram') return 'Giải xong · ' + time
  return score + ' từ'
}
