// Đua xe địa hình. Chỉ dùng + - * / và căn bậc hai để mọi trình duyệt và máy chủ tính ra đúng một kết quả.
// Các xe không va nhau nên mỗi tay đua chạy độc lập: máy chủ chạy lại đúng chuỗi phím người chơi gửi lên.
export const TPS = 40, GAS = 1, BRAKE = 2, BACK = 4, FRONT = 8, NITRO = 16
export const CHUNK = 32, G = 13, CRASH = 48, MAX_RIDERS = 12, LAG = 100
export const MODES = {
  adventure: { icon: '🗺️', name: 'Phiêu lưu', note: '12 màn' },
  race: { icon: '🏁', name: 'Đấu máy', room: 'Đua tốc độ', note: 'Về đích trước', online: true },
  survival: { icon: '🌪️', name: 'Sinh tồn', note: 'Chạy khỏi bão', online: true },
  team: { icon: '🤝', name: 'Đấu đội', note: 'Hai đội góp điểm', online: true },
  coins: { icon: '🪙', name: 'Săn xu', note: '60 giây', online: true },
  tricks: { icon: '🤸', name: 'Biểu diễn', note: 'Nhào lộn 60 giây', online: true },
  free: { icon: '🏞️', name: 'Tự do', note: 'Không giới hạn' }
}
export const ONLINE = Object.keys(MODES).filter(m => MODES[m].online)
export const THEMES = [
  { name: 'Đồi cỏ', icon: '🌿', grip: 1 }, { name: 'Sa mạc', icon: '🏜️', grip: .9 }, { name: 'Núi tuyết', icon: '❄️', grip: .85 },
  { name: 'Rừng đêm', icon: '🌙', grip: 1 }, { name: 'Núi lửa', icon: '🌋', grip: .94 }
]
// Mỗi xe mạnh một mặt để vào phòng online vẫn cân bằng.
export const BIKES = [
  { name: 'Cào Cào', color: '#f04b3a', price: 0, note: 'Cân bằng', power: 11, top: 21, grip: 1.3, spin: 16 },
  { name: 'Báo Cam', color: '#ff9320', price: 300, note: 'Chạy nhanh', power: 10.4, top: 22.2, grip: 1.2, spin: 14.5 },
  { name: 'Ếch Xanh', color: '#33b45c', price: 500, note: 'Lộn giỏi', power: 10.8, top: 20.3, grip: 1.3, spin: 20 },
  { name: 'Trâu Rừng', color: '#5a4fcf', price: 800, note: 'Leo dốc khỏe', power: 12.6, top: 20.2, grip: 1.6, spin: 14 },
  { name: 'Tia Chớp', color: '#17a8c9', price: 1200, note: 'Tăng tốc nhanh', power: 12, top: 21.2, grip: 1.25, spin: 15 }
]
export const UPGRADES = [
  { id: 'engine', icon: '⚙️', name: 'Động cơ' }, { id: 'tire', icon: '🛞', name: 'Lốp' },
  { id: 'shock', icon: '🔩', name: 'Giảm xóc' }, { id: 'nitro', icon: '🔥', name: 'Nitro' }
]
export const MAX_UP = 5
export const upgradeCost = level => 60 * (level + 1)
// up: cấp nâng cấp, chỉ dùng khi chơi một mình.
export function statsOf(bike = 0, up = []) {
  const b = BIKES[bike] || BIKES[0], [engine = 0, tire = 0, shock = 0, nitro = 0] = up
  return { power: b.power + engine * .35, top: b.top + engine * .35, grip: b.grip + tire * .07, spin: b.spin, tough: 1 + shock * .12, tank: 1 + nitro * .15 }
}
// par: giây để được sao thứ hai. Sao thứ ba cần nhặt đủ 75% số xu.
export const STAGES = [
  ['Đồng cỏ đầu tiên', 0, 500, 0], ['Dốc nắng', 0, 650, .15], ['Cồn cát', 1, 750, .25], ['Hẻm xương rồng', 1, 850, .35],
  ['Đường tuyết', 2, 850, .3], ['Sườn băng', 2, 950, .45], ['Rừng đom đóm', 3, 1000, .5], ['Lối cú đêm', 3, 1100, .6],
  ['Chân núi lửa', 4, 1100, .65], ['Sông dung nham', 4, 1200, .75], ['Đỉnh tro bụi', 4, 1300, .9], ['Huyền thoại', 2, 1500, 1]
].map(([name, theme, length, hard], i) => ({ name, theme, length, hard, seed: 9001 + i * 77, par: Math.round(length / (13 - hard * 3.6) + 1) }))

// ---------- Toán ----------
const PI = 3.141592653589793, TAU = PI * 2
export const wrap = a => a - TAU * Math.round(a / TAU)
export function sin(v) {
  let x = wrap(v)
  if (x > PI / 2) x = PI - x
  else if (x < -PI / 2) x = -PI - x
  const q = x * x
  return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72))))
}
export const cos = v => sin(v + PI / 2)
export const atan = s => s > 1 ? PI / 2 - s / (s * s + .28) : s < -1 ? -PI / 2 - s / (s * s + .28) : s / (1 + .28 * s * s)
export function hash(...parts) {
  let h = 2166136261
  for (const p of parts) { h = Math.imul(h ^ p, 16777619); h = Math.imul(h ^ h >>> 13, 1540483477); h ^= h >>> 15 }
  return (h >>> 0) / 4294967296
}

// ---------- Đường đua ----------
// Mỗi đoạn 32 m là một kiểu địa hình, đầu và cuối đoạn luôn bằng phẳng để nối liền nhau.
const smooth = t => t * t * (3 - 2 * t)
const ramp = (x, from, to, h) => { const t = (x - from) / (to - from); return h * t * t }
const down = (x, from, to, a, b) => a + (b - a) * (x - from) / (to - from)
export const KINDS = ['flat', 'roll', 'table', 'double', 'whoops', 'cliff']
const shapes = {
  flat: () => 0,
  roll: (x, s) => { const v = sin(PI * 2 * x / CHUNK); return 1.9 * s * v * v },
  table: (x, s) => x < 4 ? 0 : x < 14 ? ramp(x, 4, 14, 3.1 * s) : x < 18 ? 3.1 * s : x < 29 ? down(x, 18, 29, 3.1 * s, 0) : 0,
  double: (x, s) => x < 4 ? 0 : x < 12 ? ramp(x, 4, 12, 2.5 * s) : x < 14 ? down(x, 12, 14, 2.5 * s, 0) : x < 18 ? 0
    : x < 23 ? down(x, 18, 23, 0, 1.9 * s) : x < 30 ? down(x, 23, 30, 1.9 * s, 0) : 0,
  whoops: (x, s) => { if (x < 4 || x > 28) return 0; const v = sin(PI * (x - 4) / 4); return .42 * s * v * v },
  cliff: (x, s) => x < 3 ? 0 : x < 15 ? ramp(x, 3, 15, 4 * s) : x < 17 ? down(x, 15, 17, 4 * s, 1.2 * s) : x < 30 ? down(x, 17, 30, 1.2 * s, 0) : 0
}
// length 0 là đường không có đích. grow: càng xa càng khó.
export function makeTrack({ seed, length = 0, hard = .4, theme = 0, grow = false }) {
  const cache = new Map()
  function chunk(k) {
    let c = cache.get(k)
    if (c) return c
    const edge = k < 1 || length && k * CHUNK >= length - 1
    const level = grow ? Math.min(1.25, hard + k * .012) : hard
    const base = n => n < 2 ? 0 : (hash(seed, n, 1) - .5) * (5 + 4 * hard)
    const pick = hash(seed, k, 2)
    const kind = edge ? 'flat' : pick < .3 - .18 * level ? 'roll' : pick < .56 ? 'table' : pick < .72 ? 'double' : pick < .86 ? 'whoops' : 'cliff'
    const zone = edge ? 0 : hash(seed, k, 3)
    c = { k, kind, from: base(k), to: base(k + 1), size: .7 + .42 * level + hash(seed, k, 4) * .2,
      // Tấm tăng tốc nằm đầu đoạn, vũng bùn nằm ở đoạn lượn sóng hoặc ổ gà.
      boost: zone > .8, mud: zone > 0 && zone < .3 * level + .06 && (kind === 'roll' || kind === 'whoops') }
    // Xu xếp theo đường bay qua dốc.
    const lift = { flat: 0, roll: .1, table: 1.7, double: 1.7, whoops: .2, cliff: 2 }[kind] * c.size
    c.coins = edge ? [] : Array.from({ length: 5 }, (_, i) => {
      const x = 12 + i * 3.2
      return [k * CHUNK + x, lift * (1 - (i - 2) * (i - 2) / 5)]
    })
    cache.set(k, c)
    for (const coin of c.coins) coin[1] += track.height(coin[0]) + .9
    if (cache.size > 400) cache.delete(cache.keys().next().value)
    return c
  }
  const track = {
    seed, length, theme, grip: THEMES[theme].grip, chunk,
    height(x) {
      const k = Math.floor(x / CHUNK), c = chunk(k), u = x - k * CHUNK
      return c.from + (c.to - c.from) * smooth(u / CHUNK) + shapes[c.kind](u, c.size)
    },
    slope(x) { return (track.height(x + .12) - track.height(x - .12)) / .24 },
    zone(x) {
      const k = Math.floor(x / CHUNK), c = chunk(k), u = x - k * CHUNK
      return c.boost && u < 3 ? 'boost' : c.mud && u > 9 && u < 21 ? 'mud' : ''
    }
  }
  return track
}
export const coinTotal = track => { let n = 0; for (let k = 0; k * CHUNK < track.length; k++) n += track.chunk(k).coins.length; return n }

// ---------- Ván chơi ----------
// Cấu hình ván suy ra từ mode và seed nên không cần lưu đường đua.
const LIMIT = { adventure: 240, race: 150, team: 150, survival: 240, coins: 60, tricks: 60, free: 0 }
export function matchOf({ mode, seed, hard = .45, stage = 0, theme }) {
  const s = mode === 'adventure' && STAGES[stage]
  const setup = s ? { ...s } : { seed, hard, theme: theme ?? Math.floor(hash(seed, 7) * THEMES.length),
    length: mode === 'race' || mode === 'team' ? 1100 : 0, grow: mode === 'survival' }
  return { mode, stage, seed: setup.seed, limit: LIMIT[mode] * TPS, track: makeTrack(setup) }
}
// Bão đuổi phía sau ở chế độ Sinh tồn, mỗi lúc một nhanh.
export const stormAt = tick => { const t = tick / TPS; return -45 + 8.5 * t + .045 * t * t }

const SIDE = .65, LOW = -.45, DT = 1 / TPS / 2, INERTIA = .34
export function rider(match) {
  return { t: 0, m: 0, x: 6, y: match.track.height(6) + .42, a: 0, vx: 0, vy: 0, w: 0, n: 30, air: 0, spin: 0, wheel: 0, crash: 0, falls: 0,
    ground: 3, score: 0, coins: 0, far: 6, got: [], done: 0, out: false, ev: null, plan: 0 }
}
const say = (s, kind, points = 0, count = 0) => { s.ev = { kind, points, count, t: s.t } }

// Chạy một nhịp 25 ms với các phím trong `mask`.
export function step(match, stats, s, mask) {
  if (s.done) return s
  const { track, mode } = match
  s.m = mask
  s.t++
  if (s.crash) {
    if (!--s.crash) {
      const slope = track.slope(s.x)
      s.y = track.height(s.x) + .5; s.a = atan(slope); s.vx = 3; s.vy = 3 * slope; s.w = 0; s.air = 0; s.spin = 0; s.wheel = 0; s.ground = 3
    }
  } else drive(match, stats, s, mask)
  if (mode === 'survival' && s.x < stormAt(s.t)) { s.done = s.t; s.out = true; say(s, 'storm') }
  else if (track.length && s.x >= track.length) { s.done = s.t; say(s, 'finish') }
  else if (match.limit && s.t >= match.limit) { s.done = s.t; if (track.length) s.out = true; say(s, 'time') }
  return s
}
function drive(match, stats, s, mask) {
  const { track } = match, was = s.ground
  const boosting = (mask & NITRO) && s.n > 0 && s.ground > 0
  if (boosting) s.n = Math.max(0, s.n - 1.1 / stats.tank)
  let touched = 0
  for (let half = 0; half < 2; half++) {
    const c = cos(s.a), si = sin(s.a)
    // Trên không giữ ga thì đầu xe ngóc lên dần, nên phải nhả ga hoặc nghiêng để tiếp đất êm.
    let fx = 0, fy = -G, torque = 0, ground = 0
    for (let i = 0; i < 2; i++) {
      const lx = i ? SIDE : -SIDE, rx = lx * c - LOW * si, ry = lx * si + LOW * c
      const px = s.x + rx, slope = track.slope(px), len = Math.sqrt(1 + slope * slope), nx = -slope / len, ny = 1 / len
      const deep = (track.height(px) - s.y - ry) * ny
      if (deep <= 0) continue
      ground |= 1 << i
      const vx = s.vx - s.w * ry, vy = s.vy + s.w * rx
      const push = Math.max(0, 115 * deep * (1 + 1.6 * deep) - 9 * (vx * nx + vy * ny))
      const speed = vx * ny - vy * nx, grip = stats.grip * track.grip * push, zone = track.zone(px)
      let pull = -.12 * speed
      if (zone === 'mud') pull -= 1.1 * speed * .5
      if (!i) {
        const top = stats.top + (boosting ? 7 : 0)
        if (mask & GAS || boosting) pull += Math.max(0, (stats.power + (boosting ? 9 : 0)) * Math.min(1, 1.7 * (1 - speed / top)))
        if (zone === 'boost' && speed < 27) pull += 24
      }
      if (mask & BRAKE) pull += speed > .6 ? -8 : speed > -4 ? -4 : 0
      pull = Math.max(-grip, Math.min(zone === 'boost' ? 40 : grip, pull))
      const ax = nx * push + ny * pull, ay = ny * push - nx * pull
      fx += ax; fy += ay; torque += (rx * ay - ry * ax) / INERTIA
    }
    touched |= ground
    const lean = (mask & BACK ? 1 : 0) - (mask & FRONT ? 1 : 0)
    if (ground) torque += lean * stats.spin * .55 - s.w * 1.6
    else {
      const err = wrap(atan(track.slope(s.x + s.vx * .25)) - s.a)
      torque += lean ? lean * stats.spin - s.w * 1.5 : err * 3.6 + (mask & GAS ? 2.6 : 0) - s.w * 3
    }
    s.vx += fx * DT; s.vy += fy * DT
    s.w = Math.max(-8.5, Math.min(8.5, s.w + torque * DT))
    s.x += s.vx * DT; s.y += s.vy * DT; s.a += s.w * DT
    if (!ground) s.spin += s.w * DT
    if (s.x < 1) { s.x = 1; s.vx = Math.max(0, s.vx) }
    // Đầu chạm đất là ngã. Giảm xóc tốt cho phép nghiêng nhiều hơn.
    const hx = s.x - 1.02 * si, hy = s.y + 1.02 * c
    if (hy < track.height(hx) + .16 / stats.tough || s.y < track.height(s.x) - .35 * stats.tough) {
      s.crash = CRASH; s.falls++; s.spin = 0; s.air = 0; s.wheel = 0; s.vx = 0; s.vy = 0; s.w = 0; s.plan = 0
      return say(s, 'crash')
    }
  }
  s.ground = touched
  if (!touched) s.air++
  else if (s.air && was) land(match, s) // Hai nhịp liền chạm đất mới tính là tiếp đất.
  // Bốc đầu: chỉ bánh sau chạm đất.
  if (touched === 1 && s.vx > 5) { if (++s.wheel === TPS) { s.score += 40; s.n = Math.min(100, s.n + 8); say(s, 'wheelie', 40) } }
  else if (touched) s.wheel = 0
  if (s.x > s.far) s.far = s.x
  collect(match, s)
}
function land(match, s) {
  const flips = Math.floor((Math.abs(s.spin) + 1.3) / TAU), air = s.air / TPS
  if (flips) {
    const points = 100 * flips * flips + 50 * (flips - 1)
    s.score += points; s.n = Math.min(100, s.n + 30 * flips); say(s, s.spin > 0 ? 'back' : 'front', points, flips)
  } else if (air > 1.1) {
    const points = Math.floor(air * 10) * 2
    s.score += points; s.n = Math.min(100, s.n + 8); say(s, 'air', points)
  }
  s.air = 0; s.spin = 0; s.plan = 0
}
// Xu mã hóa theo đoạn và thứ tự. Chỉ nhớ các đoạn gần nhất vì xe hầu như chỉ đi tới.
function collect(match, s) {
  const at = Math.floor(s.x / CHUNK), last = Math.floor(s.far / CHUNK)
  if (at < last - 1) return
  const c = match.track.chunk(at)
  for (let i = 0; i < c.coins.length; i++) {
    const dx = c.coins[i][0] - s.x, dy = c.coins[i][1] - s.y - .3
    if (dx * dx + dy * dy > 2.1 || s.got.includes(at * 8 + i)) continue
    s.got = s.got.filter(id => id >= (last - 1) * 8)
    s.got.push(at * 8 + i)
    s.coins++; s.score += match.mode === 'tricks' ? 0 : 5; s.n = Math.min(100, s.n + 2)
  }
}

// ---------- Máy ----------
// skill 0..1. Không có gì ngẫu nhiên ngoài seed nên máy nào cũng tính ra cùng một ván.
export function think(match, stats, s, i, skill) {
  if (s.crash || s.done) return 0
  const { track, seed } = match
  if (s.ground) {
    const beat = hash(seed, i, s.t >> 4), slope = atan(track.slope(s.x + 1)), tilt = wrap(s.a - slope)
    let mask = beat < .74 + .26 * skill ? GAS : 0
    if (tilt > .42) mask = mask & ~GAS | FRONT
    else if (tilt < -.45) mask |= BACK
    if (s.n > 45 - 20 * skill && beat < .35 + .4 * skill && Math.abs(tilt) < .25 && track.slope(s.x + 5) < .35) mask |= NITRO
    return mask
  }
  // Vừa bay lên: ước lượng thời gian trên không để quyết định có lộn hay không.
  if (!s.plan && s.air >= 3) {
    let t = 0
    while (t < 3 && s.y + s.vy * t - G * t * t / 2 > track.height(s.x + s.vx * t) + .5) t += .05
    const need = match.mode === 'tricks' ? 1.12 : 1.35
    s.plan = t > need + (1 - skill) * .22 && hash(seed, i, s.t, 5) < (match.mode === 'tricks' ? .5 + .45 * skill : .25 * skill) ? 2 : 1
  }
  if (s.plan === 2) {
    if (s.spin < TAU - 1.5) return BACK
    s.plan = 1
  }
  const err = wrap(atan(track.slope(s.x + s.vx * .3)) - s.a) - s.w * .22
  return err > .3 ? BACK : err < -.3 ? FRONT : 0
}
export const botSkill = (seed, i, level = .5) => Math.max(0, Math.min(1, level + (hash(seed, i, 11) - .5) * .4))
export function runBot(match, i, level, s = rider(match), until = Infinity) {
  const stats = statsOf(i % BIKES.length), skill = botSkill(match.seed, i, level)
  while (!s.done && s.t < until) step(match, stats, s, think(match, stats, s, i, skill))
  return s
}

// ---------- Phím từ người chơi online ----------
// log: [[nhịp, phím], …] tăng dần. Chạy tay đua tới nhịp `to`, bỏ qua phần đã chạy.
export function validLog(log) {
  return Array.isArray(log) && log.length <= 90 && log.every((e, k) => Array.isArray(e) && Number.isInteger(e[0]) && e[0] >= 0 &&
    Number.isInteger(e[1]) && e[1] >= 0 && e[1] < 32 && (!k || e[0] > log[k - 1][0]))
}
export function replay(match, stats, s, log, to) {
  let k = 0, mask = s.m
  while (!s.done && s.t < to) {
    while (k < log.length && log[k][0] <= s.t) mask = log[k++][1]
    step(match, stats, s, mask)
  }
  // Phím vừa đổi đúng ở nhịp cuối phải được nhớ cho lần sau.
  while (k < log.length && log[k][0] <= s.t) mask = log[k++][1]
  s.m = mask
  return s
}

// ---------- Kết quả ----------
export const teamOf = i => i % 2
// Trả về số âm nếu a xếp trên b.
export function compare(mode, a, b) {
  if (!a.left !== !b.left) return a.left ? 1 : -1 // Bỏ cuộc luôn xếp chót.
  if (mode === 'coins') return b.coins - a.coins || b.far - a.far
  if (mode === 'tricks') return b.score - a.score || b.far - a.far
  if (mode === 'survival') return b.far - a.far
  const fa = a.done && !a.out, fb = b.done && !b.out
  return fa && fb ? a.done - b.done : fa ? -1 : fb ? 1 : b.far - a.far
}
// order: thứ tự ghế từ nhất tới chót. winner: ghế thắng, hoặc đội thắng ở Đấu đội, -1 khi hòa.
export function rank(mode, riders) {
  const order = riders.map((_, i) => i).sort((a, b) => compare(mode, riders[a], riders[b]) || a - b)
  if (mode !== 'team') return { order, winner: order.length > 1 && !compare(mode, riders[order[0]], riders[order[1]]) ? -1 : order[0], teams: null }
  const teams = [0, 0]
  order.forEach((i, place) => { teams[teamOf(i)] += order.length - place })
  return { order, teams, winner: teams[0] === teams[1] ? teamOf(order[0]) : teams[0] > teams[1] ? 0 : 1 }
}
// Sao của màn Phiêu lưu: về đích, đúng giờ, đủ xu.
export function starsOf(stage, s, track) {
  if (!s.done || s.out) return 0
  return 1 + (s.done / TPS <= STAGES[stage].par) + (s.coins >= Math.ceil(coinTotal(track) * .75))
}
