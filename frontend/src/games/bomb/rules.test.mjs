import test from 'node:test'
import assert from 'node:assert/strict'
import { GLIDE, flowNext, LAVA, MOBS, createStage, portalTo, portals, stages, W, H, EMPTY, WALL, CRATE, FUSE, FIRE, ROUND_TIME, SPIRAL, at, cellOf, createRound, placeBomb, move, step } from './rules.mjs'

const DT = 1 / 60
function arena(count = 2) {
  const s = createRound(Array.from({ length: count }, (_, i) => ({ name: 'P' + i, bot: null })), 7)
  s.grid = s.grid.map(c => c === CRATE ? EMPTY : c)
  s.loot = {}
  return s
}
const run = (s, seconds, inputs = []) => { for (let t = 0; t < seconds && !s.over; t += DT) step(s, inputs, DT) }

test('bàn có cột cứng và chừa chỗ trống ở bốn góc', () => {
  const s = createRound([{}, {}, {}, {}], 3)
  assert.equal(s.grid[at(1, 1)], WALL)
  for (const c of [at(0, 0), at(1, 0), at(0, 1), at(W - 1, H - 1), at(W - 2, 0), at(0, H - 2)]) assert.equal(s.grid[c], EMPTY)
  assert.equal(new Set(SPIRAL).size, W * H)
})

test('cột cứng chặn đường và người chơi tự trượt vào làn khi rẽ', () => {
  const s = arena(), p = s.players[0]
  p.x = 1; assert.equal(move(s, p, 'down', 0.1), false)
  p.x = 0.8; assert.equal(move(s, p, 'down', 0.5), true); assert.ok(p.x < 0.8)
})

test('lửa phá thùng, dừng ở thùng đầu tiên và để lại vật phẩm', () => {
  const s = arena(), p = s.players[0]
  s.grid[at(1, 0)] = CRATE; s.grid[at(2, 0)] = CRATE; s.loot[at(1, 0)] = 'fire'
  placeBomb(s, p); p.x = 6; p.y = 6
  run(s, FUSE + 0.05)
  assert.equal(s.grid[at(1, 0)], EMPTY)
  assert.equal(s.grid[at(2, 0)], CRATE)
  assert.deepEqual(s.items, [{ cell: at(1, 0), type: 'fire' }])
})

test('bom nổ dây chuyền và loại cả người đặt', () => {
  const s = arena(3), [p, q] = s.players
  placeBomb(s, p)
  q.x = 2; q.y = 0; placeBomb(s, q); s.bombs[1].fuse = 99
  q.x = 6; q.y = 6
  run(s, FUSE + 0.05)
  assert.equal(s.bombs.length, 0)
  assert.equal(p.alive, false)
  assert.equal(s.over, false)
})

test('khiên đỡ đúng một lần', () => {
  const s = arena(), p = s.players[0]
  p.shield = true; placeBomb(s, p); run(s, FUSE + FIRE + 0.1)
  assert.deepEqual([p.alive, p.shield], [true, false])
  s.time += 2; placeBomb(s, p); run(s, FUSE + 0.1)
  assert.deepEqual([p.alive, s.winner], [false, 1])
})

test('rời ô bom được nhưng không đi xuyên qua lại; có giày thì đá bom', () => {
  const s = arena(), p = s.players[0]
  placeBomb(s, p)
  assert.equal(move(s, p, 'right', 1), true)
  assert.equal(p.x, 1)
  assert.equal(move(s, p, 'left', 0.2), false)
  p.x = 0; p.y = 2; s.bombs[0].cell = at(1, 2); p.kick = true
  move(s, p, 'right', 0.1); run(s, 0.5)
  assert.ok(s.bombs[0].cell > at(3, 2))
})

test('hết giờ tường khép lại và ván luôn kết thúc', () => {
  const s = arena(); s.time = ROUND_TIME
  run(s, 60)
  assert.equal(s.over, true)
})

for (const bot of ['easy', 'medium', 'hard']) test('máy ' + bot + ' phá thùng, hạ nhau và ít tự sát', () => {
  let suicides = 0, kills = 0, wins = 0, time = 0
  for (let seed = 1; seed <= 30; seed++) {
    const s = createRound(Array.from({ length: 4 }, () => ({ bot })), seed * 97)
    const crates = s.grid.filter(c => c === CRATE).length
    for (let i = 0; i < 60 * 200 && !s.over; i++) {
      step(s, [], DT)
      for (const e of s.events) if (e.type === 'die') e.by === e.id ? suicides++ : e.by !== null && kills++
      s.events.length = 0
      for (const p of s.players) if (p.alive) assert.equal(s.grid[cellOf(p)], EMPTY)
    }
    assert.ok(s.over); assert.ok(s.grid.filter(c => c === CRATE).length < crates)
    if (s.winner !== null) wins++
    time += s.time
  }
  assert.ok(suicides < 30, 'tự sát ' + suicides + '/120'); assert.ok(kills > 10)
})

test('máy khó thắng máy dễ nhiều hơn', () => {
  let hard = 0
  for (let seed = 1; seed <= 30; seed++) {
    const s = createRound([{ bot: 'hard' }, { bot: 'easy' }], seed * 31)
    while (!s.over) step(s, [], DT)
    if (s.winner === 0) hard++
  }
  assert.ok(hard >= 20)
})

test('băng trơn: thả phím vẫn trượt, đẩy được bom không cần giày', () => {
  const s = arena(), p = s.players[0]
  s.map = 'ice'
  run(s, 0.2, [{ dir: 'right' }]); const x = p.x
  run(s, 2)
  assert.ok(Math.abs(p.x - x - GLIDE) < 0.15, String(p.x - x))
  const q = s.players[1]
  s.bombs.push({ id: 9, cell: at(5, 0), owner: q.id, range: 1, fuse: 99, slide: null, wait: 0 })
  Object.assign(p, { x: 4, y: 0 }); run(s, 1, [{ dir: 'right' }])
  assert.ok(s.bombs[0].cell > at(6, 0))
})

test('cổng dịch chuyển: vào một bên ra bên kia, không bị hút ngược', () => {
  const s = createRound([{ bot: null }, { bot: null }], 3, { map: 'portal' }), p = s.players[0], [a, b] = portals(s)[0]
  assert.equal(portalTo(s, a), b)
  s.grid = s.grid.map(c => c === CRATE ? EMPTY : c)
  Object.assign(p, { x: a % W, y: Math.floor(a / W) })
  run(s, DT); assert.equal(cellOf(p), b)
  run(s, 0.3); assert.equal(cellOf(p), b)
  Object.assign(p, { x: a % W, y: Math.floor(a / W), ported: -1 })
  s.grid[b] = WALL; run(s, 0.1); assert.equal(cellOf(p), a)
})

test('dung nham lan dần, báo trước rồi mới phủ', () => {
  const s = arena()
  s.map = 'lava'
  run(s, 15.1); assert.equal(s.warm.length, 2); assert.ok(!s.grid.includes(LAVA))
  Object.assign(s.players[0], { x: s.warm[0].cell % W, y: Math.floor(s.warm[0].cell / W) })
  run(s, 3); assert.equal(s.players[0].alive, false); assert.equal(s.winner, 1)
})

test('xuyên thùng, đóng băng và đấu đội', () => {
  const s = createRound([{}, {}, {}, {}].map(() => ({ bot: null })), 5, { teams: true }), [p, mate, foe] = s.players
  s.grid = s.grid.map(c => c === CRATE ? EMPTY : c)
  s.grid[at(1, 0)] = s.grid[at(2, 0)] = CRATE; s.loot = {}
  s.items = [{ cell: 0, type: 'pierce' }]; run(s, DT)
  s.items = [{ cell: 0, type: 'freeze' }]; run(s, DT)
  assert.ok(foe.frozen > s.time && !mate.frozen)
  const x = foe.x; run(s, 0.5, [{}, {}, { dir: 'left' }]); assert.equal(foe.x, x)
  Object.assign(mate, { x: 0, y: 2 }); placeBomb(s, p); Object.assign(p, { x: 6, y: 6 }); run(s, FUSE + 0.1)
  assert.deepEqual([s.grid[at(1, 0)], s.grid[at(2, 0)], mate.alive], [EMPTY, EMPTY, true])
  foe.alive = s.players[3].alive = false; run(s, DT)
  assert.deepEqual([s.over, s.winner], [true, 0])
})

test('phiêu lưu: quái chạm là thua, diệt hết là qua màn', () => {
  for (const stage of stages) {
    const s = createStage({ bot: null }, stage, stage.id * 7, 'portal')
    assert.equal(s.mobs.length, Object.values(stage.mobs).reduce((a, b) => a + b))
    assert.ok(s.mobs.every(m => MOBS[m.kind] && m.x + m.y >= 8))
    run(s, 5); assert.ok(s.mobs.every(m => s.grid[cellOf(m)] !== WALL))
  }
  const s = createStage({ bot: null }, stages[0], 4), p = s.players[0]
  s.mobs = [{ ...s.mobs[0], x: 2, y: 0, frozen: 99, hp: 1 }]
  placeBomb(s, p); Object.assign(p, { x: 0, y: 1 }); s.grid[at(0, 1)] = EMPTY; p.safeUntil = 99
  run(s, FUSE + 0.1); assert.deepEqual([s.over, s.winner], [true, 0])
  const t = createStage({ bot: null }, stages[0], 4)
  Object.assign(t.mobs[0], { x: 0.3, y: 0, goal: null }); run(t, 0.1); assert.equal(t.winner, null); assert.ok(t.over)
})

test('máy chơi được trên mọi bản đồ', () => {
  for (const map of ['portal', 'ice', 'lava', 'flow', 'haunt']) for (let seed = 1; seed < 8; seed++) {
    const s = createRound(Array(4).fill({ bot: 'hard' }), seed, { map, teams: seed % 2 === 0 })
    run(s, 200)
    assert.ok(s.over, map + seed)
  }
})

test('tàu ngầm: tới giờ thì nước đẩy bom trôi tới vật cản', () => {
  const s = arena()
  s.map = 'flow'
  Object.assign(s.players[1], { x: 0, y: 6 })
  s.bombs.push({ id: 9, cell: at(3, 4), owner: 1, range: 1, fuse: 99, slide: null, wait: 0 })
  assert.equal(flowNext(s).dir, 'right')
  run(s, 4.8); assert.equal(s.bombs[0].cell, at(3, 4))
  run(s, 2); assert.equal(s.bombs[0].cell, at(W - 1, 4))
  assert.equal(flowNext(s).dir, 'down')
})

test('nhà ma: thùng hiện ở ô đã báo trước, không đè lên người', () => {
  const s = arena()
  s.map = 'haunt'
  run(s, 10.1); assert.equal(s.warm.length, 3)
  const [a, b] = s.warm.map(w => w.cell)
  Object.assign(s.players[0], { x: a % W, y: Math.floor(a / W) })
  run(s, 3)
  assert.ok(s.players[0].alive && s.grid[a] === EMPTY && s.grid[b] === CRATE)
})
