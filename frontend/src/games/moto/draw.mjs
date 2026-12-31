import {pixelRatio} from '../../pixels.mjs'
import {lightMode} from '../../quality'
import { CHUNK, TPS, BIKES, NITRO, GAS, BACK, FRONT, hash, stormAt, teamOf } from './rules.mjs'
import { calmMode } from '../../feedback.mjs'
// Vẽ toàn bộ đường đua bằng canvas 2D nên chạy được cả trên điện thoại yếu.
const looks = [
  { sky: ['#5cc4ff', '#dff5ff'], hills: ['#a5dba0', '#79c17a'], soil: ['#9a6540', '#5e3a24'], top: '#58b947', prop: 'tree', sun: '#fff3a8' },
  { sky: ['#ffb45e', '#ffe9c0'], hills: ['#f0b978', '#d99654'], soil: ['#dda35c', '#a06a34'], top: '#f3cb82', prop: 'cactus', sun: '#fff6d0' },
  { sky: ['#8dc3ee', '#eef8ff'], hills: ['#d3e6f5', '#b3d0e8'], soil: ['#8aa4bd', '#546d88'], top: '#ffffff', prop: 'pine', sun: '#ffffff' },
  { sky: ['#101a45', '#3a3f86'], hills: ['#262f69', '#1a2250'], soil: ['#3b3048', '#1d1829'], top: '#3f8a5f', prop: 'pine', sun: '#f6f1cf', night: true },
  { sky: ['#3a1022', '#d2502e'], hills: ['#5a2030', '#3c1524'], soil: ['#4a3038', '#1f1319'], top: '#ff7a33', prop: 'rock', sun: '#ffb14a', night: true }
]
export const TEAMS = [['Đỏ', '#e8364a'], ['Xanh', '#2673e0']]

export function painter(canvas) {
  const ctx = canvas.getContext('2d')
  let W = 0, H = 0, S = 30, camX = 0, camY = 0, fresh = true, dust = [], shake = 0
  function fit() {
    const box = { width: canvas.clientWidth, height: canvas.clientHeight }, dpr = pixelRatio(box.width, box.height, devicePixelRatio || 1, lightMode())
    const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr)
    if (!w || !h) return false
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    W = box.width; H = box.height
    return true
  }
  const X = x => (x - camX) * S + W * .3, Y = y => H * .62 - (y - camY) * S
  const round = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill() }

  function backdrop(look, seed) {
    const sky = ctx.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, look.sky[0]); sky.addColorStop(1, look.sky[1])
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H)
    if (look.night) { ctx.fillStyle = '#ffffffb0'; for (let i = 0; i < 40; i++) ctx.fillRect(hash(seed, i, 1) * W, hash(seed, i, 2) * H * .55, 1.6, 1.6) }
    ctx.fillStyle = look.sun; round(W * .8, H * .2, Math.min(W, H) * .075)
    look.hills.forEach((color, layer) => {
      const pace = layer ? .22 : .1, base = H * (layer ? .62 : .5), tall = H * (layer ? .1 : .13)
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, H)
      for (let px = 0; px <= W + 8; px += 8) {
        const v = (px + camX * S * pace) / (layer ? 95 : 150)
        ctx.lineTo(px, base + camY * 2 - tall * (Math.sin(v) + .5 * Math.sin(v * 2.3 + layer)))
      }
      ctx.lineTo(W, H); ctx.fill()
    })
  }
  function prop(kind, x, y, size) {
    const u = S * size
    ctx.save(); ctx.translate(x, y)
    if (kind === 'cactus') {
      ctx.strokeStyle = '#4c8f4d'; ctx.lineWidth = u * .34; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -u * 2.3); ctx.moveTo(0, -u); ctx.lineTo(-u * .7, -u); ctx.lineTo(-u * .7, -u * 1.7)
      ctx.moveTo(0, -u * .8); ctx.lineTo(u * .65, -u * .8); ctx.lineTo(u * .65, -u * 1.4); ctx.stroke()
    } else if (kind === 'rock') {
      ctx.fillStyle = '#35212a'; ctx.beginPath(); ctx.moveTo(-u, 0); ctx.lineTo(-u * .5, -u * 1.3); ctx.lineTo(u * .1, -u * 1.7); ctx.lineTo(u * .9, 0); ctx.fill()
      ctx.strokeStyle = '#ff7a33'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-u * .2, -u * .2); ctx.lineTo(0, -u * .7); ctx.lineTo(-u * .1, -u * 1.1); ctx.stroke()
    } else {
      ctx.fillStyle = '#6b452c'; ctx.fillRect(-u * .12, -u * .9, u * .24, u * .9)
      if (kind === 'pine') for (let i = 0; i < 3; i++) {
        ctx.fillStyle = ['#2c6b57', '#357c64', '#3f8d71'][i]
        ctx.beginPath(); ctx.moveTo(-u * (.95 - i * .22), -u * (.6 + i * .65)); ctx.lineTo(0, -u * (1.7 + i * .65)); ctx.lineTo(u * (.95 - i * .22), -u * (.6 + i * .65)); ctx.fill()
      } else { ctx.fillStyle = '#3f9a45'; round(-u * .45, -u * 1.35, u * .62); round(u * .45, -u * 1.35, u * .62); ctx.fillStyle = '#4fb052'; round(0, -u * 1.9, u * .75) }
    }
    ctx.restore()
  }
  function ground(track, look) {
    const from = camX - W * .3 / S - 1, to = camX + W * .7 / S + 1
    for (let i = Math.floor(from / 7); i <= to / 7; i++) {
      const x = i * 7 + hash(track.seed, i, 31) * 5
      if (hash(track.seed, i, 32) < .55 && x > 0) prop(look.prop, X(x), Y(track.height(x)) + 4, .75 + hash(track.seed, i, 33) * .6)
    }
    const line = new Path2D(), gap = Math.max(.15, 5 / S), start = Math.floor(from / gap) * gap
    line.moveTo(X(start), Y(track.height(start)))
    for (let x = start + gap; x <= to + gap; x += gap) line.lineTo(X(x), Y(track.height(x)))
    const body = new Path2D(line)
    body.lineTo(W + 60, H + 60); body.lineTo(-60, H + 60); body.closePath()
    const soil = ctx.createLinearGradient(0, H * .4, 0, H)
    soil.addColorStop(0, look.soil[0]); soil.addColorStop(1, look.soil[1])
    ctx.fillStyle = soil; ctx.fill(body)
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = look.top; ctx.lineWidth = Math.max(5, S * .24); ctx.stroke(line)
    const strip = (a, b, color, width) => {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath()
      for (let x = a; x <= b + .01; x += .25) ctx.lineTo(X(x), Y(track.height(x)))
      ctx.stroke()
    }
    for (let k = Math.max(0, Math.floor(from / CHUNK)); k <= to / CHUNK; k++) {
      const c = track.chunk(k), at = k * CHUNK
      if (c.boost) {
        strip(at, at + 3, '#17e0ff', S * .3)
        ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = `900 ${S * .8}px Arial`; ctx.fillText('»»', X(at + 1.5), Y(track.height(at + 1.5) + .5))
      }
      if (c.mud) strip(at + 9, at + 21, '#55351f', S * .42)
    }
  }
  function coins(track, me, time) {
    const from = camX - W * .3 / S - 1, to = camX + W * .7 / S + 1, spin = calmMode() ? 1 : Math.abs(Math.cos(time / 260))
    for (let k = Math.max(0, Math.floor(from / CHUNK)); k <= to / CHUNK; k++) track.chunk(k).coins.forEach(([x, y], i) => {
      if (me.got.includes(k * 8 + i) || x < from || x > to) return
      ctx.fillStyle = '#ffcb2e'; ctx.strokeStyle = '#b87a00'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.ellipse(X(x), Y(y), S * .32 * Math.max(.25, spin), S * .32, 0, 0, 7); ctx.fill(); ctx.stroke()
    })
  }
  function flag(x, track, text) {
    if (X(x) < -S * 4 || X(x) > W + S * 4) return
    const y = Y(track.height(x)), tall = S * 4
    ctx.fillStyle = '#fff'; ctx.fillRect(X(x) - 3, y - tall, 6, tall)
    const cell = S * .4
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { ctx.fillStyle = (r + c) % 2 ? '#fff' : '#1d1a30'; ctx.fillRect(X(x) + 3 + c * cell, y - tall + r * cell, cell, cell) }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1d1a30'; ctx.lineWidth = 4; ctx.font = '900 15px Arial'; ctx.textAlign = 'left'
    ctx.strokeText(text, X(x) + 6, y - tall - 7); ctx.fillText(text, X(x) + 6, y - tall - 7)
  }
  // Vẽ theo hệ của xe: x tới, y lên, đơn vị mét.
  function bike(s, p, color, name, tint, me, time, track, row = 0) {
    const x = X(p.x), y = Y(p.y)
    if (x < -90 || x > W + 90) return
    ctx.save()
    if (!me) ctx.globalAlpha = .62
    ctx.translate(x, y); ctx.scale(S, -S)
    const fallen = s.crash > 0, c = Math.cos(p.a), si = Math.sin(p.a)
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    ctx.save()
    ctx.rotate(fallen ? p.a + .9 : p.a)
    // Bánh xe thụt lên theo mặt đường như có giảm xóc.
    const wheels = [-.65, .65].map(lx => {
      if (fallen) return [lx, -.1]
      const wx = p.x + lx * c + .11 * si, wy = p.y + lx * si - .11 * c, deep = track.height(wx) + .34 - wy
      return [lx, -.11 + Math.max(0, Math.min(.3, deep))]
    })
    const line = (color, width, ...pts) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); pts.forEach(q => ctx.lineTo(...q)); ctx.stroke() }
    line('#7b7f92', .09, [.32, .52], wheels[1]); line('#4b4e60', .1, [-.1, .12], wheels[0])
    for (const [wx, wy] of wheels) {
      ctx.fillStyle = '#23212f'; ctx.beginPath(); ctx.arc(wx, wy, .34, 0, 7); ctx.fill()
      ctx.fillStyle = '#c9ccd8'; ctx.beginPath(); ctx.arc(wx, wy, .2, 0, 7); ctx.fill()
      const turn = -p.x / .34
      line('#5b5e70', .04, [wx + .2 * Math.cos(turn), wy + .2 * Math.sin(turn)], [wx - .2 * Math.cos(turn), wy - .2 * Math.sin(turn)])
      line('#5b5e70', .04, [wx - .2 * Math.sin(turn), wy + .2 * Math.cos(turn)], [wx + .2 * Math.sin(turn), wy - .2 * Math.cos(turn)])
    }
    ctx.fillStyle = '#3a3c4c'; ctx.beginPath(); ctx.arc(0, .05, .2, 0, 7); ctx.fill()
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-.85, .42); ctx.lineTo(-.3, .3); ctx.lineTo(-.05, .12); ctx.lineTo(.3, .3); ctx.lineTo(.4, .58); ctx.lineTo(.1, .5); ctx.lineTo(-.35, .44); ctx.fill()
    ctx.beginPath(); ctx.moveTo(.4, .34); ctx.lineTo(1.02, .36); ctx.lineTo(.5, .46); ctx.fill()
    line('#23212f', .07, [.3, .56], [.24, .74])
    if ((s.m & NITRO) && s.n > 0 && s.ground && !fallen) {
      const len = .5 + .25 * Math.sin(time / 30)
      ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.moveTo(-.8, .3); ctx.lineTo(-1 - len, .2); ctx.lineTo(-.8, .08); ctx.fill()
      ctx.fillStyle = '#ffe45c'; ctx.beginPath(); ctx.moveTo(-.8, .25); ctx.lineTo(-.95 - len * .5, .2); ctx.lineTo(-.8, .13); ctx.fill()
    }
    ctx.restore()
    // Người lái: ngả theo phím nghiêng, văng ra khi ngã.
    ctx.save()
    if (fallen) { const t = 1 - s.crash / 48; ctx.translate(.8 * t + .2, .5 + 1.2 * t * (1 - t)); ctx.rotate(p.a - 5 * t) } else ctx.rotate(p.a)
    const lean = s.m & BACK ? -.22 : s.m & FRONT ? .2 : 0, hip = [-.24 + lean * .8, .62], neck = [.02 + lean, 1.02], head = [.08 + lean, 1.2]
    line('#2b2f55', .15, hip, [.1, .42], [-.05, .1])
    line(tint, .22, hip, neck)
    line(tint, .1, [neck[0], neck[1] - .06], [.18 + lean * .4, .8], [.25, .74])
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(...head, .19, 0, 7); ctx.fill()
    ctx.fillStyle = '#1d2238'; ctx.beginPath(); ctx.ellipse(head[0] + .1, head[1], .1, .08, 0, 0, 7); ctx.fill()
    ctx.restore(); ctx.restore()
    if (name) {
      ctx.font = `800 ${me ? 14 : 12}px Arial`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#1d1a30cc'; ctx.fillStyle = me ? '#ffe45c' : '#fff'
      // Tên xếp so le để các xe đi sát nhau vẫn đọc được.
      const top = y - S * 1.7 - row * 14
      ctx.strokeText(name, x, top); ctx.fillText(name, x, top)
    }
  }
  function particles(s, look, dt) {
    if (calmMode()) { dust = []; return }
    if (s.ground & 1 && s.m & GAS && !s.crash && s.vx > 2 && dust.length < 60) dust.push([s.x - .7, s.y - .3, -1 - Math.random() * 2, 1 + Math.random() * 2, 1])
    if (s.crash === 47) { shake = 9; for (let i = 0; i < 16; i++) dust.push([s.x, s.y, Math.random() * 8 - 4, Math.random() * 6, 1.3]) }
    ctx.fillStyle = look.top
    dust = dust.filter(d => {
      d[0] += d[2] * dt; d[1] += d[3] * dt; d[3] -= 5 * dt; d[4] -= 1.8 * dt
      ctx.globalAlpha = Math.max(0, Math.min(.7, d[4])); round(X(d[0]), Y(d[1]), S * .11)
      return d[4] > 0
    })
    ctx.globalAlpha = 1
  }
  function storm(at, time) {
    const x = X(at)
    if (x < -40) return
    const g = ctx.createLinearGradient(x - 160, 0, x + 40, 0)
    g.addColorStop(0, '#4a3524'); g.addColorStop(.75, '#8a6540e8'); g.addColorStop(1, '#c79a6200')
    ctx.fillStyle = g; ctx.fillRect(0, 0, Math.max(0, x + 40), H)
    ctx.strokeStyle = '#ffe2b088'; ctx.lineWidth = 3
    for (let i = 0; i < 9; i++) { const y = H * (i + .5) / 9, w = 18 + 10 * Math.sin(time / 130 + i * 2); ctx.beginPath(); ctx.arc(x - 20, y, w, .3, 4.2); ctx.stroke() }
  }
  // view: { match, me, riders:[{s, pose, bike, name}], tick }
  function paint(view, dt) {
    if (!fit()) return
    const { match, me, riders, tick, focus = me } = view, time = tick * 25, { track } = match, look = looks[track.theme], mine = riders[me], at = riders[focus]
    const zoom = Math.max(17, Math.min(44, W / 23)) * (calmMode() ? 1 : 1 - .16 * Math.min(1, at.s.vx / 22))
    const k = fresh ? 1 : 1 - Math.exp(-dt * 5)
    S = fresh ? zoom : S + (zoom - S) * k * .5
    camX = at.pose.x; camY += (at.pose.y * .75 + track.height(at.pose.x + 6) * .25 - camY) * k
    fresh = false
    ctx.save()
    if (shake > .3) { ctx.translate(Math.sin(time) * shake, Math.cos(time * 1.3) * shake); shake *= .88 }
    backdrop(look, track.seed)
    ground(track, look)
    flag(6, track, 'XUẤT PHÁT')
    if (track.length) flag(track.length, track, 'ĐÍCH')
    coins(track, mine.s, time)
    particles(mine.s, look, dt)
    riders.forEach((r, i) => { if (i !== me && !r.s.left) bike(r.s, r.pose, BIKES[r.bike].color, r.name, match.mode === 'team' ? TEAMS[teamOf(i)][1] : '#f2f2fa', false, time, track, 1 + i % 3) })
    bike(mine.s, mine.pose, BIKES[mine.bike].color, riders.length > 1 ? 'Bạn' : '', match.mode === 'team' ? TEAMS[teamOf(me)][1] : '#ffffff', true, time, track)
    if (match.mode === 'survival') storm(stormAt(tick), time)
    ctx.restore()
    if (track.length || riders.length > 1) minimap(view, track)
  }
  function minimap({ riders, me, match, tick }, track) {
    const far = track.length || Math.max(200, ...riders.map(r => r.s.x)) * 1.05, x0 = 14, w = W - 28, y = H - 13
    ctx.fillStyle = '#1d1a30aa'; ctx.beginPath(); ctx.roundRect(x0 - 6, y - 8, w + 12, 16, 8); ctx.fill()
    ctx.fillStyle = '#ffffff66'; ctx.fillRect(x0, y - 1, w, 2)
    if (match.mode === 'survival') { ctx.fillStyle = '#e09a4a'; ctx.fillRect(x0, y - 4, Math.max(0, Math.min(w, stormAt(tick) / far * w)), 8) }
    riders.forEach((r, i) => { if (i !== me) { ctx.fillStyle = match.mode === 'team' ? TEAMS[teamOf(i)][1] : BIKES[r.bike].color; round(x0 + Math.min(1, r.s.x / far) * w, y, 4) } })
    ctx.fillStyle = '#fff'; round(x0 + Math.min(1, riders[me].s.x / far) * w, y, 7)
    ctx.fillStyle = BIKES[riders[me].bike].color; round(x0 + Math.min(1, riders[me].s.x / far) * w, y, 5)
  }
  return { paint, reset() { fresh = true; dust = []; shake = 0 } }
}
