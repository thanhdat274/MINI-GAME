// Đồng bộ ván online. Chủ phòng chạy ván thật; khách gửi phím và đoán trước chuyển động của mình,
// rồi khớp lại mỗi khi nhận trạng thái thật. Gói nào cũng tự đủ nên mất hay đến trễ đều không sao.
import { THEMES } from './looks.mjs'
import { DIRS, ally, createRound, step } from './rules.mjs'

export const DT = 1 / 60
// Ván chạy 60 nhịp/giây nhưng màn hình có thể 90 hay 120 hình/giây. Nhớ quãng vừa đi trong nhịp cuối
// để vẽ được vị trí ở giữa hai nhịp, nhờ vậy nhân vật lướt đều. k: phần nhịp đã trôi qua, 0–1.
export function glide(s, run) {
  const old = s.players.map(p => [p.x, p.y])
  run()
  return s.players.map((p, i) => [p.x - old[i][0], p.y - old[i][1]])
}
export const between = (s, drift, k) => !drift.length || k >= 1 ? s : { ...s,
  players: s.players.map((p, i) => ({ ...p, x: p.x - drift[i][0] * (1 - k), y: p.y - drift[i][1] * (1 - k) })) }

export const PAUSE = 4 // giây xem kết quả trước ván sau
const FACES = Object.keys(DIRS), AWAY = 4, MAX_PENDING = 120, KEEP = 1.5
const round4 = n => Math.round(n * 1e4) / 1e4

// Một phím gói thành một số: hướng 0–4, cộng 5 nếu đặt bom.
export const encode = ({ dir, bomb }) => String(FACES.indexOf(dir) + 1 + (bomb ? 5 : 0))
const decode = c => ({ dir: FACES[c % 5 - 1] || null, bomb: c >= 5 })

export const pack = s => ({
  a: [s.seed, round4(s.time), s.closed, s.over ? 1 : 0, s.winner, s.nextId, s.map, s.teams ? 1 : 0], h: s.warm.map(w => [w.cell, round4(w.left)]), g: s.grid.join(''),
  i: s.items.map(i => [i.cell, i.type]), f: s.fires.map(f => [f.cell, f.owner, round4(f.left)]),
  b: s.bombs.map(b => [b.id, b.cell, b.owner, b.range, round4(b.fuse), b.slide, round4(b.wait), +Boolean(b.pierce)]),
  p: s.players.map(p => [round4(p.x), round4(p.y), FACES.indexOf(p.face), +p.moving, +p.alive, round4(p.speed), p.range, p.cap, +p.shield, +p.kick, round4(p.safeUntil), p.kills, p.goal, round4(p.think), p.bot, +p.pierce, round4(p.frozen), round4(p.glide), p.ported])
})
export const unpack = (d, names) => ({
  seed: d.a[0], time: d.a[1], closed: d.a[2], over: Boolean(d.a[3]), winner: d.a[4], nextId: d.a[5], map: d.a[6] ?? null, teams: Boolean(d.a[7]), warm: (d.h || []).map(([cell, left]) => ({ cell, left })), grid: Array.from(d.g, Number), loot: {}, events: [],
  items: d.i.map(([cell, type]) => ({ cell, type })), fires: d.f.map(([cell, owner, left]) => ({ cell, owner, left })),
  bombs: d.b.map(([id, cell, owner, range, fuse, slide, wait, pierce]) => ({ id, cell, owner, range, fuse, slide, wait, pierce: Boolean(pierce) })),
  players: d.p.map(([x, y, face, moving, alive, speed, range, cap, shield, kick, safeUntil, kills, goal, think, bot, pierce, frozen = 0, glide = 0, ported = -1], id) => ({
    id, name: names[id], x, y, face: FACES[face], moving: Boolean(moving), alive: Boolean(alive), speed, range, cap,
    shield: Boolean(shield), kick: Boolean(kick), safeUntil, kills, goal, think, bot, pierce: Boolean(pierce), frozen, glide, ported }))
})

export function createHost({ roster, settings, match, me, seed = () => Math.floor(Math.random() * 2 ** 32) }) {
  const seats = new Map(roster.filter(p => p.pid).map(p => [p.pid, { queue: [], last: 0, credit: 30, low: 0, floor: Infinity, heard: 0 }]))
  let time = 0, eventId = 0, log = [], drift = []
  const g = {
    host: true, s: null, round: 0, count: 0, after: 0, wins: roster.map(() => 0), result: null, finished: false, fresh: [],
    get names() { return roster.map(p => p.name) },
    seat: roster.findIndex(p => p.pid === me),
    tick(input) {
      time += DT
      drift = []
      if (g.count > 0) { g.count -= DT; return }
      if (g.s.over) {
        g.after += DT
        if (g.after > 1.1 && !g.result) {
          const { winner } = g.s
          if (winner !== null) g.wins = g.wins.map((n, id) => ally(g.s, id, winner) ? n + 1 : n)
          g.result = { winner, final: winner !== null && g.wins[winner] >= settings.wins }
        }
        if (g.after > 1.1 + PAUSE) { if (g.result.final) g.finished = true; else next() }
        return
      }
      const inputs = roster.map((p, id) => {
        if (p.pid === me) return input
        const seat = seats.get(p.pid)
        if (!seat) return {}
        // Mất liên lạc thì máy chơi thay, có tín hiệu lại là trả quyền điều khiển.
        const away = time - seat.heard > AWAY, player = g.s.players[id]
        if (away !== Boolean(player.bot)) { player.bot = away ? settings.level : null; player.goal = null; player.think = 0 }
        return take(seat)
      })
      drift = glide(g.s, () => step(g.s, inputs, DT))
      for (const e of g.s.events.splice(0)) { log.push({ n: ++eventId, at: time, e }); g.fresh.push(e) }
      log = log.filter(l => time - l.at < KEEP)
    },
    receive(pid, d) {
      const seat = seats.get(pid)
      if (!seat || d?.m !== match) return
      seat.heard = time
      if (d.r !== g.round || !Number.isInteger(d.n) || typeof d.q !== 'string') return
      for (let i = 0; i < d.q.length && i < MAX_PENDING; i++) {
        const n = d.n + i
        if (n > (seat.queue.at(-1)?.n ?? seat.last) && /[0-9]/.test(d.q[i])) seat.queue.push({ n, ...decode(Number(d.q[i])) })
      }
    },
    packet: () => ({
      m: match, r: g.round, c: round4(Math.max(0, g.count)), w: g.wins, o: g.result, s: pack(g.s),
      k: Object.fromEntries([...seats].map(([pid, seat]) => [pid, seat.last])), e: log.map(l => [l.n, l.e])
    }),
    // Vẽ trên máy chủ phòng: lấy thẳng ván thật.
    show: (dt, k = 1) => between(g.s, drift, k),
    events: () => g.fresh.splice(0)
  }
  // Mỗi nhịp dùng một phím. Hàng đợi luôn thừa thì dùng thêm để đuổi kịp, nhưng tổng số phím không vượt quá thời gian đã trôi.
  function take(seat) {
    const out = []
    seat.credit = Math.min(60, seat.credit + 1)
    seat.floor = Math.min(seat.floor, seat.queue.length)
    if (++seat.low >= 30) { seat.extra = Math.max(0, seat.floor - 2); seat.floor = Infinity; seat.low = 0 }
    let want = 1
    if (seat.extra > 0) { seat.extra--; want = 2 }
    while (want-- && seat.queue.length && seat.credit > 0) {
      const key = seat.queue.shift()
      seat.last = key.n
      seat.credit--
      out.push(key)
    }
    return out
  }
  function next() {
    Object.assign(g, { s: createRound(roster.map(p => ({ name: p.name, bot: p.pid ? null : settings.level })), seed(), { map: THEMES[settings.theme]?.map, teams: settings.teams }), round: g.round + 1, count: 3, after: 0, result: null })
    for (const seat of seats.values()) Object.assign(seat, { queue: [], last: 0, credit: 30, low: 0, floor: Infinity, extra: 0 })
  }
  next()
  return g
}

export function createGuest({ roster, match, me }) {
  const names = roster.map(p => p.name), seat = roster.findIndex(p => p.pid === me)
  let pending = [], n = 0, lastEvent = 0, queue = [], clock = 0, stamp = -1, live = null, drift = [0, 0]
  const shown = new Map(), heard = new Map(), off = { x: 0, y: 0 }
  // Sự kiện có thể đến hai lần: một từ bản đoán trước, một từ chủ phòng.
  function tell(e) {
    const key = [e.type, e.cell ?? '', e.id ?? ''].join()
    if (clock - (heard.get(key) ?? -9) > 0.7) queue.push(e)
    heard.set(key, clock)
  }
  function advance(key) {
    step(live, roster.map((_, id) => id === seat ? decode(Number(key)) : []), DT)
    for (const e of live.events.splice(0)) tell(e)
  }
  const g = {
    host: false, s: null, seat, names, round: 0, count: 3, wins: roster.map(() => 0), result: null, finished: false, silent: 0,
    tick(input) {
      clock += DT
      g.silent += DT
      drift = [0, 0]
      if (g.count > 0) { g.count = Math.max(g.s ? 0.01 : 3, g.count - DT); return }
      if (!live || g.s.over || pending.length >= MAX_PENDING) return
      const key = encode(input)
      n++
      pending.push(key)
      drift = glide(live, () => advance(key))[seat] || drift
    },
    receive(_, d) {
      if (d?.m !== match || !d.s) return
      const time = d.r * 1000 + d.s.a[1] - d.c
      if (time < stamp) return // Gói cũ đến trễ.
      stamp = time
      g.silent = 0
      if (d.r !== g.round) { g.round = d.r; pending = []; n = 0; live = null; shown.clear(); off.x = off.y = 0 }
      // Chỉ giữ các phím chủ phòng chưa dùng tới.
      const left = n - (d.k[me] ?? n)
      pending = left > 0 ? pending.slice(-left) : []
      const before = live?.players[seat]
      g.s = unpack(d.s, names)
      live = unpack(d.s, names)
      live.ghost = true
      Object.assign(g, { wins: d.w, result: d.o, count: d.c })
      for (const [id, e] of d.e) if (id > lastEvent) { lastEvent = id; tell(e) }
      if (!live.over) for (const key of pending) advance(key)
      const now = live.players[seat]
      if (before && now) {
        off.x += before.x - now.x; off.y += before.y - now.y
        if (Math.hypot(off.x, off.y) > 1.5) off.x = off.y = 0
      }
    },
    packet: () => ({ m: match, r: g.round, n: n - pending.length + 1, q: pending.join('') }),
    // Trạng thái để vẽ: mình theo bản đoán trước, người khác trượt mượt tới vị trí mới nhất.
    show(dt, k = 1) {
      if (!live) return null
      const fade = Math.exp(-dt * 12), ease = 1 - Math.exp(-dt * 16)
      off.x *= fade; off.y *= fade
      return { ...live, players: live.players.map(p => {
        if (p.id === seat) return { ...p, x: p.x + off.x - drift[0] * (1 - k), y: p.y + off.y - drift[1] * (1 - k) }
        const old = shown.get(p.id), near = old && Math.hypot(old.x - p.x, old.y - p.y) < 2.5
        const spot = near ? { x: old.x + (p.x - old.x) * ease, y: old.y + (p.y - old.y) * ease } : { x: p.x, y: p.y }
        shown.set(p.id, spot)
        return { ...p, ...spot, moving: p.moving || Boolean(near) && Math.hypot(spot.x - p.x, spot.y - p.y) > 0.04 }
      }) }
    },
    events: () => queue.splice(0),
    spot: () => live && { x: live.players[seat].x, y: live.players[seat].y, waiting: pending.length }
  }
  return g
}
