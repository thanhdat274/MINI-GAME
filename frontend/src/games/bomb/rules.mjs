// Luật Đặt bom mê cung. Không phụ thuộc giao diện nên bản 2D và 3D dùng chung một ván.
export const W = 13, H = 11
export const EMPTY = 0, WALL = 1, CRATE = 2, LAVA = 3
export const FUSE = 2.4, FIRE = 0.45, ROUND_TIME = 120, CLOSE_EVERY = 0.35
export const ITEMS = { fire: '🔥', bomb: '💣', shoe: '👟', shield: '🛡️', kick: '🥾', pierce: '⚡', freeze: '⏰' }
export const LIMITS = { range: 7, cap: 6, speed: 6 }
export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
const CORNERS = [[0, 0], [W - 1, H - 1], [W - 1, 0], [0, H - 1]]
const SLIDE = 0.1 // giây cho mỗi ô khi bom bị đá
const EPS = 1e-6
// Mỗi bản đồ một luật riêng: 'portal' cổng dịch chuyển, 'ice' băng trơn, 'lava' dung nham lan,
// 'flow' dòng nước đẩy bom, 'haunt' thùng ma hiện ra.
const PORTALS = [[[2, 5], [10, 5]], [[6, 0], [6, 10]]].map(pair => pair.map(([x, y]) => y * 13 + x))
export const GLIDE = 1.5, FREEZE = 2.5 // số ô trượt thêm trên băng, số giây bị đóng băng
const LAVA_FROM = 15, LAVA_EVERY = 5, LAVA_WARN = 2.5, LAVA_MAX = 24
// Tàu ngầm: cứ 5 giây một đợt nước đẩy mọi quả bom trôi tới khi gặp vật cản. Hướng xoay vòng.
export const FLOW_EVERY = 5
const FLOW = ['right', 'down', 'left', 'up']
export const flowNext = s => {
  const n = Math.floor(s.time / FLOW_EVERY)
  return { dir: FLOW[n % 4], left: (n + 1) * FLOW_EVERY - s.time }
}
// Nhà ma: thùng hiện ra ở ô trống, có báo trước.
const HAUNT_FROM = 10, HAUNT_EVERY = 6, HAUNT_WARN = 2.5, HAUNT_MAX = 60
export const portals = s => s.map === 'portal' ? PORTALS.filter(pair => pair.every(c => s.grid[c] === EMPTY)) : []
export function portalTo(s, cell) {
  if (s.map !== 'portal') return null
  const pair = portals(s).find(p => p.includes(cell))
  return pair ? pair[0] === cell ? pair[1] : pair[0] : null
}

export const at = (x, y) => y * W + x
export const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H
export const cellOf = p => at(Math.round(p.x), Math.round(p.y))

function random(s) {
  let t = (s.seed = (s.seed + 0x6D2B79F5) >>> 0)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// Thứ tự tường rơi khi hết giờ: xoắn ốc từ ngoài vào giữa.
export const SPIRAL = (() => {
  const out = []
  let l = 0, t = 0, r = W - 1, b = H - 1
  while (l <= r && t <= b) {
    for (let x = l; x <= r; x++) out.push(at(x, t))
    for (let y = t + 1; y <= b; y++) out.push(at(r, y))
    if (b > t) for (let x = r - 1; x >= l; x--) out.push(at(x, b))
    if (r > l) for (let y = b - 1; y > t; y--) out.push(at(l, y))
    l++; t++; r--; b--
  }
  return out
})()

// players: [{ name, bot: null | 'easy' | 'medium' | 'hard' }]
// map: luật bản đồ. teams: hai người đầu đấu hai người sau, chỉ khi đủ 4 người.
export function createRound(players, seed = 1, { map = null, teams = false } = {}) {
  const s = { seed: seed >>> 0, time: 0, grid: [], loot: {}, items: [], bombs: [], fires: [], closed: 0, over: false, winner: null, events: [], nextId: 1, map, teams: teams && players.length === 4, warm: [] }
  const free = new Set(CORNERS.flatMap(([x, y]) => [[x, y], [x ? x - 1 : 1, y], [x, y ? y - 1 : 1], [x ? x - 2 : 2, y], [x, y ? y - 2 : 2]].map(c => at(...c))))
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const cell = at(x, y)
    s.grid[cell] = x % 2 && y % 2 ? WALL : !free.has(cell) && random(s) < 0.76 ? CRATE : EMPTY
    if (s.grid[cell] === CRATE && random(s) < 0.45) {
      const n = random(s)
      s.loot[cell] = n < 0.28 ? 'fire' : n < 0.55 ? 'bomb' : n < 0.73 ? 'shoe' : n < 0.83 ? 'shield' : n < 0.91 ? 'kick' : n < 0.96 ? 'pierce' : 'freeze'
    }
  }
  if (map === 'portal') for (const cell of PORTALS.flat()) { s.grid[cell] = EMPTY; delete s.loot[cell] }
  s.players = players.map((p, id) => ({
    ...p, id, x: CORNERS[id][0], y: CORNERS[id][1], face: CORNERS[id][1] ? 'up' : 'down', moving: false,
    alive: true, speed: 3.6, range: 2, cap: 1, shield: false, kick: false, safeUntil: 0, kills: 0, goal: null, think: 0,
    pierce: false, frozen: 0, glide: 0, ported: -1
  }))
  return s
}

const bombAt = (s, cell) => s.bombs.find(b => b.cell === cell)
const blocked = (s, x, y) => !inside(x, y) || s.grid[at(x, y)] !== EMPTY || Boolean(bombAt(s, at(x, y)))

export const ally = (s, a, b) => a === b || Boolean(s.teams) && a >> 1 === b >> 1

export function blastCells(s, cell, range, pierce = false) {
  const cx = cell % W, cy = Math.floor(cell / W), out = [cell]
  for (const [dx, dy] of Object.values(DIRS)) for (let n = 1; n <= range; n++) {
    const x = cx + dx * n, y = cy + dy * n
    if (!inside(x, y) || s.grid[at(x, y)] === WALL) break
    out.push(at(x, y))
    if (s.grid[at(x, y)] === CRATE && !pierce) break
  }
  return out
}

export function placeBomb(s, p) {
  const cell = cellOf(p)
  if (!p.alive || s.over || s.grid[cell] !== EMPTY || bombAt(s, cell) || s.bombs.filter(b => b.owner === p.id).length >= p.cap) return false
  s.bombs.push({ id: s.nextId++, cell, owner: p.id, range: p.range, fuse: FUSE, slide: null, wait: 0, pierce: p.pierce })
  s.events.push({ type: 'place', cell })
  return true
}

// Chỉ kiểm tra vật cản lúc bước sang ô mới, nên người vừa đặt bom vẫn rời khỏi ô bom được.
export function move(s, p, dir, dist) {
  const [dx, dy] = DIRS[dir]
  const along = dx ? 'x' : 'y', cross = dx ? 'y' : 'x', sign = dx + dy
  p.face = dir
  const open = (a, c) => dx ? !blocked(s, a, c) : !blocked(s, c, a)
  const off = p[cross] - Math.round(p[cross])
  if (Math.abs(off) > EPS) {
    // Đang ở giữa hai ô: tự trượt vào làn đi được, nhờ vậy rẽ góc không bị kẹt.
    const lane = Math.round(p[cross]), other = lane + Math.sign(off), next = Math.round(p[along]) + sign
    const to = open(next, lane) ? lane : open(next, other) ? other : null
    if (to === null) return false
    const step = Math.min(dist, Math.abs(to - p[cross]))
    p[cross] += Math.sign(to - p[cross]) * step
    if (Math.abs(p[cross] - to) > EPS) return true
    p[cross] = to
    dist -= step
  }
  let moved = false
  while (dist > EPS) {
    const near = Math.round(p[along])
    let target
    if (Math.abs(p[along] - near) < EPS) {
      p[along] = near
      if (!open(near + sign, p[cross])) {
        const x = dx ? near + sign : p.x, y = dy ? near + sign : p.y
        const b = inside(x, y) && bombAt(s, at(x, y))
        if (b && (p.kick || s.map === 'ice') && !b.slide) { b.slide = [dx, dy]; b.wait = 0; s.events.push({ type: 'kick' }) }
        break
      }
      target = near + sign
    } else target = sign > 0 ? Math.ceil(p[along]) : Math.floor(p[along])
    const step = Math.min(dist, Math.abs(target - p[along]))
    p[along] += sign * step
    if (Math.abs(p[along] - target) < EPS) p[along] = target
    dist -= step
    moved = true
  }
  return moved
}

function kill(s, p, by) {
  if (s.ghost) return // Bản đoán trước trên máy khách: sống hay chết do chủ phòng quyết định.
  p.alive = false
  p.moving = false
  if (by !== null && by !== p.id) s.players[by].kills++
  s.events.push({ type: 'die', id: p.id, by, x: p.x, y: p.y })
}

function explode(s) {
  const queue = s.bombs.filter(b => b.fuse <= 0)
  if (!queue.length) return
  const gone = new Set(queue), crates = new Set()
  for (const b of queue) {
    const cells = blastCells(s, b.cell, b.range, b.pierce)
    for (const cell of cells) {
      if (s.grid[cell] === CRATE) crates.add(cell)
      s.fires = s.fires.filter(f => f.cell !== cell)
      s.fires.push({ cell, owner: b.owner, left: FIRE })
      const hit = bombAt(s, cell)
      if (hit && !gone.has(hit)) { gone.add(hit); queue.push(hit) }
    }
    s.items = s.items.filter(i => !cells.includes(i.cell))
    s.events.push({ type: 'boom', cell: b.cell, cells })
  }
  s.bombs = s.bombs.filter(b => !gone.has(b))
  for (const cell of crates) {
    s.grid[cell] = EMPTY
    s.events.push({ type: 'crate', cell })
    if (s.loot[cell]) s.items.push({ cell, type: s.loot[cell] })
  }
}

function slide(s, b, dt) {
  if (!b.slide) return
  b.wait -= dt
  if (b.wait > 0) return
  const x = b.cell % W + b.slide[0], y = Math.floor(b.cell / W) + b.slide[1]
  if (blocked(s, x, y) || s.players.some(p => p.alive && cellOf(p) === at(x, y))) { b.slide = null; return }
  b.cell = at(x, y)
  b.wait = SLIDE
}

// Vị trí để vẽ, trượt mượt giữa hai ô.
export function bombSpot(b) {
  const k = b.slide ? Math.max(0, b.wait) / SLIDE : 0
  return [b.cell % W - (b.slide?.[0] || 0) * k, Math.floor(b.cell / W) - (b.slide?.[1] || 0) * k]
}

export const closingSoon = (s, seconds = 1.5) =>
  SPIRAL.slice(s.closed, Math.max(s.closed, Math.floor((s.time + seconds - ROUND_TIME) / CLOSE_EVERY) + 1)).filter(c => s.grid[c] !== WALL)

function close(s) {
  while (s.closed < SPIRAL.length && s.time >= ROUND_TIME + s.closed * CLOSE_EVERY) {
    const cell = SPIRAL[s.closed++]
    if (s.grid[cell] === WALL) continue
    s.grid[cell] = WALL
    s.bombs = s.bombs.filter(b => b.cell !== cell)
    s.items = s.items.filter(i => i.cell !== cell)
    s.events.push({ type: 'wall', cell })
    for (const p of s.players) if (p.alive && cellOf(p) === cell) kill(s, p, null)
  }
}

// Dung nham: báo trước vài giây rồi phủ kín ô, không ai đi qua được nữa.
function lava(s, dt) {
  if (s.map !== 'lava') return
  for (const w of s.warm) w.left -= dt
  if (s.ghost) return
  for (const { cell } of s.warm.filter(w => w.left <= 0)) {
    if (s.grid[cell] !== EMPTY) continue
    s.grid[cell] = LAVA
    s.bombs = s.bombs.filter(b => b.cell !== cell)
    s.items = s.items.filter(i => i.cell !== cell)
    s.events.push({ type: 'lava', cell })
    for (const p of s.players) if (p.alive && cellOf(p) === cell) kill(s, p, null)
  }
  s.warm = s.warm.filter(w => w.left > 0)
  s.lavaAt ??= LAVA_FROM
  if (s.time < s.lavaAt) return
  s.lavaAt = s.time + LAVA_EVERY
  const hot = s.grid.flatMap((c, i) => c === LAVA ? [i] : [])
  if (hot.length >= LAVA_MAX) return
  const free = s.grid.flatMap((c, i) => c === EMPTY && !s.warm.some(w => w.cell === i) ? [i] : [])
  const near = free.filter(c => hot.some(h => Math.abs(h % W - c % W) + Math.abs(Math.floor(h / W) - Math.floor(c / W)) === 1))
  const from = near.length && random(s) < 0.7 ? near : free
  for (let n = 0; n < 2 && from.length; n++) s.warm.push({ cell: from.splice(Math.floor(random(s) * from.length), 1)[0], left: LAVA_WARN })
}

function haunt(s, dt) {
  if (s.map !== 'haunt') return
  for (const w of s.warm) w.left -= dt
  if (s.ghost) return
  for (const { cell } of s.warm.filter(w => w.left <= 0)) {
    // Có người, bom hay đồ thì thùng không hiện, không ai bị đè.
    if (s.grid[cell] !== EMPTY || bombAt(s, cell) || s.items.some(i => i.cell === cell) ||
      [...s.players.filter(p => p.alive), ...s.mobs || []].some(p => Math.abs(p.x - cell % W) < 1 && Math.abs(p.y - Math.floor(cell / W)) < 1)) continue
    s.grid[cell] = CRATE
    delete s.loot[cell]
    if (random(s) < 0.5) s.loot[cell] = random(s) < 0.5 ? 'fire' : 'bomb'
    s.events.push({ type: 'haunt', cell })
  }
  s.warm = s.warm.filter(w => w.left > 0)
  s.hauntAt ??= HAUNT_FROM
  if (s.time < s.hauntAt || s.time > ROUND_TIME - 8) return
  s.hauntAt = s.time + HAUNT_EVERY
  if (s.grid.filter(c => c === CRATE).length >= HAUNT_MAX) return
  const free = s.grid.flatMap((c, i) => c === EMPTY && !bombAt(s, i) ? [i] : [])
  for (let n = 0; n < 3 && free.length; n++) s.warm.push({ cell: free.splice(Math.floor(random(s) * free.length), 1)[0], left: HAUNT_WARN })
}

function flow(s, dt) {
  if (s.map !== 'flow' || Math.floor(s.time / FLOW_EVERY) === Math.floor((s.time - dt) / FLOW_EVERY)) return
  const dir = DIRS[FLOW[(Math.floor(s.time / FLOW_EVERY) - 1) % 4]]
  for (const b of s.bombs) { b.slide = [...dir]; b.wait = 0 }
  s.events.push({ type: 'flow' })
}
// Chỗ quả bom sẽ nằm khi nổ, để máy biết đường tránh đợt nước sắp tới.
function drift(s, b) {
  const next = s.map === 'flow' ? flowNext(s) : null
  if (!next || next.left >= b.fuse) return b.cell
  const [dx, dy] = DIRS[next.dir]
  let x = b.cell % W, y = Math.floor(b.cell / W)
  for (let n = Math.floor((b.fuse - next.left) / SLIDE); n > 0 && !blocked(s, x + dx, y + dy); n--) { x += dx; y += dy }
  return at(x, y)
}

function teleport(s, p) {
  const cell = cellOf(p), to = portalTo(s, cell)
  if (to === null) { p.ported = -1; return }
  if (p.ported === cell || Math.abs(p.x - Math.round(p.x)) + Math.abs(p.y - Math.round(p.y)) > 0.15 || bombAt(s, to)) return
  Object.assign(p, { x: to % W, y: Math.floor(to / W), ported: to, goal: null })
  s.events.push({ type: 'warp', id: p.id, cell: to })
}

// inputs[id] = { dir, bomb }, hoặc danh sách khi phím từ mạng tới dồn (rỗng là chưa tới). Người chơi máy tự tính.
export function step(s, inputs, dt) {
  if (s.over) return s
  s.time += dt
  for (const p of s.players) {
    if (!p.alive) continue
    if (s.time < p.frozen) p.moving = false
    else if (p.bot) driveBot(s, p, dt)
    else {
      for (const input of [inputs[p.id] || {}].flat()) {
        if (input.bomb) placeBomb(s, p)
        const slip = !input.dir && s.map === 'ice' && p.glide > 0
        const dir = input.dir || (slip ? p.face : null)
        p.moving = Boolean(dir) && move(s, p, dir, p.speed * dt)
        p.glide = !p.moving ? 0 : slip ? p.glide - p.speed * dt : GLIDE
      }
    }
    teleport(s, p)
    const i = s.items.findIndex(item => item.cell === cellOf(p))
    if (i >= 0) {
      const [{ type, cell }] = s.items.splice(i, 1)
      if (type === 'fire') p.range = Math.min(LIMITS.range, p.range + 1)
      if (type === 'bomb') p.cap = Math.min(LIMITS.cap, p.cap + 1)
      if (type === 'shoe') p.speed = Math.min(LIMITS.speed, p.speed + 0.4)
      if (type === 'shield') p.shield = true
      if (type === 'kick') p.kick = true
      if (type === 'pierce') p.pierce = true
      if (type === 'freeze') {
        for (const foe of s.players) if (!ally(s, foe.id, p.id)) foe.frozen = s.time + FREEZE
        for (const m of s.mobs || []) m.frozen = s.time + FREEZE
      }
      s.events.push({ type: 'item', id: p.id, item: type, cell })
    }
  }
  for (const f of s.fires) f.left -= dt
  s.fires = s.fires.filter(f => f.left > 0)
  flow(s, dt)
  for (const b of s.bombs) { b.fuse -= dt; slide(s, b, dt) }
  explode(s)
  for (const p of s.players) {
    const fire = p.alive && s.time >= p.safeUntil && s.fires.find(f => f.cell === cellOf(p) && (f.owner === p.id || !ally(s, f.owner, p.id)))
    if (!fire) continue
    if (p.shield && !s.ghost) {
      p.shield = false
      p.safeUntil = s.time + 1.5
      s.events.push({ type: 'shield', id: p.id })
    } else kill(s, p, fire.owner)
  }
  driveMobs(s, dt)
  close(s)
  lava(s, dt)
  haunt(s, dt)
  const alive = s.players.filter(p => p.alive)
  if (s.mobs ? !alive.length || !s.mobs.length : alive.every(p => ally(s, p.id, alive[0].id))) {
    if (s.ghost) return s
    s.over = true
    s.winner = alive[0]?.id ?? null
  }
  return s
}

/* ---------- Máy ---------- */
const LEVELS = {
  easy: { speed: 0.78, wait: 0.5, lazy: 0.45, hunt: 1, trap: 0 },
  medium: { speed: 0.92, wait: 0.2, lazy: 0.12, hunt: 2, trap: 4 },
  hard: { speed: 1, wait: 0.04, lazy: 0, hunt: 3, trap: 12 }
}

// Mỗi ô: các khoảng [bắt đầu, kết thúc] có lửa hoặc tường rơi, tính từ hiện tại.
export function dangerMap(s, extra) {
  const bombs = [...s.bombs, ...(extra ? [extra] : [])].map(b => {
    const cell = drift(s, b)
    return { cell, t: b.fuse, cells: blastCells(s, cell, b.range, b.pierce) }
  })
  for (let changed = true; changed;) {
    changed = false
    for (const a of bombs) for (const b of bombs) if (b.t > a.t && a.cells.includes(b.cell)) { b.t = a.t; changed = true }
  }
  const map = new Map()
  const add = (cell, from, to) => map.has(cell) ? map.get(cell).push([from, to]) : map.set(cell, [[from, to]])
  for (const f of s.fires) add(f.cell, 0, f.left)
  for (const b of bombs) for (const cell of b.cells) add(cell, b.t, b.t + FIRE)
  for (const w of s.warm || []) add(w.cell, Math.max(0, w.left), Infinity)
  if (s.time > ROUND_TIME - 6) for (let i = s.closed; i < SPIRAL.length; i++) {
    const t = ROUND_TIME + i * CLOSE_EVERY - s.time
    if (t > 5) break
    add(SPIRAL[i], Math.max(0, t), Infinity)
  }
  return map
}

export function explore(s, p, danger, extraCell = -1) {
  const start = cellOf(p), seen = new Map([[start, { cell: start, d: 0, prev: null }]]), queue = [seen.get(start)]
  for (const node of queue) for (const [dx, dy] of Object.values(DIRS)) {
    const x = node.cell % W + dx, y = Math.floor(node.cell / W) + dy, cell = at(x, y)
    if (!inside(x, y) || seen.has(cell) || cell === extraCell || blocked(s, x, y)) continue
    const sp = p.speed * (LEVELS[p.bot]?.speed || 1), t = (node.d + 1) / sp
    // Ở trong ô từ nửa bước trước đến nửa bước sau khi tới giữa ô.
    if (danger.get(cell)?.some(([from, to]) => t - 0.5 / sp < to + 0.08 && t + 0.5 / sp > from - 0.12)) continue
    // Bước vào cổng là sang cổng bên kia, nên phải xét chỗ sẽ tới.
    const far = portalTo(s, cell), end = far === null || bombAt(s, far) || far === extraCell ? cell : far
    if (seen.has(end) || end !== cell && danger.has(end)) continue
    const next = { cell: end, via: cell, d: node.d + 1, prev: node }
    seen.set(cell, next).set(end, next)
    queue.push(next)
  }
  return queue
}
/* ---------- Phiêu lưu: diệt hết quái vật ---------- */
// hp: số lần trúng lửa. fly: bay qua thùng. chase: tầm nhìn đuổi theo người chơi, tính bằng ô.
export const MOBS = {
  slime: { icon: '🟢', name: 'Nhớt xanh', speed: 1.3, hp: 1 },
  bat: { icon: '🦇', name: 'Dơi', speed: 2.1, hp: 1, fly: true },
  ghoul: { icon: '👹', name: 'Quỷ lùn', speed: 2.2, hp: 1, chase: 5 },
  rock: { icon: '🗿', name: 'Người đá', speed: 1.4, hp: 2, chase: 3 },
  boss: { icon: '🐲', name: 'Rồng con', speed: 2.4, hp: 4, chase: 30 }
}
export const stages = [
  ['garden', { slime: 3 }], ['garden', { slime: 4, bat: 1 }], ['snow', { slime: 3, bat: 2 }], ['snow', { slime: 2, ghoul: 2 }],
  ['lava', { slime: 3, ghoul: 2 }], ['lava', { bat: 3, rock: 2 }], ['garden', { ghoul: 3, rock: 2 }], ['snow', { bat: 3, ghoul: 3, rock: 1 }],
  ['lava', { slime: 2, bat: 2, ghoul: 2, rock: 2 }], ['garden', { bat: 2, ghoul: 1, boss: 1 }]
].map(([theme, mobs], i) => ({ id: i + 1, theme, mobs }))

export function createStage(player, stage, seed, map) {
  const s = createRound([player], seed, { map })
  Object.assign(s.players[0], { range: 2 + Math.floor((stage.id - 1) / 3), cap: 1 + Math.floor(stage.id / 3), shield: stage.id > 5 })
  const kinds = Object.entries(stage.mobs).flatMap(([kind, n]) => Array(n).fill(kind))
  // Quái đứng xa góc xuất phát, mỗi con được dọn sẵn một khoảng nhỏ để đi lại.
  const spots = s.grid.flatMap((c, i) => c !== WALL && i % W + Math.floor(i / W) >= 8 && !PORTALS.flat().includes(i) ? [i] : [])
  s.mobs = kinds.map((kind, id) => {
    const [cell] = spots.splice(Math.floor(random(s) * spots.length), 1)
    for (const c of [cell, ...neighbours(cell)]) if (s.grid[c] === CRATE) { s.grid[c] = EMPTY; delete s.loot[c] }
    return { id, kind, x: cell % W, y: Math.floor(cell / W), goal: null, from: cell, hp: MOBS[kind].hp, safeUntil: 0, frozen: 0 }
  })
  return s
}
const neighbours = cell => Object.values(DIRS).flatMap(([dx, dy]) =>
  inside(cell % W + dx, Math.floor(cell / W) + dy) ? [at(cell % W + dx, Math.floor(cell / W) + dy)] : [])

function chaseStep(s, start, reach, open) {
  const goals = new Set(s.players.filter(p => p.alive).map(cellOf)), seen = new Map([[start, null]]), queue = [[start, 0]]
  for (const [cell, d] of queue) {
    if (goals.has(cell) && d) {
      let now = cell
      while (seen.get(now) !== start) now = seen.get(now)
      return now
    }
    if (d < reach) for (const c of neighbours(cell)) if (!seen.has(c) && open(c)) { seen.set(c, cell); queue.push([c, d + 1]) }
  }
  return null
}

function driveMobs(s, dt) {
  if (!s.mobs) return
  for (const m of s.mobs) {
    const type = MOBS[m.kind]
    const open = c => !bombAt(s, c) && (s.grid[c] === EMPTY || type.fly && s.grid[c] === CRATE)
    if (s.time >= m.frozen) {
      const here = cellOf(m)
      if (m.goal === null) {
        const ways = neighbours(here).filter(open), on = ways.filter(c => c !== m.from)
        const list = on.length ? on : ways
        m.goal = (type.chase && chaseStep(s, here, type.chase, open)) ?? list[Math.floor(random(s) * list.length)] ?? null
        m.from = here
      } else if (here !== m.goal && !open(m.goal)) m.goal = m.from
      if (m.goal !== null) {
        const dx = m.goal % W - m.x, dy = Math.floor(m.goal / W) - m.y, left = Math.abs(dx) + Math.abs(dy), go = Math.min(left, type.speed * dt)
        if (left > EPS) { m.x += Math.sign(dx) * Math.min(Math.abs(dx), go); m.y += Math.sign(dy) * Math.min(Math.abs(dy), go) }
        if (left - go < EPS) m.goal = null
      }
    }
    const fire = s.time >= m.safeUntil && s.fires.find(f => f.cell === cellOf(m))
    if (fire) {
      m.hp--
      m.safeUntil = s.time + 1
      if (m.hp <= 0) { s.players[fire.owner].kills++; s.events.push({ type: 'mob', x: m.x, y: m.y }) }
    }
    if (m.hp <= 0 || s.time < m.frozen) continue
    for (const p of s.players) {
      if (!p.alive || s.time < p.safeUntil || Math.hypot(p.x - m.x, p.y - m.y) > 0.6) continue
      if (p.shield) { p.shield = false; p.safeUntil = s.time + 1.5; s.events.push({ type: 'shield', id: p.id }) } else kill(s, p, null)
    }
  }
  s.mobs = s.mobs.filter(m => m.hp > 0 && (s.grid[cellOf(m)] !== WALL && s.grid[cellOf(m)] !== LAVA))
}

const isSafe = (danger, cell) => !danger.has(cell)

function firstStep(node) {
  while (node.prev?.prev) node = node.prev
  return node.via ?? node.cell
}

function driveBot(s, p, dt) {
  const level = LEVELS[p.bot]
  p.think -= dt
  if (p.goal === null && p.think <= 0) decide(s, p, level)
  p.moving = false
  if (p.goal === null) return
  const dx = p.goal % W - p.x, dy = Math.floor(p.goal / W) - p.y
  const dir = Math.abs(dx) > EPS ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'
  const left = Math.abs(dx) + Math.abs(dy)
  p.moving = left > EPS && move(s, p, dir, Math.min(left, p.speed * level.speed * dt))
  if (!p.moving || cellOf(p) === p.goal && Math.abs(p.x - Math.round(p.x)) + Math.abs(p.y - Math.round(p.y)) < EPS) p.goal = null
}

function decide(s, p, level) {
  const here = cellOf(p), danger = dangerMap(s), nodes = explore(s, p, danger)
  if (!isSafe(danger, here)) {
    const exit = nodes.find(n => n.d && isSafe(danger, n.cell))
    if (exit) p.goal = firstStep(exit)
    else p.think = 0.05
    return
  }
  p.think = level.wait * (0.5 + random(s))
  if (random(s) < level.lazy) return
  const foes = s.players.filter(f => f.alive && !ally(s, f.id, p.id))
  const canBomb = s.bombs.filter(b => b.owner === p.id).length < p.cap
  const worth = cell => {
    const cells = blastCells(s, cell, p.range, p.pierce)
    return cells.filter(c => s.grid[c] === CRATE).length + foes.filter(f => cells.includes(cellOf(f))).length * level.hunt
  }
  let hereWorth = canBomb ? worth(here) : 0
  if (canBomb) {
    const mine = { cell: here, fuse: FUSE, range: p.range, pierce: p.pierce }
    const after = dangerMap(s, mine)
    const escapes = explore(s, p, after, here).some(n => n.d && isSafe(after, n.cell))
    if (!escapes) hereWorth = 0
    else if (level.trap) for (const f of foes) {
      if (after.has(cellOf(f)) && !explore(s, f, after, here).some(n => isSafe(after, n.cell))) hereWorth += level.trap
    }
  }
  let best = null, score = hereWorth
  for (const n of nodes) {
    if (!n.d || !isSafe(danger, n.cell)) continue
    const item = s.items.some(i => i.cell === n.cell) ? 5 : 0
    const value = item + (canBomb ? worth(n.cell) : 0)
    if (!value) continue
    const v = value - n.d * 0.35 + random(s) * 0.2
    if (v > score) { best = n; score = v }
  }
  if (best) p.goal = firstStep(best)
  else if (hereWorth > 0) { placeBomb(s, p); p.think = 0 }
  else if (canBomb) {
    // Không có gì để phá: tiến về đối thủ gần nhất.
    const far = n => Math.min(...foes.map(f => Math.abs(n.cell % W - f.x) + Math.abs(Math.floor(n.cell / W) - f.y)))
    const next = nodes.filter(n => n.d && isSafe(danger, n.cell)).sort((a, b) => far(a) - far(b) || a.d - b.d)[0]
    if (next && far(next) < far(nodes[0])) p.goal = firstStep(next)
  }
}
