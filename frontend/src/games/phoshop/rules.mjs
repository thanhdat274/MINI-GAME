// Luật thuần cho game Quán Phở Gia Truyền — không đụng React hay DOM.

export const MEATS = [
  { id: 'bo-tai', name: 'Bò tái', color: '#dc2626', accent: '#fca5a5' },
  { id: 'bo-nam', name: 'Bò nạm', color: '#92400e', accent: '#d97706' },
  { id: 'gau-gion', name: 'Gầu giòn', color: '#b45309', accent: '#fde68a' },
  { id: 'ga-ta', name: 'Gà ta', color: '#eab308', accent: '#fef08a' },
]

export const BROTHS = [
  { id: 'bo', name: 'Bò truyền thống', color: '#d97706', tint: '#fef3c7' },
  { id: 'ga', name: 'Gà thanh ngọt', color: '#eab308', tint: '#fef9c3' },
]

export const HERBS = [
  { id: 'du', name: 'Đủ hành ngò' },
  { id: 'khong', name: 'Không hành' },
]

export const SIDES = [
  { id: 'quay', name: 'Quẩy giòn' },
  { id: 'trung', name: 'Trứng chần' },
  { id: 'khong', name: 'Không kèm' },
]

export const MODES = [
  { id: 'shift90', name: 'Ca sáng 90 giây', note: 'Phục vụ thật nhiều tô trong 90s' },
  { id: 'endless', name: 'Vô tận (3 tim)', note: 'Sai hoặc trễ 3 lần là đóng quán' },
]

const CUSTOMERS = [
  'Bác Hùng', 'Cô Lan', 'Anh Minh', 'Chị Hoa',
  'Chú Tư', 'Bé Na', 'Bà Sáu', 'Anh Khoa',
]

export function createEmptyBowl() {
  return { meat: null, broth: null, herbs: null, side: null }
}

export function isBowlComplete(bowl) {
  return Boolean(bowl.meat && bowl.broth && bowl.herbs && bowl.side)
}

/**
 * Sinh đơn phở ngẫu nhiên hợp lý (gà ta thường đi nước gà, bò thường đi nước bò, đôi khi khách gọi phá cách).
 */
export function generateOrder(servedCount = 0, rng = Math.random) {
  const pick = arr => arr[Math.floor(rng() * arr.length)]
  const meat = pick(MEATS).id
  // 80% nước dùng khớp loại thịt, 20% khách gọi đổi vị
  const broth = rng() < 0.8
    ? (meat === 'ga-ta' ? 'ga' : 'bo')
    : pick(BROTHS).id
  const herbs = pick(HERBS).id
  const side = pick(SIDES).id
  const customer = pick(CUSTOMERS)

  // Độ kiên nhẫn giảm nhẹ theo số tô đã phục vụ (từ 18s xuống tối thiểu 10s)
  const patienceSec = Math.max(10, 18 - Math.floor(servedCount / 4))

  return {
    customer,
    meat,
    broth,
    herbs,
    side,
    patienceSec,
  }
}

/**
 * So sánh tô phở người chơi làm với đơn của khách.
 */
export function checkOrder(order, bowl) {
  const mismatches = []
  if (bowl.meat !== order.meat) mismatches.push('Thịt')
  if (bowl.broth !== order.broth) mismatches.push('Nước dùng')
  if (bowl.herbs !== order.herbs) mismatches.push('Hành ngò')
  if (bowl.side !== order.side) mismatches.push('Món kèm')
  return {
    ok: mismatches.length === 0,
    mismatches,
  }
}

/**
 * Tính tiền/điểm nhận được khi giao đúng tô phở.
 * Có thưởng tốc độ theo % kiên nhẫn còn lại và thưởng chuỗi combo.
 */
export function scoreServedBowl(patienceRatio, combo) {
  const base = 50
  const speedBonus = Math.round(Math.max(0, Math.min(1, patienceRatio)) * 30)
  const comboBonus = Math.min(50, combo * 10)
  return base + speedBonus + comboBonus
}

export function labelOf(list, id) {
  return list.find(item => item.id === id)?.name || '—'
}
