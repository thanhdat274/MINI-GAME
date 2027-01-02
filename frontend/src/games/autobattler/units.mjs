// Danh sách 12 tướng và 6 tộc/hệ cho Cờ tự động mini.
// Mỗi tướng có đúng 2 tộc/hệ; mỗi tộc/hệ xuất hiện ở đúng 4 tướng để mốc 2/4 luôn đạt được.

export const STAR_MULTIPLIER = {
  1: 1,
  2: 1.8,
  3: 3.2,
}

export const TRAITS = {
  'Hiệp sĩ': {
    id: 'Hiệp sĩ',
    icon: '🛡️',
    short: '+Giáp',
    tiers: [2, 4],
    desc: ['Giảm 20% sát thương nhận vào', 'Giảm 40% sát thương nhận vào'],
    values: [0.2, 0.4],
  },
  'Cung thủ': {
    id: 'Cung thủ',
    icon: '🏹',
    short: '+Tốc đánh',
    tiers: [2, 4],
    desc: ['+25% tốc độ đánh', '+55% tốc độ đánh'],
    values: [0.25, 0.55],
  },
  'Pháp sư': {
    id: 'Pháp sư',
    icon: '✨',
    short: '+Phép',
    tiers: [2, 4],
    desc: ['+22% sát thương phép', '+48% sát thương phép'],
    values: [0.22, 0.48],
  },
  'Sát thủ': {
    id: 'Sát thủ',
    icon: '🗡️',
    short: '+Chí mạng',
    tiers: [2, 4],
    desc: ['25% chí mạng (×1.6)', '50% chí mạng (×1.85)'],
    values: [
      { chance: 0.25, mult: 1.6 },
      { chance: 0.5, mult: 1.85 },
    ],
  },
  'Thú tộc': {
    id: 'Thú tộc',
    icon: '🐾',
    short: '+Máu',
    tiers: [2, 4],
    desc: ['+20% máu tối đa', '+45% máu tối đa'],
    values: [0.2, 0.45],
  },
  'Hỏa tộc': {
    id: 'Hỏa tộc',
    icon: '🔥',
    short: '+Đốt',
    tiers: [2, 4],
    desc: ['Đốt thêm 10 sát thương/đòn', 'Đốt thêm 24 sát thương/đòn'],
    values: [10, 24],
  },
}

export const TRAIT_ORDER = [
  'Hiệp sĩ',
  'Cung thủ',
  'Pháp sư',
  'Sát thủ',
  'Thú tộc',
  'Hỏa tộc',
]

export const UNITS = [
  // Giá 1 vàng (4 tướng)
  {
    id: 'gau-giap',
    name: 'Gấu Giáp',
    icon: '🐻',
    cost: 1,
    hp: 340,
    atk: 32,
    range: 1,
    speed: 0.75,
    traits: ['Thú tộc', 'Hiệp sĩ'],
    accent: '#8d6e63',
  },
  {
    id: 'cao-xa-thu',
    name: 'Cáo Xạ Thủ',
    icon: '🦊',
    cost: 1,
    hp: 210,
    atk: 38,
    range: 3,
    speed: 0.95,
    traits: ['Thú tộc', 'Cung thủ'],
    accent: '#ef6c00',
  },
  {
    id: 'ky-si-anh-sang',
    name: 'Kỵ Sĩ Sáng',
    icon: '🛡️',
    cost: 1,
    hp: 310,
    atk: 35,
    range: 1,
    speed: 0.8,
    traits: ['Hiệp sĩ', 'Pháp sư'],
    accent: '#f59e0b',
  },
  {
    id: 'tho-san',
    name: 'Thợ Săn',
    icon: '🎯',
    cost: 1,
    hp: 225,
    atk: 42,
    range: 2,
    speed: 0.95,
    traits: ['Cung thủ', 'Sát thủ'],
    accent: '#10b981',
  },

  // Giá 2 vàng (4 tướng)
  {
    id: 'meo-bong-dem',
    name: 'Mèo Bóng Đêm',
    icon: '🐱',
    cost: 2,
    hp: 280,
    atk: 54,
    range: 1,
    speed: 1.1,
    traits: ['Thú tộc', 'Sát thủ'],
    accent: '#6366f1',
  },
  {
    id: 'cu-tinh-linh',
    name: 'Cú Tinh Linh',
    icon: '🦉',
    cost: 2,
    hp: 255,
    atk: 52,
    range: 3,
    speed: 0.85,
    traits: ['Thú tộc', 'Pháp sư'],
    accent: '#8b5cf6',
  },
  {
    id: 'rong-ho-ve',
    name: 'Rồng Hộ Vệ',
    icon: '🐉',
    cost: 2,
    hp: 430,
    atk: 44,
    range: 1,
    speed: 0.78,
    traits: ['Hỏa tộc', 'Hiệp sĩ'],
    accent: '#dc2626',
  },
  {
    id: 'hoa-tien-thu',
    name: 'Hỏa Tiễn Thủ',
    icon: '🏹',
    cost: 2,
    hp: 260,
    atk: 50,
    range: 3,
    speed: 1.0,
    traits: ['Hỏa tộc', 'Cung thủ'],
    accent: '#ea580c',
  },

  // Giá 3 vàng (4 tướng)
  {
    id: 'phuong-hoang',
    name: 'Phượng Hoàng',
    icon: '🔥',
    cost: 3,
    hp: 340,
    atk: 72,
    range: 3,
    speed: 0.95,
    traits: ['Hỏa tộc', 'Pháp sư'],
    accent: '#f97316',
  },
  {
    id: 'quy-lua',
    name: 'Quỷ Lửa',
    icon: '👹',
    cost: 3,
    hp: 365,
    atk: 76,
    range: 1,
    speed: 1.15,
    traits: ['Hỏa tộc', 'Sát thủ'],
    accent: '#e11d48',
  },
  {
    id: 'dai-tuong-thep',
    name: 'Đại Tướng Thép',
    icon: '⚔️',
    cost: 3,
    hp: 510,
    atk: 62,
    range: 2,
    speed: 0.9,
    traits: ['Hiệp sĩ', 'Cung thủ'],
    accent: '#0284c7',
  },
  {
    id: 'anh-phap-su',
    name: 'Ảnh Pháp Sư',
    icon: '🔮',
    cost: 3,
    hp: 320,
    atk: 78,
    range: 2,
    speed: 1.05,
    traits: ['Pháp sư', 'Sát thủ'],
    accent: '#9333ea',
  },
]

export const UNIT_BY_ID = Object.fromEntries(UNITS.map(u => [u.id, u]))

export function getUnitStats(unitId, star = 1) {
  const base = UNIT_BY_ID[unitId]
  if (!base) throw new Error(`Unknown unit: ${unitId}`)
  const mult = STAR_MULTIPLIER[star] ?? 1
  return {
    ...base,
    star,
    maxHp: Math.round(base.hp * mult),
    atk: Math.round(base.atk * mult),
  }
}
