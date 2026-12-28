import test from 'node:test'
import assert from 'node:assert/strict'
import { DRUM, LEVELS, isOver } from './rules.mjs'
import { createGuest, createHost, unpack, pack } from './online.mjs'
import { pilot } from './pilot.mjs'

const roster = [{ pid: 'a', name: 'An' }, { pid: 'b', name: 'Bo' }], settings = { mode: 'campaign', level: 'easy' }
const pair = more => { const base = { roster, settings, match: 1 }; return [createHost({ ...base, me: 'a', seed: 3, ...more }), createGuest({ ...base, me: 'b' })] }
// Chạy hai máy, gói đi trễ `lag` nhịp và rơi một phần.
function link(host, guest, seconds, { lag = 4, lose = 0, keyA = {}, keyB = {} } = {}) {
  const wire = []
  let big = 0, dice = 1
  const luck = () => (dice = dice * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < seconds * 60; i++) {
    host.tick(typeof keyA === 'function' ? keyA(host.s) : keyA)
    guest.tick(typeof keyB === 'function' ? guest.s ? keyB(guest.s) : {} : keyB)
    const post = (to, pid, packet) => { const text = JSON.stringify(packet); if (packet) { big = Math.max(big, text.length); if (luck() >= lose) wire.push([i + lag + Math.floor(luck() * 3), () => to.receive(pid, JSON.parse(text))]) } }
    if (i % 3 === 0) post(guest, 'a', host.packet())
    if (i % 2 === 0) post(host, 'b', guest.packet())
    for (let n = wire.length - 1; n >= 0; n--) if (wire[n][0] <= i) wire.splice(n, 1)[0][1]()
  }
  return big
}

test('chơi hết ván qua mạng trễ và rớt gói, hai máy cùng kết quả', () => {
  const [host, guest] = pair(), key = id => s => pilot(s)(s.ships[id])
  let big = 0
  for (let i = 0; i < 120 && !(isOver(host.s) && isOver(guest.s)); i++) big = Math.max(big, link(host, guest, 5, { lose: .15, keyA: key(0), keyB: key(1) }))
  assert.ok(isOver(host.s))
  assert.deepEqual([guest.s.phase, guest.s.score, guest.s.cleared], [host.s.phase, host.s.score, host.s.cleared])
  assert.ok(host.s.ships[1].kills > 0)
  assert.ok(big < 12000, 'gói lớn nhất ' + big)
  console.log('gói lớn nhất', big, 'ký tự, kết thúc', host.s.phase, 'đợt', host.s.cleared)
})

test('nón của khách theo tay khách, chủ phòng thấy đúng chỗ', () => {
  const [host, guest] = pair()
  link(host, guest, 5, { keyB: { to: { x: 100, y: 400 } } })
  assert.ok(Math.abs(host.s.ships[1].x - 100) < 2 && Math.abs(host.s.ships[1].y - 400) < 2)
})

test('khách trúng một lần chỉ mất một mạng dù gói gửi lặp', () => {
  const [host, guest] = pair()
  link(host, guest, 7.5); host.s.ships.forEach(p => { p.safe = 0 }); host.s.foes = [{ id: 9999, type: 'cock', x: 60, y: 100, r: 22, hp: 99, max: 99, look: 0, move: 'fall', a: 0, spin: 0, vx: 0, vy: 0, flash: 0 }]; host.s.cornClock = 99
  const p = host.s.ships[1], before = p.lives
  host.s.corn = [{ id: 9998, kind: 'corn', x: p.x, y: p.y, vx: 0, vy: 0, r: 7, fuse: 0 }]
  link(host, guest, 1.5)
  assert.equal(p.lives, before - 1)
})

test('trống hội của khách đánh đúng một lần', () => {
  const [host, guest] = pair()
  link(host, guest, 7); host.s.ships[1].drum = DRUM
  link(host, guest, .5)
  let beats = 0
  for (let i = 0; i < 8; i++) { link(host, guest, .1, { keyB: { drum: true } }); beats += host.events().filter(e => e.type === 'drum').length }
  assert.equal(beats, 1)
})

test('một người tạm dừng thì cả hai dừng, bỏ tạm dừng thì chạy tiếp', () => {
  const [host, guest] = pair()
  link(host, guest, 5); guest.paused = true; link(host, guest, .5)
  const t = host.s.t
  link(host, guest, 1)
  assert.equal(host.s.t, t); assert.equal(host.pausedBy(), 'b')
  guest.paused = false; link(host, guest, 1); assert.equal(host.s.t, t) // Đếm lại 2 giây.
  link(host, guest, 2); assert.ok(host.s.t > t); assert.equal(guest.pausedBy(), null)
})

test('khách mất mạng thì nón đứng ngoài, vào lại từ trang mới thì chơi tiếp', () => {
  const [host, guest] = pair()
  link(host, guest, 5)
  for (let i = 0; i < 300; i++) host.tick({})
  assert.equal(host.s.ships[1].away, true)
  const back = createGuest({ roster, settings, match: 1, me: 'b' })
  host.s.ships[1].safe = 9 // Khỏi bị trúng giữa chừng.
  link(host, back, 1, { keyB: { to: { x: 90, y: 500 } } })
  assert.equal(host.s.ships[1].away, false); assert.ok(Math.abs(host.s.ships[1].x - 90) < 2)
  assert.equal(host.s.ships[1].lives <= LEVELS.easy.lives, true)
  assert.ok(guest)
})

test('chủ phòng tải lại trang thì chơi tiếp ván đang dở, khách theo được', () => {
  const [host, guest] = pair()
  link(host, guest, 12, { keyA: { fire: true } })
  const again = createHost({ roster, settings, match: 1, me: 'a', saved: JSON.parse(host.save()) })
  const { wave, score } = host.s
  link(again, guest, 4.5)
  assert.ok(again.s.t > host.s.t); assert.ok(guest.s.wave >= wave && guest.s.score >= score); assert.ok(Math.abs(guest.s.t - again.s.t) < .3)
})

test('biểu cảm tới được máy kia, đóng gói rồi mở ra giữ đủ vật', () => {
  const [host, guest] = pair()
  link(host, guest, 5); guest.events()
  host.emote(2); guest.emote(4); link(host, guest, .5)
  assert.deepEqual(guest.events().filter(e => e.type === 'emote').map(e => [e.id, e.face]), [[0, 2], [1, 4]])
  const s = unpack(JSON.parse(JSON.stringify(pack(host.s))), settings)
  for (const list of ['foes', 'corn', 'shots', 'drops', 'ships']) assert.equal(s[list].length, host.s[list].length)
})
