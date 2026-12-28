// 10 màn thử thách Chơi đơn (Vượt màn) cho Bắn bi tuổi thơ.
import { CX, CY, TARGET_R } from './rules.mjs'

const g = TARGET_R * 2.45

export const LEVELS = [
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
