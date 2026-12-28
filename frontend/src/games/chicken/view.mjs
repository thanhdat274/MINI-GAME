// Vẽ ván Gà Quậy Đêm Rằm bằng canvas 2D. Mọi hình đều vẽ bằng mã, nét dày giống các game khác trong kho.
import { DRUM, H, W, lookOf } from './rules.mjs'

export const PILOTS = ['#ff5c7a', '#4aa8ff'] // Màu khăn của người 1 và người 2.
const INK = '#201d35', TAU = Math.PI * 2
const DOUGH = [['#ff8fb0', '#ffd23f', '#e0315f'], ['#7ddc9a', '#ff9f43', '#1f9d5b'], ['#ffc94d', '#ff6b6b', '#8750ec']]
const SKY = [['#1b1b4b', '#5a3f8f', '#e58a6b'], ['#0d2148', '#1f5a86', '#74c3c8'], ['#0b2a2c', '#17594a', '#8bbf5a'], ['#1a1040', '#4b2a86', '#e6a3d2']]
const GROUND = [['#6b7f2a', '#b9a23a'], ['#14506e', '#2b86a0'], ['#0f3a2c', '#1d6b45'], ['#5b3c99', '#a57be0']]

function sprite(w, h, paint) {
  const c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = w * 2; c.height = h * 2
  g.scale(2, 2); g.translate(w / 2, h / 2)
  g.lineWidth = 2.6; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK
  paint(g)
  return { c, w, h }
}
const ball = (g, x, y, rx, ry, fill, line = true) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = fill; g.fill(); if (line) g.stroke() }
const path = (g, d, fill, line = true) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p) } if (line) g.stroke(p) }
const eyes = (g, y, gap, size, mad) => {
  for (const side of [-1, 1]) {
    ball(g, side * gap, y, size, size, '#fff'); ball(g, side * gap * .85, y + size * .15, size * .45, size * .45, INK, false)
    if (mad) { g.beginPath(); g.moveTo(side * (gap + size), y - size * 1.5); g.lineTo(side * (gap - size * .7), y - size * .7); g.stroke() }
  }
}
function swirl(g, x, y, r, color) {
  g.save(); g.strokeStyle = color; g.lineWidth = 2.4; g.beginPath()
  for (let a = 0; a < TAU * 1.7; a += .3) g.lineTo(x + Math.cos(a) * r * a / 11, y + Math.sin(a) * r * a / 11)
  g.stroke(); g.restore()
}
// Gà tò he: nặn bằng bột màu, cắm trên que tre.
function clay(g, [body, comb, wing], hen) {
  g.save(); g.strokeStyle = '#d9a65a'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, 12); g.lineTo(0, 30); g.stroke(); g.restore()
  path(g, 'M-15 4C-32 -4 -30 14 -17 15ZM15 4C32 -4 30 14 17 15Z', wing)
  ball(g, 0, 5, 18, 16, body)
  swirl(g, 0, 9, 11, comb)
  if (hen) path(g, 'M-17 -11L0 -25L17 -11Q0 -5 -17 -11Z', '#f3d9a0')
  else { ball(g, -7, -15, 5, 6, comb); ball(g, 7, -15, 5, 6, comb); ball(g, 0, -18, 6, 7, comb) }
  ball(g, 0, -4, 12, 10, body)
  eyes(g, -5, 5, 3.6, true)
  path(g, 'M-4 -1L4 -1L0 5Z', '#ffb020')
}
const BOSS = [
  g => { // Trống đồng
    path(g, 'M-44 30Q-70 0 -40 -20ZM44 30Q70 0 40 -20Z', '#b06a2c')
    ball(g, 0, 10, 52, 46, '#c98a3c')
    for (const r of [42, 32, 22]) { g.beginPath(); g.ellipse(0, 12, r, r * .88, 0, 0, TAU); g.stroke() }
    g.beginPath()
    for (let i = 0; i <= 24; i++) { const r = i % 2 ? 8 : 20, a = i / 24 * TAU; g.lineTo(Math.cos(a) * r, 12 + Math.sin(a) * r) }
    g.fillStyle = '#ffe08a'; g.fill(); g.stroke()
    for (const [x, y] of [[-14, -52], [0, -58], [14, -52]]) ball(g, x, y, 9, 11, '#3aa58a')
    ball(g, 0, -34, 24, 20, '#dba050'); eyes(g, -36, 10, 6.5, true); path(g, 'M-8 -28L8 -28L0 -15Z', '#ffda50')
  },
  g => { // Gà chọi
    path(g, 'M-14 12Q-56 -26 -46 26Q-34 34 -14 26ZM14 12Q56 -26 46 26Q34 34 14 26Z', '#3d2a66')
    ball(g, 0, 18, 26, 24, '#7a2f45')
    path(g, 'M-13 12L-9 -28L9 -28L13 12Z', '#d9483b')
    path(g, 'M-14 -36Q-10 -52 -2 -42Q4 -54 8 -42Q16 -46 14 -34Z', '#ff3d5a')
    ball(g, 0, -30, 16, 14, '#e8604c'); eyes(g, -32, 6.5, 4.6, true); path(g, 'M-6 -26L6 -26L0 -13Z', '#ffc040')
    g.save(); g.strokeStyle = '#ffc040'; g.lineWidth = 5; g.beginPath(); g.moveTo(-9, 40); g.lineTo(-12, 50); g.moveTo(9, 40); g.lineTo(12, 50); g.stroke(); g.restore()
    path(g, 'M-20 14L20 22L20 30L-20 22Z', '#ffda50')
  },
  g => { // Đèn kéo quân
    path(g, 'M-30 48L-36 64M-10 50L-12 66M10 50L12 66M30 48L36 64', null)
    path(g, 'M-42 -30L42 -30L48 44L-48 44Z', '#ff7a4a')
    path(g, 'M-34 -22L34 -22L39 36L-39 36Z', '#ffe9a8')
    path(g, 'M-52 -30L0 -62L52 -30Z', '#c92549'); path(g, 'M-54 44H54V52H-54Z', '#c92549')
    ball(g, 0, -62, 7, 7, '#ffda50'); eyes(g, 0, 15, 8, true); path(g, 'M-9 12L9 12L0 26Z', '#ff9f1c')
  },
  g => { // Phượng tò he
    const colors = ['#ff5c7a', '#ffb020', '#7ddc9a', '#4aa8ff', '#b48cff', '#7ddc9a', '#ff5c7a']
    colors.forEach((color, i) => { g.save(); g.rotate((i - 3) * .42); path(g, 'M-9 0Q-22 -48 0 -72Q22 -48 9 0Z', color); ball(g, 0, -52, 6.5, 8, '#ffe08a'); g.restore() })
    ball(g, 0, 18, 32, 30, '#ffd23f'); swirl(g, 0, 26, 18, '#e0315f')
    ball(g, 0, -8, 21, 18, '#ffe48a'); path(g, 'M-14 -22Q-18 -40 -6 -30Q0 -46 6 -30Q18 -40 14 -22Z', '#e0315f')
    eyes(g, -9, 8.5, 6, true); path(g, 'M-7 -3L7 -3L0 10Z', '#ff8a1c')
  }
]
const ICON = {
  power: g => path(g, 'M0 -10L4 -3L11 -2L6 4L7 11L0 7L-7 11L-6 4L-11 -2L-4 -3Z', '#ffda50'),
  rice: g => { for (const [x, y] of [[-6, 3], [0, -5], [6, 3]]) ball(g, x, y, 3.4, 6, '#fffdf0') },
  note: g => { path(g, 'M-4 7V-8L8 -11V4', null); ball(g, -7, 7, 4, 3.2, '#7ddc9a'); ball(g, 5, 4, 4, 3.2, '#7ddc9a') },
  spark: g => { for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); g.strokeStyle = i % 2 ? '#ff5c7a' : '#ff9f1c'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -4); g.lineTo(0, -11); g.stroke(); g.restore() } },
  heart: g => path(g, 'M0 10C-18 -2 -9 -14 0 -5C9 -14 18 -2 0 10Z', '#ff5c7a')
}
function craft(g, color) { // Nón lá bay, khăn rằn bay hai bên.
  path(g, 'M-14 8Q-30 12 -28 26Q-18 22 -10 13ZM14 8Q30 12 28 26Q18 22 10 13Z', color)
  ball(g, 0, 10, 13, 9, '#fff3c9')
  path(g, 'M0 -25L30 8Q0 19 -30 8Z', '#f6d58b')
  g.save(); g.strokeStyle = '#c99a45'; g.lineWidth = 1.6
  for (const [y, w] of [[-14, 9], [-6, 16], [2, 23]]) { g.beginPath(); g.moveTo(-w, y + 1); g.quadraticCurveTo(0, y + 7, w, y + 1); g.stroke() }
  g.restore()
  path(g, 'M0 -25L6 -18Q0 -15 -6 -18Z', color)
}

export function createView(canvas, calm = matchMedia('(prefers-reduced-motion:reduce)').matches) {
  const g = canvas.getContext('2d')
  const art = {
    cock: DOUGH.map(c => sprite(70, 70, p => clay(p, c))), hen: DOUGH.map(c => sprite(70, 70, p => clay(p, c, true))),
    chick: sprite(44, 44, p => { path(p, 'M-12 2L-19 -4L-13 9ZM12 2L19 -4L13 9Z', '#ffb020'); ball(p, 0, 1, 13, 12, '#ffe566'); eyes(p, -2, 5, 3.4, true); path(p, 'M-3 3L3 3L0 8Z', '#ff7a1c') }),
    kite: sprite(110, 100, p => { path(p, 'M0 -44L48 -4L0 34L-48 -4Z', '#ff7a6b'); path(p, 'M0 -44L0 34M-48 -4H48', null); path(p, 'M-30 -4L0 -28L30 -4', '#ffda50') }),
    big: sprite(70, 70, p => { ball(p, 0, 2, 27, 26, '#b9d84a'); path(p, 'M0 -23Q16 -36 22 -24Q10 -16 0 -23Z', '#3f9d4a'); path(p, 'M-16 -4Q-14 -14 -6 -16', null) }),
    small: sprite(44, 44, p => { ball(p, 0, 1, 16, 15, '#cfe36a'); path(p, 'M0 -13Q10 -21 13 -13Q6 -9 0 -13Z', '#3f9d4a') }),
    boss: BOSS.map(paint => sprite(170, 170, paint)), craft: PILOTS.map(color => sprite(76, 70, p => craft(p, color))),
    corn: sprite(20, 26, p => { path(p, 'M0 10Q-9 4 -6 -6Q0 -12 6 -6Q9 4 0 10Z', '#ffc21c'); ball(p, -2, -2, 2, 3, '#fff3b0', false) }),
    pop: sprite(34, 34, p => { ball(p, 0, 0, 11, 11, '#ff8a1c'); ball(p, -3, -3, 3, 3, '#ffe08a', false) }),
    puff: sprite(26, 26, p => { p.beginPath(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; p.moveTo(Math.cos(a) * 4 + 5.5, Math.sin(a) * 4); p.arc(Math.cos(a) * 4, Math.sin(a) * 4, 5.5, 0, TAU) } p.stroke(); p.fillStyle = '#fffbea'; p.fill() }),
    star: sprite(28, 28, p => { p.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 5 : 11, a = i * Math.PI / 5 - Math.PI / 2; p.lineTo(Math.cos(a) * r, Math.sin(a) * r) } p.closePath(); p.fillStyle = '#ff5c4d'; p.fill(); p.stroke(); ball(p, 0, 0, 3, 3, '#ffda50', false) }),
    rice: sprite(12, 24, p => ball(p, 0, 0, 3.6, 9, '#fffdf0')),
    note: sprite(24, 28, p => { path(p, 'M3 6V-9Q9 -7 8 0', null); ball(p, -1, 7, 5, 4, '#8affc1') }),
    spark: sprite(22, 26, p => { path(p, 'M-4 -8L0 -12L4 -8V8H-4Z', '#ff5c7a'); path(p, 'M-4 -2H4', null) }),
    gift: Object.fromEntries(Object.entries(ICON).map(([kind, paint]) => [kind, sprite(48, 56, p => { // Quà đựng trong lồng đèn.
      path(p, 'M-6 -24H6M0 19V26', null); ball(p, 0, -1, 20, 19, kind === 'heart' ? '#fff0f3' : '#8750ec'); path(p, 'M-9 -20H9M-9 18H9', null); paint(p) })]))
  }
  let ratio = 1, parts = [], texts = [], shake = 0, clock = 0, back = null, wash = 0
  const put = (img, x, y, a = 0, size = 1) => {
    if (a) { g.save(); g.translate(x, y); g.rotate(a); g.drawImage(img.c, -img.w * size / 2, -img.h * size / 2, img.w * size, img.h * size); g.restore() }
    else g.drawImage(img.c, x - img.w * size / 2, y - img.h * size / 2, img.w * size, img.h * size)
  }
  const burst = (x, y, count, colors, speed = 200) => {
    if (calm) count = Math.ceil(count / 3)
    for (let i = 0; i < count && parts.length < 260; i++) {
      const a = Math.random() * TAU, v = speed * (.3 + Math.random() * .7), life = .35 + Math.random() * .4
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, r: 2 + Math.random() * 3.5, color: colors[i % colors.length] })
    }
  }
  const say = (x, y, text, size = 17) => { if (texts.length < 14) texts.push({ x: Math.min(W - 60, Math.max(60, x)), y, text, size, life: 1 }) }

  // Nền vẽ sẵn một lần cho mỗi chặng.
  function scene(look) {
    const c = document.createElement('canvas'), p = c.getContext('2d')
    c.width = W; c.height = H
    const sky = p.createLinearGradient(0, 0, 0, H)
    SKY[look].forEach((color, i) => sky.addColorStop([0, .6, 1][i], color))
    p.fillStyle = sky; p.fillRect(0, 0, W, H)
    const moon = look === 3 ? [W / 2, 250, 190] : [W * .74, 150, 74]
    const halo = p.createRadialGradient(...moon.slice(0, 2), moon[2] * .8, ...moon.slice(0, 2), moon[2] * 2)
    halo.addColorStop(0, '#fff3b055'); halo.addColorStop(1, '#fff3b000')
    p.fillStyle = halo; p.fillRect(0, 0, W, H)
    p.globalAlpha = look === 3 ? .28 : .8
    ball(p, ...moon, moon[2], '#ffeeb0', false)
    p.fillStyle = '#e9cf83'
    for (const [x, y, r] of [[-.3, -.2, .16], [.25, .3, .22], [.35, -.35, .1]]) { p.beginPath(); p.arc(moon[0] + x * moon[2], moon[1] + y * moon[2], r * moon[2], 0, TAU); p.fill() }
    p.globalAlpha = 1
    const [far, close] = GROUND[look]
    if (look === 0) {
      p.fillStyle = far; p.fill(new Path2D(`M0 640Q140 590 280 632T540 610V720H0Z`))
      p.strokeStyle = close; p.lineWidth = 3
      for (let x = 4; x < W; x += 13) { p.beginPath(); p.moveTo(x, 720); p.quadraticCurveTo(x + 2, 690, x + 12, 672 + x % 5 * 3); p.stroke() }
    } else if (look === 1) {
      p.fillStyle = far; p.fillRect(0, 630, W, 90); p.strokeStyle = close; p.lineWidth = 3
      for (let i = 0; i < 26; i++) { const x = i * 97 % W, y = 640 + i * 31 % 76; p.beginPath(); p.moveTo(x, y); p.lineTo(x + 40, y); p.stroke() }
      p.fillStyle = INK; p.fill(new Path2D('M60 640Q110 668 170 640L160 636H72ZM95 636Q115 610 138 636Z'))
    } else if (look === 2) {
      for (let i = 0; i < 16; i++) {
        const x = i < 8 ? i * 15 - 8 : W - (i - 8) * 15 + 4, tall = 380 + i * 53 % 200
        p.strokeStyle = i % 2 ? far : close; p.globalAlpha = .75; p.lineWidth = 9
        for (let y = 720; y > 720 - tall; y -= 58) { p.beginPath(); p.moveTo(x, y); p.lineTo(x, y - 53); p.stroke() }
      }
      p.globalAlpha = 1; p.fillStyle = far; p.fill(new Path2D('M0 690Q140 660 270 690T540 684V720H0Z'))
    } else {
      p.globalAlpha = .55
      for (let i = 0; i < 14; i++) { p.fillStyle = i % 2 ? far : close; p.beginPath(); p.arc(i * 43, 706 + i % 3 * 8, 40, 0, TAU); p.fill() }
      p.globalAlpha = 1
    }
    return c
  }
  const dust = Array.from({ length: 46 }, (_, i) => ({ x: i * 137.5 % W, y: i * 83.3 % H, v: 12 + i % 5 * 9, r: 1 + i % 3 * .6 }))
  const lamps = Array.from({ length: 5 }, (_, i) => ({ x: 50 + i * 112, y: i * 211 % H, v: 16 + i * 5, size: .55 + i % 3 * .16 }))
  function sky(s, dt) {
    const look = lookOf(s)
    if (back?.look !== look) { wash = back && !calm ? 1 : 0; back = { look, image: scene(look), old: back?.image } }
    g.drawImage(back.image, 0, 0)
    if (wash > 0) { wash = Math.max(0, wash - dt); g.globalAlpha = wash; g.drawImage(back.old, 0, 0); g.globalAlpha = 1 }
    if (calm) dt = 0
    g.fillStyle = look === 2 ? '#d8ff7a' : '#fff'
    for (const d of dust) {
      d.y += d.v * dt; if (d.y > H) d.y = 0
      g.globalAlpha = .35 + .35 * Math.sin(clock * 2 + d.x); g.beginPath(); g.arc(d.x, d.y, d.r * (look === 2 ? 1.6 : 1), 0, TAU); g.fill()
    }
    for (const l of lamps) { // Đèn trời trôi xa xa.
      l.y += l.v * dt; if (l.y > H + 30) l.y = -30
      const x = l.x + Math.sin(clock * .5 + l.x) * 14
      g.globalAlpha = .4; g.fillStyle = '#ff9f43'; g.beginPath(); g.ellipse(x, l.y, 13 * l.size, 17 * l.size, 0, 0, TAU); g.fill()
      g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(x, l.y + 5 * l.size, 5 * l.size, 0, TAU); g.fill()
    }
    g.globalAlpha = 1
  }
  function drawFoe(f) {
    const sway = calm ? 0 : Math.sin(clock * 5 + f.id) * .1
    if (f.type === 'boss') {
      const pulse = calm ? 1 : 1 + Math.sin(clock * 3 + f.id) * .025
      put(art.boss[f.look], f.x, f.y, sway * .6, pulse * f.r / 62 * 1.05)
    } else if (f.type === 'pomelo') put(f.big ? art.big : art.small, f.x, f.y, (f.a || clock) + .001)
    else {
      if (f.kite) put(art.kite, f.x, f.y - 6, sway, .8)
      put(f.type === 'chick' ? art.chick : art[f.type][f.look], f.x, f.y, sway)
    }
    if (f.flash > 0) { g.globalAlpha = .55; g.fillStyle = '#fff'; g.beginPath(); g.arc(f.x, f.y, f.r * .9, 0, TAU); g.fill(); g.globalAlpha = 1 }
  }
  function drawShip(p, names) {
    if (!p.alive || p.down) return
    g.globalAlpha = p.away ? .35 : p.safe > 0 && !calm && Math.sin(clock * 18) < 0 ? .55 : 1
    const glow = g.createRadialGradient(p.x, p.y + 14, 2, p.x, p.y + 14, 34 + p.power * 2)
    glow.addColorStop(0, '#ffe9a8cc'); glow.addColorStop(1, '#ffe9a800')
    g.fillStyle = glow; g.fillRect(p.x - 48, p.y - 34, 96, 96)
    put(art.craft[p.id], p.x, p.y, p.lean * .4)
    if (p.safe > 0) { g.strokeStyle = '#fff8'; g.lineWidth = 2.5; g.beginPath(); g.arc(p.x, p.y, 34, 0, TAU); g.stroke() }
    if (p.drum >= DRUM) { g.strokeStyle = '#ffda50'; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, 38 + (calm ? 0 : Math.sin(clock * 6) * 2), 0, TAU); g.stroke() }
    if (names) { // Sát mép thì tên dịch vào cho đọc đủ.
      const half = Math.min(W / 2, names[p.id].length * 3.8)
      label(names[p.id], Math.max(half, Math.min(W - half, p.x)), p.y + 42, 12, '#fff')
    }
    g.globalAlpha = 1
  }
  function label(text, x, y, size, color) {
    g.font = `900 ${size}px Arial,sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'
    g.lineWidth = size / 4; g.strokeStyle = INK; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y)
  }
  return {
    resize(w, h, r) { ratio = r; canvas.width = Math.round(w * r); canvas.height = Math.round(h * r) },
    react(events) {
      for (const e of events) {
        if (e.type === 'foe') { burst(e.x, e.y, 12, DOUGH[e.look || 0]); say(e.x, e.y - 12, '+' + e.points, 15) }
        if (e.type === 'pomelo') burst(e.x, e.y, 10, ['#d8ec7a', '#fff3b0'])
        if (e.type === 'boss') { burst(e.x, e.y, 70, ['#ffda50', '#ff5c7a', '#7ddc9a', '#4aa8ff'], 420); say(e.x, e.y, '+' + e.points, 30); shake = .6 }
        if (e.type === 'burst') burst(e.x, e.y, e.kind === 'spark' ? 14 : 3, e.kind === 'spark' ? ['#ffda50', '#ff5c7a', '#fff'] : ['#fff6cf'], e.kind === 'spark' ? 260 : 90)
        if (e.type === 'pop') burst(e.x, e.y, 6, ['#fff', '#ffc21c'], 120)
        if (e.type === 'dead') { burst(e.x, e.y, 34, ['#f6d58b', PILOTS[e.id || 0], '#fff'], 300); shake = .4 }
        if (e.type === 'gift') say(e.x, e.y - 38, e.text, 19)
        if (e.type === 'ready') say(e.x, e.y - 38, 'Trống đã sẵn sàng!', 19)
        if (e.type === 'back') say(e.x, e.y - 38, 'Trở lại rồi!', 19)
        if (e.type === 'drum') shake = .3
      }
    },
    draw(s, dt, names) {
      clock += dt
      shake = Math.max(0, shake - dt)
      const k = canvas.width / W, jolt = calm ? 0 : shake * 12
      g.setTransform(k, 0, 0, k, (Math.random() - .5) * jolt * ratio, (Math.random() - .5) * jolt * ratio)
      sky(s, dt)
      for (const ring of s.rings) {
        g.globalAlpha = Math.max(0, 1 - ring.r / 760)
        for (const [size, color, line] of [[0, '#ffda50', 12], [-22, '#ff5c7a', 7], [-40, '#fff', 3]]) if (ring.r + size > 0) { g.strokeStyle = color; g.lineWidth = line; g.beginPath(); g.arc(ring.x, ring.y, ring.r + size, 0, TAU); g.stroke() }
        g.globalAlpha = 1
      }
      for (const d of s.drops) d.kind === 'star' ? put(art.star, d.x, d.y, calm ? .1 : clock * 2 + d.id) : put(art.gift[d.kind], d.x, d.y, calm ? 0 : Math.sin(clock * 4 + d.id) * .15)
      for (const shot of s.shots) put(art[shot.kind], shot.x, shot.y, shot.kind === 'note' ? 0 : Math.atan2(shot.vx, -shot.vy))
      for (const f of s.foes) drawFoe(f)
      for (const p of s.ships) drawShip(p, names)
      // Bắp vẽ sau cùng, có quầng tối để luôn dễ thấy.
      for (const c of s.corn) { g.fillStyle = '#0b0a1a66'; g.beginPath(); g.arc(c.x, c.y, c.r + 6, 0, TAU); g.fill(); put(art[c.kind], c.x, c.y, c.kind === 'corn' ? Math.atan2(c.vx, -c.vy) : 0, c.kind === 'pop' && !calm ? 1 + Math.sin(clock * 16) * .12 : 1) }
      for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; g.globalAlpha = Math.max(0, p.life / p.max); g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill() }
      parts = parts.filter(p => p.life > 0)
      for (const t of texts) { t.life -= dt; t.y -= 34 * dt; g.globalAlpha = Math.max(0, Math.min(1, t.life * 2)); label(t.text, t.x, t.y, t.size, '#ffda50') }
      texts = texts.filter(t => t.life > 0)
      g.globalAlpha = 1
    }
  }
}
