import test from 'node:test'
import assert from 'node:assert/strict'
import { DT, createGuest, createHost, pack, unpack } from './online.mjs'
import { CRATE, EMPTY, createRound, step } from './rules.mjs'

const settings = { wins: 1, level: 'medium', bots: 0 }
const roster = [{ pid: 'a', name: 'An' }, { pid: 'b', name: 'Bo' }]
function rand(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647 }

// Mạng giả: trễ, xê dịch, mất gói, đảo thứ tự. Gói đi qua JSON như thật.
function play({ delay, jitter, loss, every, seconds, keys, list = roster, ready = () => {} }) {
  const r = rand(5), host = createHost({ roster: list, settings, match: 1, me: 'a', seed: () => 9 })
  const guest = createGuest({ roster: list, match: 1, me: 'b' })
  ready(host)
  let wire = [], jumps = [], last = null, gap = 0
  const send = (to, d, t) => { if (r() >= loss) wire.push({ at: t + delay + r() * jitter, to, d: JSON.stringify(d) }) }
  for (let i = 0; i < seconds * 60; i++) {
    const t = i * DT
    for (const m of wire.filter(m => m.at <= t)) m.to === 'h' ? host.receive('b', JSON.parse(m.d)) : guest.receive('a', JSON.parse(m.d))
    wire = wire.filter(m => m.at > t)
    host.tick({})
    guest.tick(keys(i, guest) || {})
    if (i % every === 0) { send('g', host.packet(), t); send('h', guest.packet(), t) }
    const p = guest.show(DT)?.players[1]
    if (p && guest.count <= 0 && p.alive) {
      if (last) jumps.push(Math.hypot(p.x - last.x, p.y - last.y))
      last = { x: p.x, y: p.y }
    } else last = null
    gap = guest.spot()?.waiting ?? 0
  }
  return { host, guest, jumps, gap }
}
const clear = host => { host.s.grid = host.s.grid.map(c => c === CRATE ? EMPTY : c); host.s.loot = {} }
const walk = i => ({ dir: ['left', 'up', 'right', 'down'][Math.floor(i / 50) % 4] })

test('đóng gói rồi mở ra vẫn là ván đó', () => {
  const s = createRound([{ name: 'x', bot: 'hard' }, { name: 'y', bot: 'hard' }], 4)
  for (let i = 0; i < 600; i++) step(s, [], DT)
  const d = JSON.stringify(pack(s)), back = unpack(JSON.parse(d), ['x', 'y'])
  assert.deepEqual(JSON.parse(JSON.stringify(pack(back))), JSON.parse(d))
  assert.ok(d.length < 4000)
})

for (const [name, net] of Object.entries({
  'mạng tốt': { delay: 0.03, jitter: 0.01, loss: 0, every: 3 },
  'mạng 4G trễ và mất gói': { delay: 0.09, jitter: 0.06, loss: 0.15, every: 3 },
  'đi vòng qua máy chủ': { delay: 0.2, jitter: 0.1, loss: 0, every: 10 }
})) test('khách đi mượt và khớp với chủ phòng: ' + name, () => {
  const { host, guest, jumps, gap } = play({ ...net, seconds: 12, ready: clear, keys: i => i < 560 ? walk(i) : {} })
  const real = host.s.players[1], spot = guest.spot()
  assert.ok(Math.hypot(real.x - spot.x, real.y - spot.y) < 0.01, 'lệch vị trí')
  const far = jumps.reduce((a, b) => a + b, 0)
  assert.ok(far > 6, 'phải đã di chuyển: ' + far)
  assert.ok(Math.max(...jumps) < 0.25, 'giật ' + Math.max(...jumps))
  assert.ok(gap < 60, 'dồn phím ' + gap)
})

test('khách đặt bom: hiện ngay trên máy mình, nổ và chết do chủ phòng quyết định', () => {
  const seen = []
  const { host, guest } = play({ delay: 0.08, jitter: 0.03, loss: 0.1, every: 3, seconds: 9, ready: clear, keys: (i, g) => {
    seen.push(...g.events().map(e => e.type))
    return i === 230 ? { bomb: true } : {}
  } })
  assert.equal(host.s.players[1].alive, false)
  assert.deepEqual(guest.result, { winner: 0, final: true })
  for (const type of ['place', 'boom', 'die']) assert.equal(seen.filter(t => t === type).length, 1, type)
})

test('khách mất mạng thì máy chơi thay, có mạng lại thì trả quyền', () => {
  const host = createHost({ roster, settings, match: 1, me: 'a', seed: () => 9 })
  for (let i = 0; i < 60 * 5; i++) host.tick({})
  assert.equal(host.s.players[1].bot, 'medium')
  host.receive('b', { m: 1, r: 1, n: 1, q: '0' }); host.tick({})
  assert.equal(host.s.players[1].bot, null)
})

test('gửi dồn phím không giúp chạy nhanh hơn', () => {
  const host = createHost({ roster, settings, match: 1, me: 'a', seed: () => 9 })
  clear(host); host.count = 0
  for (let i = 0; i < 60; i++) { host.receive('b', { m: 1, r: 1, n: i * 100 + 1, q: '3'.repeat(100) }); host.tick({}) }
  assert.ok(12 - host.s.players[1].x < 3.6 * 1.6)
})

test('hết ván thì sang ván mới, đủ ván thì kết thúc', () => {
  const host = createHost({ roster, settings: { ...settings, wins: 2 }, match: 1, me: 'a', seed: () => 9 })
  const guest = createGuest({ roster, match: 1, me: 'b' })
  for (let i = 0; i < 60 * 40 && !host.finished; i++) {
    if (host.count <= 0 && host.s.players[1].alive && !host.s.over) host.s.players[1].alive = false
    host.tick({}); guest.receive('a', JSON.parse(JSON.stringify(host.packet())))
  }
  assert.ok(host.finished)
  assert.equal(guest.round, 2)
  assert.deepEqual(guest.wins, [2, 0])
})
