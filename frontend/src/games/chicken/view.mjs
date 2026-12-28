// Vẽ ván Bắn gà vũ trụ bằng canvas 2D. Mọi hình đều tự vẽ bằng mã, nét dày giống các game khác trong kho.
import { H, W, lookOf } from './rules.mjs'

export const PILOTS = ['#3f9bff', '#ff5464'] // Màu tàu của người 1 và người 2.
const INK = '#201d35', TAU = Math.PI * 2
const SCARF = [null, '#3f9bff', '#ff5464'] // Gà càng trâu thì khăn và đầu cánh càng đậm màu.
const SHOT = { ion: ['#4fe6ff', '#d9fbff'], fan: ['#7dff9b', '#e6ffe9'], beam: ['#d58bff', '#f8e8ff'] }
const FEATHER = ['#ffffff', '#ffffff', '#ff5464', '#e9edff']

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
const both = (g, paint) => { paint(g); g.save(); g.scale(-1, 1); paint(g); g.restore() }
const eyes = (g, y, gap, size, mad = true) => both(g, () => {
  ball(g, gap, y, size, size * 1.1, '#fff'); ball(g, gap * .8, y + size * .2, size * .42, size * .5, INK, false)
  if (mad) { g.beginPath(); g.moveTo(gap + size, y - size * 1.5); g.lineTo(gap - size * .8, y - size * .7); g.stroke() }
})
const comb = (g, y, k = 1) => path(g, `M${-9 * k} ${y + 4 * k}Q${-13 * k} ${y - 8 * k} ${-5 * k} ${y - 5 * k}Q0 ${y - 15 * k} ${5 * k} ${y - 5 * k}Q${13 * k} ${y - 8 * k} ${9 * k} ${y + 4 * k}Z`, '#f0364b')
const beak = (g, y, k = 1) => { path(g, `M${-6 * k} ${y}H${6 * k}L0 ${y + 8 * k}Z`, '#ffb020'); ball(g, 0, y + 10 * k, 2.6 * k, 4 * k, '#f0364b') }
const legs = (g, y) => { g.save(); g.strokeStyle = '#ff9a1c'; g.lineWidth = 3; g.beginPath(); for (const x of [-7, 7]) { g.moveTo(x, y); g.lineTo(x, y + 8); g.moveTo(x - 4, y + 9); g.lineTo(x + 4, y + 9) } g.stroke(); g.restore() }

// up: cánh đang giơ lên hay hạ xuống, hai hình đổi nhau thành đập cánh.
function chicken(g, look, dome, up) {
  const tip = SCARF[look]
  legs(g, 19)
  both(g, () => {
    path(g, up ? 'M13 6Q24 -20 35 -14Q33 -8 35 -4Q31 0 31 5Q24 12 13 14Z' : 'M13 2Q30 0 35 14Q30 15 28 20Q23 19 20 23Q14 20 12 14Z', '#fff')
    if (tip) path(g, up ? 'M26 -14Q31 -18 35 -14Q33 -8 35 -4Q29 -7 26 -14Z' : 'M31 6Q35 9 35 14Q30 15 28 20Q26 12 31 6Z', tip)
  })
  ball(g, 0, 7, 17, 16, '#fff')
  ball(g, 0, 13, 9, 7, '#e9edff', false)
  comb(g, -17)
  ball(g, 0, -7, 12, 12, '#fff')
  eyes(g, -9, 5, 3.8)
  beak(g, -3, .8)
  if (tip) path(g, 'M-13 4Q0 12 13 4L12 10Q0 17 -12 10Z', tip)
  if (dome) { g.save(); g.lineWidth = 2; g.strokeStyle = '#bfe9ff'; ball(g, 0, -9, 20, 19, '#9fe0ff38'); g.beginPath(); g.arc(0, -9, 14, 3.6, 4.4); g.stroke(); g.restore() }
}
const BOSS = [
  g => { // Gà Vệ Tinh: thân là vệ tinh, cánh là tấm pin mặt trời.
    both(g, () => {
      path(g, 'M24 8H36M36 -14H76V28H36Z', '#2f6fe0')
      g.save(); g.lineWidth = 1.6; g.strokeStyle = '#a8d0ff'; path(g, 'M49 -13V27M62 -13V27M37 0H75M37 14H75', null); g.restore()
    })
    path(g, 'M-14 44L-20 60M14 44L20 60', null)
    ball(g, 0, 14, 32, 34, '#dfe5f5'); path(g, 'M-31 14H31V22H-31Z', '#ffc93d')
    ball(g, 0, 36, 7, 5, '#ff5464')
    g.beginPath(); g.moveTo(0, -46); g.lineTo(0, -68); g.stroke(); ball(g, 0, -70, 5, 5, '#ff5464')
    comb(g, -42, 1.5); ball(g, 0, -20, 24, 23, '#fff'); eyes(g, -24, 10, 7); beak(g, -13, 1.4)
  },
  g => { // Song Kê Sao Chổi: gà lửa có đuôi sao chổi.
    path(g, 'M-22 -20Q-34 -58 -16 -74Q-12 -54 -2 -80Q4 -56 18 -72Q34 -54 22 -20Z', '#ff8a1c'); path(g, 'M-12 -24Q-18 -46 -6 -58Q0 -44 8 -60Q18 -42 12 -24Z', '#ffe066', false)
    both(g, () => { path(g, 'M18 4Q50 -26 66 -10Q58 0 60 8Q50 10 46 20Q32 28 18 24Z', '#fff'); path(g, 'M48 -14Q58 -18 66 -10Q58 0 60 8Q48 4 48 -14Z', '#ff8a1c') })
    legs(g, 44); ball(g, 0, 18, 30, 30, '#fff'); comb(g, -24, 1.5); ball(g, 0, -6, 21, 20, '#fff'); eyes(g, -10, 9, 6.5); beak(g, 0, 1.4)
    path(g, 'M-22 14Q0 28 22 14L20 24Q0 38 -20 24Z', '#ff8a1c')
  },
  g => { // Gà Mẹ Trạm Ấp: gà ngồi trong trạm tròn đầy ổ trứng.
    ball(g, 0, 22, 72, 26, '#8a93b8'); ball(g, 0, 16, 72, 24, '#c7cee6')
    for (const x of [-54, -30, 30, 54]) ball(g, x, 20, 7, 9, '#fffbe8')
    ball(g, 0, 8, 38, 32, '#fff'); path(g, 'M-34 20Q0 40 34 20L32 32Q0 50 -32 32Z', '#36b37e')
    comb(g, -44, 1.6); ball(g, 0, -20, 26, 25, '#fff'); eyes(g, -24, 11, 7.5); beak(g, -12, 1.5)
    g.save(); g.lineWidth = 2.4; g.strokeStyle = '#bfe9ff'; ball(g, 0, -10, 52, 54, '#9fe0ff2e'); g.beginPath(); g.arc(0, -10, 43, 3.6, 4.3); g.stroke(); g.restore()
  },
  g => { // Nữ Hoàng Lông Vũ: đuôi xòe như tinh vân, đội vương miện.
    ['#7a4dff', '#c44dff', '#ff5fb0', '#ff8a5c', '#ff5fb0', '#c44dff', '#7a4dff'].forEach((color, i) => { g.save(); g.rotate((i - 3) * .42); path(g, 'M-10 0Q-25 -50 0 -78Q25 -50 10 0Z', color); ball(g, 0, -56, 6, 8, '#fff6c9'); g.restore() })
    legs(g, 48); ball(g, 0, 20, 33, 31, '#fff'); path(g, 'M-24 14Q0 32 24 14L22 26Q0 44 -22 26Z', '#7a4dff'); ball(g, 0, 32, 6, 6, '#ffda50')
    ball(g, 0, -8, 23, 21, '#fff'); path(g, 'M-17 -24L-20 -44L-9 -34L0 -50L9 -34L20 -44L17 -24Z', '#ffda50'); ball(g, 0, -32, 3.5, 3.5, '#f0364b')
    eyes(g, -10, 9.5, 6.5); beak(g, 0, 1.4)
  }
]
const ICON = {
  power: g => path(g, 'M0 -11L10 0H4V10H-4V0H-10Z', '#ffda50'),
  ion: g => { for (const x of [-5, 5]) path(g, `M${x - 2.5} -9H${x + 2.5}V9H${x - 2.5}Z`, SHOT.ion[0]) },
  fan: g => { for (const a of [-.6, 0, .6]) { g.save(); g.translate(0, 9); g.rotate(a); path(g, 'M-2.5 -20H2.5V-6H-2.5Z', SHOT.fan[0]); g.restore() } },
  beam: g => { path(g, 'M-3 -12H3V12H-3Z', SHOT.beam[0]); path(g, 'M-10 -2H-6M6 -2H10', null) },
  heart: g => path(g, 'M0 10C-18 -2 -9 -14 0 -5C9 -14 18 -2 0 10Z', '#ff5464')
}
function craft(g, color) { // Mũi hướng lên, thân trắng, cánh màu của người chơi.
  both(g, () => { path(g, 'M8 -4L30 18V26L10 20Z', color); path(g, 'M27 6H31V22H27Z', '#fff') })
  path(g, 'M-9 20H9L6 27H-6Z', '#8a93b8')
  path(g, 'M0 -32Q12 -16 11 20H-11Q-12 -16 0 -32Z', '#fff')
  path(g, 'M0 -32Q6 -25 8 -17Q0 -13 -8 -17Q-6 -25 0 -32Z', color)
  ball(g, 0, -3, 5.5, 8, '#7fdcff'); ball(g, -1.6, -6, 1.6, 2.6, '#fff', false)
}
function rock(g, r) {
  g.beginPath()
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, k = r * [1, .86, 1.04, .9, 1, .84, 1.02, .92, .97][i]; g.lineTo(Math.cos(a) * k, Math.sin(a) * k) }
  g.closePath(); g.fillStyle = '#9c8f94'; g.fill(); g.stroke()
  for (const [x, y, k] of [[-.35, -.25, .24], [.35, .1, .3], [-.15, .5, .18]]) ball(g, x * r, y * r, k * r, k * r * .85, '#6f646d', false)
}
const bolt = (kind, w, h) => sprite(w + 16, h + 16, g => {
  g.shadowColor = SHOT[kind][0]; g.shadowBlur = 14
  g.fillStyle = SHOT[kind][0]; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w / 2); g.fill(); g.fill()
  g.shadowBlur = 0; g.fillStyle = SHOT[kind][1]; g.beginPath(); g.roundRect(-w / 5, -h / 2 + 3, w / 2.5, h - 6, w / 5); g.fill()
})

export function createView(canvas, calm = matchMedia('(prefers-reduced-motion:reduce)').matches) {
  const g = canvas.getContext('2d')
  const flock = dome => [0, 1, 2].map(look => [true, false].map(up => sprite(82, 76, p => chicken(p, look, dome, up))))
  const art = {
    cock: flock(false), hen: flock(true),
    chick: sprite(46, 46, p => { both(p, () => path(p, 'M11 1L20 -4L14 9Z', '#ffc21c')); ball(p, 0, 1, 13, 12, '#ffe14d'); eyes(p, -2, 5, 3.4); path(p, 'M-3 3H3L0 8Z', '#ff7a1c') }),
    disc: sprite(92, 46, p => { ball(p, 0, 0, 40, 13, '#8a93b8'); ball(p, 0, -4, 40, 11, '#c7cee6'); for (const x of [-26, 0, 26]) ball(p, x, 5, 3.5, 3, '#7dff9b') }),
    big: sprite(70, 70, p => rock(p, 27)), small: sprite(46, 46, p => rock(p, 16)),
    boss: BOSS.map(paint => sprite(180, 180, paint)), craft: PILOTS.map(color => sprite(76, 76, p => craft(p, color))),
    egg: sprite(24, 28, p => { ball(p, 0, 0, 7.5, 9.5, '#fff'); ball(p, -2.4, -3, 2, 3, '#dfe6ff', false) }),
    bomb: sprite(36, 40, p => { ball(p, 0, 0, 12, 14.5, '#fff'); path(p, 'M-12 1L-6 -4L-1 2L5 -4L12 1', null); ball(p, 0, 8, 4, 3, '#ff8a1c', false) }),
    bit: sprite(24, 24, p => { ball(p, 0, 0, 7.5, 6.5, '#fff'); ball(p, 0, 0, 3.4, 3.2, '#ffb31c', false) }),
    leg: sprite(36, 40, p => { path(p, 'M-3 4H3V13Q8 12 6 16Q3 19 0 16Q-3 19 -6 16Q-8 12 -3 13Z', '#fff'); path(p, 'M0 7Q-13 3 -10 -8Q-6 -17 3 -15Q13 -11 10 0Q7 7 0 7Z', '#c9742c'); path(p, 'M-5 -7Q-3 -12 2 -11', null) }),
    ion: bolt('ion', 7, 24), fan: bolt('fan', 9, 15), beam: bolt('beam', 9, 52),
    rocket: sprite(34, 60, p => { path(p, 'M-7 20L0 30L7 20Z', '#ffb020'); both(p, () => path(p, 'M6 8L14 20H6Z', '#ff5464')); path(p, 'M0 -26Q9 -14 8 20H-8Q-9 -14 0 -26Z', '#fff'); path(p, 'M0 -26Q6 -19 7 -10H-7Q-6 -19 0 -26Z', '#ff5464') }),
    gift: Object.fromEntries(Object.entries(ICON).map(([kind, paint]) => [kind, sprite(52, 56, p => { // Hộp quà có nơ.
      both(p, () => path(p, 'M0 -18Q6 -30 14 -24Q14 -17 0 -18Z', '#ffda50'))
      p.beginPath(); p.roundRect(-19, -18, 38, 38, 7); p.fillStyle = kind === 'heart' ? '#ffe3e8' : '#4b3a9e'; p.fill(); p.stroke()
      p.translate(0, 1); paint(p) })]))
  }
  let ratio = 1, parts = [], texts = [], splats = [], shake = 0, clock = 0, back = null, wash = 0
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

  // Nền vẽ sẵn một lần cho mỗi vùng: trời sao, tinh vân và hành tinh.
  function scene(look) {
    const c = document.createElement('canvas'), p = c.getContext('2d')
    c.width = W; c.height = H
    const sky = p.createLinearGradient(0, 0, 0, H)
    ;[['#070a22', '#141a4a', '#232a6b'], ['#04141f', '#0a3145', '#0f4d5c'], ['#16060f', '#3d1226', '#5e2230'], ['#0d0524', '#2c0f57', '#54207a']][look].forEach((color, i) => sky.addColorStop(i / 2, color))
    p.fillStyle = sky; p.fillRect(0, 0, W, H)
    const cloud = (x, y, r, color) => { const fog = p.createRadialGradient(x, y, 0, x, y, r); fog.addColorStop(0, color + '66'); fog.addColorStop(1, color + '00'); p.fillStyle = fog; p.fillRect(0, 0, W, H) }
    const [one, two] = [['#4a5bd6', '#8a4fd0'], ['#1fc7b0', '#3f8bff'], ['#e0563f', '#b03a6e'], ['#c44dff', '#ff5fb0']][look]
    for (const [x, y, r, color] of [[90, 180, 230, one], [440, 430, 270, two], [210, 640, 230, one]]) cloud(x, y, look === 1 ? r * 1.3 : r, color)
    for (let i = 0; i < 150; i++) { p.globalAlpha = .25 + i % 7 / 10; p.fillStyle = i % 9 ? '#fff' : '#ffe9a8'; p.beginPath(); p.arc(i * 137.508 % W, i * 263.17 % H, .5 + i % 4 * .3, 0, TAU); p.fill() }
    p.globalAlpha = 1
    const planet = (x, y, r, light, dark, bands) => {
      const shade = p.createRadialGradient(x - r * .4, y - r * .4, r * .1, x, y, r * 1.05)
      shade.addColorStop(0, light); shade.addColorStop(1, dark)
      p.save(); p.beginPath(); p.arc(x, y, r, 0, TAU); p.fillStyle = shade; p.fill(); p.clip()
      p.globalAlpha = .16; p.fillStyle = '#fff'
      for (const [at, tall] of bands) p.fillRect(x - r, y + at * r, r * 2, tall * r)
      p.restore()
    }
    const ring = (x, y, r, color, from, to) => { p.save(); p.translate(x, y); p.rotate(-.35); for (const [k, line] of [[1.55, .13], [1.85, .2]]) { p.strokeStyle = color; p.lineWidth = r * line; p.globalAlpha = .75; p.beginPath(); p.ellipse(0, 0, r * k, r * k * .3, 0, from, to); p.stroke() } p.restore() }
    if (look === 0) { ring(410, 170, 62, '#d9b98a', Math.PI, TAU); planet(410, 170, 62, '#f7cf8d', '#8a4f3c', [[-.5, .18], [.05, .26], [.6, .1]]); ring(410, 170, 62, '#e8cda3', 0, Math.PI); planet(80, 560, 20, '#b9c4e8', '#4c5680', []) }
    else if (look === 1) { planet(110, 600, 130, '#5fe3cf', '#0d4a5e', [[-.6, .12], [-.1, .3], [.5, .1]]); planet(430, 130, 28, '#d6f7ff', '#39758f', []) }
    else if (look === 2) {
      planet(450, 560, 150, '#ff9a6b', '#5a1626', [[-.7, .1], [-.3, .22], [.3, .12]]); p.fillStyle = '#2b1019'
      for (let i = 0; i < 26; i++) { const x = i * 23, y = 250 - x * .22 + i * 37 % 60, r = 3 + i * 5 % 9; p.beginPath(); p.ellipse(x, y, r * 1.3, r, i, 0, TAU); p.fill() }
    } else { // Thiên hà xoắn.
      for (let i = 0; i < 700; i++) { const a = i * .021 + i % 2 * Math.PI, r = i * .36; p.globalAlpha = .8 - i / 1000; p.fillStyle = i % 3 ? '#ffd3f2' : '#c9b3ff'; p.beginPath(); p.arc(W / 2 + Math.cos(a) * r + i * 7 % 17, 250 + Math.sin(a) * r * .55 + i * 11 % 15, .7 + i % 4 * .35, 0, TAU); p.fill() }
      p.globalAlpha = 1; cloud(W / 2, 255, 120, '#fff0d0')
    }
    return c
  }
  const dust = Array.from({ length: 60 }, (_, i) => ({ x: i * 137.5 % W, y: i * 83.3 % H, v: 30 + i % 4 * 45, r: .8 + i % 4 * .4 }))
  function sky(s, dt) {
    const look = lookOf(s)
    if (back?.look !== look) { wash = back && !calm ? 1 : 0; back = { look, image: scene(look), old: back?.image } }
    g.drawImage(back.image, 0, 0)
    if (wash > 0) { wash = Math.max(0, wash - dt); g.globalAlpha = wash; g.drawImage(back.old, 0, 0); g.globalAlpha = 1 }
    if (calm) dt = 0
    g.fillStyle = '#fff'
    for (const d of dust) { // Sao gần trôi nhanh, sao xa trôi chậm.
      d.y += d.v * dt; if (d.y > H) d.y = 0
      g.globalAlpha = .3 + d.v / 330; g.fillRect(d.x, d.y, d.r, d.r + d.v * .035)
    }
    g.globalAlpha = 1
  }
  function drawFoe(f) {
    const sway = calm ? 0 : Math.sin(clock * 5 + f.id) * .08
    if (f.type === 'boss') {
      const pulse = calm ? 1 : 1 + Math.sin(clock * 3 + f.id) * .025
      put(art.boss[f.look], f.x, f.y, sway * .6, pulse * f.r / 62 * 1.05)
    } else if (f.type === 'rock') put(f.big ? art.big : art.small, f.x, f.y, (f.a || clock) + .001)
    else if (f.type === 'chick') put(art.chick, f.x, f.y, sway)
    else {
      const flap = calm || Math.sin(clock * 14 + f.id * 2) > 0 ? 0 : 1
      put(art[f.type][f.look][flap], f.x, f.y + (flap ? -1.5 : 0), sway, .88)
      if (f.disc) put(art.disc, f.x, f.y + 21, sway)
    }
    if (f.flash > 0) { g.globalAlpha = .35; g.fillStyle = '#ff8f9b'; g.beginPath(); g.arc(f.x, f.y, f.r * .9, 0, TAU); g.fill(); g.globalAlpha = 1 }
  }
  function drawShip(p, names) {
    if (!p.alive || p.down) return
    g.globalAlpha = p.away ? .35 : p.safe > 0 && !calm && Math.sin(clock * 18) < 0 ? .55 : 1
    for (const [w, h, color] of [[7, 22, '#3f9bff'], [4, 14, '#d9fbff']]) { // Lửa đẩy.
      const flame = h + (calm ? 0 : Math.sin(clock * 40 + p.id) * 4)
      g.fillStyle = color; g.beginPath(); g.moveTo(p.x - w, p.y + 25); g.quadraticCurveTo(p.x, p.y + 28 + flame * 1.4, p.x + w, p.y + 25); g.fill()
    }
    put(art.craft[p.id], p.x, p.y, p.lean * .3)
    if (p.safe > 0) { g.strokeStyle = '#9fe0ffaa'; g.lineWidth = 2.5; g.beginPath(); g.arc(p.x, p.y, 37, 0, TAU); g.stroke() }
    if (names) { // Sát mép thì tên dịch vào cho đọc đủ.
      const half = Math.min(W / 2, names[p.id].length * 3.8)
      label(names[p.id], Math.max(half, Math.min(W - half, p.x)), Math.min(H - 5, p.y + 48), 12, '#fff')
    }
    g.globalAlpha = 1
  }
  function label(text, x, y, size, color) {
    g.font = `900 ${size}px Arial,sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'
    g.lineWidth = size / 4; g.strokeStyle = INK; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y)
  }
  // Trứng chạm đáy thì vỡ ra. Mỗi máy tự vẽ nên khỏi gửi qua mạng.
  function crack(s, dt) {
    for (const c of s.eggs) if (c.y > H - 16 && !splats.some(o => o.id === c.id)) splats.push({ id: c.id, x: c.x, life: .9, fresh: true })
    for (const o of splats) {
      o.life -= dt
      g.globalAlpha = Math.max(0, Math.min(1, o.life * 2)); g.lineWidth = 2; g.strokeStyle = INK
      ball(g, o.x, H - 7, 15, 5, '#fff'); ball(g, o.x, H - 9, 5.5, 3.5, '#ffb31c', false)
    }
    splats = splats.filter(o => o.life > 0)
    g.globalAlpha = 1
  }
  return {
    resize(w, h, r) { ratio = r; canvas.width = Math.round(w * r); canvas.height = Math.round(h * r) },
    react(events) {
      for (const e of events) {
        if (e.type === 'foe') { burst(e.x, e.y, 12, FEATHER); say(e.x, e.y - 12, '+' + e.points, 15) }
        if (e.type === 'rock') burst(e.x, e.y, 10, ['#9c8f94', '#6f646d', '#d8ccd0'])
        if (e.type === 'boss') { burst(e.x, e.y, 70, ['#ffda50', '#ff8a1c', '#fff', '#ff5464'], 420); say(e.x, e.y, '+' + e.points, 30); shake = .6 }
        if (e.type === 'burst') burst(e.x, e.y, 3, SHOT[e.kind], 110)
        if (e.type === 'pop') burst(e.x, e.y, 8, ['#fff', '#ffb31c'], 140)
        if (e.type === 'dead') { burst(e.x, e.y, 34, ['#ffb020', PILOTS[e.id || 0], '#fff'], 300); shake = .4 }
        if (e.type === 'gift') say(e.x, e.y - 38, e.text, 19)
        if (e.type === 'ready') say(e.x, e.y - 38, '+1 tên lửa!', 19)
        if (e.type === 'back') say(e.x, e.y - 38, 'Trở lại rồi!', 19)
        if (e.type === 'blast') { burst(e.x, e.y, 40, ['#fff', '#ffda50', '#ff8a1c'], 460); shake = .5 }
      }
    },
    // Trả về true khi vừa có trứng vỡ, để phát tiếng.
    draw(s, dt, names) {
      clock += dt
      shake = Math.max(0, shake - dt)
      const k = canvas.width / W, jolt = calm ? 0 : shake * 12
      g.setTransform(k, 0, 0, canvas.height / H, (Math.random() - .5) * jolt * ratio, (Math.random() - .5) * jolt * ratio)
      sky(s, dt)
      crack(s, dt)
      for (const ring of s.rings) {
        if (!ring.r) { put(art.rocket, ring.x, ring.y, Math.atan2(ring.vx, -ring.vy)); continue }
        g.globalAlpha = Math.max(0, 1 - ring.r / 760)
        for (const [size, color, line] of [[0, '#ffda50', 14], [-24, '#ff8a1c', 8], [-44, '#fff', 4]]) if (ring.r + size > 0) { g.strokeStyle = color; g.lineWidth = line; g.beginPath(); g.arc(ring.x, ring.y, ring.r + size, 0, TAU); g.stroke() }
        g.globalAlpha = 1
      }
      for (const d of s.drops) d.kind === 'leg' ? put(art.leg, d.x, d.y, calm ? .3 : Math.sin(clock * 5 + d.id) * .7) : put(art.gift[d.kind], d.x, d.y, calm ? 0 : Math.sin(clock * 4 + d.id) * .15)
      for (const shot of s.shots) put(art[shot.kind], shot.x, shot.y, Math.atan2(shot.vx, -shot.vy))
      for (const f of s.foes) drawFoe(f)
      for (const p of s.ships) drawShip(p, names)
      // Trứng vẽ sau cùng, có quầng tối để luôn dễ thấy.
      for (const c of s.eggs) { g.fillStyle = '#05061a77'; g.beginPath(); g.arc(c.x, c.y, c.r + 7, 0, TAU); g.fill(); put(art[c.kind], c.x, c.y, calm || c.kind === 'bomb' ? 0 : clock * 3 + c.id, c.kind === 'bomb' && !calm ? 1 + Math.sin(clock * 16) * .12 : 1) }
      for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; g.globalAlpha = Math.max(0, p.life / p.max); g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill() }
      parts = parts.filter(p => p.life > 0)
      for (const t of texts) { t.life -= dt; t.y -= 34 * dt; g.globalAlpha = Math.max(0, Math.min(1, t.life * 2)); label(t.text, t.x, t.y, t.size, '#ffda50') }
      texts = texts.filter(t => t.life > 0)
      g.globalAlpha = 1
      const cracked = splats.some(o => o.fresh)
      for (const o of splats) o.fresh = false
      return cracked
    }
  }
}
