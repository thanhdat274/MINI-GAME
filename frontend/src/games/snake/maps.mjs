// Sân đấu của Rắn săn mồi. Máy chủ dùng chung tệp này để rải mồi và chọn chỗ hồi sinh.

export const MAPS = {
  classic: { icon: '🌌', name: 'Sân trống', note: 'Chỉ tránh tường và rắn khác' },
  rocks: { icon: '🪨', name: 'Bãi đá', note: 'Đâm vào đá là thua' },
  ice: { icon: '🧊', name: 'Băng trơn', note: 'Rẽ là trượt dài' },
  portal: { icon: '🌀', name: 'Cổng dịch chuyển', note: 'Chui vào, ra ở phía đối diện' },
}
export const cleanMap = (id) => (Object.hasOwn(MAPS, id) ? id : 'classic')

export const ICE_GRIP = 2.4 // Càng nhỏ càng trượt
export const PORTAL_RADIUS = 52
export const PORTAL_REST = 1.2 // Vừa ra khỏi cổng thì chừng này giây mới chui tiếp được

// Vị trí cố định, sân nới ra thì chỉ thêm vòng đá ngoài, không dời đá đang có.
const RINGS = [[470, 5, 0.3], [880, 8, 0], [1290, 11, 0.2], [1610, 13, 0.1]]
const SIZES = [74, 52, 64, 46]

export function rocksOf(map, arenaRadius) {
  if (map !== 'rocks') return []
  return RINGS.flatMap(([ring, count, turn], n) => {
    if (ring + 190 > arenaRadius) return []
    return Array.from({ length: count }, (_, i) => {
      const a = turn + (i / count) * Math.PI * 2
      return { x: Math.round(Math.cos(a) * ring), y: Math.round(Math.sin(a) * ring), r: SIZES[(i + n) % SIZES.length] }
    })
  })
}

// Sáu cổng, cổng `i` thông với cổng `(i + 3) % 6` ở phía đối diện nên giữ nguyên hướng là chạy vào giữa sân.
export function portalsOf(map) {
  if (map !== 'portal') return []
  return Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + 0.4
    return { x: Math.round(Math.cos(a) * 760), y: Math.round(Math.sin(a) * 760), r: PORTAL_RADIUS, pair: i % 3 }
  })
}
export const exitOf = (i) => (i + 3) % 6
// Vòng bo thu qua cổng thì cổng đóng, để không ai bị đưa ra ngoài vòng.
export const portalOpen = (portal, zoneRadius) => Math.hypot(portal.x, portal.y) + 90 < zoneRadius

// Điểm rơi trúng đá hoặc cổng thì dời ra mép ngoài một khoảng `gap`.
export function clearPoint(x, y, solids, gap) {
  for (const s of solids) {
    const dx = x - s.x
    const dy = y - s.y
    const d = Math.hypot(dx, dy)
    if (d >= s.r + gap) continue
    const k = d > 0.01 ? (s.r + gap) / d : 0
    return k ? { x: s.x + dx * k, y: s.y + dy * k } : { x: s.x + s.r + gap, y: s.y }
  }
  return { x, y }
}
