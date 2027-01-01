import {calmMode} from '../../feedback.mjs'
// Trình dựng đồ họa 2D phong cách Chicken Invaders 4 HD cho Bắn gà vũ trụ.
// Mọi sprite được dựng sẵn ở độ phân giải cao (3×) với đổ bóng 3D, ánh kim, kính phản chiếu và hiệu ứng phát sáng cộng hưởng.
import { H, W, lookOf } from './rules.mjs'

export const PILOTS = ['#3f9bff', '#ff5464'] // Màu tàu của người 1 và người 2.
const TAU = Math.PI * 2
const S = 3 // Hệ số siêu lấy mẫu cho sprite sắc nét trên màn hình Retina/HiDPI.

const SHOT_COLOR = {
  ion: ['#2ae8ff', '#b8f7ff', '#0077ff'],
  fan: ['#4bff88', '#d4ffe3', '#00a848'],
  beam: ['#d86eff', '#f7ddff', '#7d1aff']
}
const FEATHER_PALETTE = [
  ['#ffffff', '#eef4ff', '#d6e3ff', '#ff5b73'],
  ['#ffffff', '#7bc4ff', '#2c82ff', '#d8ecff'],
  ['#ffffff', '#ff7b8e', '#ff3050', '#ffda50']
]

// ── Tiện ích dựng hình 3D-shaded ──────────────────────────────────────────────
function sprite(w, h, paint) {
  const c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = Math.ceil(w * S); c.height = Math.ceil(h * S)
  g.scale(S, S); g.translate(w / 2, h / 2)
  g.lineJoin = g.lineCap = 'round'
  paint(g)
  return { c, w, h }
}

function rad(g, x0, y0, r0, x1, y1, r1, stops) {
  const gr = g.createRadialGradient(x0, y0, r0, x1, y1, r1)
  for (const [at, col] of stops) gr.addColorStop(at, col)
  return gr
}

function lin(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1)
  for (const [at, col] of stops) gr.addColorStop(at, col)
  return gr
}

function oval(g, x, y, rx, ry, fill, stroke = null, lw = 1.2, rot = 0) {
  g.beginPath()
  g.ellipse(x, y, rx, ry, rot, 0, TAU)
  if (fill) { g.fillStyle = fill; g.fill() }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke() }
}

function poly(g, d, fill, stroke = null, lw = 1.2) {
  const p = new Path2D(d)
  if (fill) { g.fillStyle = fill; g.fill(p) }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(p) }
}

function sym(g, paint) {
  paint(g, 1)
  g.save(); g.scale(-1, 1); paint(g, -1); g.restore()
}

function spec(g, x, y, rx, ry, rot = -0.5, alpha = 0.72) {
  g.save()
  g.globalAlpha *= alpha
  oval(g, x, y, rx, ry, '#ffffff', null, 0, rot)
  g.restore()
}

// ── Chi tiết giải phẫu gà vũ trụ (CI4 style) ──────────────────────────────────
function drawClaws(g, y, k = 1) {
  sym(g, () => {
    const legGrad = lin(g, 4 * k, y, 10 * k, y + 11 * k, [[0, '#ffd454'], [0.55, '#ff9814'], [1, '#a84700']])
    g.strokeStyle = '#6b2900'; g.lineWidth = 4.4 * k
    g.beginPath()
    g.moveTo(6.5 * k, y); g.lineTo(7.5 * k, y + 8 * k)
    g.moveTo(7.5 * k, y + 7.5 * k); g.lineTo(2.5 * k, y + 10.5 * k)
    g.moveTo(7.5 * k, y + 7.5 * k); g.lineTo(7.8 * k, y + 11.5 * k)
    g.moveTo(7.5 * k, y + 7.5 * k); g.lineTo(12.2 * k, y + 10 * k)
    g.stroke()
    g.strokeStyle = legGrad; g.lineWidth = 2.6 * k
    g.stroke()
  })
}

function drawComb(g, y, k = 1) {
  const fill = rad(g, -3 * k, y - 9 * k, 1 * k, 0, y - 3 * k, 15 * k, [
    [0, '#ff8093'], [0.35, '#f22443'], [0.8, '#b50c2b'], [1, '#6e0519']
  ])
  poly(g,
    `M${-9.5 * k} ${y + 4 * k}C${-13.5 * k} ${y - 4 * k} ${-11 * k} ${y - 12 * k} ${-4.8 * k} ${y - 7.5 * k}` +
    `C${-4 * k} ${y - 16.5 * k} ${4 * k} ${y - 16.5 * k} ${4.8 * k} ${y - 7.5 * k}` +
    `C${11 * k} ${y - 12 * k} ${13.5 * k} ${y - 4 * k} ${9.5 * k} ${y + 4 * k}Z`,
    fill, 'rgba(92,8,24,0.65)', 1.1 * k
  )
  spec(g, -5.5 * k, y - 5.2 * k, 1.8 * k, 1 * k, -0.4, 0.55)
  spec(g, -0.8 * k, y - 10.2 * k, 2.2 * k, 1.1 * k, -0.2, 0.65)
  spec(g, 5.2 * k, y - 5.5 * k, 1.5 * k, 0.9 * k, 0.3, 0.45)
}

function drawEyes(g, y, gap, size, iris = '#23325c', browColor = '#7d88a8', angry = true) {
  sym(g, () => {
    // Hốc mắt đổ bóng nhẹ
    oval(g, gap, y + 0.4, size * 1.12, size * 1.18, 'rgba(42,52,92,0.22)')
    // Nhãn cầu khối 3D
    const eyeFill = rad(g, gap - size * 0.28, y - size * 0.3, size * 0.1, gap, y, size * 1.15, [
      [0, '#ffffff'], [0.7, '#edf2ff'], [1, '#b9c6e2']
    ])
    oval(g, gap, y, size, size * 1.12, eyeFill, 'rgba(32,38,68,0.65)', 0.95)
    // Tròng mắt & đồng tử
    const px = gap * 0.84, py = y + size * 0.14
    oval(g, px, py, size * 0.56, size * 0.64, iris)
    oval(g, px, py + size * 0.04, size * 0.34, size * 0.4, '#0c1024')
    // Đốm sáng phản chiếu đôi
    spec(g, px - size * 0.22, py - size * 0.26, size * 0.22, size * 0.2, -0.3, 0.95)
    spec(g, px + size * 0.18, py + size * 0.22, size * 0.1, size * 0.1, 0, 0.6)
    // Mí mắt cau có đặc trưng Chicken Invaders
    if (angry) {
      g.save()
      g.beginPath()
      g.moveTo(gap - size * 1.05, y - size * 0.38)
      g.quadraticCurveTo(gap + size * 0.15, y - size * 0.85, gap + size * 1.18, y - size * 1.25)
      g.lineTo(gap + size * 1.22, y - size * 1.65)
      g.quadraticCurveTo(gap + size * 0.05, y - size * 1.32, gap - size * 1.12, y - size * 0.78)
      g.closePath()
      g.fillStyle = browColor; g.fill()
      g.strokeStyle = 'rgba(22,25,48,0.75)'; g.lineWidth = 0.85; g.stroke()
      g.restore()
    }
  })
}

function drawBeak(g, y, k = 1) {
  // Yếm đỏ bóng 2 thùy
  sym(g, () => {
    const wattle = rad(g, 1.5 * k, y + 7.2 * k, 0.5 * k, 2.2 * k, y + 9.2 * k, 4.5 * k, [
      [0, '#ff788b'], [0.5, '#e81e3f'], [1, '#85081d']
    ])
    oval(g, 2.1 * k, y + 9 * k, 2.4 * k, 3.6 * k, wattle, 'rgba(90,8,20,0.55)', 0.85 * k, 0.18)
  })
  // Mỏ dưới
  const lower = lin(g, 0, y + 3 * k, 0, y + 9.5 * k, [[0, '#e87900'], [1, '#993d00']])
  poly(g, `M${-4.5 * k} ${y + 2.5 * k}Q0 ${y + 10.5 * k} ${4.5 * k} ${y + 2.5 * k}Z`, lower, 'rgba(100,38,0,0.6)', 0.9 * k)
  // Mỏ trên khối 3D
  const upper = rad(g, -2 * k, y + 0.5 * k, 0.6 * k, 0, y + 3 * k, 9 * k, [
    [0, '#fff08a'], [0.35, '#ffbb24'], [0.8, '#eb7a00'], [1, '#a64400']
  ])
  poly(g, `M${-6.8 * k} ${y + 1.5 * k}Q0 ${y - 3.6 * k} ${6.8 * k} ${y + 1.5 * k}Q${3 * k} ${y + 6.5 * k} 0 ${y + 8.6 * k}Q${-3 * k} ${y + 6.5 * k} ${-6.8 * k} ${y + 1.5 * k}Z`, upper, 'rgba(105,40,0,0.7)', 1 * k)
  spec(g, -1.8 * k, y + 0.4 * k, 2.2 * k, 1 * k, -0.35, 0.72)
}

function drawGlassDome(g, cy, rx, ry, collarY, collarRx) {
  // Vòng cổ kim loại
  if (collarY !== null) {
    const ring = lin(g, -collarRx, collarY, collarRx, collarY, [
      [0, '#5a688c'], [0.28, '#dce8ff'], [0.55, '#8999bd'], [0.82, '#eef5ff'], [1, '#4b5778']
    ])
    oval(g, 0, collarY, collarRx, collarRx * 0.24, ring, 'rgba(20,28,54,0.75)', 1.2)
    // Đèn chốt sáng trên vòng cổ
    for (const x of [-collarRx * 0.55, 0, collarRx * 0.55]) {
      oval(g, x, collarY + collarRx * 0.04, 1.9, 1.2, '#4ff3ff')
    }
  }
  // Lớp kính cầu trong suốt
  const dome = rad(g, -rx * 0.35, cy - ry * 0.35, rx * 0.1, 0, cy, rx * 1.05, [
    [0, 'rgba(215,248,255,0.28)'],
    [0.55, 'rgba(120,215,255,0.08)'],
    [0.84, 'rgba(110,215,255,0.24)'],
    [1, 'rgba(195,245,255,0.58)']
  ])
  oval(g, 0, cy, rx, ry, dome, 'rgba(180,238,255,0.82)', 1.6)
  // Ánh sáng phản chiếu cong trên kính
  g.save()
  g.strokeStyle = 'rgba(255,255,255,0.78)'
  g.lineWidth = Math.max(1.8, rx * 0.09)
  g.beginPath()
  g.arc(0, cy, rx * 0.78, Math.PI * 1.12, Math.PI * 1.42)
  g.stroke()
  g.strokeStyle = 'rgba(170,242,255,0.45)'
  g.lineWidth = Math.max(1.2, rx * 0.05)
  g.beginPath()
  g.arc(0, cy, rx * 0.84, Math.PI * 0.16, Math.PI * 0.34)
  g.stroke()
  g.restore()
}

// Vẽ cánh gà nhiều lớp lông với góc đập mượt mà (phase từ -1 lên cao tới +1 hạ thấp)
function drawWing(g, phase, look) {
  const lift = phase * 0.52 // Góc xoay cánh
  const tipPalette = [
    null,
    ['#5cc0ff', '#1e78ff', '#0b3c9e'],
    ['#ff7a8f', '#f02648', '#8c0820']
  ][look]
  sym(g, () => {
    g.save()
    g.translate(12, 5)
    g.rotate(lift)
    const wingFill = lin(g, 0, -14, 24, 14, [
      [0, '#ffffff'], [0.55, '#e8efff'], [1, '#aebcd9']
    ])
    poly(g,
      'M0 -4C8 -14 21 -16 27 -8C24 -3 27 0 23 4C20 7 22 10 16 11C10 13 4 10 0 7Z',
      wingFill, 'rgba(42,54,92,0.55)', 1.15
    )
    // Đầu cánh màu theo hạng gà
    if (tipPalette) {
      const tipFill = lin(g, 11, -13, 27, 8, [
        [0, tipPalette[0]], [0.55, tipPalette[1]], [1, tipPalette[2]]
      ])
      poly(g,
        'M14 -12.5C20 -13.5 25 -11 27 -8C24 -3 27 0 23 4C20 7 22 10 16 11C14 5 15 -4 14 -12.5Z',
        tipFill, 'rgba(20,26,56,0.45)', 0.9
      )
    }
    // Đường gân lông tách lớp
    g.strokeStyle = 'rgba(110,126,166,0.45)'; g.lineWidth = 0.9
    g.beginPath()
    g.moveTo(8, -2); g.quadraticCurveTo(16, -4, 22, -2)
    g.moveTo(7, 3); g.quadraticCurveTo(14, 3, 19, 6)
    g.stroke()
    g.restore()
  })
}

function drawChicken(g, look, dome, phase) {
  drawClaws(g, 18.5, 0.95)
  drawWing(g, phase, look)

  // Thân gà phúng phính khối 3D
  const bodyFill = rad(g, -6, 1, 2, 0, 8, 21, [
    [0, '#ffffff'], [0.5, '#f2f6ff'], [0.85, '#c9d4ec'], [1, '#8d9cc2']
  ])
  oval(g, 0, 8, 16.5, 15.5, bodyFill, 'rgba(35,44,82,0.62)', 1.2)
  // Bóng ức sáng mượt
  oval(g, -2.5, 5, 8.5, 8.5, 'rgba(255,255,255,0.48)')

  // Áo giáp / đồng phục vũ trụ theo cấp bậc gà (look 1 & 2)
  if (look === 1) {
    const vest = lin(g, -15, 2, 15, 19, [
      [0, '#59baff'], [0.45, '#1e76f2'], [1, '#0c3787']
    ])
    poly(g, 'M-15.5 5Q0 14 15.5 5L14 15Q0 23 -14 15Z', vest, 'rgba(10,32,84,0.75)', 1.1)
    // Đai bạc + lõi xanh phát sáng
    poly(g, 'M-14.5 10.5Q0 17.5 14.5 10.5L14 13.2Q0 20 -14 13.2Z', '#d6e7ff', 'rgba(18,36,80,0.5)', 0.7)
    oval(g, 0, 14.5, 3.6, 3.2, '#0c2659', '#9ad9ff', 0.9)
    oval(g, 0, 14.5, 2, 1.8, '#5cf6ff')
  } else if (look === 2) {
    const armor = lin(g, -16, 2, 16, 20, [
      [0, '#ff6e84'], [0.45, '#d9193c'], [1, '#6e061b']
    ])
    poly(g, 'M-16 4Q0 14 16 4L14.5 15.5Q0 24 -14.5 15.5Z', armor, 'rgba(72,6,20,0.8)', 1.15)
    // Viền vàng hoàng gia + huy hiệu
    const gold = lin(g, -12, 8, 12, 18, [[0, '#fff29c'], [0.5, '#ffb71c'], [1, '#9e5c00']])
    poly(g, 'M-15.2 4.5Q0 14.2 15.2 4.5L14.8 7.2Q0 16.8 -14.8 7.2Z', gold)
    poly(g, 'M0 10.5L4.5 15.5L0 20.5L-4.5 15.5Z', gold, 'rgba(84,38,0,0.7)', 0.85)
    oval(g, 0, 15.5, 1.7, 1.7, '#ffef85')
  }

  // Mào & đầu
  drawComb(g, -17.5, 0.96)
  const headFill = rad(g, -4.5, -12.5, 1.5, 0, -7, 15, [
    [0, '#ffffff'], [0.58, '#f0f5ff'], [0.9, '#c3cfe8'], [1, '#8c9bc2']
  ])
  oval(g, 0, -7.2, 12.6, 12.2, headFill, 'rgba(35,44,82,0.58)', 1.15)
  const iris = ['#223866', '#0d6efd', '#b80f2e'][look]
  const brow = ['#92a1c4', '#1d6ce0', '#d11c3c'][look]
  drawEyes(g, -8.8, 5, 3.8, iris, brow, true)
  drawBeak(g, -3.5, 0.82)

  // Mũ kính phi hành gia cho gà hen (thả trứng nổ)
  if (dome) drawGlassDome(g, -8.5, 19.5, 19, 3.5, 15.5)
}

// ── 4 Trùm CI4 hoành tráng (canvas 210×210 siêu nét) ──────────────────────────
const BOSS_PAINTERS = [
  // 0: Gà Vệ Tinh — thân vàng foil & thép, cánh pin mặt trời phản chiếu
  g => {
    // Khớp & cánh pin mặt trời
    sym(g, () => {
      const strut = lin(g, 24, 0, 38, 12, [[0, '#dce5f7'], [0.5, '#7c8aad'], [1, '#3d4766']])
      poly(g, 'M24 3H40V11H24Z', strut, 'rgba(20,26,48,0.8)', 1.2)
      const panel = lin(g, 38, -20, 84, 32, [
        [0, '#3da1ff'], [0.35, '#1958c9'], [0.7, '#0f3385'], [1, '#1d66db']
      ])
      poly(g, 'M38 -18H84V32H38Z', panel, '#a8d5ff', 1.6)
      // Lưới tế bào quang điện
      g.save(); g.strokeStyle = 'rgba(170,224,255,0.5)'; g.lineWidth = 1.1
      for (const x of [50, 61, 72]) { g.beginPath(); g.moveTo(x, -17); g.lineTo(x, 31); g.stroke() }
      for (const y of [-6, 7, 19]) { g.beginPath(); g.moveTo(39, y); g.lineTo(83, y); g.stroke() }
      // Ánh sáng chéo trên mặt kính pin
      g.fillStyle = 'rgba(255,255,255,0.16)'
      g.beginPath(); g.moveTo(41, -16); g.lineTo(64, -16); g.lineTo(48, 30); g.lineTo(40, 30); g.closePath(); g.fill()
      g.restore()
    })
    // Động cơ đẩy phía dưới vệ tinh
    sym(g, () => {
      const noz = lin(g, 10, 44, 24, 62, [[0, '#c6d2eb'], [0.6, '#626f94'], [1, '#262e47']])
      poly(g, 'M10 44L20 44L24 60L12 60Z', noz, 'rgba(18,24,44,0.8)', 1.2)
    })
    // Thân vệ tinh bọc thép & lá vàng NASA
    const hull = rad(g, -12, 2, 4, 0, 14, 42, [
      [0, '#f5f8ff'], [0.45, '#c4cfe8'], [0.82, '#6d7ba3'], [1, '#364061']
    ])
    oval(g, 0, 15, 34, 36, hull, 'rgba(24,30,58,0.8)', 1.6)
    const foil = lin(g, -33, 8, 33, 24, [
      [0, '#b36b00'], [0.25, '#ffe57a'], [0.52, '#f5a614'], [0.8, '#fff0a6'], [1, '#8c4b00']
    ])
    poly(g, 'M-33 9H33V23H-33Z', foil, 'rgba(82,42,0,0.75)', 1.2)
    // Đèn lõi trung tâm
    oval(g, 0, 36, 9, 6.5, '#1e2742', '#9ab4de', 1.2)
    oval(g, 0, 36, 5.5, 3.8, rad(g, -1, 35, 0.5, 0, 36, 5.5, [[0, '#fff2b0'], [0.45, '#ff4560'], [1, '#8c061d']]))
    // Ăng-ten đỉnh
    g.strokeStyle = '#9fb0d6'; g.lineWidth = 3.2
    g.beginPath(); g.moveTo(0, -48); g.lineTo(0, -72); g.stroke()
    oval(g, 0, -74, 5.5, 5.5, rad(g, -1.5, -75.5, 0.8, 0, -74, 5.5, [[0, '#ffd4dc'], [0.45, '#ff304d'], [1, '#8f071c']]), '#540814', 1)
    // Đầu gà khổng lồ
    drawComb(g, -44, 1.55)
    const head = rad(g, -8, -28, 3, 0, -20, 28, [[0, '#ffffff'], [0.55, '#edf3ff'], [0.9, '#b8c5e3'], [1, '#7c8bb5']])
    oval(g, 0, -20, 25, 24, head, 'rgba(28,36,68,0.75)', 1.5)
    drawEyes(g, -24, 10.5, 7.2, '#0e66e8', '#485a8a', true)
    drawBeak(g, -12.5, 1.45)
  },

  // 1: Song Kê Sao Chổi — gà chiến binh lửa với giáp đen-đỏ rực cháy
  g => {
    // Vầng lửa sao chổi nền
    const aura = rad(g, 0, -24, 8, 0, -24, 68, [
      [0, 'rgba(255,244,158,0.95)'], [0.35, 'rgba(255,140,28,0.75)'], [0.7, 'rgba(255,48,38,0.35)'], [1, 'rgba(255,48,38,0)']
    ])
    oval(g, 0, -24, 50, 62, aura)
    // Cánh lửa nhiều tầng
    sym(g, () => {
      const wing = lin(g, 16, -24, 72, 22, [
        [0, '#fff7ed'], [0.45, '#ffd099'], [0.78, '#ff681c'], [1, '#a61408']
      ])
      poly(g, 'M18 4C36 -18 58 -28 72 -12C64 -2 67 6 58 12C50 18 44 26 20 26Z', wing, 'rgba(110,18,8,0.75)', 1.4)
      const tip = lin(g, 42, -20, 72, 10, [[0, '#fff078'], [0.5, '#ff7314'], [1, '#b80f1c']])
      poly(g, 'M44 -16C56 -22 66 -18 72 -12C64 -2 67 6 58 12C51 4 47 -5 44 -16Z', tip)
    })
    drawClaws(g, 44, 1.35)
    // Thân chiến binh
    const body = rad(g, -10, 8, 4, 0, 18, 36, [[0, '#fffbf5'], [0.55, '#ffe5cc'], [0.88, '#d98f64'], [1, '#8c3d22']])
    oval(g, 0, 18, 31, 30, body, 'rgba(92,24,10,0.75)', 1.5)
    // Giáp ngực dung nham
    const plate = lin(g, -26, 12, 26, 36, [[0, '#ff8e2b'], [0.5, '#d42215'], [1, '#5e0808']])
    poly(g, 'M-26 12Q0 28 26 12L22 28Q0 42 -22 28Z', plate, '#ffd257', 1.3)
    oval(g, 0, 26, 6.5, 5.5, rad(g, -1, 25, 1, 0, 26, 6.5, [[0, '#ffffff'], [0.4, '#ffe55c'], [1, '#ff5900']]))
    // Đầu + mào lửa
    drawComb(g, -26, 1.55)
    const head = rad(g, -7, -14, 3, 0, -6, 25, [[0, '#fffdf7'], [0.6, '#ffebd9'], [0.92, '#d69772'], [1, '#8f4428']])
    oval(g, 0, -6, 22, 21, head, 'rgba(92,24,10,0.72)', 1.4)
    drawEyes(g, -10, 9.5, 6.6, '#ff5100', '#a81c0c', true)
    drawBeak(g, 0.5, 1.45)
  },

  // 2: Gà Mẹ Trạm Ấp — đĩa bay mẹ titan khổng lồ với vòm pha lê và 4 khoang trứng
  g => {
    // Đáy đĩa bay kim loại nặng
    const under = rad(g, 0, 28, 10, 0, 24, 82, [
      [0, '#4d587a'], [0.6, '#2b324d'], [1, '#15192b']
    ])
    oval(g, 0, 25, 78, 28, under, 'rgba(12,16,32,0.9)', 1.8)
    // Mặt trên đĩa bay thép sáng
    const deck = lin(g, -78, 6, 78, 30, [
      [0, '#6a789e'], [0.25, '#e8f0ff'], [0.52, '#99a8cc'], [0.8, '#eef5ff'], [1, '#566285']
    ])
    oval(g, 0, 16, 78, 25, deck, 'rgba(26,34,62,0.82)', 1.6)
    // 4 ổ ấp trứng phát sáng quanh vành
    for (const x of [-56, -29, 29, 56]) {
      oval(g, x, 20, 10, 6.5, '#1d243b', '#8799c4', 1)
      const egg = rad(g, x - 2, 16, 1, x, 18, 9, [[0, '#ffffff'], [0.6, '#fff3cf'], [1, '#c9ab6b']])
      oval(g, x, 17, 6.8, 8.8, egg, 'rgba(90,68,24,0.6)', 0.9)
    }
    // Gà Mẹ bên trong
    const momBody = rad(g, -12, -2, 4, 0, 8, 42, [[0, '#ffffff'], [0.55, '#edf3ff'], [0.9, '#bdc8e3'], [1, '#8492b8']])
    oval(g, 0, 8, 38, 32, momBody, 'rgba(34,42,74,0.65)', 1.4)
    const scarf = lin(g, -36, 16, 36, 42, [[0, '#5ef2a8'], [0.5, '#17a368'], [1, '#095234']])
    poly(g, 'M-35 18Q0 38 35 18L32 32Q0 50 -32 32Z', scarf, 'rgba(8,56,34,0.75)', 1.2)
    drawComb(g, -46, 1.65)
    const momHead = rad(g, -8, -28, 3, 0, -20, 29, [[0, '#ffffff'], [0.55, '#eff5ff'], [0.9, '#bfcbe6'], [1, '#8492b8']])
    oval(g, 0, -20, 26, 25, momHead, 'rgba(34,42,74,0.65)', 1.4)
    drawEyes(g, -24, 11, 7.6, '#0d9460', '#2b6e55', true)
    drawBeak(g, -11.5, 1.5)
    // Vòm kính pha lê khổng lồ
    drawGlassDome(g, -10, 56, 56, null, 0)
  },

  // 3: Nữ Hoàng Lông Vũ — đuôi công tinh vân 9 lông óng ánh + vương miện vàng ngọc
  g => {
    const tailColors = [
      ['#5b3dff', '#311599'], ['#9a3dff', '#53159e'], ['#e03bff', '#7b1499'],
      ['#ff4ca6', '#9e1359'], ['#ff8c42', '#b33412'], ['#ff4ca6', '#9e1359'],
      ['#e03bff', '#7b1499'], ['#9a3dff', '#53159e'], ['#5b3dff', '#311599']
    ]
    tailColors.forEach(([hi, lo], i) => {
      g.save()
      g.rotate((i - 4) * 0.34)
      const fGrad = lin(g, 0, -86, 0, 0, [[0, hi], [0.7, lo], [1, '#1d0a40']])
      poly(g, 'M-9 0C-26 -42 -18 -72 0 -88C18 -72 26 -42 9 0Z', fGrad, 'rgba(255,220,255,0.45)', 1)
      // Mắt công phát sáng tinh vân
      oval(g, 0, -61, 8.2, 11, rad(g, 0, -63, 1, 0, -61, 10, [[0, '#ffffff'], [0.35, '#ffe57f'], [0.75, '#ff4eb8'], [1, '#4b168a']]))
      oval(g, 0, -60, 3.6, 5, '#1c0c47')
      spec(g, -1.5, -63, 1.8, 2.2, -0.3, 0.9)
      g.restore()
    })
    drawClaws(g, 48, 1.35)
    const body = rad(g, -10, 10, 4, 0, 20, 38, [[0, '#ffffff'], [0.55, '#f5eeff'], [0.88, '#cab8e8'], [1, '#7c65ad']])
    oval(g, 0, 20, 33, 31, body, 'rgba(54,24,102,0.7)', 1.5)
    // Áo choàng tím hoàng gia + ngọc vàng
    const robe = lin(g, -28, 12, 28, 42, [[0, '#b56bff'], [0.5, '#6824d6'], [1, '#310d75']])
    poly(g, 'M-28 13Q0 32 28 13L24 29Q0 46 -24 29Z', robe, '#ffe066', 1.4)
    oval(g, 0, 33, 7, 7, rad(g, -2, 31, 1, 0, 33, 7, [[0, '#fff9bd'], [0.5, '#ffbd1c'], [1, '#995300']]), '#5e3200', 1)
    oval(g, 0, 33, 3.4, 3.4, '#ff3070')
    // Đầu + Vương miện vàng khảm ngọc
    const head = rad(g, -7, -16, 3, 0, -8, 26, [[0, '#ffffff'], [0.55, '#f6f0ff'], [0.9, '#cbbbe8'], [1, '#856eb5']])
    oval(g, 0, -8, 24, 22, head, 'rgba(54,24,102,0.68)', 1.4)
    const crown = lin(g, -22, -52, 22, -22, [[0, '#fff7a8'], [0.35, '#ffcc26'], [0.7, '#d98200'], [1, '#fff08a']])
    poly(g, 'M-18 -24L-22 -47L-10 -35L0 -55L10 -35L22 -47L18 -24Q0 -20 -18 -24Z', crown, '#6b3a00', 1.3)
    oval(g, 0, -34, 4.4, 5.2, rad(g, -1, -36, 0.6, 0, -34, 5, [[0, '#ffc2d4'], [0.45, '#ff2158'], [1, '#7d0626']]), '#540418', 0.9)
    oval(g, -11, -31, 2.8, 3.2, '#4ce6ff', '#0b4d6e', 0.8)
    oval(g, 11, -31, 2.8, 3.2, '#4ce6ff', '#0b4d6e', 0.8)
    drawEyes(g, -10.5, 9.8, 6.8, '#8c2eff', '#6824b8', true)
    drawBeak(g, 0.5, 1.45)
  },

  // Gà Máy Hố Đen: thân thép tối, lõi năng lượng cam và một mắt quét
  g => {
    const steel = lin(g, -34, -20, 34, 46, [[0, '#8c97b5'], [0.4, '#3a4260'], [0.75, '#171b2e'], [1, '#4b5474']])
    sym(g, () => {
      poly(g, 'M20 2L62 -24L70 6L52 30L22 30Z', steel, '#05060d', 1.6)
      poly(g, 'M30 6L58 -10L62 4L48 20L30 22Z', '#ff7a1f', 'rgba(5,6,13,.7)', 1)
      oval(g, 64, -6, 5, 9, '#ffd28a', '#5a2200', 1)
    })
    drawClaws(g, 48, 1.35)
    oval(g, 0, 18, 34, 32, steel, '#05060d', 1.8)
    oval(g, 0, 20, 17, 17, rad(g, 0, 20, 2, 0, 20, 17, [[0, '#fff6dd'], [0.35, '#ffb13d'], [0.75, '#d0440a'], [1, '#2a0a02']]), '#05060d', 2)
    oval(g, 0, 20, 6, 6, '#08050a')
    oval(g, 0, -12, 25, 22, steel, '#05060d', 1.6)
    sym(g, () => poly(g, 'M10 -30L20 -50L24 -26Z', '#ff7a1f', '#05060d', 1.2))
    poly(g, 'M-4 -32L0 -58L4 -32Z', '#ffd28a', '#05060d', 1.2)
    poly(g, 'M-20 -18L20 -18L16 -6L-16 -6Z', '#08060f', '#05060d', 1)
    oval(g, 0, -12, 6, 5, rad(g, 0, -12, 1, 0, -12, 6, [[0, '#ffffff'], [0.5, '#ff5a3c'], [1, '#8a0d0d']]))
    drawBeak(g, 0.5, 1.45)
  }
]

// ── Chiến cơ vũ trụ CI4 (H&C 101 / Müller style) ──────────────────────────────
function drawCraft(g, color, idx) {
  const accentHi = idx === 0 ? '#8ae0ff' : '#ff9bab'
  const accentDark = idx === 0 ? '#0f47a8' : '#8f102b'
  const wingMetal = lin(g, -34, 0, 34, 24, [
    [0, accentDark], [0.25, color], [0.5, accentHi], [0.75, color], [1, accentDark]
  ])

  // Cánh chính vát khí động học + súng đầu cánh
  sym(g, () => {
    // Đế cánh sau
    poly(g, 'M7 -5L33 17L32 26L10 21Z', wingMetal, 'rgba(14,20,46,0.82)', 1.2)
    // Đường gờ cánh sáng
    poly(g, 'M10 -1L28 15L26 19L11 12Z', 'rgba(255,255,255,0.22)')
    // Súng pháo ở đầu cánh
    const pod = lin(g, 26, 2, 34, 24, [[0, '#ffffff'], [0.5, '#b6c4e0'], [1, '#4c5878']])
    poly(g, 'M27 3H33V25H27Z', pod, 'rgba(16,22,46,0.85)', 1.1)
    // Mũi nòng phát sáng nhẹ
    poly(g, 'M28.5 -3H31.5V4H28.5Z', accentHi, 'rgba(14,20,46,0.7)', 0.8)
    // Cánh phụ đuôi
    poly(g, 'M8 14L17 26L9 28Z', lin(g, 8, 14, 17, 28, [[0, '#dce6fa'], [1, '#58668a']]), 'rgba(14,20,46,0.8)', 1)
    // Họng động cơ đôi
    poly(g, 'M3 20H11L9.5 28H4.5Z', lin(g, 3, 20, 11, 28, [[0, '#96a5c7'], [0.5, '#4c5775'], [1, '#20263b']]), 'rgba(10,14,28,0.9)', 1)
  })

  // Thân chiến cơ kim loại điêu khắc
  const hull = lin(g, -13, 0, 13, 0, [
    [0, '#8e9dc2'], [0.28, '#eef4ff'], [0.46, '#ffffff'], [0.72, '#c5d2eb'], [1, '#68779e']
  ])
  poly(g, 'M0 -34C10 -20 13 0 12 22H-12C-13 0 -10 -20 0 -34Z', hull, 'rgba(18,24,52,0.85)', 1.25)

  // Mũi chiến cơ sơn màu đội
  const nose = lin(g, -8, -32, 8, -14, [[0, accentHi], [0.5, color], [1, accentDark]])
  poly(g, 'M0 -34C6 -26 8.5 -19 9 -14Q0 -10 -9 -14C-8.5 -19 -6 -26 0 -34Z', nose, 'rgba(16,22,48,0.7)', 1)

  // Đường rãnh thân kim loại
  g.strokeStyle = 'rgba(42,54,90,0.45)'; g.lineWidth = 0.9
  g.beginPath(); g.moveTo(-7, 6); g.lineTo(7, 6); g.moveTo(-9, 14); g.lineTo(9, 14); g.stroke()

  // Khoang lái kính cong phản chiếu
  const glass = rad(g, -2.2, -6.5, 1, 0, -2, 11, [
    [0, '#e0fbff'], [0.35, '#4dd2ff'], [0.75, '#1259b5'], [1, '#091f4d']
  ])
  oval(g, 0, -2, 5.8, 9.2, glass, '#263459', 1.3)
  spec(g, -2, -5.5, 1.8, 3.5, -0.18, 0.85)
}

// ── Thiên thạch 3D chạm khắc ──────────────────────────────────────────────────
function drawRock(g, r, seedOffset = 0) {
  const pts = []
  const bumps = [1, 0.85, 1.05, 0.88, 1.02, 0.83, 1.04, 0.9, 0.96, 0.87, 1.01]
  for (let i = 0; i < bumps.length; i++) {
    const a = (i / bumps.length) * TAU + seedOffset
    const k = r * bumps[i]
    pts.push([Math.cos(a) * k, Math.sin(a) * k])
  }
  const fill = rad(g, -r * 0.38, -r * 0.38, r * 0.1, 0, 0, r * 1.15, [
    [0, '#cfc2b8'], [0.42, '#8d7f84'], [0.78, '#534752'], [1, '#261f29']
  ])
  g.beginPath()
  pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y))
  g.closePath()
  g.fillStyle = fill; g.fill()
  g.strokeStyle = 'rgba(22,16,28,0.85)'; g.lineWidth = 1.4; g.stroke()

  // Miệng hố thiên thạch có ánh sáng rìa
  for (const [cx, cy, cr] of [[-0.32, -0.24, 0.24], [0.32, 0.12, 0.28], [-0.12, 0.44, 0.19], [0.16, -0.42, 0.14]]) {
    const x = cx * r, y = cy * r, radC = cr * r
    oval(g, x + 0.8, y + 0.8, radC, radC * 0.84, 'rgba(255,235,215,0.18)')
    const crater = rad(g, x + radC * 0.25, y + radC * 0.25, radC * 0.1, x, y, radC, [
      [0, '#362d38'], [0.75, '#4f444f'], [1, '#695c66']
    ])
    oval(g, x, y, radC, radC * 0.84, crater, 'rgba(26,20,30,0.55)', 0.8)
  }
  // Khe khoáng phát sáng nhẹ bên trong đá
  g.strokeStyle = 'rgba(255,146,72,0.45)'; g.lineWidth = 1.1
  g.beginPath()
  g.moveTo(-r * 0.15, -r * 0.05); g.lineTo(r * 0.05, r * 0.12); g.lineTo(r * 0.24, r * 0.04)
  g.stroke()
}

// ── Đạn plasma phát sáng mạnh (vẽ với chế độ additive) ────────────────────────
function makeBolt(kind, w, h) {
  const [mid, core, outer] = SHOT_COLOR[kind]
  return sprite(w + 26, h + 26, g => {
    // Vầng hào quang ngoài
    const glow = rad(g, 0, 0, 1, 0, 0, Math.max(w, h) * 0.65, [
      [0, mid + 'ee'], [0.45, outer + '88'], [1, outer + '00']
    ])
    oval(g, 0, 0, w * 1.45, h * 0.68, glow)

    // Thân tia năng lượng
    g.save()
    g.shadowColor = mid; g.shadowBlur = 12
    const body = lin(g, 0, -h / 2, 0, h / 2, [[0, '#ffffff'], [0.35, mid], [1, outer]])
    g.fillStyle = body
    if (kind === 'fan') {
      // Mũi tên năng lượng xanh ngọc
      poly(g, `M0 ${-h * 0.6}L${w * 0.65} ${h * 0.35}L0 ${h * 0.12}L${-w * 0.65} ${h * 0.35}Z`, body)
    } else {
      g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w / 2); g.fill()
    }
    g.shadowBlur = 0
    // Lõi trắng nóng rực
    g.fillStyle = core
    if (kind === 'fan') {
      poly(g, `M0 ${-h * 0.36}L${w * 0.28} ${h * 0.18}L0 ${h * 0.05}L${-w * 0.28} ${h * 0.18}Z`, '#ffffff')
    } else {
      g.beginPath(); g.roundRect(-w * 0.24, -h / 2 + 2.5, w * 0.48, Math.max(4, h - 5), w * 0.24); g.fill()
    }
    g.restore()
  })
}

// ── Biểu tượng trong hộp quà năng lượng CI4 ───────────────────────────────────
const GIFT_THEME = {
  power: { box: ['#ffdf5c', '#e68a00', '#7a3b00'], ribbon: '#fff7cc', glow: '#ffcf33' },
  ion:   { box: ['#4de8ff', '#0b7ce6', '#062c70'], ribbon: '#d9fbff', glow: '#3be4ff' },
  fan:   { box: ['#6dff9e', '#10a84b', '#064720'], ribbon: '#e0ffeb', glow: '#4bff88' },
  beam:  { box: ['#e38cff', '#8e24e8', '#3c0875'], ribbon: '#f9e6ff', glow: '#d86eff' },
  heart: { box: ['#ff8fa3', '#e6224b', '#730820'], ribbon: '#ffe6ec', glow: '#ff4d6d' }
}

const GIFT_ICON = {
  power: g => poly(g, 'M0 -11L10 0H4V10H-4V0H-10Z', '#ffffff', 'rgba(92,42,0,0.65)', 1),
  ion: g => { for (const x of [-4.8, 4.8]) poly(g, `M${x - 2.3} -9H${x + 2.3}V9H${x - 2.3}Z`, '#ffffff', 'rgba(6,44,112,0.55)', 0.9) },
  fan: g => {
    for (const a of [-0.55, 0, 0.55]) {
      g.save(); g.translate(0, 9); g.rotate(a)
      poly(g, 'M-2.2 -19H2.2V-5H-2.2Z', '#ffffff', 'rgba(6,71,32,0.55)', 0.9)
      g.restore()
    }
  },
  beam: g => {
    poly(g, 'M-3 -11H3V11H-3Z', '#ffffff', 'rgba(60,8,117,0.55)', 0.9)
    poly(g, 'M-10 -2H-6V2H-10ZM6 -2H10V2H6Z', '#ffe680')
  },
  heart: g => poly(g, 'M0 9.5C-16 -2 -8 -13 0 -4.5C8 -13 16 -2 0 9.5Z', '#ffffff', 'rgba(115,8,32,0.55)', 1)
}

function makeGift(kind) {
  const t = GIFT_THEME[kind]
  return sprite(60, 64, g => {
    // Nơ ruy-băng bóng
    sym(g, () => {
      const bow = lin(g, 0, -28, 15, -16, [[0, '#ffffff'], [0.45, t.ribbon], [1, t.box[1]]])
      poly(g, 'M0 -17C4 -29 16 -27 14 -19C12 -14 5 -15 0 -17Z', bow, 'rgba(16,18,40,0.65)', 1)
    })
    // Hộp quà kim loại bo cạnh 3D
    const box = lin(g, -18, -18, 18, 20, [[0, t.box[0]], [0.5, t.box[1]], [1, t.box[2]]])
    g.beginPath(); g.roundRect(-18.5, -17.5, 37, 37, 8)
    g.fillStyle = box; g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 1.4; g.stroke()
    // Dải ruy-băng chữ thập nhẹ
    g.fillStyle = 'rgba(255,255,255,0.22)'
    g.fillRect(-17.5, -3.5, 35, 7)
    g.fillRect(-3.5, -16.5, 7, 35)
    // Phản chiếu bóng phía trên hộp
    g.fillStyle = 'rgba(255,255,255,0.28)'
    g.beginPath(); g.roundRect(-16, -15.5, 32, 11, 5); g.fill()
    // Biểu tượng nổi ở giữa
    g.save(); g.translate(0, 1); g.shadowColor = '#ffffff'; g.shadowBlur = 6
    GIFT_ICON[kind](g)
    g.restore()
  })
}

// ── Tạo trình dựng khung hình ─────────────────────────────────────────────────
export function createView(canvas, calm = calmMode()) {
  const g = canvas.getContext('2d', { alpha: false })

  // 6 khung hình đập cánh mượt cho mỗi hạng gà
  const FLAPS = [-1, -0.55, 0, 0.55, 1, 0.25]
  const flock = dome => [0, 1, 2].map(look =>
    FLAPS.map(phase => sprite(88, 82, p => drawChicken(p, look, dome, phase)))
  )

  const art = {
    cock: flock(false),
    hen: flock(true),
    chick: [0, 1].map(flap => sprite(52, 52, p => {
      const a = flap ? -0.35 : 0.35
      sym(p, () => {
        p.save(); p.translate(10, 2); p.rotate(a)
        poly(p, 'M0 -3C7 -9 13 -5 11 3C8 8 3 6 0 4Z', lin(p, 0, -6, 12, 6, [[0, '#fff27a'], [1, '#e89000']]), 'rgba(120,62,0,0.55)', 0.9)
        p.restore()
      })
      // Chỏm lông tơ trên đầu
      poly(p, 'M-2 -11Q-4 -18 1 -14Q4 -20 5 -11Z', '#ffe24d', 'rgba(130,68,0,0.45)', 0.8)
      const body = rad(p, -4, -4, 1.5, 0, 1, 16, [[0, '#fff8b3'], [0.45, '#ffda38'], [0.85, '#e88f00'], [1, '#a85100']])
      oval(p, 0, 1, 13.5, 12.8, body, 'rgba(110,54,0,0.6)', 1.1)
      drawEyes(p, -2, 5, 3.5, '#1d2d57', '#d17b00', false)
      drawBeak(p, 2.2, 0.62)
    })),
    disc: sprite(100, 52, p => {
      // Quầng phản lực xanh dưới đĩa bay
      oval(p, 0, 10, 30, 8, rad(p, 0, 10, 2, 0, 10, 30, [[0, 'rgba(105,255,190,0.85)'], [1, 'rgba(40,220,255,0)']]))
      // Đáy đĩa
      oval(p, 0, 2, 42, 13.5, rad(p, 0, 6, 4, 0, 2, 42, [[0, '#6a789e'], [0.65, '#3b4566'], [1, '#1a2036']]), 'rgba(14,18,36,0.85)', 1.4)
      // Mặt trên kim loại bóng
      const top = lin(p, -42, -10, 42, 8, [[0, '#69789e'], [0.25, '#eef5ff'], [0.5, '#a2b2d6'], [0.78, '#ffffff'], [1, '#586485']])
      oval(p, 0, -3.5, 42, 11.5, top, 'rgba(20,28,54,0.8)', 1.3)
      // Rãnh viền
      oval(p, 0, -3.5, 28, 6.8, 'rgba(26,34,62,0.35)')
    }),
    big: sprite(76, 76, p => drawRock(p, 28, 0.2)),
    small: sprite(50, 50, p => drawRock(p, 17, 1.4)),
    boss: BOSS_PAINTERS.map(paint => sprite(210, 210, paint)),
    craft: PILOTS.map((color, idx) => sprite(82, 84, p => drawCraft(p, color, idx))),
    egg: sprite(30, 34, p => {
      const fill = rad(p, -2.8, -4, 1, 0, 0, 12, [[0, '#ffffff'], [0.55, '#f7f4eb'], [0.88, '#cfd6eb'], [1, '#8c97ba']])
      oval(p, 0, 0, 8, 10.2, fill, 'rgba(32,38,68,0.65)', 1.1)
      spec(p, -2.6, -3.8, 2.2, 3.4, -0.35, 0.85)
    }),
    bomb: sprite(44, 48, p => {
      // Trứng bom rạn nứt dung nham phát sáng
      const shell = rad(p, -3, -5, 1.5, 0, 0, 17, [[0, '#fff7ed'], [0.5, '#d6cfdb'], [0.88, '#6e647a'], [1, '#2b2438']])
      oval(p, 0, 0, 12.5, 15.2, shell, 'rgba(30,18,40,0.85)', 1.3)
      // Khe nứt dung nham nóng chảy
      p.save(); p.shadowColor = '#ff5e1a'; p.shadowBlur = 8
      p.strokeStyle = '#ff6a1a'; p.lineWidth = 2.6
      p.beginPath(); p.moveTo(-11, 0); p.lineTo(-5, -5); p.lineTo(0, 3); p.lineTo(6, -4); p.lineTo(11, 1); p.stroke()
      p.strokeStyle = '#fff08a'; p.lineWidth = 1.2; p.stroke()
      p.restore()
      oval(p, 0, 8, 4.5, 3.2, rad(p, 0, 8, 0.5, 0, 8, 5, [[0, '#fff799'], [0.5, '#ff681a'], [1, '#a80c1c']]))
    }),
    bit: sprite(28, 28, p => {
      oval(p, 0, 0, 8, 7, rad(p, -2, -2, 1, 0, 0, 8, [[0, '#ffffff'], [0.6, '#ffe5a3'], [1, '#cc8426']]), 'rgba(92,48,0,0.65)', 1)
      oval(p, 0, 0, 4, 3.8, rad(p, -1, -1, 0.5, 0, 0, 4, [[0, '#fff599'], [0.6, '#ff9d00'], [1, '#cc4b00']]))
    }),
    leg: sprite(46, 50, p => {
      // Quầng ấm vàng nhẹ giúp đùi gà luôn hấp dẫn
      oval(p, 0, -2, 18, 20, rad(p, 0, -2, 2, 0, -2, 18, [[0, 'rgba(255,212,92,0.34)'], [1, 'rgba(255,160,40,0)']]))
      // Xương trắng + giấy xếp đầu xương kiểu nhà hàng
      const bone = lin(p, -4, 4, 4, 18, [[0, '#ffffff'], [0.6, '#f0eadc'], [1, '#c9bea8']])
      poly(p, 'M-3 4H3V13.5Q8.5 12.5 6.5 16.5Q3.5 20 0 17Q-3.5 20 -6.5 16.5Q-8.5 12.5 -3 13.5Z', bone, 'rgba(84,56,34,0.7)', 1.1)
      // Giấy bọc xương màu trắng xanh
      poly(p, 'M-4.5 6H4.5L5.5 12.5L2 11L0 13L-2 11L-5.5 12.5Z', '#ffffff', 'rgba(130,145,175,0.7)', 0.9)
      // Thịt đùi gà quay vàng bóng rực rỡ
      const meat = rad(p, -3.5, -8.5, 1.5, 0, -4, 16, [
        [0, '#ffd478'], [0.35, '#e87f24'], [0.75, '#b8490b'], [1, '#662003']
      ])
      poly(p, 'M0 7.5C-13.5 4.5 -12.5 -8.5 -5.5 -15C2 -20 13 -13.5 11.5 -1C10 6 4 8.5 0 7.5Z', meat, 'rgba(72,22,4,0.75)', 1.2)
      // Bóng mỡ giòn & gia vị
      spec(p, -4.5, -8.5, 3.2, 1.8, -0.65, 0.65)
      p.fillStyle = 'rgba(255,235,170,0.45)'
      for (const [x, y] of [[3, -8], [5, -2], [-2, -1], [1, -12]]) oval(p, x, y, 0.9, 0.9, '#ffe8a8')
    }),
    ion: makeBolt('ion', 7.5, 25),
    fan: makeBolt('fan', 12, 16),
    beam: makeBolt('beam', 10, 56),
    rocket: sprite(42, 72, p => {
      // Cánh đuôi tên lửa đỏ ánh kim
      sym(p, () => {
        poly(p, 'M6 7L16 21L15 24H6Z', lin(p, 6, 7, 16, 24, [[0, '#ff8ca0'], [0.5, '#e62245'], [1, '#78081e']]), 'rgba(34,12,24,0.8)', 1.1)
      })
      // Họng đẩy
      poly(p, 'M-6 20H6L4.5 26H-4.5Z', '#4d5878', '#1b2138', 1)
      // Thân tên lửa kim loại trắng bạc
      const body = lin(p, -9, 0, 9, 0, [[0, '#8e9dc2'], [0.35, '#ffffff'], [0.7, '#c9d5ed'], [1, '#637196']])
      poly(p, 'M0 -28C9 -16 9 4 8 21H-8C-9 4 -9 -16 0 -28Z', body, 'rgba(20,26,50,0.85)', 1.2)
      // Đầu đạn đỏ
      poly(p, 'M0 -28C6 -20 7.5 -14 8 -10H-8C-7.5 -14 -6 -20 0 -28Z', lin(p, -8, -28, 8, -10, [[0, '#ff9bab'], [0.45, '#f02446'], [1, '#850820']]), 'rgba(40,8,18,0.75)', 1)
      // Cửa sổ nhỏ phát sáng
      oval(p, 0, -2, 3.2, 3.2, '#4cebff', '#1c3b6e', 1)
    }),
    gift: Object.fromEntries(Object.keys(GIFT_ICON).map(kind => [kind, makeGift(kind)]))
  }

  // ── Nền không gian độ phân giải 2× cho 4 thiên hà ───────────────────────────
  function scene(look) {
    const c = document.createElement('canvas'), p = c.getContext('2d')
    c.width = W * 2; c.height = H * 2
    p.scale(2, 2)

    const skyGrad = p.createLinearGradient(0, 0, 0, H)
    const palettes = [
      ['#030616', '#0b1236', '#161b4f', '#0a0f2b'],
      ['#020c14', '#062436', '#0b3d4f', '#041724'],
      ['#10030a', '#2b0a1b', '#471525', '#170610'],
      ['#070217', '#1d0840', '#381263', '#0e0424'],
      ['#010205', '#0a0d1c', '#1b1526', '#050409']
    ][look]
    palettes.forEach((col, i) => skyGrad.addColorStop(i / 3, col))
    p.fillStyle = skyGrad; p.fillRect(0, 0, W, H)

    const nebula = (x, y, rx, ry, rot, col, alpha) => {
      p.save(); p.translate(x, y); p.rotate(rot); p.scale(1, ry / rx)
      const gNeb = p.createRadialGradient(0, 0, 0, 0, 0, rx)
      gNeb.addColorStop(0, col + alpha)
      gNeb.addColorStop(0.55, col + '22')
      gNeb.addColorStop(1, col + '00')
      p.fillStyle = gNeb; p.beginPath(); p.arc(0, 0, rx, 0, TAU); p.fill()
      p.restore()
    }
    const [c1, c2, c3] = [
      ['#3b5cff', '#8b3dff', '#22d3ee'],
      ['#14d9b8', '#2575fc', '#74f7d4'],
      ['#ff5436', '#c42467', '#ffa63b'],
      ['#b83dff', '#ff47a3', '#ffd470'],
      ['#ff8a2b', '#4a5cff', '#ffd9a0']
    ][look]
    nebula(95, 165, 250, 170, -0.4, c1, '68')
    nebula(445, 420, 290, 210, 0.35, c2, '60')
    nebula(190, 620, 240, 150, -0.25, c3, '44')
    nebula(330, 220, 170, 110, 0.5, c3, '32')

    // Dải sao xa lấp lánh nhiều sắc độ
    for (let i = 0; i < 210; i++) {
      const sx = (i * 137.508 + look * 53) % W
      const sy = (i * 263.17 + look * 97) % H
      const sr = 0.45 + (i % 5) * 0.28
      p.globalAlpha = 0.22 + (i % 8) * 0.095
      p.fillStyle = i % 11 === 0 ? '#ffe5a3' : i % 7 === 0 ? '#a8e3ff' : i % 13 === 0 ? '#ffc4eb' : '#ffffff'
      p.beginPath(); p.arc(sx, sy, sr, 0, TAU); p.fill()
      if (i % 29 === 0) { // Chữ thập lóe sáng sao lớn
        p.globalAlpha = 0.48
        p.fillRect(sx - sr * 4.2, sy - 0.45, sr * 8.4, 0.9)
        p.fillRect(sx - 0.45, sy - sr * 4.2, 0.9, sr * 8.4)
      }
    }
    p.globalAlpha = 1

    const planet = (x, y, r, hi, mid, lo, rim, bands) => {
      // Khí quyển tỏa sáng viền ngoài
      const halo = rad(p, x, y, r * 0.85, x, y, r * 1.24, [
        [0, rim + '55'], [0.6, rim + '18'], [1, rim + '00']
      ])
      oval(p, x, y, r * 1.24, r * 1.24, halo)

      p.save()
      p.beginPath(); p.arc(x, y, r, 0, TAU); p.clip()
      const shade = rad(p, x - r * 0.38, y - r * 0.38, r * 0.08, x, y, r * 1.08, [
        [0, hi], [0.55, mid], [1, lo]
      ])
      p.fillStyle = shade; p.fillRect(x - r, y - r, r * 2, r * 2)
      // Dải mây cong tự nhiên
      for (const [at, tall, alpha] of bands) {
        p.globalAlpha = alpha; p.fillStyle = hi
        p.beginPath()
        p.ellipse(x, y + at * r, r * 1.2, tall * r, -0.15, 0, TAU)
        p.fill()
      }
      // Bóng tối phía khuất ánh sáng mềm mại, giữ nổi bật phần được chiếu sáng
      p.globalAlpha = 1
      const shadow = rad(p, x - r * 0.48, y - r * 0.48, r * 0.42, x + r * 0.25, y + r * 0.25, r * 1.25, [
        [0, 'rgba(0,0,0,0)'], [0.68, 'rgba(5,8,28,0.16)'], [1, 'rgba(4,6,22,0.54)']
      ])
      p.fillStyle = shadow; p.fillRect(x - r, y - r, r * 2, r * 2)
      p.restore()
    }

    const ring = (x, y, r, cols, from, to) => {
      p.save(); p.translate(x, y); p.rotate(-0.34)
      for (const [k, lw, col, a] of cols) {
        p.strokeStyle = col; p.lineWidth = r * lw; p.globalAlpha = a
        p.beginPath(); p.ellipse(0, 0, r * k, r * k * 0.28, 0, from, to); p.stroke()
      }
      p.restore()
    }

    if (look === 0) {
      const rings = [[1.48, 0.12, '#c7a278', 0.55], [1.74, 0.22, '#f0d4a8', 0.78], [2.04, 0.09, '#9ec4ff', 0.42]]
      ring(405, 175, 66, rings, Math.PI, TAU)
      planet(405, 175, 66, '#ffe2a8', '#cf8451', '#3b1c2a', '#ffd094', [[-0.5, 0.14, 0.18], [0.05, 0.2, 0.14], [0.48, 0.11, 0.12]])
      ring(405, 175, 66, rings, 0, Math.PI)
      planet(82, 565, 24, '#dce6ff', '#6c7db0', '#1c2242', '#9ec4ff', [])
    } else if (look === 1) {
      planet(102, 605, 138, '#94fff0', '#18969e', '#052236', '#4ff5e4', [[-0.55, 0.11, 0.2], [-0.08, 0.22, 0.16], [0.45, 0.13, 0.14]])
      planet(438, 128, 30, '#e3fbff', '#4b9ec2', '#12334d', '#7ee8ff', [[-0.2, 0.18, 0.18]])
    } else if (look === 2) {
      planet(458, 568, 158, '#ffb685', '#b8373e', '#260814', '#ff7b4a', [[-0.62, 0.1, 0.16], [-0.22, 0.18, 0.15], [0.32, 0.12, 0.14]])
      // Vành đai tiểu hành tinh xa tạo chiều sâu
      for (let i = 0; i < 28; i++) {
        const ax = i * 21.5, ay = 248 - ax * 0.2 + (i * 37) % 62, ar = 2.6 + (i * 5) % 8
        const rockFill = rad(p, ax - ar * 0.4, ay - ar * 0.4, 0.5, ax, ay, ar * 1.2, [[0, '#784654'], [1, '#1d0a12']])
        oval(p, ax, ay, ar * 1.3, ar * 0.9, rockFill, null, 0, i * 0.7)
      }
    } else if (look === 4) {
      // Hố đen với đĩa bồi tụ rực cháy
      const disc = [[2.5, .1, '#7a3a12', .5], [2.15, .2, '#e0701d', .7], [1.75, .22, '#ffc266', .85], [1.45, .1, '#fff3d6', .95]]
      ring(W / 2, 235, 74, disc, Math.PI, TAU)
      oval(p, W / 2, 235, 92, 92, rad(p, W / 2, 235, 66, W / 2, 235, 92, [[0, 'rgba(255,214,150,.95)'], [.25, 'rgba(255,140,50,.5)'], [1, 'rgba(255,110,30,0)']]))
      oval(p, W / 2, 235, 70, 70, '#020206')
      ring(W / 2, 235, 74, disc, 0, Math.PI)
    } else {
      // Thiên hà xoắn ốc đa nhánh rực rỡ
      p.save(); p.translate(W / 2, 248)
      nebula(0, 0, 195, 115, -0.18, '#b84dff', '48')
      for (let i = 0; i < 820; i++) {
        const arm = i % 3
        const a = i * 0.019 + arm * (TAU / 3)
        const dist = Math.pow(i / 820, 0.78) * 265
        const jitterX = ((i * 19) % 23) - 11.5, jitterY = ((i * 31) % 19) - 9.5
        const x = Math.cos(a) * dist + jitterX
        const y = Math.sin(a) * dist * 0.52 + jitterY
        p.globalAlpha = Math.max(0.08, 0.85 - dist / 300)
        p.fillStyle = i % 4 === 0 ? '#fff2c2' : i % 3 === 0 ? '#ff9be0' : '#c6adff'
        p.beginPath(); p.arc(x, y, 0.65 + (i % 4) * 0.32, 0, TAU); p.fill()
      }
      p.globalAlpha = 1
      nebula(0, 0, 105, 62, -0.15, '#fff4cc', 'bb')
      nebula(0, 0, 42, 28, -0.15, '#ffffff', 'dd')
      p.restore()
    }
    return c
  }

  // 3 lớp sao thị sai tạo cảm giác bay xuyên vũ trụ
  const stars = Array.from({ length: 85 }, (_, i) => ({
    x: (i * 137.508) % W,
    y: (i * 83.31) % H,
    layer: i % 3,
    v: [26, 72, 158][i % 3] + (i % 5) * 6,
    r: [0.85, 1.25, 1.75][i % 3],
    col: i % 9 === 0 ? '#ffe599' : i % 6 === 0 ? '#9de2ff' : '#ffffff',
    phase: i * 1.37
  }))

  // ── Trạng thái hiệu ứng (hạt, lông gà, sóng xung kích, chớp đầu nòng) ────────
  let ratio = 1, parts = [], ringsFx = [], texts = [], splats = [], flashes = []
  let shake = 0, blastFlash = 0, clock = 0, back = null, wash = 0, warp = 0

  // Bản sao đúng cỡ đang hiện trên màn hình, để khỏi thu nhỏ ảnh lớn ở mỗi khung hình.
  let zoom = 1
  const sized = img => {
    if (zoom >= S) return img.c
    if (img.zoom !== zoom) {
      const c = img.near = document.createElement('canvas'), p = c.getContext('2d')
      c.width = Math.ceil(img.w * zoom); c.height = Math.ceil(img.h * zoom)
      p.imageSmoothingQuality = 'high'
      p.drawImage(img.c, 0, 0, c.width, c.height)
      img.zoom = zoom
    }
    return img.near
  }
  const put = (img, x, y, a = 0, sx = 1, sy = sx) => {
    const c = sx > 1.15 ? img.c : sized(img)
    if (a || sx !== sy) {
      g.save(); g.translate(x, y); if (a) g.rotate(a); if (sx !== sy) g.scale(sx, sy)
      const s = sx === sy ? sx : 1
      g.drawImage(c, -img.w * s / 2, -img.h * s / 2, img.w * s, img.h * s)
      g.restore()
    } else {
      g.drawImage(c, x - img.w * sx / 2, y - img.h * sx / 2, img.w * sx, img.h * sx)
    }
  }

  const spawn = (kind, x, y, count, opts = {}) => {
    if (calm) count = Math.ceil(count / 3)
    const { colors = ['#fff'], speed = 200, size = 3, lifeMin = 0.35, lifeMax = 0.78, gravity = 90 } = opts
    for (let i = 0; i < count && parts.length < 380; i++) {
      const a = Math.random() * TAU
      const v = speed * (0.28 + Math.random() * 0.78)
      const life = lifeMin + Math.random() * (lifeMax - lifeMin)
      parts.push({
        kind, x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life, max: life,
        r: size * (0.65 + Math.random() * 0.75),
        rot: Math.random() * TAU,
        spin: (Math.random() - 0.5) * 10,
        color: colors[i % colors.length],
        gravity
      })
    }
  }

  const addRing = (x, y, maxR, color, lw = 4, life = 0.28) => {
    if (ringsFx.length < 28) ringsFx.push({ x, y, r: 6, maxR, color, lw, life, max: life })
  }

  const say = (x, y, text, size = 17, color = '#ffda50') => {
    if (texts.length < 16) texts.push({ x: Math.min(W - 64, Math.max(64, x)), y, text, size, color, life: 1.05, max: 1.05 })
  }

  // ── Vẽ bầu trời & sao thị sai ───────────────────────────────────────────────
  function drawSky(s, dt) {
    const look = lookOf(s)
    if (back?.look !== look) {
      wash = back && !calm ? 1 : 0
      back = { look, image: scene(look), old: back?.image }
    }
    if (!back.near) {
      const c = back.near = document.createElement('canvas'), p = c.getContext('2d', { alpha: false })
      c.width = canvas.width; c.height = canvas.height
      p.imageSmoothingQuality = 'high'
      p.drawImage(back.image, 0, 0, c.width, c.height)
    }
    g.drawImage(back.near, 0, 0, W, H)
    if (wash > 0) {
      wash = Math.max(0, wash - dt * 0.9)
      g.globalAlpha = wash
      g.drawImage(back.old, 0, 0, W, H)
      g.globalAlpha = 1
    }
    const targetWarp = !calm && (s.phase === 'clear' || s.phase === 'intro') ? 1 : 0
    warp += (targetWarp - warp) * Math.min(1, dt * 3.5)
    const speedMult = 1 + warp * 2.6
    const stepDt = calm ? 0 : dt

    for (const st of stars) {
      st.y += st.v * speedMult * stepDt
      if (st.y > H + 12) { st.y = -12; st.x = (st.x + 113.7) % W }
      const twinkle = calm ? 0.85 : 0.65 + 0.35 * Math.sin(clock * (2 + st.layer) + st.phase)
      const tail = st.r + st.v * (0.032 + warp * 0.14)
      g.globalAlpha = (0.3 + st.layer * 0.25) * twinkle
      g.fillStyle = st.col
      g.fillRect(st.x - st.r * 0.5, st.y, st.r, tail)
    }
    g.globalAlpha = 1
  }

  // ── Vẽ kẻ địch (Gà, Trùm, Đĩa bay, Thiên thạch) ─────────────────────────────
  function drawFoe(f, dt) {
    const sway = calm ? 0 : Math.sin(clock * 4.5 + f.id) * 0.075
    if (f.type === 'boss') {
      const pulse = calm ? 1 : 1 + Math.sin(clock * 3.2 + f.id) * 0.024
      const scale = pulse * (f.r / 62) * 0.96

      // Hiệu ứng động riêng cho từng Trùm
      if (f.look === 1) {
        // Đuôi sao chổi cháy rực động nhiều nhánh phía sau Song Kê
        g.save(); g.globalCompositeOperation = 'lighter'
        for (let i = 0; i < 4; i++) {
          const wob = calm ? (i - 1.5) * 6 : Math.sin(clock * 15 + i * 1.7 + f.id) * 14 + (i - 1.5) * 8
          const hTail = (84 + i * 20) * scale
          const spread = (28 - i * 4.5) * scale
          const flame = lin(g, f.x, f.y - 6, f.x + wob, f.y - hTail, [
            [0, i === 0 ? 'rgba(255,252,205,0.92)' : 'rgba(255,165,36,0.72)'],
            [0.5, 'rgba(255,78,20,0.42)'],
            [1, 'rgba(255,30,10,0)']
          ])
          g.fillStyle = flame
          g.beginPath()
          g.moveTo(f.x - spread, f.y - 6)
          g.quadraticCurveTo(f.x + wob * 0.55, f.y - hTail * 0.65, f.x + wob, f.y - hTail * 1.18)
          g.quadraticCurveTo(f.x + wob * 0.55 + spread * 0.4, f.y - hTail * 0.55, f.x + spread, f.y - 6)
          g.closePath(); g.fill()
        }
        g.restore()
      } else if (f.look === 3) {
        // Hào quang tinh vân lung linh sau Nữ Hoàng Lông Vũ
        g.save(); g.globalCompositeOperation = 'lighter'
        const neb = rad(g, f.x, f.y - 14, 12, f.x, f.y - 14, 96 * scale, [
          [0, 'rgba(255,130,245,0.45)'], [0.55, 'rgba(130,60,255,0.22)'], [1, 'rgba(90,20,200,0)']
        ])
        oval(g, f.x, f.y - 14, 96 * scale, 82 * scale, neb)
        g.restore()
      }

      put(art.boss[f.look], f.x, f.y, sway * 0.55, scale)

      // Chi tiết ánh sáng sống trên thân Trùm
      g.save(); g.globalCompositeOperation = 'lighter'
      if (f.look === 0) {
        // Đèn radar chớp dịu trên ăng-ten Gà Vệ Tinh
        const glowA = calm ? 0.65 : 0.45 + 0.55 * Math.abs(Math.sin(clock * 4.5))
        g.globalAlpha = glowA
        oval(g, f.x, f.y - 74 * scale, 14 * scale, 14 * scale, rad(g, f.x, f.y - 74 * scale, 1, f.x, f.y - 74 * scale, 14 * scale, [[0, '#ff6e82'], [1, 'rgba(255,40,70,0)']]))
      } else if (f.look === 2) {
        // Đèn xoay quanh vành đĩa bay Trạm Ấp
        for (let i = 0; i < 6; i++) {
          const ang = (calm ? 0 : clock * 2.2) + (i / 6) * TAU
          const lx = f.x + Math.cos(ang) * 66 * scale
          const ly = f.y + (16 + Math.sin(ang) * 18) * scale
          if (Math.sin(ang) > -0.25) {
            const col = i % 2 ? '#59ffbc' : '#ffda50'
            oval(g, lx, ly, 5 * scale, 5 * scale, col)
          }
        }
      }
      g.restore()

      // Khói & tia lửa báo hiệu khi Trùm còn dưới 50% máu
      if (!calm && dt > 0 && f.hp < f.max * 0.5 && Math.random() < dt * 11) {
        const ox = f.x + (Math.random() - 0.5) * f.r * 1.1
        const oy = f.y + (Math.random() - 0.5) * f.r * 0.8
        spawn('smoke', ox, oy, 1, { colors: ['#524861', '#ff7b29'], speed: 45, size: 7, lifeMin: 0.35, lifeMax: 0.65, gravity: -60 })
        if (Math.random() < 0.45) spawn('spark', ox, oy, 2, { colors: ['#fff08a', '#ff8024'], speed: 150, size: 2.2, lifeMin: 0.2, lifeMax: 0.38, gravity: 60 })
      }
    } else if (f.type === 'rock') {
      put(f.big ? art.big : art.small, f.x, f.y, (f.a || clock) + 0.001)
    } else if (f.type === 'chick') {
      const flap = calm || Math.sin(clock * 14 + f.id) > 0 ? 0 : 1
      put(art.chick[flap], f.x, f.y, sway)
    } else {
      const wave = calm ? 0.5 : (Math.sin(clock * 11.5 + f.id * 1.8) + 1) * 0.5
      const frameIdx = Math.min(FLAPS.length - 1, Math.floor(wave * FLAPS.length))
      const bob = calm ? 0 : Math.sin(clock * 11.5 + f.id * 1.8) * 1.8
      put(art[f.type][f.look][frameIdx], f.x, f.y - bob, sway, 0.86)
      if (f.disc) {
        put(art.disc, f.x, f.y + 21, sway * 0.7, 0.96)
        // Đèn chạy quanh vành đĩa bay
        g.save(); g.globalCompositeOperation = 'lighter'
        const step = Math.floor((calm ? 0 : clock * 6) + f.id) % 3
        for (let i = 0; i < 3; i++) {
          const lx = f.x + (i - 1) * 24, ly = f.y + 24
          const on = i === step
          oval(g, lx, ly, on ? 5.5 : 3.2, on ? 4 : 2.4, on ? '#7dffb3' : 'rgba(90,230,255,0.5)')
        }
        g.restore()
      }
    }

    // Chớp sáng trúng đạn mượt mà (không chói gắt)
    if (f.flash > 0) {
      g.save()
      g.globalCompositeOperation = 'lighter'
      g.globalAlpha = Math.min(0.65, f.flash * 6.5)
      const hitGlow = rad(g, f.x, f.y, 2, f.x, f.y, f.r * 1.08, [
        [0, '#ffffff'], [0.55, '#ffd480'], [1, 'rgba(255,100,130,0)']
      ])
      oval(g, f.x, f.y, f.r * 1.08, f.r * 1.08, hitGlow)
      g.restore()
    }
  }

  // ── Vẽ chiến cơ người chơi với phản lực, nghiêng cánh và lá chắn ────────────
  function drawShip(p, names, dt) {
    if (!p.alive || p.down) return
    const safePulse = p.safe > 0 && !calm ? 0.78 + 0.22 * Math.sin(clock * 8) : 1
    g.globalAlpha = p.away ? 0.35 : safePulse

    // Luồng phản lực đôi phát sáng cộng hưởng
    const flameColors = p.id === 0
      ? [['#258cff', '#7ee8ff', '#ffffff']]
      : [['#ff4524', '#ffbe3d', '#ffffff']]
    const [outerCol, midCol, coreCol] = flameColors[0]
    const leanX = Math.max(-1, Math.min(1, p.lean || 0))
    const sx = 1 - Math.abs(leanX) * 0.14

    g.save()
    g.translate(p.x, p.y)
    g.rotate(leanX * 0.26)
    g.globalCompositeOperation = 'lighter'
    for (const nx of [-7 * sx, 7 * sx]) {
      const jitter = calm ? 0 : Math.sin(clock * 38 + p.id * 3 + nx) * 3.5
      const len = 24 + jitter
      const plume = lin(g, nx, 23, nx, 25 + len, [[0, coreCol], [0.35, midCol], [0.75, outerCol], [1, outerCol + '00']])
      g.fillStyle = plume
      g.beginPath()
      g.moveTo(nx - 4.8, 23)
      g.quadraticCurveTo(nx, 27 + len * 1.25, nx + 4.8, 23)
      g.closePath(); g.fill()
      // Lõi trắng
      g.fillStyle = coreCol
      g.beginPath()
      g.moveTo(nx - 2.2, 23)
      g.quadraticCurveTo(nx, 25 + len * 0.65, nx + 2.2, 23)
      g.closePath(); g.fill()
    }
    // Ánh sáng vũ khí đang trang bị tại hai đầu cánh
    const wCol = SHOT_COLOR[p.weapon || 'ion'][0]
    for (const wx of [-30 * sx, 30 * sx]) {
      const tipGlow = rad(g, wx, -1, 0.5, wx, -1, 7, [[0, '#ffffff'], [0.45, wCol], [1, wCol + '00']])
      oval(g, wx, -1, 7, 7, tipGlow)
    }
    g.restore()

    // Hạt lửa phản lực bay ngược phía sau
    if (!calm && dt > 0 && !p.away && Math.random() < dt * 28) {
      parts.push({
        kind: 'spark',
        x: p.x + (Math.random() < 0.5 ? -7 : 7) + (Math.random() - 0.5) * 3,
        y: p.y + 30,
        vx: (Math.random() - 0.5) * 24,
        vy: 140 + Math.random() * 90,
        life: 0.16, max: 0.16, r: 1.9, rot: 0, spin: 0,
        color: p.id === 0 ? '#7ce8ff' : '#ffd25c', gravity: 0
      })
    }

    // Thân chiến cơ có hiệu ứng nghiêng 3D giả lập
    put(art.craft[p.id], p.x, p.y, leanX * 0.26, sx, 1)

    // Lá chắn năng lượng lục giác khi đang bất tử
    if (p.safe > 0) {
      g.save()
      g.globalCompositeOperation = 'lighter'
      const shR = 39
      const shieldGrad = rad(g, p.x - 10, p.y - 12, 4, p.x, p.y, shR, [
        [0, 'rgba(140,240,255,0.04)'],
        [0.72, 'rgba(70,215,255,0.16)'],
        [0.92, 'rgba(130,245,255,0.58)'],
        [1, 'rgba(210,252,255,0.9)']
      ])
      oval(g, p.x, p.y, shR, shR, shieldGrad, 'rgba(165,245,255,0.85)', 2)
      // Vòng năng lượng xoay nhẹ
      g.translate(p.x, p.y)
      g.rotate(calm ? 0 : clock * 2.2)
      g.strokeStyle = 'rgba(180,248,255,0.55)'; g.lineWidth = 1.6
      g.setLineDash([12, 10])
      g.beginPath(); g.arc(0, 0, shR - 5, 0, TAU); g.stroke()
      g.restore()
    }

    if (names) {
      const half = Math.min(W / 2, names[p.id].length * 3.8 + 8)
      label(names[p.id], Math.max(half, Math.min(W - half, p.x)), Math.min(H - 6, p.y + 49), 12, '#ffffff')
    }
    g.globalAlpha = 1
  }

  function label(text, x, y, size, color, scale = 1) {
    g.save()
    g.translate(x, y)
    if (scale !== 1) g.scale(scale, scale)
    g.font = `900 ${size}px "Segoe UI",Arial,sans-serif`
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
    g.lineWidth = Math.max(3, size * 0.24)
    g.strokeStyle = 'rgba(10,12,32,0.92)'; g.strokeText(text, 0, 0)
    const fill = lin(g, 0, -size * 0.5, 0, size * 0.5, [[0, '#ffffff'], [0.35, color], [1, color]])
    g.fillStyle = fill; g.fillText(text, 0, 0)
    g.restore()
  }

  // ── Trứng ốp la vỡ ở đáy màn hình ───────────────────────────────────────────
  function drawSplats(s, dt) {
    for (const c of s.eggs) {
      if (c.y > H - 16 && !splats.some(o => o.id === c.id)) {
        splats.push({ id: c.id, x: c.x, life: 1.05, fresh: true })
        spawn('spark', c.x, H - 10, 5, { colors: ['#ffffff', '#ffcb33'], speed: 95, size: 2.2, lifeMin: 0.2, lifeMax: 0.35, gravity: 180 })
      }
    }
    for (const o of splats) {
      o.life -= dt
      g.globalAlpha = Math.max(0, Math.min(1, o.life * 1.9))
      oval(g, o.x, H - 6.5, 17, 5.2, rad(g, o.x - 4, H - 8, 1, o.x, H - 6.5, 17, [[0, '#ffffff'], [0.7, '#eef3ff'], [1, '#b8c3de']]), 'rgba(32,38,68,0.5)', 1)
      oval(g, o.x, H - 8.5, 6.2, 4, rad(g, o.x - 2, H - 10, 0.8, o.x, H - 8.5, 6.2, [[0, '#fff291'], [0.45, '#ffae14'], [1, '#c95c00']]))
      spec(g, o.x - 2, H - 10, 1.8, 1, -0.3, 0.85)
    }
    splats = splats.filter(o => o.life > 0)
    g.globalAlpha = 1
  }

  // ── Vẽ hệ thống hạt nâng cao (lông gà bay, tia lửa, khói nổ, mảnh đá) ──────
  function drawParticles(dt) {
    // Sóng xung kích lan tỏa
    for (const rf of ringsFx) {
      rf.life -= dt
      const t = 1 - Math.max(0, rf.life / rf.max)
      const r = rf.r + (rf.maxR - rf.r) * (1 - (1 - t) ** 2)
      g.save()
      g.globalCompositeOperation = 'lighter'
      g.globalAlpha = Math.max(0, 1 - t) * 0.85
      g.strokeStyle = rf.color; g.lineWidth = rf.lw * (1 - t * 0.7)
      g.beginPath(); g.arc(rf.x, rf.y, r, 0, TAU); g.stroke()
      g.restore()
    }
    ringsFx = ringsFx.filter(rf => rf.life > 0)

    // Chớp đầu nòng tàu
    for (const fl of flashes) {
      fl.life -= dt
      const a = Math.max(0, fl.life / fl.max)
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a
      const fg = rad(g, fl.x, fl.y, 1, fl.x, fl.y, 16, [[0, '#ffffff'], [0.45, fl.color], [1, fl.color + '00']])
      oval(g, fl.x, fl.y, 16 * a + 4, 10 * a + 3, fg)
      g.restore()
    }
    flashes = flashes.filter(fl => fl.life > 0)

    // Các loại hạt vật lý
    for (const p of parts) {
      p.life -= dt
      const prog = Math.max(0, p.life / p.max)
      if (p.kind === 'feather') {
        // Lông gà lượn và giảm tốc tự nhiên trong không gian
        p.vx *= 1 - Math.min(0.9, dt * 2.4)
        p.vy = p.vy * (1 - Math.min(0.9, dt * 2.1)) + p.gravity * dt
        p.x += p.vx * dt + Math.sin(clock * 7 + p.rot) * 18 * dt
        p.y += p.vy * dt
        p.rot += p.spin * dt
        g.save()
        g.translate(p.x, p.y); g.rotate(p.rot)
        g.globalAlpha = Math.min(1, prog * 1.8)
        g.fillStyle = p.color
        g.beginPath()
        g.ellipse(0, 0, p.r * 2.2, p.r * 0.78, 0, 0, TAU)
        g.fill()
        g.strokeStyle = 'rgba(20,26,56,0.35)'; g.lineWidth = 0.7; g.stroke()
        g.restore()
      } else if (p.kind === 'spark') {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gravity * dt
        g.save()
        g.globalCompositeOperation = 'lighter'
        g.globalAlpha = prog
        g.strokeStyle = p.color; g.lineWidth = p.r
        g.beginPath()
        g.moveTo(p.x, p.y)
        g.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032)
        g.stroke()
        g.restore()
      } else if (p.kind === 'smoke') {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gravity * dt
        const sz = p.r * (1.8 - prog * 0.8)
        g.save()
        if (p.color !== '#524861') g.globalCompositeOperation = 'lighter'
        g.globalAlpha = prog * 0.75
        const sg = rad(g, p.x, p.y, 0.5, p.x, p.y, sz, [[0, p.color], [1, p.color + '00']])
        oval(g, p.x, p.y, sz, sz, sg)
        g.restore()
      } else {
        // Mảnh đá / mảnh vỏ trứng quay
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gravity * dt; p.rot += p.spin * dt
        g.save()
        g.translate(p.x, p.y); g.rotate(p.rot)
        g.globalAlpha = Math.min(1, prog * 1.6)
        g.fillStyle = p.color
        g.fillRect(-p.r, -p.r * 0.75, p.r * 2, p.r * 1.5)
        g.restore()
      }
    }
    parts = parts.filter(p => p.life > 0)
    g.globalAlpha = 1
  }

  return {
    resize(w, h, r) { ratio = r; canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); zoom = Math.max(canvas.width / W, canvas.height / H); if (back) back.near = null },
    react(events) {
      for (const e of events) {
        if (e.type === 'foe') {
          const pal = FEATHER_PALETTE[e.look || 0] || FEATHER_PALETTE[0]
          spawn('feather', e.x, e.y, 11, { colors: pal, speed: 185, size: 4.1, lifeMin: 0.55, lifeMax: 1.05, gravity: 55 })
          spawn('spark', e.x, e.y, 7, { colors: ['#ffffff', '#ffda50', '#ff8533'], speed: 240, size: 2.4, lifeMin: 0.18, lifeMax: 0.36, gravity: 40 })
          addRing(e.x, e.y, 34, '#ffe17a', 3, 0.24)
          say(e.x, e.y - 12, '+' + e.points, 15, '#ffe066')
        }
        if (e.type === 'rock') {
          spawn('debris', e.x, e.y, 11, { colors: ['#b8a89e', '#786c73', '#4a3f4a', '#ff944d'], speed: 220, size: 4.5, lifeMin: 0.38, lifeMax: 0.72, gravity: 150 })
          spawn('smoke', e.x, e.y, 5, { colors: ['#ff9c40', '#524861'], speed: 90, size: 11, lifeMin: 0.3, lifeMax: 0.55, gravity: 10 })
          addRing(e.x, e.y, 36, '#ffb266', 3, 0.24)
        }
        if (e.type === 'boss') {
          spawn('feather', e.x, e.y, 28, { colors: ['#ffffff', '#ffda50', '#ff5c8a', '#9e78ff'], speed: 340, size: 5.5, lifeMin: 0.8, lifeMax: 1.4, gravity: 45 })
          spawn('spark', e.x, e.y, 44, { colors: ['#ffffff', '#fff08a', '#ff8c1a', '#ff3b5c'], speed: 460, size: 3.4, lifeMin: 0.35, lifeMax: 0.8, gravity: 60 })
          spawn('smoke', e.x, e.y, 18, { colors: ['#fff099', '#ff7b1c', '#ff3355'], speed: 220, size: 22, lifeMin: 0.45, lifeMax: 0.9, gravity: -20 })
          addRing(e.x, e.y, 150, '#ffffff', 7, 0.48)
          addRing(e.x, e.y, 120, '#ffae2b', 5, 0.4)
          say(e.x, e.y, '+' + e.points, 30, '#ffea70')
          shake = 0.65; blastFlash = calm ? 0 : 0.45
        }
        if (e.type === 'burst') {
          const cols = SHOT_COLOR[e.kind] || SHOT_COLOR.ion
          spawn('spark', e.x, e.y, 4, { colors: [cols[1], cols[0]], speed: 145, size: 2, lifeMin: 0.14, lifeMax: 0.28, gravity: 20 })
          addRing(e.x, e.y, 16, cols[0], 2, 0.14)
        }
        if (e.type === 'pop') {
          spawn('spark', e.x, e.y, 12, { colors: ['#ffffff', '#ffe066', '#ff6e1a'], speed: 200, size: 2.8, lifeMin: 0.22, lifeMax: 0.45, gravity: 80 })
          addRing(e.x, e.y, 44, '#ff9433', 4, 0.26)
        }
        if (e.type === 'dead') {
          spawn('spark', e.x, e.y, 28, { colors: ['#ffffff', '#ffcf33', PILOTS[e.id || 0]], speed: 340, size: 3.2, lifeMin: 0.3, lifeMax: 0.65, gravity: 70 })
          spawn('smoke', e.x, e.y, 12, { colors: ['#ffdf70', '#ff6624', '#ff3050'], speed: 160, size: 18, lifeMin: 0.35, lifeMax: 0.7, gravity: -15 })
          addRing(e.x, e.y, 92, '#ffcf5c', 5, 0.38)
          shake = 0.45
        }
        if (e.type === 'gift') {
          addRing(e.x, e.y, 48, '#7ceeff', 3.5, 0.32)
          say(e.x, e.y - 38, e.text, 19, '#7ef5ff')
        }
        if (e.type === 'ready') {
          addRing(e.x, e.y, 52, '#ffda50', 4, 0.34)
          say(e.x, e.y - 38, '+1 tên lửa!', 19, '#ffdf5c')
        }
        if (e.type === 'back') say(e.x, e.y - 38, 'Trở lại rồi!', 19, '#7dffb3')
        if (e.type === 'blast') {
          spawn('spark', e.x, e.y, 42, { colors: ['#ffffff', '#ffe570', '#ff7b1c'], speed: 490, size: 3.4, lifeMin: 0.35, lifeMax: 0.78, gravity: 40 })
          spawn('smoke', e.x, e.y, 16, { colors: ['#fff3b0', '#ff8c24'], speed: 240, size: 24, lifeMin: 0.4, lifeMax: 0.82, gravity: 0 })
          shake = 0.55; blastFlash = calm ? 0 : 0.38
        }
      }
    },
    draw(s, dt, names) {
      clock += dt
      shake = Math.max(0, shake - dt)
      blastFlash = Math.max(0, blastFlash - dt * 1.4)
      const k = canvas.width / W, jolt = calm ? 0 : shake * 12
      g.setTransform(k, 0, 0, canvas.height / H, (Math.random() - 0.5) * jolt * ratio, (Math.random() - 0.5) * jolt * ratio)

      drawSky(s, dt)
      drawSplats(s, dt)

      // Tên lửa & sóng xung kích hạt nhân
      for (const ring of s.rings) {
        if (!ring.r) {
          const ang = Math.atan2(ring.vx, -ring.vy)
          if (!calm && dt > 0 && Math.random() < dt * 55) {
            spawn('smoke', ring.x, ring.y + 16, 1, { colors: ['#ffdf70', '#ff6e1a', '#524861'], speed: 55, size: 8, lifeMin: 0.18, lifeMax: 0.35, gravity: 30 })
          }
          // Luồng lửa phản lực rực sáng sau đuôi tên lửa
          g.save(); g.translate(ring.x, ring.y); g.rotate(ang); g.globalCompositeOperation = 'lighter'
          const rLen = 28 + (calm ? 0 : Math.sin(clock * 48) * 5)
          const rFlame = lin(g, 0, 22, 0, 26 + rLen, [[0, '#ffffff'], [0.35, '#ffe066'], [0.75, '#ff681a'], [1, 'rgba(255,60,10,0)']])
          g.fillStyle = rFlame
          g.beginPath(); g.moveTo(-6, 22); g.quadraticCurveTo(0, 28 + rLen * 1.25, 6, 22); g.closePath(); g.fill()
          g.restore()
          put(art.rocket, ring.x, ring.y, ang)
          continue
        }
        const alpha = Math.max(0, 1 - ring.r / 760)
        g.save()
        g.globalCompositeOperation = 'lighter'
        g.globalAlpha = alpha
        // Vầng sóng plasma lan rộng nhiều lớp
        const waveGrad = rad(g, ring.x, ring.y, Math.max(1, ring.r - 58), ring.x, ring.y, ring.r + 6, [
          [0, 'rgba(255,140,30,0)'],
          [0.55, 'rgba(255,175,45,0.45)'],
          [0.85, 'rgba(255,245,180,0.85)'],
          [1, 'rgba(255,255,255,0)']
        ])
        oval(g, ring.x, ring.y, ring.r + 6, ring.r + 6, waveGrad)
        for (const [offset, color, line] of [[0, '#ffda50', 10], [-20, '#ff731c', 6], [-38, '#ffffff', 3.5]]) {
          if (ring.r + offset > 0) {
            g.strokeStyle = color; g.lineWidth = line
            g.beginPath(); g.arc(ring.x, ring.y, ring.r + offset, 0, TAU); g.stroke()
          }
        }
        g.restore()
      }

      // Đùi gà & Hộp quà (có hào quang phát sáng nhẹ giúp dễ thấy)
      for (const d of s.drops) {
        if (d.kind === 'leg') {
          put(art.leg, d.x, d.y, calm ? 0.3 : Math.sin(clock * 5.2 + d.id) * 0.65)
        } else {
          const glowCol = GIFT_THEME[d.kind]?.glow || '#ffda50'
          const pulse = calm ? 1 : 0.92 + Math.sin(clock * 6 + d.id) * 0.14
          g.save(); g.globalCompositeOperation = 'lighter'
          oval(g, d.x, d.y, 28 * pulse, 28 * pulse, rad(g, d.x, d.y, 2, d.x, d.y, 28 * pulse, [[0, glowCol + '66'], [1, glowCol + '00']]))
          g.restore()
          put(art.gift[d.kind], d.x, d.y, calm ? 0 : Math.sin(clock * 4 + d.id) * 0.14, 0.96)
        }
      }

      // Đạn năng lượng vẽ bằng additive blending cho rực sáng kiểu CI4
      g.save()
      g.globalCompositeOperation = 'lighter'
      for (const shot of s.shots) {
        put(art[shot.kind], shot.x, shot.y, Math.atan2(shot.vx, -shot.vy))
        // Tia lóe nhanh ngay khi đạn vừa rời nòng
        if (shot.y > H - 220 && dt > 0 && flashes.length < 10 && Math.random() < 0.08) {
          flashes.push({ x: shot.x, y: shot.y + 12, color: SHOT_COLOR[shot.kind][0], life: 0.05, max: 0.05 })
        }
      }
      g.restore()

      for (const f of s.foes) drawFoe(f, dt)
      for (const p of s.ships) drawShip(p, names, dt)

      // Trứng & trứng bom vẽ sau cùng, có quầng tối & viền cảnh báo để luôn rõ nét
      for (const c of s.eggs) {
        g.fillStyle = c.kind === 'bomb' ? 'rgba(85,12,18,0.52)' : 'rgba(6,8,28,0.55)'
        g.beginPath(); g.arc(c.x, c.y, c.r + 7.5, 0, TAU); g.fill()
        if (c.kind === 'bomb') {
          g.save(); g.globalCompositeOperation = 'lighter'
          const bPulse = calm ? 0.45 : 0.32 + 0.25 * Math.sin(clock * 12 + c.id)
          g.globalAlpha = bPulse
          oval(g, c.x, c.y, 22, 22, rad(g, c.x, c.y, 3, c.x, c.y, 22, [[0, '#ff681a'], [1, 'rgba(255,60,10,0)']]))
          g.restore()
        }
        const scale = c.kind === 'bomb' && !calm ? 1 + Math.sin(clock * 12 + c.id) * 0.09 : 1
        put(art[c.kind], c.x, c.y, calm || c.kind === 'bomb' ? 0 : clock * 3.2 + c.id, scale)
      }

      drawParticles(dt)

      // Chữ điểm & thưởng bay lên mượt mà
      for (const t of texts) {
        t.life -= dt; t.y -= 36 * dt
        const ratioLife = Math.max(0, t.life / t.max)
        const pop = ratioLife > 0.85 ? 0.75 + (1 - ratioLife) / 0.15 * 0.4 : 1
        g.globalAlpha = Math.max(0, Math.min(1, ratioLife * 2.2))
        label(t.text, t.x, t.y, t.size, t.color, pop)
      }
      texts = texts.filter(t => t.life > 0)

      // Ánh lóe nhẹ khi nổ tên lửa / hạ Trùm
      if (blastFlash > 0) {
        g.save()
        g.globalCompositeOperation = 'lighter'
        g.globalAlpha = blastFlash * 0.32
        g.fillStyle = '#fff0b8'
        g.fillRect(0, 0, W, H)
        g.restore()
      }

      g.globalAlpha = 1
      const cracked = splats.some(o => o.fresh)
      for (const o of splats) o.fresh = false
      return cracked
    }
  }
}
