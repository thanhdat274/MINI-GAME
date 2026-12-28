// Luật Bắn gà vũ trụ. Hàm thuần, không đụng React hay DOM. Đơn vị: điểm ảnh của bàn chơi, giây.
export const LEVELS = {
  easy: { name: 'Dễ', lives: 5, eggs: .65, speed: .85, hp: .8 },
  medium: { name: 'Vừa', lives: 4, eggs: 1, speed: 1, hp: 1 },
  hard: { name: 'Khó', lives: 3, eggs: 1.5, speed: 1.2, hp: 1.3 }
}
export const WEAPONS = {
  ion: { name: 'Súng ion', every: .17, heat: .055 },
  fan: { name: 'Súng chùm', every: .2, heat: .065 },
  laser: { name: 'Tia xuyên', every: .2, heat: .065 }
}
export const CHAPTERS = ['Vành đai Rơm', 'Tinh vân Lòng Đỏ', 'Hành tinh Thóc', 'Biển sao Băng', 'Tổ Gà Chúa']
export const BOSSES = ['Gà Mái Khổng Lồ', 'Tàu Trứng Thép', 'Chị Em Song Sinh', 'Pháo Đài Lòng Đỏ', 'Gà Chúa']
export const WAVE_NAMES = {
  rows: 'Đàn gà dàn hàng', snake: 'Gà bay nối đuôi', rocks: 'Mưa thiên thạch', ring: 'Vòng xoay gà',
  cross: 'Gà bay ngang', dive: 'Gà lao xuống', rain: 'Mưa gà'
}
const PLAN = [
  ['rows', 'snake', 'rocks', 'ring', 'boss'],
  ['cross', 'dive', 'rocks', 'snake', 'boss'],
  ['ring', 'rain', 'rows', 'dive', 'boss'],
  ['snake', 'cross', 'rocks', 'rain', 'boss'],
  ['dive', 'ring', 'rain', 'rows', 'boss']
]
export const WAVES = 5
export const MAX_POWER = 8
export const FOOD_PER_MISSILE = 25
export const LIFE_EVERY = 30000
const MAX_LIVES = 9, KEY_SPEED = 380, POINTER_SPEED = 1500
const clamp = (n, low, high) => Math.min(high, Math.max(low, n))

export function random(s) {
  s.seed = (s.seed + 0x6d2b79f5) | 0
  let n = Math.imul(s.seed ^ s.seed >>> 15, 1 | s.seed)
  n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n
  return ((n ^ n >>> 14) >>> 0) / 2 ** 32
}

export function createGame({ players = 1, mode = 'campaign', level = 'medium', chapter = 1, wide = true, seed = 1 } = {}) {
  const w = wide ? 800 : 480, h = wide ? 600 : 720
  const s = {
    w, h, mode, level, seed, t: 0, wave: (chapter - 1) * WAVES, phase: 'intro', clock: 0, waveTime: 0, id: 0,
    foes: [], queue: [], shots: [], eggs: [], drops: [], missiles: [], events: [], eggClock: 0, diveClock: 0, gifted: false,
    ships: Array.from({ length: players }, (_, i) => ({
      id: i, x: w * (i + 1) / (players + 1), y: h - 70, lives: LEVELS[level].lives, score: 0, food: 0, missiles: 1,
      weapon: 'ion', power: Math.min(MAX_POWER, 1 + (chapter - 1) * 2), heat: 0, jam: 0, wait: 0, down: 0, safe: 3, alive: true, nextLife: LIFE_EVERY
    }))
  }
  openWave(s)
  return s
}

export const chapterOf = s => Math.floor(s.wave / WAVES) + 1
export const lookOf = s => (chapterOf(s) - 1) % CHAPTERS.length
export const kindOf = s => PLAN[lookOf(s)][s.wave % WAVES]
export const totalScore = s => s.ships.reduce((sum, ship) => sum + ship.score, 0)
export const bossesOf = s => s.foes.filter(f => f.type === 'boss')
// Vô tận vẫn khó dần nhưng có trần để ván không thành bất khả thi.
const strength = s => Math.min(9, chapterOf(s))
export const waveTitle = s => {
  const first = s.wave % WAVES === 0
  return {
    top: first ? `Hệ sao ${chapterOf(s)}` : `Đợt ${s.wave % WAVES + 1}/${WAVES}`,
    main: first ? CHAPTERS[lookOf(s)] : kindOf(s) === 'boss' ? BOSSES[lookOf(s)] : WAVE_NAMES[kindOf(s)],
    boss: kindOf(s) === 'boss'
  }
}

function openWave(s) {
  s.phase = 'intro'
  s.clock = s.wave % WAVES === 0 ? 3 : 2
  s.events.push({ type: kindOf(s) === 'boss' ? 'warn' : 'wave' })
}

const foe = (s, data) => ({ id: ++s.id, r: 23, delay: 0, flash: 0, x: s.w / 2, y: -80, ...data })

function spawnWave(s) {
  const kind = kindOf(s), n = strength(s), hard = LEVELS[s.level], wide = s.w > 600
  s.phase = 'fight'; s.waveTime = 0; s.gifted = false; s.eggClock = 1.8; s.diveClock = 2.5
  const hp = Math.max(1, Math.round((1 + (n - 1) * .9) * hard.hp))
  const hen = i => ({ type: 'hen', hp, max: hp, look: (n - 1 + (i % 3 === 0 ? 1 : 0)) % 5 })
  const cols = wide ? 8 : 5
  if (kind === 'rows' || kind === 'dive' || kind === 'cross') {
    const rows = Math.min(wide ? 4 : 5, (wide ? 3 : 4) + (n > 2 ? 1 : 0))
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
      s.foes.push(foe(s, { ...hen(r), move: kind, r0: r, c0: c, cols, delay: r * .25 + c * .06, sx: c < cols / 2 ? -60 : s.w + 60, sy: 40 }))
  } else if (kind === 'snake') {
    const count = Math.min(30, 16 + n * 2)
    for (let i = 0; i < count; i++) s.foes.push(foe(s, { ...hen(i), move: 'snake', i, delay: i * .3, sx: s.w / 2, sy: -60 }))
  } else if (kind === 'ring') {
    const outer = wide ? 14 : 12, inner = 7
    for (let i = 0; i < outer + inner; i++) {
      const out = i < outer
      s.foes.push(foe(s, { ...hen(out ? 1 : 0), move: 'ring', out, a: (out ? i / outer : (i - outer) / inner) * Math.PI * 2, delay: i * .07, sx: i % 2 ? -60 : s.w + 60, sy: s.h * .3 }))
    }
  } else if (kind === 'rain') {
    for (let i = 0; i < 20 + n * 2; i++) s.queue.push(foe(s, { ...hen(i), move: 'free', at: i * .5, x: 40 + random(s) * (s.w - 80), y: -40, vx: (random(s) - .5) * 60, vy: (75 + random(s) * 55) * hard.speed }))
  } else if (kind === 'rocks') {
    const side = random(s) < .5 ? -1 : 1
    for (let i = 0; i < 34 + n * 5; i++) {
      const size = 1 + Math.floor(random(s) * 3), life = Math.max(1, Math.round(size * (1 + n * .5) * hard.hp))
      s.queue.push(foe(s, { type: 'rock', size, r: 11 + size * 7, hp: life, max: life, move: 'free', at: i * .45, spin: (random(s) - .5) * 4, a: random(s) * 6,
        x: random(s) * s.w * 1.2 - s.w * .1 - side * s.w * .15, y: -50, vx: side * (20 + random(s) * 60), vy: (130 + random(s) * 110) * hard.speed }))
    }
  } else {
    const look = lookOf(s), twins = look === 2 ? 2 : 1, life = Math.round((130 + 150 * (n - 1)) * hard.hp * (1 + (s.ships.length - 1) * .5) / twins)
    for (let i = 0; i < twins; i++) s.foes.push(foe(s, { type: 'boss', look, r: twins > 1 ? 50 : 68, hp: life, max: life, move: 'boss', i, twins, sx: s.w / 2, sy: -140, wait: 2.6 + i * .7, turn: 0 }))
  }
}

// Vị trí trong đội hình tại thời điểm t của đợt.
function place(s, f, t) {
  const { w, h } = s, mid = w / 2
  switch (f.move) {
    case 'rows': case 'dive': return [mid + (f.c0 - (f.cols - 1) / 2) * 76 + Math.sin(t * .8) * (w > 600 ? 90 : 48), 92 + f.r0 * 58 + Math.sin(t * 2 + f.c0 * .8) * 7]
    case 'cross': {
      const span = w + 140, dir = f.r0 % 2 ? -1 : 1
      return [(((f.c0 * span / f.cols + dir * t * 75) % span) + span) % span - 70, 92 + f.r0 * 60 + Math.sin(t * 2.4 + f.c0) * 10]
    }
    case 'snake': { const u = (t - f.delay) * .6; return [mid + Math.sin(u) * (mid - 45), h * .29 + Math.sin(u * 2.3) * h * .17] }
    case 'ring': {
      const far = Math.min(150, w * .3), a = f.a + t * (f.out ? .7 : -1.1), r = far * (f.out ? 1 : .5)
      return [mid + Math.sin(t * .5) * (mid - far - 30) + Math.cos(a) * r, far + 78 + Math.sin(a) * r]
    }
    default: { // Trùm
      const side = f.twins > 1 ? (f.i ? 1 : -1) * w * .22 : 0
      return [mid + side + Math.sin(t * .7 + f.i * 2) * (f.twins > 1 ? w * .16 : mid - 95), 165 + Math.sin(t * 1.1 + f.i) * 28]
    }
  }
}

const nearest = (s, x) => s.ships.filter(p => p.alive && !p.down).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]

function lay(s, x, y, angle = Math.PI / 2, speed = 185) {
  if (s.eggs.length > 90) return
  const v = speed * LEVELS[s.level].speed
  s.eggs.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v })
}

function bossTurn(s, f, dt) {
  f.wait -= dt
  if (f.wait > 0) return
  const hurt = f.hp / f.max, y = f.y + f.r * .6, target = nearest(s, f.x)
  const aim = target ? Math.atan2(target.y - y, target.x - f.x) : Math.PI / 2
  const spread = (count, gap, speed) => { for (let i = 0; i < count; i++) lay(s, f.x, y, aim + (i - (count - 1) / 2) * gap, speed) }
  const ring = (count, turn, speed) => { for (let i = 0; i < count; i++) lay(s, f.x, y, turn + i * Math.PI * 2 / count, speed) }
  const quick = (.65 + hurt * .35) / Math.sqrt(LEVELS[s.level].eggs)
  f.turn++
  const style = f.look === 4 ? [0, 1, 3][Math.floor(f.turn / 6) % 3] : f.look
  if (style === 0) { spread(3 + f.turn % 2 * 2, .24, 210); f.wait = 1.35 * quick }
  if (style === 1) { ring(12, f.turn * .26, 150); f.wait = 1.7 * quick }
  if (style === 2) { spread(f.turn % 3 ? 1 : 4, .3, 230); f.wait = .95 * quick }
  if (style === 3) { ring(3, f.turn * .37, 165); f.wait = .34 * quick }
  if (f.look === 4 && f.turn % 14 === 0 && s.foes.length < 8) for (let i = 0; i < 4; i++) {
    const hp = Math.round(3 * LEVELS[s.level].hp)
    s.foes.push(foe(s, { type: 'hen', hp, max: hp, look: 4, move: 'free', minion: true, x: s.w * (i + 1) / 5, y: -40 - i * 20, vx: 0, vy: 105 * LEVELS[s.level].speed }))
  }
  s.events.push({ type: 'lay', x: f.x, y })
}

function moveFoes(s, dt) {
  const t = s.waveTime
  while (s.queue.length && s.queue[0].at <= t) s.foes.push(s.queue.shift())
  for (const f of s.foes) {
    f.flash = Math.max(0, f.flash - dt)
    if (f.move === 'free') {
      f.x += f.vx * dt; f.y += f.vy * dt
      if (f.type === 'rock') f.a += f.spin * dt
      else {
        if (f.x < 30 && f.vx < 0 || f.x > s.w - 30 && f.vx > 0) f.vx *= -1
        // Gà thoát xuống dưới thì vòng lại từ trên, phải bắn hết mới qua đợt.
        if (f.y > s.h + 40) { if (f.minion) f.gone = true; else { f.y = -40; f.x = 40 + random(s) * (s.w - 80) } }
      }
      if (f.type === 'rock' && f.y > s.h + 60) f.gone = true
    } else if (f.dive) {
      const goal = nearest(s, f.x)
      if (goal && f.y < s.h * .65) f.vx = clamp(f.vx + Math.sign(goal.x - f.x) * 260 * dt, -130, 130)
      f.x += f.vx * dt; f.y += 270 * LEVELS[s.level].speed * dt
      if (f.y > s.h + 40) { f.dive = false; f.delay = t; f.sx = f.x; f.sy = -50 }
    } else {
      const [x, y] = place(s, f, t), e = clamp((t - f.delay) / 1.5, 0, 1), k = 1 - (1 - e) ** 3
      f.x = f.sx + (x - f.sx) * k; f.y = f.sy + (y - f.sy) * k
      f.ready = e === 1
      if (e === 0) f.y = f.sy = Math.min(f.sy, f.sx > 0 && f.sx < s.w ? -60 : f.sy)
      if (f.type === 'boss') bossTurn(s, f, dt)
    }
  }
  s.foes = s.foes.filter(f => !f.gone)
}

function layEggs(s, dt) {
  const hens = s.foes.filter(f => f.type === 'hen' && f.y > 10 && f.y < s.h * .6 && f.x > 10 && f.x < s.w - 10)
  s.eggClock -= dt
  if (s.eggClock <= 0) {
    // Đàn càng ít con thì thả càng thưa.
    s.eggClock = (.55 + random(s) * .7) / (LEVELS[s.level].eggs * (.75 + strength(s) * .17)) * (hens.length < 6 ? 1.6 : 1)
    if (hens.length && s.foes.every(f => f.type !== 'boss')) {
      const f = hens[Math.floor(random(s) * hens.length)]
      lay(s, f.x, f.y + 20, Math.PI / 2, 165 + strength(s) * 12)
      f.lay = s.t
      s.events.push({ type: 'lay', x: f.x, y: f.y })
    }
  }
  if (kindOf(s) !== 'dive') return
  s.diveClock -= dt
  const waiting = s.foes.filter(f => f.ready && !f.dive)
  if (s.diveClock <= 0 && waiting.length) {
    s.diveClock = (1.9 - Math.min(1, strength(s) * .14)) / Math.sqrt(LEVELS[s.level].eggs)
    const f = waiting[Math.floor(random(s) * waiting.length)]
    f.dive = true; f.ready = false; f.vx = 0
    s.events.push({ type: 'dive', x: f.x, y: f.y })
  }
}

export function shotsFor({ weapon, power }) {
  const spread = (count, make) => Array.from({ length: count }, (_, i) => make(i - (count - 1) / 2))
  if (weapon === 'laser') return [{ dx: 0, a: 0, v: 1100, dmg: 1 + power * .55, r: 4 + power * .7, pierce: true }]
  if (weapon === 'fan') return spread(Math.min(7, 2 + Math.ceil(power / 2)), i => ({ dx: i * 5, a: i * .13, v: 640, dmg: .75 + power * .11, r: 5 }))
  return spread(Math.min(5, 1 + Math.floor(power / 2)), i => ({ dx: i * 13, a: 0, v: 780, dmg: 1 + power * .16, r: 5 }))
}

function addScore(s, ship, n) {
  ship.score += n
  if (ship.score < ship.nextLife) return
  ship.nextLife += LIFE_EVERY
  ship.lives = Math.min(MAX_LIVES, ship.lives + 1)
  s.events.push({ type: 'life', x: ship.x, y: ship.y })
}

function moveShips(s, inputs, dt) {
  for (const p of s.ships) {
    if (!p.alive) continue
    p.wait -= dt
    p.jam = Math.max(0, p.jam - dt)
    p.heat = Math.max(0, p.heat - dt * (p.jam ? .45 : .22))
    if (p.down > 0) {
      p.down -= dt
      if (p.down <= 0) { p.down = 0; p.safe = 3; p.x = s.w * (p.id + 1) / (s.ships.length + 1); p.y = s.h - 70 }
      continue
    }
    p.safe = Math.max(0, p.safe - dt)
    const key = inputs[p.id] || {}, old = p.x
    let dx = key.x || 0, dy = key.y || 0
    if (dx || dy) { const k = KEY_SPEED * dt / Math.hypot(dx, dy); dx *= k; dy *= k }
    else if (key.to) {
      dx = key.to.x - p.x; dy = key.to.y - p.y
      const far = Math.hypot(dx, dy), k = Math.min(1, POINTER_SPEED * dt / (far || 1)); dx *= k; dy *= k
    }
    p.x = clamp(p.x + dx, 26, s.w - 26); p.y = clamp(p.y + dy, s.h * .35, s.h - 46)
    p.lean = (p.lean || 0) * .8 + clamp((p.x - old) / dt / 500, -1, 1) * .2
    const gun = WEAPONS[p.weapon]
    // Trên cảm ứng súng tự bắn nên tự giữ nhịp để không bị kẹt vì nóng.
    if (key.fire && p.wait <= 0 && !p.jam && !(key.auto && p.heat + gun.heat >= 1)) {
      p.wait = gun.every
      p.heat += gun.heat
      for (const { dx: side, a, v, ...shot } of shotsFor(p)) s.shots.push({ ...shot, owner: p.id, kind: p.weapon, x: p.x + side, y: p.y - 28 + Math.abs(side) * .35, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, hit: [] })
      s.events.push({ type: 'shot', kind: p.weapon })
      if (p.heat >= 1) { p.heat = 1; p.jam = 2.2; s.events.push({ type: 'jam', x: p.x, y: p.y }) }
    }
    if (key.missile && p.missiles > 0 && !s.missiles.length && s.phase === 'fight') {
      p.missiles--
      s.missiles.push({ owner: p.id, x: p.x, y: p.y - 20, x0: p.x, y0: p.y - 20, t: 0 })
      s.events.push({ type: 'launch' })
    }
  }
}

function drop(s, f) {
  if (f.type === 'hen') {
    s.drops.push({ kind: 'food', x: f.x, y: f.y, vx: (random(s) - .5) * 90, vy: -90, a: random(s) * 6, spin: (random(s) - .5) * 8, r: 15, bounces: 0 })
    // Mỗi đợt chắc chắn có ít nhất một hộp quà.
    const last = !s.gifted && !s.queue.length && s.foes.filter(o => o.type === 'hen' && o.hp > 0).length === 0
    if (last || random(s) < .045) gift(s, f.x, f.y)
  } else if (f.type === 'rock') { if (random(s) < .035) gift(s, f.x, f.y) }
  else {
    for (let i = 0; i < 14; i++) s.drops.push({ kind: 'food', x: f.x + (random(s) - .5) * 90, y: f.y + (random(s) - .5) * 60, vx: (random(s) - .5) * 320, vy: -100 - random(s) * 160, a: random(s) * 6, spin: (random(s) - .5) * 8, r: 15, bounces: 0 })
    gift(s, f.x, f.y, 'power')
  }
}
function gift(s, x, y, kind) {
  s.gifted = true
  kind ||= ['power', 'power', 'ion', 'fan', 'laser'][Math.floor(random(s) * 5)]
  s.drops.push({ kind, x: clamp(x, 30, s.w - 30), y, vx: 0, vy: 105, r: 19, a: 0, spin: 0 })
}

function hurt(s, f, dmg, owner) {
  f.hp -= dmg; f.flash = .08
  if (f.hp > 0) { s.events.push({ type: 'hit', x: f.x, y: f.y }); return }
  f.gone = true
  const points = f.type === 'boss' ? 4000 * chapterOf(s) / f.twins : f.type === 'rock' ? 30 * f.size : 100 + 20 * (strength(s) - 1)
  addScore(s, s.ships[owner], points)
  s.events.push({ type: f.type === 'boss' ? 'bossDead' : f.type === 'rock' ? 'rock' : 'hen', x: f.x, y: f.y, look: f.look, size: f.size, points })
  drop(s, f)
}

function kill(s, p) {
  p.lives--
  p.down = 1.1; p.heat = p.jam = 0
  p.power = Math.max(1, p.power - 2)
  s.events.push({ type: 'dead', x: p.x, y: p.y, id: p.id })
  if (p.lives <= 0) p.alive = false
}

const touch = (a, b, r) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r

function fly(s, dt) {
  for (const shot of s.shots) {
    shot.x += shot.vx * dt; shot.y += shot.vy * dt
    if (shot.y < -30 || shot.x < -30 || shot.x > s.w + 30) { shot.gone = true; continue }
    for (const f of s.foes) {
      if (f.gone || f.y < -f.r || shot.hit.includes(f.id) || !touch(f, shot, f.r + shot.r)) continue
      hurt(s, f, shot.dmg, shot.owner)
      s.events.push({ type: 'spark', x: shot.x, y: shot.y, kind: shot.kind })
      if (!shot.pierce) { shot.gone = true; break }
      shot.hit.push(f.id)
    }
  }
  s.shots = s.shots.filter(shot => !shot.gone)
  for (const egg of s.eggs) {
    egg.x += egg.vx * dt; egg.y += egg.vy * dt
    if (egg.y > s.h - 12) { egg.gone = true; s.events.push({ type: 'splat', x: egg.x, y: s.h - 10 }) }
    if (egg.y < -20 || egg.x < -20 || egg.x > s.w + 20) egg.gone = true
  }
  for (const m of s.missiles) {
    m.t += dt
    const k = Math.min(1, m.t / .65)
    m.x = m.x0 + (s.w / 2 - m.x0) * k; m.y = m.y0 + (s.h * .36 - m.y0) * k
    if (k < 1) continue
    m.gone = true
    s.eggs = []
    s.events.push({ type: 'blast', x: m.x, y: m.y })
    for (const f of [...s.foes]) if (!f.gone && f.y > -f.r) hurt(s, f, 40, m.owner)
  }
  s.missiles = s.missiles.filter(m => !m.gone)
  for (const d of s.drops) {
    d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.spin * dt
    if (d.kind !== 'food') { if (d.y > s.h + 30) d.gone = true; continue }
    d.vy = Math.min(300, d.vy + 420 * dt)
    if (d.x < 15 && d.vx < 0 || d.x > s.w - 15 && d.vx > 0) d.vx *= -1
    // Đùi gà nảy vài lần trên mặt đất rồi biến mất.
    if (d.y > s.h - 22 && d.vy > 0) { d.y = s.h - 22; if (++d.bounces > 3) d.gone = true; d.vy *= -.6; d.vx *= .8 }
  }
}

function meet(s) {
  for (const p of s.ships) {
    if (!p.alive || p.down) continue
    for (const d of s.drops) {
      if (d.gone || !touch(p, d, d.r + 26)) continue
      d.gone = true
      if (d.kind === 'food') {
        addScore(s, p, 50)
        if (++p.food % FOOD_PER_MISSILE === 0) { p.missiles = Math.min(9, p.missiles + 1); s.events.push({ type: 'rocket', x: p.x, y: p.y }) }
        else s.events.push({ type: 'eat', x: d.x, y: d.y })
        continue
      }
      // Hộp cùng loại súng đang dùng thì tăng sức mạnh, khác loại thì đổi súng.
      const up = d.kind === 'power' || d.kind === p.weapon
      if (up && p.power === MAX_POWER) addScore(s, p, 500)
      if (up) p.power = Math.min(MAX_POWER, p.power + 1)
      else p.weapon = d.kind
      s.events.push({ type: 'gift', x: p.x, y: p.y, text: up ? 'Mạnh hơn!' : WEAPONS[p.weapon].name })
    }
    if (p.safe) continue
    const egg = s.eggs.find(e => !e.gone && touch(p, e, 18))
    const body = s.foes.find(f => !f.gone && touch(p, f, f.r * .8 + 12))
    if (!egg && !body) continue
    if (egg) egg.gone = true
    if (body && body.type !== 'boss') hurt(s, body, 5, p.id)
    kill(s, p)
  }
  s.eggs = s.eggs.filter(e => !e.gone)
  s.drops = s.drops.filter(d => !d.gone)
  s.foes = s.foes.filter(f => !f.gone)
}

export function step(s, inputs, dt) {
  if (s.phase === 'over' || s.phase === 'won') return
  s.t += dt
  moveShips(s, inputs, dt)
  if (s.phase === 'intro' && (s.clock -= dt) <= 0) spawnWave(s)
  if (s.phase === 'fight') { s.waveTime += dt; moveFoes(s, dt); layEggs(s, dt) }
  fly(s, dt)
  meet(s)
  if (s.ships.every(p => !p.alive)) { s.phase = 'over'; s.events.push({ type: 'over' }); return }
  if (s.phase === 'fight' && !s.foes.length && !s.queue.length) {
    s.phase = 'clear'
    s.clock = kindOf(s) === 'boss' ? 4 : 1.4
    if (kindOf(s) === 'boss') s.eggs = []
  } else if (s.phase === 'clear' && (s.clock -= dt) <= 0) {
    if (s.mode === 'campaign' && s.wave + 1 === CHAPTERS.length * WAVES) { s.phase = 'won'; s.events.push({ type: 'won' }); return }
    s.wave++
    openWave(s)
  }
}
