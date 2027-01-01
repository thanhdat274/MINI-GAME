// Đồng bộ ván hai người online. Chủ phòng chạy ván thật. Khách tự lái tàu của mình và tự báo khi trúng,
// nên thấy sao thì tính vậy dù mạng chậm. Gói nào cũng tự đủ nên mất hay đến trễ đều không sao.
import { DT, WEAPONS, bumped, createGame, gameOf, isOver, steer, step, strike } from './rules.mjs'

const AWAY = 4, KEEP = 1.2, NEAR = 70
const PHASES = ['intro', 'fight', 'clear', 'over', 'won'], FOES = ['cock', 'hen', 'chick', 'rock', 'boss']
const EGGS = ['egg', 'bomb', 'bit'], DROPS = ['leg', 'power', 'ion', 'fan', 'beam', 'heart'], GUNS = Object.keys(WEAPONS)
const SIZES = { egg: 7, bomb: 10, bit: 7 }
const QUIET = ['shot', 'hit'] // Mỗi máy tự kêu, khỏi gửi.
const n0 = Math.round, n2 = n => Math.round(n * 100) / 100
const spot = o => [o.id, n0(o.x), n0(o.y), n0(o.vx), n0(o.vy)]
const unspot = ([id, x, y, vx, vy]) => ({ id, x, y, vx, vy, ox: 0, oy: 0 })

export const pack = s => ({
  a: [PHASES.indexOf(s.phase), n2(s.t), s.wave, s.cleared, s.score, s.kills, s.chain, s.best],
  f: s.foes.map(f => [...spot(f), FOES.indexOf(f.type), n0(f.r), Math.ceil(f.hp / f.max * 100), f.look || 0, (f.big ? 1 : 0) + (f.disc ? 2 : 0) + (f.flash > 0 ? 4 : 0)]),
  q: s.shots.map(o => [...spot(o), GUNS.indexOf(o.kind)]), c: s.eggs.map(o => [...spot(o), EGGS.indexOf(o.kind)]),
  d: s.drops.map(o => [...spot(o), DROPS.indexOf(o.kind)]), r: s.rings.map(o => [...spot(o), n0(o.r)]),
  p: s.ships.map(p => [n0(p.x), n0(p.y), n2(p.lean), p.lives, GUNS.indexOf(p.weapon), p.power, p.legs, p.rockets, n2(p.down), n2(p.safe), +p.alive, +p.away, p.kills])
})
export const unpack = (d, settings) => ({
  ...gameOf(settings), phase: PHASES[d.a[0]], t: d.a[1], wave: d.a[2], cleared: d.a[3], score: d.a[4], kills: d.a[5], chain: d.a[6], best: d.a[7],
  foes: d.f.map(o => ({ ...unspot(o), type: FOES[o[5]], r: o[6], hp: o[7], max: 100, look: o[8], big: Boolean(o[9] & 1), disc: Boolean(o[9] & 2), flash: o[9] & 4 ? .06 : 0 })),
  shots: d.q.map(o => ({ ...unspot(o), kind: GUNS[o[5]] })), eggs: d.c.map(o => ({ ...unspot(o), kind: EGGS[o[5]], r: SIZES[EGGS[o[5]]] })),
  drops: d.d.map(o => ({ ...unspot(o), kind: DROPS[o[5]] })), rings: d.r.map(o => ({ ...unspot(o), r: o[5] })),
  ships: d.p.map(([x, y, lean, lives, weapon, power, legs, rockets, down, safe, alive, away, kills], id) => ({ id, x, y, lean, lives, weapon: GUNS[weapon], power, legs, rockets, down, safe, alive: Boolean(alive), away: Boolean(away), kills, ox: 0, oy: 0 }))
})

// saved: ván đang dở khi chủ phòng tải lại trang.
export function createHost({ roster, settings, match, me, saved, seed = Math.floor(Math.random() * 2 ** 31) }) {
  const s = saved || createGame({ seed, ...gameOf(settings), players: roster.length })
  const seat = roster.findIndex(p => p.pid === me)
  const seats = new Map(roster.map((p, id) => [p.pid, { id, heard: 0, last: null, got: saved ? null : [0, 0, 0], rocket: false, paused: false }]).filter(([pid]) => pid !== me))
  s.ships.forEach(p => { p.remote = p.id !== seat })
  let time = 0, eventId = 0, log = [], fresh = [], held = false
  const tell = e => { fresh.push(e); if (!QUIET.includes(e.type)) log.push([++eventId, time, e]) }
  const g = {
    host: true, seat, paused: false, count: 3, after: 0,
    get s() { return s },
    pausedBy: () => g.paused ? me : [...seats].find(([, o]) => o.paused && time - o.heard < AWAY)?.[0] || null,
    tick(key) {
      time += DT
      log = log.filter(([, at]) => time - at < KEEP)
      if (isOver(s)) { g.after += DT; return }
      if (g.pausedBy()) { held = true; return }
      if (held) { held = false; g.count = Math.max(g.count, 2) } // Hết tạm dừng thì đếm lại cho kịp chuẩn bị.
      if (g.count > 0) { g.count = Math.max(0, g.count - DT); return }
      const inputs = []
      inputs[seat] = key
      for (const o of seats.values()) {
        const p = s.ships[o.id]
        p.away = time - o.heard > AWAY
        inputs[o.id] = o.last && !p.away ? { to: { x: o.last.x, y: o.last.y }, fire: o.last.f, rocket: o.rocket } : {}
        o.rocket = false
      }
      step(s, inputs)
      s.events.splice(0).forEach(tell)
    },
    receive(pid, d) {
      const o = seats.get(pid)
      if (!o || d?.m !== match || ![d.x, d.y].every(Number.isFinite) || !Array.isArray(d.n)) return
      o.heard = time
      // Chủ phòng vừa tải lại trang thì lấy số đếm của khách làm mốc.
      if (!o.got) o.got = d.n.map(Number)
      if (d.t < (o.last?.t ?? 0) && o.last.c === d.c) return // Gói cũ đến trễ.
      o.last = d
      o.paused = Boolean(d.z)
      const [hits, rockets, faces] = d.n.map(Number)
      if (hits > o.got[0]) { o.got[0] = hits; if (!isOver(s)) { strike(s, s.ships[o.id]); s.events.splice(0).forEach(tell) } }
      if (rockets > o.got[1]) { o.got[1] = rockets; o.rocket = true }
      if (faces > o.got[2]) { o.got[2] = faces; tell({ type: 'emote', id: o.id, face: d.i | 0 }) }
    },
    emote(face) { tell({ type: 'emote', id: seat, face }) },
    packet: () => ({ m: match, t: n2(time), c: n2(g.count), z: g.pausedBy(), s: pack(s), k: Object.fromEntries([...seats].map(([pid, o]) => [pid, o.got])),
      e: log.map(([id, , { x, y, ...e }]) => [id, x === undefined ? e : { ...e, x: n0(x), y: n0(y) }]) }),
    show: () => s,
    events: () => fresh.splice(0),
    save: () => JSON.stringify({ ...s, events: [] })
  }
  return g
}

export function createGuest({ roster, settings, match, me }) {
  const seat = roster.findIndex(p => p.pid === me), page = Math.floor(Math.random() * 1e9)
  let live = null, stamp = -1, clock = 0, lastEvent = 0, queue = [], sent = [0, 0, 0], got = null, firing = false, face = 0, holder = null
  const g = {
    host: false, seat, paused: false, count: 3, silent: 0,
    get s() { return live },
    pausedBy: () => g.paused ? me : holder,
    tick(key) {
      clock += DT
      g.silent += DT
      firing = Boolean(key.fire)
      if (!live || isOver(live) || g.pausedBy()) return
      if (g.count > 0) { g.count = Math.max(0, g.count - DT); return }
      const p = live.ships[seat]
      if (g.silent < .4) { // Chờ gói sau thì mọi vật bay tiếp theo đà cũ.
        for (const list of [live.foes, live.shots, live.eggs, live.drops]) for (const o of list) { o.x += o.vx * DT; o.y += o.vy * DT; o.ox *= .88; o.oy *= .88; if (o.flash > 0) o.flash -= DT }
        for (const ring of live.rings) if (ring.r) ring.r += 760 * DT; else { ring.x += ring.vx * DT; ring.y += ring.vy * DT }
        for (const o of live.ships) { o.ox *= .8; o.oy *= .8 }
      }
      if (!p.alive || p.down) return
      steer(p, key, DT)
      p.safe = Math.max(0, p.safe - DT)
      if (key.rocket && p.rockets > 0 && live.phase === 'fight' && sent[1] === got[1]) sent[1]++
      if (!p.safe && sent[0] === got[0] && g.silent < .4 && bumped(live, p)) sent[0]++
    },
    receive(_, d) {
      if (d?.m !== match || !d.s) return
      if (d.t < stamp && stamp - d.t < 5) return // Gói cũ đến trễ. Lùi nhiều là chủ phòng vừa tải lại trang.
      if (stamp - d.t >= 5) lastEvent = 0
      stamp = d.t
      g.silent = 0
      const old = live, next = unpack(d.s, settings)
      const first = !got
      if (d.k[me]) { got = d.k[me]; if (first) sent = [...got] }
      got ||= [0, 0, 0]
      if (old) {
        for (const list of ['foes', 'shots', 'eggs', 'drops']) {
          const before = new Map(old[list].map(o => [o.id, o]))
          for (const o of next[list]) { const b = before.get(o.id); if (b) slide(o, b) }
        }
        next.ships.forEach((p, id) => {
          const b = old.ships[id]
          if (id !== seat) slide(p, b)
          else if (p.alive && !p.down && b.alive && !b.down) Object.assign(p, { x: b.x, y: b.y, lean: b.lean }) // Tàu của mình do mình lái.
        })
      }
      live = next
      g.count = d.c
      holder = d.z === me ? null : d.z
      for (const [id, e] of d.e) if (id > lastEvent) { lastEvent = id; if (old) queue.push(e) }
    },
    emote(n) { face = n; sent[2]++ },
    packet: () => {
      const p = live?.ships[seat]
      return p && { m: match, t: n2(clock), c: page, x: n0(p.x), y: n0(p.y), f: firing && !isOver(live), n: sent, i: face, z: g.paused }
    },
    show: () => live && { ...live, ...Object.fromEntries(['foes', 'shots', 'eggs', 'drops', 'ships'].map(list => [list, live[list].map(o => o.ox || o.oy ? { ...o, x: o.x + o.ox, y: o.y + o.oy } : o)])) },
    events: () => queue.splice(0)
  }
  // Vị trí mới lệch chỗ đang vẽ thì trượt dần tới, không nhảy.
  function slide(o, b) {
    const dx = b.x + b.ox - o.x, dy = b.y + b.oy - o.y
    if (Math.hypot(dx, dy) < NEAR) { o.ox = dx; o.oy = dy }
  }
  return g
}
