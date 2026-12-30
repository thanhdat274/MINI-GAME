// Đọc cú vung tay: kéo bóng ra sau rồi vung lên. Trả về lực, độ lệch hướng và độ xoáy.
import { MIN_POWER, SWEET } from './rules.mjs'

const SLOW = 0.5, FAST = 3.8   // Tốc độ tay, tính bằng số lần chiều cao khung mỗi giây.
const RISE = 0.08              // Vung lên ít nhất chừng này mới tính là ném.
const GAIN = 0.1               // Tay lệch bao nhiêu thì bóng lệch theo. Nhỏ hơn thật để dễ chơi.
const clamp = (v, m) => Math.max(-m, Math.min(m, v))

// points: [{ x, y, t }] theo pixel và mili giây, y hướng xuống. heading: độ nghiêng của vạch ngắm trên màn hình.
export function readSwing(points, height, heading = 0) {
  let from = 0
  points.forEach((p, i) => { if (p.y >= points[from].y) from = i })
  const up = points.slice(from), low = up[0], end = up.at(-1), rise = low ? low.y - end.y : 0
  if (up.length < 2 || rise < height * RISE) return null
  const tilt = (end.x - low.x) / rise
  if (Math.abs(tilt) > 1.2) return null
  // Tốc độ ngay trước khi buông. Giữ bóng ở điểm thấp nhất rồi mới vung thì không tính quãng dừng.
  // Máy khựng giữa lúc đang kéo thì vẫn tính đủ thời gian, nếu không kéo chậm cũng thành ném.
  let i = up.length - 2
  while (i > 0 && up[i].t > end.t - 60) i--
  const next = up[i + 1], since = next.t - up[i].t > 50 && low.y - up[i].y < height * 0.01 ? next.t - 16 : up[i].t
  const speed = (up[i].y - end.y) / height / Math.max(8, end.t - since) * 1000
  if (speed < SLOW) return null
  const p = MIN_POWER + (1 - MIN_POWER) * Math.min(1, (speed - SLOW) / (FAST - SLOW))
  // Vung quá mạnh thì khó giữ hướng: lệch một chút cũng thành lệch nhiều.
  const wild = 1 + Math.max(0, p - SWEET[1]) * 4
  // Đường tay cong về bên nào thì bóng xoáy về bên đó. Cong nhẹ tự nhiên thì bỏ qua.
  let s = 0
  if (up.length > 3) {
    const mid = up.slice(1, -1).reduce((a, b) => Math.abs(low.y - b.y - rise / 2) < Math.abs(low.y - a.y - rise / 2) ? b : a)
    const first = low.y - mid.y, second = mid.y - end.y
    if (Math.min(first, second) > rise * 0.2) {
      const bend = (end.x - mid.x) / second - (mid.x - low.x) / first
      s = clamp(Math.sign(bend) * Math.max(0, Math.abs(bend) - 0.15) * 1.5, 1)
    }
  }
  return { p, a: (tilt - heading) * GAIN * wild, s }
}
