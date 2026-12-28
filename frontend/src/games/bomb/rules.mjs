// Luật Đặt bom mê cung. Không phụ thuộc giao diện nên bản 2D và 3D dùng chung một ván.
export const W = 13, H = 11
export const EMPTY = 0, WALL = 1, CRATE = 2
export const FUSE = 2.4, FIRE = 0.45, ROUND_TIME = 120, CLOSE_EVERY = 0.35
export const ITEMS = { fire: '🔥', bomb: '💣', shoe: '👟', shield: '🛡️', kick: '🥾' }
export const LIMITS = { range: 7, cap: 6, speed: 6 }
export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
const CORNERS = [[0, 0], [W - 1, H - 1], [W - 1, 0], [0, H - 1]]
const SLIDE = 0.1 // giây cho mỗi ô khi bom bị đá
const EPS = 1e-6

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
export function createRound(players, seed = 1) {
  const s = { seed: seed >>> 0, time: 0, grid: [], loot: {}, items: [], bombs: [], fires: [], closed: 0, over: false, winner: null, events: [], nextId: 1 }
  const free = new Set(CORNERS.flatMap(([x, y]) => [[x, y], [x ? x - 1 : 1, y], [x, y ? y - 1 : 1], [x ? x - 2 : 2, y], [x, y ? y - 2 : 2]].map(c => at(...c))))
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const cell = at(x, y)
    s.grid[cell] = x % 2 && y % 2 ? WALL : !free.has(cell) && random(s) < 0.76 ? CRATE : EMPTY
    if (s.grid[cell] === CRATE && random(s) < 0.45) {
      const n = random(s)
      s.loot[cell] = n < 0.3 ? 'fire' : n < 0.6 ? 'bomb' : n < 0.8 ? 'shoe' : n < 0.91 ? 'shield' : 'kick'
    }
  }
  s.players = players.map((p, id) => ({
    ...p, id, x: CORNERS[id][0], y: CORNERS[id][1], face: CORNERS[id][1] ? 'up' : 'down', moving: false,
    alive: true, speed: 3.6, range: 2, cap: 1, shield: false, kick: false, safeUntil: 0, kills: 0, goal: null, think: 0
  }))
  return s
}

const bombAt = (s, cell) => s.bombs.find(b => b.cell === cell)
const blocked = (s, x, y) => !inside(x, y) || s.grid[at(x, y)] !== EMPTY || Boolean(bombAt(s, at(x, y)))

export function blastCells(s, cell, range) {
  const cx = cell % W, cy = Math.floor(cell / W), out = [cell]
  for (const [dx, dy] of Object.values(DIRS)) for (let n = 1; n <= range; n++) {
    const x = cx + dx * n, y = cy + dy * n
    if (!inside(x, y) || s.grid[at(x, y)] === WALL) break
    out.push(at(x, y))
    if (s.grid[at(x, y)] === CRATE) break
  }
  return out
}

export function placeBomb(s, p) {
  const cell = cellOf(p)
  if (!p.alive || s.over || s.grid[cell] !== EMPTY || bombAt(s, cell) || s.bombs.filter(b => b.owner === p.id).length >= p.cap) return false
  s.bombs.push({ id: s.nextId++, cell, owner: p.id, range: p.range, fuse: FUSE, slide: null, wait: 0 })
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
        if (b && p.kick && !b.slide) { b.slide = [dx, dy]; b.wait = 0; s.events.push({ type: 'kick' }) }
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
    const cells = blastCells(s, b.cell, b.range)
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

// inputs[id] = { dir, bomb }, hoặc danh sách khi phím từ mạng tới dồn (rỗng là chưa tới). Người chơi máy tự tính.
export function step(s, inputs, dt) {
  if (s.over) return s
  s.time += dt
  for (const p of s.players) {
    if (!p.alive) continue
    if (p.bot) driveBot(s, p, dt)
    else {
      for (const input of [inputs[p.id] || {}].flat()) {
        if (input.bomb) placeBomb(s, p)
        p.moving = Boolean(input.dir) && move(s, p, input.dir, p.speed * dt)
      }
    }
    const i = s.items.findIndex(item => item.cell === cellOf(p))
    if (i >= 0) {
      const [{ type, cell }] = s.items.splice(i, 1)
      if (type === 'fire') p.range = Math.min(LIMITS.range, p.range + 1)
      if (type === 'bomb') p.cap = Math.min(LIMITS.cap, p.cap + 1)
      if (type === 'shoe') p.speed = Math.min(LIMITS.speed, p.speed + 0.4)
      if (type === 'shield') p.shield = true
      if (type === 'kick') p.kick = true
      s.events.push({ type: 'item', id: p.id, item: type, cell })
    }
  }
  for (const f of s.fires) f.left -= dt
  s.fires = s.fires.filter(f => f.left > 0)
  for (const b of s.bombs) { b.fuse -= dt; slide(s, b, dt) }
  explode(s)
  for (const p of s.players) {
    const fire = p.alive && s.time >= p.safeUntil && s.fires.find(f => f.cell === cellOf(p))
    if (!fire) continue
    if (p.shield && !s.ghost) {
      p.shield = false
      p.safeUntil = s.time + 1.5
      s.events.push({ type: 'shield', id: p.id })
    } else kill(s, p, fire.owner)
  }
  close(s)
  const alive = s.players.filter(p => p.alive)
  if (alive.length <= 1 && !s.ghost) {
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
  const bombs = [...s.bombs, ...(extra ? [extra] : [])].map(b => ({ cell: b.cell, t: b.fuse, cells: blastCells(s, b.cell, b.range) }))
  for (let changed = true; changed;) {
    changed = false
    for (const a of bombs) for (const b of bombs) if (b.t > a.t && a.cells.includes(b.cell)) { b.t = a.t; changed = true }
  }
  const map = new Map()
  const add = (cell, from, to) => map.has(cell) ? map.get(cell).push([from, to]) : map.set(cell, [[from, to]])
  for (const f of s.fires) add(f.cell, 0, f.left)
  for (const b of bombs) for (const cell of b.cells) add(cell, b.t, b.t + FIRE)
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
    const next = { cell, d: node.d + 1, prev: node }
    seen.set(cell, next)
    queue.push(next)
  }
  return queue
}
const isSafe = (danger, cell) => !danger.has(cell)

function firstStep(node) {
  while (node.prev?.prev) node = node.prev
  return node.cell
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
  const foes = s.players.filter(f => f.alive && f.id !== p.id)
  const canBomb = s.bombs.filter(b => b.owner === p.id).length < p.cap
  const worth = cell => {
    const cells = blastCells(s, cell, p.range)
    return cells.filter(c => s.grid[c] === CRATE).length + foes.filter(f => cells.includes(cellOf(f))).length * level.hunt
  }
  let hereWorth = canBomb ? worth(here) : 0
  if (canBomb) {
    const mine = { cell: here, fuse: FUSE, range: p.range }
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
