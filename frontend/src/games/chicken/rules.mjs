// Luật Bắn gà vũ trụ. Hàm thuần, không đụng React hay DOM. Đơn vị: điểm trên bàn chơi 540×720, giây.
export const W = 540, H = 720, DT = 1 / 60
export const LEVELS = {
  easy: { name: 'Dễ', lives: 5, eggs: .65, speed: .85, hp: .75, worth: 1 },
  medium: { name: 'Vừa', lives: 4, eggs: 1, speed: 1, hp: 1, worth: 1.5 },
  hard: { name: 'Khó', lives: 3, eggs: 1.4, speed: 1.15, hp: 1.3, worth: 2 }
}
import { ruleOf } from '../../weekly.mjs'

export const MODES = { campaign: 'Chiến dịch', endless: 'Vô tận' }
// Phòng online còn chọn được thử thách tuần, chơi như chiến dịch độ khó Vừa.
export const ROOM_MODES = { ...MODES, weekly: '📅 Tuần này' }
export const WEAPONS = {
  ion: { name: 'Súng ion', every: .16 },    // Bắn thẳng, nhanh.
  fan: { name: 'Súng chùm', every: .22 },   // Tỏa rộng ra hai bên.
  beam: { name: 'Tia xuyên', every: .42 }   // Xuyên qua cả hàng gà.
}
export const REGIONS = ['Hành tinh vành đai', 'Tinh vân xanh', 'Bãi đá đỏ', 'Lõi thiên hà', 'Rìa hố đen']
export const BOSSES = ['Gà Vệ Tinh', 'Song Kê Sao Chổi', 'Gà Mẹ Trạm Ấp', 'Nữ Hoàng Lông Vũ', 'Gà Máy Hố Đen']
export const WAVE_NAMES = {
  arc: 'Đội hình cánh cung', train: 'Đoàn gà nối đuôi', orbit: 'Vòng quay quỹ đạo',
  saucer: 'Gà lái đĩa bay', swing: 'Đàn gà lắc lư', rocks: 'Mưa thiên thạch', dive: 'Gà lao cảm tử'
}
const PLAN = [
  ['arc', 'train', 'rocks', 'dive'],
  ['swing', 'saucer', 'dive', 'train'],
  ['orbit', 'rocks', 'dive', 'saucer'],
  ['train', 'swing', 'orbit', 'dive'],
  ['saucer', 'orbit', 'rocks', 'dive']
]
// Luật của thử thách tuần: [biểu tượng, tên, mô tả, thay đổi].
export const WEEKLY = [
  ['💣', 'Mưa bom', 'Trứng nào cũng là trứng nổ, có thêm 1 mạng', { bomb: true, lives: 5 }],
  ['⚡', 'Trứng siêu tốc', 'Trứng rơi nhanh hơn 35%, điểm gấp rưỡi', { speed: 1.35, worth: 1.5 }],
  ['🔦', 'Chỉ tia xuyên', 'Cả ván chỉ dùng Tia xuyên', { weapon: 'beam' }],
  ['🥚', 'Bão trứng', 'Gà đẻ dày gấp đôi, có 7 mạng', { eggs: 2, lives: 7 }],
  ['🚀', 'Kho tên lửa', 'Gà trâu hơn rưỡi, mỗi đợt được thêm 2 tên lửa', { hp: 1.5, rockets: 2 }]
]
// Thiết lập ván từ thiết lập phòng. week do máy chủ chốt lúc bắt đầu.
export const gameOf = ({ mode, level, week }) => mode === 'weekly' ? { mode: 'campaign', level: 'medium', rule: ruleOf(WEEKLY, week), week, seed: week } : { mode, level }
export const twist = s => WEEKLY[s.rule]?.[3] || {}
export const WAVES = 5                                // Bốn đợt gà rồi tới trùm.
export const ALL_WAVES = REGIONS.length * WAVES
export const MAX_POWER = 5, MAX_LIVES = 7, LEGS = 25, MAX_ROCKETS = 5 // Đủ 25 đùi gà được một tên lửa.
const MAX_TIMES = 5, FUSE = .4, FLOOR = H - 14, CHAIN = 12, KEY_SPEED = 370, POINTER_SPEED = 1500, TOP = H * .3
const clamp = (n, low, high) => Math.min(high, Math.max(low, n))
const near = (a, b, r) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r

export function random(s) {
  s.seed = (s.seed + 0x6d2b79f5) | 0
  let n = Math.imul(s.seed ^ s.seed >>> 15, 1 | s.seed)
  n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n
  return ((n ^ n >>> 14) >>> 0) / 2 ** 32
}

// Xưởng tàu: dùng đùi gà nhặt được để nâng cấp vĩnh viễn. Mỗi món ba bậc, chỉ dùng khi chơi trên máy mình.
export const UPGRADES = [
  { id: 'life', icon: '❤️', name: 'Vỏ tàu', note: 'Hồi sinh được che chắn lâu hơn, bậc 2 và 3 thêm 1 mạng' },
  { id: 'gun', icon: '🔫', name: 'Nòng súng', note: 'Vào ván với súng mạnh sẵn, trúng đạn vẫn giữ một phần' },
  { id: 'rocket', icon: '🚀', name: 'Khoang tên lửa', note: 'Mỗi bậc thêm 1 tên lửa đầu ván' },
  { id: 'magnet', icon: '🧲', name: 'Nam châm', note: 'Hút đùi gà và quà từ xa hơn' }
]
export const PRICES = [80, 200, 450]
export function cleanGear(gear) {
  return Object.fromEntries(UPGRADES.map(({ id }) => [id, clamp(Math.floor(Number(gear?.[id])) || 0, 0, PRICES.length)]))
}
// Mua một bậc. Trả về xưởng mới, hoặc null khi đã tối đa hay thiếu đùi gà.
export function buy({ legs, gear }, id) {
  const owned = cleanGear(gear), price = PRICES[owned[id]]
  if (!price || legs < price) return null
  return { legs: legs - price, gear: { ...owned, [id]: owned[id] + 1 } }
}
function outfit(p, gear) {
  const { life, gun, rocket, magnet } = cleanGear(gear)
  p.lives = Math.min(MAX_LIVES, p.lives + Math.max(0, life - 1))
  Object.assign(p, { shield: 3 + life * .7, base: 1 + Math.floor((gun + 1) / 2), power: 1 + gun, rockets: 1 + rocket, pull: 80 + magnet * 35 })
}

const homeOf = (id, count) => ({ x: W * (id + 1) / (count + 1), y: H - 80 })
export function createGame({ players = 1, mode = 'campaign', level = 'medium', seed = 1, gear = null, rule, week } = {}) {
  const change = WEEKLY[rule]?.[3] || {}
  const s = {
    ...(WEEKLY[rule] ? { rule, week } : {}),
    mode, level, seed, t: 0, wave: 0, cleared: 0, phase: 'intro', clock: 0, waveTime: 0, id: 0, score: 0, kills: 0, chain: 0, best: 0, gifted: false, eggClock: 0,
    foes: [], queue: [], shots: [], eggs: [], drops: [], rings: [], events: [],
    ships: Array.from({ length: players }, (_, id) => ({ id, ...homeOf(id, players), lean: 0, lives: change.lives || LEVELS[level].lives, weapon: change.weapon || 'ion', power: 1, legs: 0, rockets: 1, wait: 0, down: 0, safe: 3, alive: true, away: false, kills: 0 }))
  }
  if (gear) for (const p of s.ships) outfit(p, gear)
  openWave(s)
  return s
}

export const regionOf = s => Math.floor(s.wave / WAVES) + 1
export const lookOf = s => (regionOf(s) - 1) % REGIONS.length
export const isBoss = s => s.wave % WAVES === WAVES - 1
export const kindOf = s => isBoss(s) ? 'boss' : PLAN[lookOf(s)][s.wave % WAVES]
export const bossesOf = s => s.foes.filter(f => f.type === 'boss')
export const timesOf = s => Math.min(MAX_TIMES, 1 + Math.floor(s.chain / CHAIN))
export const isOver = s => s.phase === 'over' || s.phase === 'won'
// Vô tận khó dần nhưng có trần để vẫn chơi được.
const strengthOf = region => Math.min(9, region)
export function waveTitle(s) {
  const first = s.wave % WAVES === 0, boss = isBoss(s)
  return {
    top: first ? 'Chặng ' + regionOf(s) : boss ? 'Trùm xuất hiện' : `Đợt ${s.wave % WAVES + 1}/${WAVES}`,
    main: first ? REGIONS[lookOf(s)] : boss ? BOSSES[lookOf(s)] : WAVE_NAMES[kindOf(s)], boss
  }
}
// Thắng khi phá đảo chiến dịch, hoặc qua ít nhất hai chặng ở chế độ vô tận. Máy chủ dùng lại hàm này.
export const outcomeOf = (mode, cleared) => cleared >= (mode === 'campaign' ? ALL_WAVES : WAVES * 2) ? 1 : -1
const foePoints = region => 100 + 20 * (strengthOf(region) - 1)
const bossPoints = region => 3000 + 1000 * (strengthOf(region) - 1)
// Mức điểm không ván nào vượt được sau số đợt đã qua. Máy chủ dùng để loại kết quả vô lý.
export function scoreCap(cleared, level) {
  let sum = 0
  for (let wave = 0; wave <= cleared; wave++) {
    const region = Math.floor(wave / WAVES) + 1
    sum += wave % WAVES === WAVES - 1 ? bossPoints(region) + 80 * foePoints(region) : 90 * foePoints(region)
  }
  return Math.round(sum * MAX_TIMES * LEVELS[level].worth)
}
// Mỗi đợt có ít nhất hai giây giới thiệu và gần một giây rưỡi nghỉ.
export const minTime = cleared => cleared * 3.4

function openWave(s) {
  s.phase = 'intro'
  s.clock = s.wave % WAVES === 0 ? 3 : 2
  // Người đã hết mạng được đồng đội cứu khi qua đợt.
  for (const p of s.ships) if (!p.alive && s.wave) {
    Object.assign(p, homeOf(p.id, s.ships.length), { alive: true, lives: 1, down: 0, safe: 4, power: 1, weapon: twist(s).weapon || 'ion' })
    s.events.push({ type: 'back', x: p.x, y: p.y, id: p.id })
  }
  if (twist(s).rockets) for (const p of s.ships) p.rockets = Math.min(MAX_ROCKETS, p.rockets + twist(s).rockets)
  s.events.push({ type: isBoss(s) ? 'warn' : 'wave' })
}

const add = (s, list, item) => { const made = { id: ++s.id, vx: 0, vy: 0, ...item }; list.push(made); return made }
const foe = (s, item) => add(s, s.foes, { r: 22, delay: 0, flash: 0, x: W / 2, y: -80, ...item })

function spawnWave(s) {
  const kind = kindOf(s), region = regionOf(s), n = strengthOf(region), hard = LEVELS[s.level]
  Object.assign(s, { phase: 'fight', waveTime: 0, gifted: false, eggClock: 1.6, diveClock: 2.6 })
  const life = (base = 1) => Math.max(1, Math.round((base + (n - 1) * .8) * hard.hp * (twist(s).hp || 1)))
  // Gà đội mũ kính thả trứng nổ, chỉ có từ chặng 2. Khăn càng đậm màu thì gà càng trâu.
  const bird = i => {
    const type = n > 1 && i % 4 === 1 ? 'hen' : 'cock', hp = life(type === 'hen' ? 1.6 : 1)
    return { type, hp, look: hp < 2 ? 0 : hp < 4 ? 1 : 2 }
  }
  const put = item => foe(s, { ...item, max: item.hp })
  if (kind === 'arc' || kind === 'swing' || kind === 'dive') {
    const cols = 7, rows = n > 2 ? 4 : 3
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
      put({ ...bird(r + c), move: kind, r0: r, c0: c - (cols - 1) / 2, delay: r * .22 + c * .06, sx: c < cols / 2 ? -50 : W + 50, sy: 60 })
  } else if (kind === 'train') {
    for (let i = 0; i < Math.min(28, 15 + n * 2); i++) put({ ...bird(i), move: 'train', delay: i * .3, sx: W / 2, sy: -60 })
  } else if (kind === 'orbit') {
    for (let i = 0; i < 20; i++) {
      const out = i < 13
      put({ ...bird(i), move: 'orbit', out, a: (out ? i / 13 : (i - 13) / 7) * Math.PI * 2, delay: i * .07, sx: i % 2 ? -50 : W + 50, sy: H * .25 })
    }
  } else if (kind === 'saucer') {
    for (let i = 0; i < Math.min(30, 16 + n * 2); i++) {
      const x = 70 + random(s) * (W - 140)
      s.queue.push({ at: i * .55, ...bird(i), disc: true, move: 'drift', x, x0: x, y: -40, swing: 40 + random(s) * 60, a: random(s) * 6, vy: (62 + random(s) * 45) * hard.speed })
    }
  } else if (kind === 'rocks') {
    for (let i = 0; i < 20 + Math.min(16, n * 3); i++) {
      const big = random(s) < .5, x = 30 + random(s) * (W - 60)
      s.queue.push({ at: i * .5, type: 'rock', big, r: big ? 27 : 16, hp: life(big ? 3 : 1), move: 'fall', x, y: -40, a: random(s) * 6, spin: (random(s) - .5) * 3, vx: (W / 2 - x) * random(s) * .25, vy: (115 + random(s) * 90) * hard.speed })
    }
  } else {
    const look = lookOf(s), twins = look === 1 ? 2 : 1
    const hp = Math.round((170 + 150 * (n - 1)) * hard.hp * (twist(s).hp || 1) * (s.ships.length > 1 ? 1.6 : 1) / twins)
    for (let i = 0; i < twins; i++) put({ type: 'boss', look, r: twins > 1 ? 46 : 62, hp, move: 'boss', i, twins, sx: W / 2, sy: -140, wait: 2.4 + i * .8, turn: 0, extra: 0 })
  }
}

// Vị trí trong đội hình ở giây t của đợt.
function place(f, t) {
  const mid = W / 2
  switch (f.move) {
    case 'dive':
    case 'arc': return [mid + f.c0 * 62 + Math.sin(t * .8) * 44, 84 + f.r0 * 50 + Math.abs(f.c0) * 13 + Math.sin(t * 2.2 + f.c0) * 6]
    case 'swing': {
      const a = Math.sin(t * 1.15 - f.r0 * .25) * .42 + f.c0 * .155, r = 330 + f.r0 * 50
      return [mid + Math.sin(a) * r, Math.cos(a) * r - 235]
    }
    case 'train': { const u = (t - f.delay) * .62; return [mid + Math.sin(u) * (mid - 42), 190 + Math.sin(u * 2 + .6) * 110] }
    case 'orbit': {
      const a = f.a + t * (f.out ? .65 : -1), r = f.out ? 140 : 72
      return [mid + Math.sin(t * .5) * 85 + Math.cos(a) * r, 205 + Math.sin(a) * r * .9]
    }
    default: { // Trùm
      const side = f.twins > 1 ? (f.i ? 1 : -1) * 120 : 0
      return [mid + side + Math.sin(t * .75 + f.i * 2) * (f.twins > 1 ? 70 : 150), 150 + Math.sin(t * 1.2 + f.i) * 24]
    }
  }
}

const target = (s, x) => s.ships.filter(p => p.alive && !p.down && !p.away).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]
function lay(s, x, y, angle = Math.PI / 2, speed = 170, pop = false) {
  if (s.eggs.length > 90) return
  const v = speed * LEVELS[s.level].speed * (twist(s).speed || 1)
  pop ||= twist(s).bomb && !isBoss(s)
  add(s, s.eggs, { x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, r: pop ? 10 : 7, kind: pop ? 'bomb' : 'egg', fuse: pop ? 1.1 + random(s) * .5 : 0 })
}

function bossTurn(s, f, dt) {
  f.wait -= dt
  if (f.look === 2 && (f.extra -= dt) <= 0) {
    // Trạm ấp luôn có gà con bay vòng quanh che đạn.
    f.extra = 11
    const hp = Math.max(1, Math.round((2 + strengthOf(regionOf(s)) * .6) * LEVELS[s.level].hp))
    for (let i = s.foes.filter(o => o.boss === f.id && !o.gone).length; i < 6; i++) foe(s, { type: 'chick', r: 15, hp, max: hp, look: 0, move: 'guard', boss: f.id, a: i / 6 * Math.PI * 2, x: f.x, y: f.y })
  }
  if (f.wait > 0 || f.dash) return
  const y = f.y + f.r * .5, aim = target(s, f.x), at = aim ? Math.atan2(aim.y - y, aim.x - f.x) : Math.PI / 2
  const rush = (.6 + f.hp / f.max * .4) / Math.sqrt(LEVELS[s.level].eggs)
  const fan = (count, gap, speed, pop) => { for (let i = 0; i < count; i++) lay(s, f.x, y, at + (i - (count - 1) / 2) * gap, speed, pop) }
  const turn = ++f.turn
  if (f.look === 0) { // Phát sóng: vòng trứng có hai khe hở, xen với loạt ngắm thẳng.
    if (turn % 3) { const gap = turn % 8; for (let i = 0; i < 16; i++) if (i % 8 !== gap) lay(s, f.x, y, i / 16 * Math.PI * 2, 135) } else fan(3, .2, 220)
    f.wait = 1.35 * rush
  } else if (f.look === 1) { // Lao xuống như sao chổi rồi bay về chỗ cũ.
    if (turn % 3 === 0 && aim) { f.dash = 1; f.vx = clamp((aim.x - f.x) * .9, -190, 190); f.vy = 330 * LEVELS[s.level].speed; s.events.push({ type: 'dive', x: f.x, y: f.y }) }
    else fan(3, .28, 185)
    f.wait = 1.5 * rush
  } else if (f.look === 2) { // Trạm quay: ba tia xoắn ốc.
    for (let i = 0; i < 3; i++) lay(s, f.x, y, turn * .3 + i / 3 * Math.PI * 2, 145)
    f.wait = .32 * rush
  } else if (f.look === 4) { // Gà Máy: bức tường trứng chừa một lối chui, xen với hai vòng xoáy ngược chiều.
    if (turn % 3 === 0) {
      const hole = 1 + Math.floor(random(s) * 9)
      for (let i = 0; i < 12; i++) if (i !== hole && i !== hole + 1) lay(s, 22 + i * 45, y, Math.PI / 2, 150)
    } else for (let i = 0; i < 10; i++) lay(s, f.x, y, i / 10 * Math.PI * 2 + turn * (turn % 2 ? .2 : -.2), 140)
    f.wait = 1.3 * rush
  } else { // Nữ hoàng xòe đuôi quét qua lại, thỉnh thoảng thả trứng nổ và gọi gà con.
    if (turn % 5 === 0) fan(3, .5, 150, true)
    else for (let i = -2; i <= 2; i++) lay(s, f.x, y, Math.PI / 2 + i * .34 + Math.sin(turn * .5) * .3, 165)
    if (turn % 12 === 0 && s.foes.length < 8) for (let i = 0; i < 4; i++) {
      const hp = Math.max(1, Math.round(2 * LEVELS[s.level].hp)), x = W * (i + 1) / 5
      foe(s, { type: 'chick', r: 15, hp, max: hp, look: 0, move: 'drift', leave: true, x, x0: x, y: -40 - i * 18, swing: 40, a: i, vy: 120 })
    }
    f.wait = .85 * rush
  }
  s.events.push({ type: 'lay', x: f.x, y })
}

function moveFoes(s, dt) {
  const t = s.waveTime
  while (s.queue.length && s.queue[0].at <= t) { const { at, ...item } = s.queue.shift(); foe(s, { ...item, max: item.hp }) }
  for (const f of s.foes) {
    const ox = f.x, oy = f.y
    f.flash = Math.max(0, f.flash - dt)
    if (f.move === 'fall') {
      f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.spin * dt
      if (f.y > H + 50) f.gone = true
      continue
    }
    if (f.move === 'drift') {
      f.a += dt * 1.7
      f.y += f.vy * dt
      f.x = clamp(f.x0 + Math.sin(f.a) * f.swing, 26, W - 26)
      f.vx = (f.x - ox) / dt
      // Bay lọt xuống dưới thì vòng lại từ trên, phải bắn hết mới qua đợt.
      if (f.y > H + 40) { if (f.leave) f.gone = true; else { f.y = -40; f.x = f.x0 = 70 + random(s) * (W - 140) } }
      continue
    }
    if (f.move === 'guard') {
      const boss = s.foes.find(o => o.id === f.boss)
      if (!boss) { f.gone = true; continue }
      f.a += dt * 1.5
      f.x = boss.x + Math.cos(f.a) * 100; f.y = boss.y + Math.sin(f.a) * 88
    } else if (f.dash) {
      f.x = clamp(f.x + f.vx * dt, 40, W - 40); f.y += f.vy * dt
      // Trùm lao tới gần đáy rồi quay lên. Gà thường lao qua đáy rồi vòng lại từ trên.
      if (f.y > (f.type === 'boss' ? H * .72 : H + 40)) { f.dash = 0; f.delay = t; f.sx = f.x; f.sy = f.type === 'boss' ? f.y : -60 }
      continue
    } else {
      const [x, y] = place(f, t), e = clamp((t - f.delay) / 1.4, 0, 1), k = 1 - (1 - e) ** 3
      f.x = f.sx + (x - f.sx) * k; f.y = f.sy + (y - f.sy) * k
      if (f.type === 'boss') bossTurn(s, f, dt)
      if (f.dash) continue
    }
    f.vx = (f.x - ox) / dt; f.vy = (f.y - oy) / dt
  }
  s.foes = s.foes.filter(f => !f.gone)
}

// Đợt lao cảm tử: từng con tách đàn lao vào chỗ người chơi đang đứng.
function plunge(s, dt) {
  if (kindOf(s) !== 'dive' || (s.diveClock -= dt) > 0) return
  s.diveClock = 1.5 / Math.sqrt(LEVELS[s.level].eggs * (.8 + strengthOf(regionOf(s)) * .2))
  const birds = s.foes.filter(f => f.move === 'dive' && !f.dash && s.waveTime - f.delay > 1.6)
  if (!birds.length) return
  const f = birds[Math.floor(random(s) * birds.length)], aim = target(s, f.x), vy = 300 * LEVELS[s.level].speed
  f.dash = 1; f.vy = vy
  f.vx = aim ? clamp((aim.x - f.x) / Math.max(.6, (aim.y - f.y) / vy), -200, 200) : 0
  s.events.push({ type: 'dive', x: f.x, y: f.y })
}

function layEggs(s, dt) {
  s.eggClock -= dt
  if (s.eggClock > 0 || isBoss(s)) return
  const birds = s.foes.filter(f => (f.type === 'cock' || f.type === 'hen') && f.y > 15 && f.y < H * .55 && f.x > 15 && f.x < W - 15)
  // Đàn càng ít con thì ném càng thưa.
  s.eggClock = (.55 + random(s) * .65) / (LEVELS[s.level].eggs * (twist(s).eggs || 1) * (.8 + strengthOf(regionOf(s)) * .17)) * (birds.length < 6 ? 1.6 : 1)
  if (!birds.length) return
  const f = birds[Math.floor(random(s) * birds.length)]
  lay(s, f.x, f.y + 18, Math.PI / 2, f.type === 'hen' ? 150 : 160 + strengthOf(regionOf(s)) * 11, f.type === 'hen')
  s.events.push({ type: 'lay', x: f.x, y: f.y })
}

export function shotsFor({ weapon, power }) {
  const row = (count, make) => Array.from({ length: count }, (_, i) => make(i - (count - 1) / 2))
  if (weapon === 'fan') return row([2, 3, 3, 4, 5][power - 1], i => ({ dx: i * 7, a: i * .15, v: 640, dmg: .6 + power * .1, r: 6 }))
  if (weapon === 'beam') return row(power > 3 ? 2 : 1, i => ({ dx: i * 22, a: 0, v: 1100, dmg: 1.6 + power * .4, r: 8, hit: [] }))
  return row([1, 2, 2, 3, 4][power - 1], i => ({ dx: i * 12, a: i * .025, v: 760, dmg: power < 3 ? 1 : 1.3, r: 5 }))
}

// Di chuyển tàu theo phím hoặc theo ngón tay. Khách trong phòng online dùng lại hàm này trên máy mình.
export function steer(p, key, dt) {
  const old = p.x
  let dx = key.x || 0, dy = key.y || 0
  if (dx || dy) { const k = KEY_SPEED * dt / Math.hypot(dx, dy); dx *= k; dy *= k }
  else if (key.to) {
    dx = key.to.x - p.x; dy = key.to.y - p.y
    const k = Math.min(1, POINTER_SPEED * dt / (Math.hypot(dx, dy) || 1)); dx *= k; dy *= k
  }
  p.x = clamp(p.x + dx, 26, W - 26); p.y = clamp(p.y + dy, TOP, H - 34)
  p.lean = p.lean * .82 + clamp((p.x - old) / dt / 450, -1, 1) * .18
}

function moveShips(s, inputs, dt) {
  for (const p of s.ships) {
    if (!p.alive) continue
    p.wait -= dt
    if (p.down > 0) {
      p.down = Math.max(0, p.down - dt)
      if (!p.down) Object.assign(p, homeOf(p.id, s.ships.length), { safe: p.shield || 3 })
      continue
    }
    p.safe = Math.max(0, p.safe - dt)
    const key = inputs[p.id] || {}
    steer(p, key, dt)
    if (p.away) continue
    if (key.fire && p.wait <= 0) {
      p.wait = WEAPONS[p.weapon].every
      for (const { dx, a, v, ...shot } of shotsFor(p)) add(s, s.shots, { ...shot, kind: p.weapon, owner: p.id, x: p.x + dx, y: p.y - 24, vx: Math.sin(a) * v, vy: -Math.cos(a) * v })
      s.events.push({ type: 'shot', kind: p.weapon, id: p.id })
    }
    if (key.rocket && p.rockets > 0 && s.phase === 'fight') {
      p.rockets--
      // Tên lửa bay tới giữa màn hình rồi nổ. r = 0 nghĩa là còn đang bay.
      add(s, s.rings, { x: p.x, y: p.y, vx: (W / 2 - p.x) / FUSE, vy: (H * .4 - p.y) / FUSE, r: 0, fuse: FUSE, owner: p.id, hit: [] })
      s.events.push({ type: 'rocket', x: p.x, y: p.y })
    }
  }
}

const earn = (s, n) => { s.score += Math.round(n * timesOf(s) * LEVELS[s.level].worth * (twist(s).worth || 1)) }
function gift(s, x, y, kind) {
  s.gifted = true
  kind ||= ['power', 'power', 'ion', 'fan', 'beam'][Math.floor(random(s) * 5)]
  if (twist(s).weapon && WEAPONS[kind]) kind = 'power'
  add(s, s.drops, { kind, x: clamp(x, 30, W - 30), y, vy: 95, r: 17 })
}
const leg = (s, x, y) => add(s, s.drops, { kind: 'leg', x, y, vx: (random(s) - .5) * 120, vy: -90, r: 12, hops: 0 })

function hurt(s, f, dmg, owner) {
  if (f.gone) return
  f.hp -= dmg; f.flash = .09
  if (f.hp > 0) { s.events.push({ type: 'hit', x: f.x, y: f.y }); return }
  f.gone = true
  s.kills++; s.chain++; s.ships[owner].kills++
  s.best = Math.max(s.best, s.chain)
  const region = regionOf(s), before = s.score
  earn(s, f.type === 'boss' ? bossPoints(region) / f.twins : f.type === 'rock' ? 30 : f.type === 'chick' ? 40 : foePoints(region))
  s.events.push({ type: f.type === 'boss' ? 'boss' : f.type === 'rock' ? 'rock' : 'foe', x: f.x, y: f.y, look: f.look, points: s.score - before })
  if (f.type === 'boss') {
    for (let i = 0; i < 12; i++) leg(s, f.x + (random(s) - .5) * 80, f.y + (random(s) - .5) * 60)
    gift(s, f.x, f.y, 'power')
    if (!s.foes.some(o => o.type === 'boss' && !o.gone)) gift(s, W - f.x, f.y, 'heart')
  } else if (f.type === 'rock') {
    // Thiên thạch to vỡ thành hai viên nhỏ.
    if (f.big) for (const side of [-1, 1]) s.queue.unshift({ at: 0, type: 'rock', big: false, r: 16, hp: Math.max(1, Math.round(f.max / 3)), move: 'fall', x: f.x + side * 12, y: f.y, a: f.a, spin: side * 3, vx: side * 70, vy: f.vy * .9 })
    else if (random(s) < .35) leg(s, f.x, f.y)
    if (random(s) < .05) gift(s, f.x, f.y)
  } else {
    leg(s, f.x, f.y)
    // Mỗi đợt chắc chắn có ít nhất một món quà.
    const last = !s.gifted && !s.queue.length && !s.foes.some(o => !o.gone)
    if (last || f.type !== 'chick' && random(s) < .05) gift(s, f.x, f.y)
  }
}

export function strike(s, p) {
  if (!p.alive || p.down || p.safe) return
  p.lives--
  p.power = Math.max(p.base || 1, p.power - 1)
  p.down = 1.1
  s.chain = 0
  s.events.push({ type: 'dead', x: p.x, y: p.y, id: p.id })
  if (p.lives <= 0) p.alive = false
}

function fly(s, dt) {
  for (const shot of s.shots) {
    shot.x += shot.vx * dt; shot.y += shot.vy * dt
    if (shot.y < -20 || shot.y > H + 20 || shot.x < -20 || shot.x > W + 20) { shot.gone = true; continue }
    if (shot.hit) { // Tia xuyên đi tiếp, mỗi con chỉ trúng một lần.
      for (const o of [...s.foes]) if (!o.gone && o.y > -o.r && !shot.hit.includes(o.id) && near(o, shot, o.r + shot.r)) {
        shot.hit.push(o.id)
        s.events.push({ type: 'burst', x: shot.x, y: shot.y, kind: shot.kind })
        hurt(s, o, shot.dmg, shot.owner)
      }
      continue
    }
    const f = s.foes.find(o => !o.gone && o.y > -o.r && near(o, shot, o.r + shot.r))
    if (!f) continue
    shot.gone = true
    s.events.push({ type: 'burst', x: shot.x, y: shot.y, kind: shot.kind })
    hurt(s, f, shot.dmg, shot.owner)
  }
  s.shots = s.shots.filter(shot => !shot.gone)

  for (const c of [...s.eggs]) {
    c.x += c.vx * dt; c.y += c.vy * dt
    if (c.fuse && (c.fuse -= dt) <= 0) {
      c.gone = true
      for (let i = 0; i < 5; i++) add(s, s.eggs, { kind: 'bit', r: 7, x: c.x, y: c.y, vx: Math.cos(i * 1.2566 + 1.57) * 130, vy: Math.sin(i * 1.2566 + 1.57) * 130 + 40, fuse: 0 })
      s.events.push({ type: 'pop', x: c.x, y: c.y })
    }
    if (c.y > H - 6 || c.y < -30 || c.x < -20 || c.x > W + 20) c.gone = true
  }
  for (const ring of s.rings) {
    if (ring.fuse > 0) {
      ring.x += ring.vx * dt; ring.y += ring.vy * dt
      if ((ring.fuse -= dt) > 0) continue
      ring.r = 20
      s.events.push({ type: 'blast', x: ring.x, y: ring.y })
    }
    ring.r += 760 * dt
    for (const c of s.eggs) if (near(c, ring, ring.r)) c.gone = true
    for (const f of [...s.foes]) if (f.y > -f.r && !ring.hit.includes(f.id) && near(f, ring, ring.r + f.r)) { ring.hit.push(f.id); hurt(s, f, 14 + 4 * strengthOf(regionOf(s)), ring.owner) }
    if (ring.r > 760) ring.gone = true
  }
  s.rings = s.rings.filter(ring => !ring.gone)
  for (const d of s.drops) {
    if (d.kind === 'leg') {
      // Đùi gà rơi xuống đáy, nảy vài lần rồi mất. Tàu ở gần thì hút về.
      const p = s.ships.find(p => p.alive && !p.down && !p.away && near(p, d, p.pull || 80))
      if (p) { const a = Math.atan2(p.y - d.y, p.x - d.x); d.vx = Math.cos(a) * 380; d.vy = Math.sin(a) * 380 }
      else {
        d.vy = Math.min(300, d.vy + 330 * dt)
        if (d.y > FLOOR && d.vy > 0 && d.hops < 4) { d.hops++; d.y = FLOOR; d.vy *= -.62 }
      }
    }
    else {
      // Chỉ tàu có nam châm mới hút được quà.
      const p = s.ships.find(p => p.pull > 80 && p.alive && !p.down && !p.away && near(p, d, p.pull))
      if (p) { const a = Math.atan2(p.y - d.y, p.x - d.x); d.x += Math.cos(a) * 200 * dt; d.y += Math.sin(a) * 200 * dt }
    }
    d.x = clamp(d.x + d.vx * dt, 10, W - 10); d.y += d.vy * dt
    if (d.y > H + 25) d.gone = true
  }
}

// Trứng hoặc gà chạm vào tàu. Trả về vật va phải.
export const bumped = (s, p) => s.eggs.find(c => !c.gone && near(p, c, c.r + 9)) || s.foes.find(f => !f.gone && near(p, f, f.r * .8 + 11))

function meet(s) {
  for (const p of s.ships) {
    if (!p.alive || p.down || p.away) continue
    for (const d of s.drops) {
      if (d.gone || !near(p, d, d.r + 24)) continue
      d.gone = true
      if (d.kind === 'leg') {
        earn(s, 10)
        s.eaten = (s.eaten || 0) + 1
        const full = p.legs + 1 >= LEGS && p.rockets < MAX_ROCKETS
        if (full) { p.legs = 0; p.rockets++ } else p.legs = Math.min(LEGS - 1, p.legs + 1)
        s.events.push({ type: full ? 'ready' : 'leg', x: d.x, y: d.y })
        continue
      }
      let text = 'Thêm mạng!'
      if (d.kind === 'heart') for (const o of s.ships) { if (o.alive) o.lives = Math.min(MAX_LIVES, o.lives + 1) }
      else if (d.kind === 'power' || d.kind === p.weapon) {
        text = p.power === MAX_POWER ? 'Điểm thưởng!' : 'Mạnh hơn!'
        if (p.power === MAX_POWER) earn(s, 100)
        p.power = Math.min(MAX_POWER, p.power + 1)
      } else { p.weapon = d.kind; text = WEAPONS[d.kind].name }
      s.events.push({ type: 'gift', x: p.x, y: p.y, text })
    }
    if (p.safe || p.remote) continue // Người chơi từ xa tự báo khi trúng, nhìn sao thì tính vậy.
    const thing = bumped(s, p)
    if (!thing) continue
    if (thing.hp === undefined) thing.gone = true
    else if (thing.type !== 'boss') hurt(s, thing, 4, p.id)
    strike(s, p)
  }
  for (const list of ['eggs', 'drops', 'foes']) s[list] = s[list].filter(o => !o.gone)
}

export function step(s, inputs, dt = DT) {
  if (isOver(s)) return
  s.t += dt
  moveShips(s, inputs, dt)
  if (s.phase === 'intro' && (s.clock -= dt) <= 0) spawnWave(s)
  if (s.phase === 'fight') { s.waveTime += dt; moveFoes(s, dt); plunge(s, dt); layEggs(s, dt) }
  fly(s, dt)
  meet(s)
  if (s.ships.every(p => !p.alive || p.away)) { s.phase = 'over'; s.events.push({ type: 'over' }); return }
  if (s.phase === 'fight' && !s.foes.length && !s.queue.length) {
    s.phase = 'clear'
    s.cleared = s.wave + 1
    s.clock = isBoss(s) ? 3.5 : 1.4
    s.eggs = []
  } else if (s.phase === 'clear' && (s.clock -= dt) <= 0) {
    if (s.mode === 'campaign' && s.cleared === ALL_WAVES) { s.phase = 'won'; s.events.push({ type: 'won' }); return }
    s.wave++
    openWave(s)
  }
}
