// Các màn thử thách Chơi đơn (Vượt màn) và màn mỗi ngày cho Bắn bi tuổi thơ.
import { CX, CY, RING_R, TARGET_R } from './rules.mjs'

const g = TARGET_R * 2.45

const COLORS = ['ruby', 'emerald', 'cobalt', 'amber', 'amethyst', 'teal', 'coral']
// Vẽ hình bằng toạ độ tính theo khoảng cách bi `g`, gốc ở tâm vòng.
const at = (...spots) => spots.map(([x, y], i) => ({ x: CX + x * g, y: CY + y * g, palette: COLORS[i % 7] }))
const ring = (n, r, turn = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n + turn) * Math.PI * 2 - Math.PI / 2
  return [Math.cos(a) * r, Math.sin(a) * r]
})
const brick = (x, y, w, h) => ({ x: CX + x, y: CY + y, w, h })
const sand = (x, y, r) => ({ x: CX + x, y: CY + y, r })
const make = (id, name, note, par, targets, obstacles = [], sands = []) =>
  ({ id, name, note, par, maxShots: par + 4 + (id > 28), targets: at(...targets), obstacles, sands })

const FIRST = [
  {
    id: 1,
    name: 'Sân đình buổi trưa',
    note: 'Ba viên bi thẳng hàng — thử cú bắn thẳng tâm đầu tiên.',
    par: 2,
    maxShots: 5,
    targets: [
      { x: CX, y: CY - g * 1.6, palette: 'emerald' },
      { x: CX, y: CY, palette: 'amber' },
      { x: CX, y: CY + g * 1.6, palette: 'cobalt' }
    ]
  },
  {
    id: 2,
    name: 'Tam giác tuổi thơ',
    note: 'Phá cụm tam giác để ăn liên tiếp 2–3 viên trong một cú.',
    par: 3,
    maxShots: 6,
    targets: [
      { x: CX, y: CY - g, palette: 'ruby' },
      { x: CX - g * 0.9, y: CY + g * 0.6, palette: 'emerald' },
      { x: CX + g * 0.9, y: CY + g * 0.6, palette: 'cobalt' },
      { x: CX, y: CY + g * 0.6, palette: 'amber' },
      { x: CX, y: CY - g * 2.1, palette: 'amethyst' }
    ]
  },
  {
    id: 3,
    name: 'Viên gạch chắn ngõ',
    note: 'Bấm lên vòng ngoài để chọn góc đặt bi, né viên gạch chắn.',
    par: 3,
    maxShots: 7,
    obstacles: [{ x: CX - 56, y: CY + 92, w: 112, h: 20 }],
    targets: [
      { x: CX - g * 1.2, y: CY - g * 0.6, palette: 'teal' },
      { x: CX + g * 1.2, y: CY - g * 0.6, palette: 'coral' },
      { x: CX, y: CY - g * 1.8, palette: 'amber' },
      { x: CX, y: CY + g * 0.5, palette: 'ruby' }
    ]
  },
  {
    id: 4,
    name: 'Bãi cát nắng gắt',
    note: 'Bi lăn qua vùng cát sẽ chậm lại rất nhanh — cần thêm lực!',
    par: 4,
    maxShots: 7,
    sands: [{ x: CX, y: CY + 45, r: 78 }],
    targets: [
      { x: CX - g * 1.6, y: CY - g, palette: 'cobalt' },
      { x: CX, y: CY - g * 1.4, palette: 'emerald' },
      { x: CX + g * 1.6, y: CY - g, palette: 'amber' },
      { x: CX - g * 0.8, y: CY + g * 0.8, palette: 'ruby' },
      { x: CX + g * 0.8, y: CY + g * 0.8, palette: 'amethyst' }
    ]
  },
  {
    id: 5,
    name: 'Đánh băng tường',
    note: 'Hai tường gạch che hai bên — tận dụng góc nảy thật khéo.',
    par: 4,
    maxShots: 8,
    obstacles: [
      { x: CX - 135, y: CY - 14, w: 22, h: 110 },
      { x: CX + 113, y: CY - 96, w: 22, h: 110 }
    ],
    targets: [
      { x: CX - g * 1.2, y: CY - g * 1.3, palette: 'emerald' },
      { x: CX + g * 1.2, y: CY - g * 1.3, palette: 'cobalt' },
      { x: CX, y: CY, palette: 'amber' },
      { x: CX - g * 1.2, y: CY + g * 1.3, palette: 'ruby' },
      { x: CX + g * 1.2, y: CY + g * 1.3, palette: 'teal' },
      { x: CX, y: CY - g * 2.2, palette: 'coral' }
    ]
  },
  {
    id: 6,
    name: 'Vòng hoa mai',
    note: '6 viên xếp đều quanh tâm, đánh chéo góc để ăn dây chuyền.',
    par: 4,
    maxShots: 8,
    targets: [
      { x: CX, y: CY, palette: 'amber' },
      ...[0, 1, 2, 3, 4, 5].map(i => ({
        x: CX + Math.cos((i * Math.PI) / 3) * g * 1.65,
        y: CY + Math.sin((i * Math.PI) / 3) * g * 1.65,
        palette: ['ruby', 'emerald', 'cobalt', 'amethyst', 'teal', 'coral'][i]
      }))
    ]
  },
  {
    id: 7,
    name: 'Cổng làng hẹp',
    note: 'Luồn bi qua khe giữa hai bức tường gạch.',
    par: 4,
    maxShots: 9,
    obstacles: [
      { x: CX - 140, y: CY + 76, w: 102, h: 20 },
      { x: CX + 38, y: CY + 76, w: 102, h: 20 }
    ],
    targets: [
      { x: CX, y: CY - g * 1.5, palette: 'ruby' },
      { x: CX - g * 1.1, y: CY - g * 0.3, palette: 'emerald' },
      { x: CX + g * 1.1, y: CY - g * 0.3, palette: 'cobalt' },
      { x: CX - g * 2.1, y: CY + g * 0.5, palette: 'amber' },
      { x: CX + g * 2.1, y: CY + g * 0.5, palette: 'amethyst' },
      { x: CX, y: CY + g * 0.7, palette: 'teal' }
    ]
  },
  {
    id: 8,
    name: 'Hai đồi cát',
    note: 'Cát dày hai bên vòng — giữ lực vừa đủ để bi cái không chết vòng.',
    par: 5,
    maxShots: 9,
    sands: [
      { x: CX - 85, y: CY, r: 62 },
      { x: CX + 85, y: CY, r: 62 }
    ],
    targets: [
      { x: CX - g * 2.1, y: CY - g * 0.6, palette: 'emerald' },
      { x: CX - g * 2.1, y: CY + g * 0.6, palette: 'cobalt' },
      { x: CX + g * 2.1, y: CY - g * 0.6, palette: 'ruby' },
      { x: CX + g * 2.1, y: CY + g * 0.6, palette: 'amber' },
      { x: CX, y: CY - g * 1.8, palette: 'amethyst' },
      { x: CX, y: CY + g * 1.8, palette: 'teal' },
      { x: CX, y: CY, palette: 'coral' }
    ]
  },
  {
    id: 9,
    name: 'Thế trận chữ thập',
    note: '8 viên bi xếp chữ thập cùng hai gờ gạch chéo.',
    par: 5,
    maxShots: 10,
    obstacles: [
      { x: CX - 138, y: CY - 125, w: 72, h: 18 },
      { x: CX + 66, y: CY + 107, w: 72, h: 18 }
    ],
    targets: [
      { x: CX, y: CY, palette: 'amber' },
      { x: CX - g * 1.3, y: CY, palette: 'emerald' },
      { x: CX + g * 1.3, y: CY, palette: 'cobalt' },
      { x: CX - g * 2.6, y: CY, palette: 'teal' },
      { x: CX + g * 2.6, y: CY, palette: 'coral' },
      { x: CX, y: CY - g * 1.3, palette: 'ruby' },
      { x: CX, y: CY + g * 1.3, palette: 'amethyst' },
      { x: CX, y: CY - g * 2.5, palette: 'emerald' },
      { x: CX, y: CY + g * 2.5, palette: 'cobalt' }
    ]
  },
  {
    id: 10,
    name: 'Vua bắn bi xóm nhỏ',
    note: 'Trận chung kết: 10 viên bi, gạch chắn và bãi cát — dọn sạch sân!',
    par: 6,
    maxShots: 11,
    obstacles: [
      { x: CX - 148, y: CY - 10, w: 20, h: 86 },
      { x: CX + 128, y: CY - 76, w: 20, h: 86 }
    ],
    sands: [{ x: CX, y: CY, r: 58 }],
    targets: [
      { x: CX, y: CY, palette: 'amber' },
      { x: CX - g * 1.4, y: CY - g * 1.2, palette: 'ruby' },
      { x: CX + g * 1.4, y: CY - g * 1.2, palette: 'emerald' },
      { x: CX - g * 1.4, y: CY + g * 1.2, palette: 'cobalt' },
      { x: CX + g * 1.4, y: CY + g * 1.2, palette: 'amethyst' },
      { x: CX, y: CY - g * 2.3, palette: 'teal' },
      { x: CX, y: CY + g * 2.3, palette: 'coral' },
      { x: CX - g * 2.5, y: CY, palette: 'amber' },
      { x: CX + g * 2.5, y: CY, palette: 'ruby' },
      { x: CX, y: CY - g * 1.1, palette: 'cobalt' }
    ]
  }
]

export const LEVELS = [...FIRST,
  make(11, 'Hai hàng dọc', 'Bắn dọc theo hàng để viên sau đẩy viên trước.', 4, [[-1, -2], [-1, 0], [-1, 2], [1, -2], [1, 0], [1, 2]]),
  make(12, 'Mũi tên', 'Đầu mũi tên chỉ sẵn hướng bắn.', 4, [[0, -2.6], [-1, -1.4], [1, -1.4], [-2, -.2], [2, -.2], [0, .4], [0, 1.8]]),
  make(13, 'Vòng nhẫn', 'Giữa sân trống trơn, bi nằm sát mép vòng.', 4, ring(8, 3.4)),
  make(14, 'Bức tường giữa sân', 'Tường chắn ngang, phải bắn từ hai phía.', 4, [[-2, -1.6], [0, -1.6], [2, -1.6], [-2, 1.6], [0, 1.6], [2, 1.6]], [brick(-100, -9, 200, 18)]),
  make(15, 'Ốc đảo', 'Năm viên nằm gọn trên cát, cần cú bắn thật mạnh.', 3, [[0, 0], ...ring(4, 1.5)], [], [sand(0, 0, 80)]),
  make(16, 'Bậc thang', 'Bi xếp chéo từng bậc, canh góc 45 độ.', 4, [[-2.4, 2.4], [-1.2, 1.2], [0, 0], [1.2, -1.2], [2.4, -2.4], [-2, -1.6], [2, 1.6]]),
  make(17, 'Bốn góc nhà', 'Mỗi góc có một viên gạch che bi.', 4, ring(4, 2.6, .125).concat([[0, 0]]), [brick(-138, -8, 60, 16), brick(78, -8, 60, 16)]),
  make(18, 'Chuỗi hạt', 'Bi nối đuôi nhau thành hàng ngang.', 3, [-3, -2, -1, 0, 1, 2, 3].map(x => [x * 1.1, Math.sin(x) * .8])),
  make(19, 'Hồ cát trên', 'Nửa sân trên là cát, bi lăn chậm hẳn.', 4, [[-1.6, -2], [0, -2.6], [1.6, -2], [-1.6, 1.4], [0, 2], [1.6, 1.4]], [], [sand(0, -90, 70)]),
  make(20, 'Hoa tám cánh', 'Đánh vào cánh hoa, đừng nhắm nhụy.', 4, [[0, 0], ...ring(8, 2.6)]),
  make(21, 'Ngõ cụt', 'Ba bức tường quây lại, chỉ còn một lối vào.', 3, [[-1, -.6], [0, -.6], [1, -.6], [0, .8]], [brick(-86, -66, 172, 16), brick(-102, -66, 16, 120), brick(86, -66, 16, 120)]),
  make(22, 'Đồng hồ cát', 'Hai tam giác chụm đỉnh vào nhau.', 4, [[-1.6, -2.4], [0, -2.4], [1.6, -2.4], [0, -1], [0, 1], [-1.6, 2.4], [0, 2.4], [1.6, 2.4]]),
  make(23, 'Hàng rào thưa', 'Lách bi qua ba khe gạch.', 4, [[-2.2, -1.4], [0, -1.8], [2.2, -1.4], [-1.2, -3], [1.2, -3]], [brick(-130, 8, 54, 16), brick(-27, 8, 54, 16), brick(76, 8, 54, 16)]),
  make(24, 'Ba đụn cát', 'Mỗi đụn cát giữ hai viên bi.', 4, ring(3, 2.4).flatMap(([x, y]) => [[x - .55, y], [x + .55, y]]), [], ring(3, 2.4).map(([x, y]) => sand(x * g, y * g, 42))),
  make(25, 'Vòng trong vòng', 'Phá vòng ngoài trước rồi mới tới vòng trong.', 5, [...ring(4, 1.3), ...ring(6, 3.2, .05)]),
  make(26, 'Chữ Z', 'Theo nét chữ mà bắn.', 4, [[-2, -2.2], [0, -2.2], [2, -2.2], [.8, -.8], [-.8, .8], [-2, 2.2], [0, 2.2], [2, 2.2]]),
  make(27, 'Cánh cửa xoay', 'Bốn viên gạch xoay quanh tâm, đường nào cũng lệch.', 5, [[0, 0], ...ring(4, 3, .125)], [brick(-7, -96, 14, 34), brick(62, -7, 34, 14), brick(-7, 62, 14, 34), brick(-96, -7, 34, 14)]),
  make(28, 'Sa mạc', 'Cát phủ khắp sân, bắn hết lực!', 5, [[0, 0], ...ring(5, 2.2)], [], [sand(0, 0, 120)]),
  make(29, 'Hai xóm', 'Hai nhóm bi cách nhau một bức tường.', 6, [[-2.4, -1], [-2.4, 1], [-1.4, 0], [2.4, -1], [2.4, 1], [1.4, 0], [0, -3], [0, 3]], [brick(-9, -60, 18, 120)]),
  make(30, 'Bàn cờ', 'Chín viên đều tăm tắp.', 4, [-1.8, 0, 1.8].flatMap(x => [-1.8, 0, 1.8].map(y => [x, y]))),
  make(31, 'Con sông', 'Dòng cát chảy ngang chia đôi sân.', 4, [[-2, -1.8], [0, -2.4], [2, -1.8], [-2, 1.8], [0, 2.4], [2, 1.8], [0, 0]], [], [sand(-95, 0, 38), sand(-32, 0, 38), sand(32, 0, 38), sand(95, 0, 38)]),
  make(32, 'Pháo đài', 'Gạch ở bốn góc, bi nấp bên trong.', 4, [[0, 0], ...ring(6, 1.7)], [brick(-108, -92, 44, 16), brick(64, -92, 44, 16), brick(-108, 76, 44, 16), brick(64, 76, 44, 16)]),
  make(33, 'Xoắn ốc', 'Bi xoáy từ tâm ra ngoài.', 4, Array.from({ length: 9 }, (_, i) => [Math.cos(i * 1.1 + 1.1) * (.76 + i * .36), Math.sin(i * 1.1 + 1.1) * (.76 + i * .36)])),
  make(34, 'Bão cát', 'Cát, gạch và mười viên bi rải rác.', 6, [...ring(6, 3.1), ...ring(4, 1.4, .125)], [brick(-140, -8, 44, 16), brick(96, -8, 44, 16)], [sand(0, 0, 56)]),
  make(35, 'Huyền thoại sân đình', 'Màn cuối kinh điển: mười một viên, tường và cát đủ cả.', 6, [[0, 0], ...ring(5, 1.6), ...ring(5, 3.2, .1)], [brick(-150, -70, 18, 60), brick(132, 10, 18, 60)], [sand(0, 95, 46)]),
  make(36, 'Cổng thành đôi', 'Hai cánh cổng gạch che lối vào — lách khe giữa hoặc đánh băng.', 5, [[-1.6, -1.6], [1.6, -1.6], [0, -2.6], [-1.6, 1.6], [1.6, 1.6], [0, 0], [0, 2.6]], [brick(-96, -10, 68, 20), brick(28, -10, 68, 20)]),
  make(37, 'Hẻm núi chữ H', 'Ba bức tường tạo thành hẻm chữ H — chọn góc đặt bi thật chuẩn.', 5, [[-3.1, -1.2], [-3.1, 1.2], [0, -2.5], [0, 2.5], [3.1, -1.2], [3.1, 1.2], [0, -1.3], [0, 1.3]], [brick(-72, -62, 16, 124), brick(56, -62, 16, 124), brick(-56, -8, 112, 16)]),
  make(38, 'Vòng cát xoáy', 'Bốn bãi cát bao quanh tâm — đánh mạnh tay kẻo hụt lực.', 5, [[0, 0], ...ring(8, 2.3)], [], [sand(-72, -72, 42), sand(72, -72, 42), sand(-72, 72, 42), sand(72, 72, 42)]),
  make(39, 'Tam giác hộ vệ', 'Ba viên gạch dựng thành khiên bảo vệ cụm bi giữa sân.', 6, [[0, 0], ...ring(3, 1.15), ...ring(6, 2.55, .08)], [brick(-44, -126, 88, 16), brick(-138, 66, 60, 16), brick(78, 66, 60, 16)], [sand(0, 0, 44)]),
  make(40, 'Đại hội sân trường', 'Thử thách tối thượng: 12 viên bi, 4 tường gạch và 2 bãi cát.', 7, [...ring(6, 1.5), ...ring(6, 3.1, .08)], [brick(-126, -78, 18, 62), brick(108, -78, 18, 62), brick(-126, 16, 18, 62), brick(108, 16, 18, 62)], [sand(-52, 0, 42), sand(52, 0, 42)])
]

// Màn mỗi ngày: dựng từ ngày (YYYY-MM-DD) nên ai mở hôm đó cũng gặp cùng một màn.
export function dailyLevel(day) {
  let state = 2166136261
  for (const c of day) state = Math.imul(state ^ c.charCodeAt(0), 16777619)
  const random = () => {
    state = Math.imul(state + 0x6D2B79F5 | 0, 1)
    let t = Math.imul(state ^ state >>> 15, 1 | state)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
  const count = 6 + Math.floor(random() * 4), spots = [], obstacles = [], sands = []
  const mirror = random() < .6 // Phần lớn các ngày có hình đối xứng cho đẹp mắt.
  const free = (x, y) => Math.hypot(x, y) < RING_R - TARGET_R * 1.6 && spots.every(s => Math.hypot(s[0] - x, s[1] - y) > g)
  for (let tries = 0; spots.length < count && tries < 400; tries++) {
    const a = random() * Math.PI * 2, r = Math.sqrt(random()) * (RING_R - TARGET_R * 1.6)
    const x = Math.round(Math.cos(a) * r), y = Math.round(Math.sin(a) * r)
    if (!free(x, y) || mirror && Math.abs(x) < g / 2 + 1) continue
    spots.push([x, y])
    if (mirror && spots.length < count) spots.push([-x, y])
  }
  const kind = Math.floor(random() * 4) // 0 sân trống, 1 gạch, 2 cát, 3 cả hai
  if (kind % 2) for (let tries = 0, want = 1 + Math.floor(random() * 2); obstacles.length < want && tries < 200; tries++) {
    const tall = random() < .5, w = tall ? 18 : 60 + Math.round(random() * 40), h = tall ? 60 + Math.round(random() * 40) : 18
    const x = Math.round((random() * 2 - 1) * 130 - w / 2), y = Math.round((random() * 2 - 1) * 130 - h / 2)
    const clear = spots.every(([sx, sy]) => sx < x - 22 || sx > x + w + 22 || sy < y - 22 || sy > y + h + 22)
    if (clear && obstacles.every(o => Math.abs(o.x - CX - x) + Math.abs(o.y - CY - y) > 110)) obstacles.push(brick(x, y, w, h))
  }
  if (kind > 1) sands.push(sand(Math.round((random() * 2 - 1) * 80), Math.round((random() * 2 - 1) * 80), 45 + Math.round(random() * 25)))
  const par = Math.ceil(spots.length * .6)
  return {
    id: day, name: 'Màn ngày ' + day.slice(8) + '/' + day.slice(5, 7), note: 'Mỗi ngày một màn mới, chơi lại bao nhiêu lần cũng được.',
    par, maxShots: par + 5, obstacles, sands,
    targets: spots.map(([x, y], i) => ({ x: CX + x, y: CY + y, palette: COLORS[i % 7] }))
  }
}
