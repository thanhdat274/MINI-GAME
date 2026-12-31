import { W, H, WALL, CRATE, LAVA, ITEMS, MOBS, portals, bombSpot, closingSoon } from './rules.mjs'
import { HEROES, createParticles } from './looks.mjs'

const PORTAL = ['#9b3dff', '#0a84d6']

export function createView(canvas, theme) {
  const ctx = canvas.getContext('2d'), dust = createParticles()
  const dead = new Map(), fallen = new Map()
  let u = 40, clock = 0

  const box = (x, y, w, h, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill() }
  const disc = (x, y, r, fill, ry = r) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); ctx.fill() }

  function block(x, y, top, side, lift = 0) {
    const px = x * u, py = y * u - lift * u
    box(px + u * 0.03, py + u * 0.1, u * 0.94, u * 0.88, u * 0.16, side)
    box(px + u * 0.03, py - u * 0.1, u * 0.94, u * 0.84, u * 0.16, top)
    box(px + u * 0.13, py - u * 0.03, u * 0.5, u * 0.09, u * 0.05, '#ffffff55')
  }
  function crate(x, y) {
    block(x, y, theme.crate, theme.crateDark)
    ctx.strokeStyle = theme.crateDark; ctx.lineWidth = u * 0.07; ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo((x + 0.24) * u, (y + 0.12) * u); ctx.lineTo((x + 0.76) * u, (y + 0.54) * u)
    ctx.moveTo((x + 0.76) * u, (y + 0.12) * u); ctx.lineTo((x + 0.24) * u, (y + 0.54) * u)
    ctx.stroke()
  }
  function hero(p, ghost = 0) {
    const look = HEROES[p.id], bob = p.moving ? Math.abs(Math.sin(clock * 14)) * 0.08 : Math.sin(clock * 3 + p.id) * 0.015
    ctx.save()
    ctx.translate((p.x + 0.5) * u, (p.y + 0.5) * u)
    if (ghost) { ctx.globalAlpha = 1 - ghost; ctx.translate(0, -ghost * u); ctx.scale(1 + ghost * 0.3, 1 + ghost * 0.3) }
    else disc(0, u * 0.36, u * 0.3, '#0003', u * 0.11)
    const side = p.face === 'left' ? -1 : p.face === 'right' ? 1 : 0, back = p.face === 'up'
    const swing = p.moving ? Math.sin(clock * 14) * 0.08 : 0
    disc((-0.13) * u, (0.34 + swing) * u, u * 0.1, look.dark)
    disc((0.13) * u, (0.34 - swing) * u, u * 0.1, look.dark)
    ctx.translate(0, -bob * u)
    box(-u * 0.22, u * 0.02, u * 0.44, u * 0.32, u * 0.14, look.dark)
    ctx.fillStyle = look.color
    for (const s of [-1, 1]) {
      if (look.ears === 'cat') { ctx.beginPath(); ctx.moveTo(s * u * 0.34, -u * 0.2); ctx.lineTo(s * u * 0.3, -u * 0.58); ctx.lineTo(s * u * 0.06, -u * 0.42); ctx.fill() }
      else if (look.ears === 'long') disc(s * u * 0.15, -u * 0.6, u * 0.085, look.color, u * 0.24)
      else disc(s * u * 0.25, -u * 0.46, u * 0.13, look.color)
    }
    disc(0, -u * 0.18, u * 0.37, look.color, u * 0.33)
    if (!back) {
      disc(side * u * 0.12, -u * 0.08, u * 0.2, '#fff8', u * 0.13)
      for (const s of [-1, 1]) {
        disc(s * u * 0.14 + side * u * 0.12, -u * 0.2, u * 0.065, '#201d35', u * 0.09)
        disc(s * u * 0.14 + side * u * 0.12 + u * 0.02, -u * 0.235, u * 0.024, '#fff')
      }
      disc(side * u * 0.14, -u * 0.08, u * 0.035, look.dark)
    }
    if (p.shield) { ctx.strokeStyle = '#5fe3ff'; ctx.lineWidth = u * 0.06; ctx.beginPath(); ctx.arc(0, -u * 0.08, u * 0.52, 0, 7); ctx.stroke() }
    ctx.restore()
  }

  return {
    resize(width, height, ratio) {
      canvas.width = width * ratio; canvas.height = height * ratio
      u = canvas.width / (W + 1)
    },
    react(events) {
      dust.react(events, W, theme)
      for (const e of events) {
        if (e.type === 'die') dead.set(e.id, 0)
        if (e.type === 'wall') fallen.set(e.cell, clock)
      }
    },
    draw(s, dt) {
      clock += dt
      dust.update(dt)
      const k = dust.shake * u * 0.35
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.fillStyle = theme.rim; ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.setTransform(1, 0, 0, 1, u / 2 + (Math.random() - 0.5) * k, u / 2 + (Math.random() - 0.5) * k)
      box(-u * 0.12, -u * 0.12, (W + 0.24) * u, (H + 0.24) * u, u * 0.2, theme.wallDark)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        ctx.fillStyle = (x + y) % 2 ? theme.a : theme.b
        ctx.fillRect(x * u, y * u, u + 1, u + 1)
      }
      for (const c of closingSoon(s)) {
        ctx.fillStyle = `rgba(255,40,60,${0.3 + Math.sin(clock * 16) * 0.2})`
        ctx.fillRect(c % W * u, Math.floor(c / W) * u, u, u)
      }
      for (let c = 0; c < W * H; c++) if (s.grid[c] === LAVA) {
        const x = c % W, y = Math.floor(c / W)
        ctx.fillStyle = '#ff5a1e'; ctx.fillRect(x * u, y * u, u + 1, u + 1)
        disc((x + 0.35 + Math.sin(clock * 2 + c) * 0.08) * u, (y + 0.4) * u, u * 0.15, '#ffd23e'); disc((x + 0.7) * u, (y + 0.7 + Math.cos(clock * 2 + c) * 0.06) * u, u * 0.1, '#ffb52e')
      }
      for (const w of s.warm || []) { ctx.fillStyle = `rgba(${theme.warm ? '199,139,255' : '255,110,20'},${0.45 + Math.sin(clock * 14) * 0.25})`; ctx.fillRect(w.cell % W * u, Math.floor(w.cell / W) * u, u, u) }
      portals(s).forEach((pair, n) => pair.forEach(c => {
        const x = (c % W + 0.5) * u, y = (Math.floor(c / W) + 0.5) * u
        for (const [k, r] of [0.42, 0.29, 0.15].entries()) disc(x, y, u * (r + Math.sin(clock * 4 + k) * 0.03), [PORTAL[n], '#ffffff', PORTAL[n]][k])
      }))
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      for (const i of s.items) {
        const x = (i.cell % W + 0.5) * u, y = (Math.floor(i.cell / W) + 0.5 + Math.sin(clock * 4 + i.cell) * 0.05) * u
        box(x - u * 0.36, y - u * 0.36, u * 0.72, u * 0.72, u * 0.2, '#201d3555')
        box(x - u * 0.34, y - u * 0.38, u * 0.68, u * 0.68, u * 0.18, '#fffdf6')
        ctx.fillStyle = '#201d35'; ctx.font = `${u * 0.42}px "Segoe UI Emoji","Apple Color Emoji",sans-serif`
        ctx.fillText(ITEMS[i.type], x, y - u * 0.02)
      }
      for (const b of s.bombs) {
        const [bx, by] = bombSpot(b), x = (bx + 0.5) * u, y = (by + 0.5) * u
        const beat = 1 + Math.sin(clock * (b.fuse < 0.8 ? 26 : 9)) * 0.07, r = u * 0.34 * beat
        disc(x, y + u * 0.3, u * 0.28, '#0004', u * 0.1)
        disc(x, y, r, b.fuse < 0.8 && Math.sin(clock * 26) > 0 ? '#d92d3f' : '#2a2540')
        disc(x - r * 0.35, y - r * 0.4, r * 0.24, '#ffffffaa')
        ctx.strokeStyle = '#c79a5b'; ctx.lineWidth = u * 0.06
        ctx.beginPath(); ctx.moveTo(x + r * 0.5, y - r * 0.8); ctx.quadraticCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.05, y - r * 1.15); ctx.stroke()
        disc(x + r * 1.05, y - r * 1.15, u * (0.07 + Math.random() * 0.05), '#ffd23e')
      }
      for (const f of s.fires) {
        const x = (f.cell % W + 0.5) * u, y = (Math.floor(f.cell / W) + 0.5) * u, size = Math.min(1, f.left * 6) * (0.92 + Math.random() * 0.12)
        theme.fire.toReversed().forEach((color, i) => { const r = u * size * (0.54 - i * 0.15); box(x - r, y - r, r * 2, r * 2, r * 0.7, color) })
      }
      // Vẽ từ trên xuống để vật ở gần che vật ở xa.
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const cell = y * W + x, lift = Math.max(0, 1 - (clock - (fallen.get(cell) ?? -9)) * 5) * 2
          if (s.grid[cell] === WALL) block(x, y, theme.wall, theme.wallDark, lift)
          else if (s.grid[cell] === CRATE) crate(x, y)
        }
        for (const p of s.players) if (p.alive && Math.round(p.y) === y && (s.time >= p.safeUntil || Math.sin(clock * 30) > 0)) hero(p)
      }
      for (const m of s.mobs || []) if (s.time >= m.safeUntil || Math.sin(clock * 30) > 0) {
        const x = (m.x + 0.5) * u, y = (m.y + 0.5 - Math.abs(Math.sin(clock * 6 + m.id)) * 0.06) * u, big = m.kind === 'boss' ? 1.25 : 0.8
        disc(x, (m.y + 0.86) * u, u * 0.3, '#0003', u * 0.1)
        ctx.fillStyle = '#201d35'; ctx.font = `${u * big}px "Segoe UI Emoji","Apple Color Emoji",sans-serif`; ctx.fillText(MOBS[m.kind].icon, x, y)
        if (MOBS[m.kind].hp > 1) { box(x - u * 0.35, y - u * 0.62, u * 0.7, u * 0.12, 3, '#201d35'); box(x - u * 0.33, y - u * 0.6, u * 0.66 * m.hp / MOBS[m.kind].hp, u * 0.08, 2, '#ff5a6e') }
      }
      for (const o of [...s.players.filter(p => p.alive), ...s.mobs || []]) if (s.time < o.frozen) box((o.x + 0.06) * u, (o.y - 0.1) * u, u * 0.88, u * 1.05, u * 0.2, '#9fe6ffaa')
      for (const [id, t] of dead) if (t < 1) { hero(s.players[id], Math.max(0.01, t)); dead.set(id, t + dt * 1.4) }
      for (const p of dust.list) { ctx.globalAlpha = Math.min(1, p.life * 3); const r = p.size * u; box((p.x + 0.5) * u - r, (p.y + 0.5 - p.z * 0.6) * u - r, r * 2, r * 2, r * 0.4, p.color) }
      ctx.globalAlpha = 1
    },
    dispose() {}
  }
}
