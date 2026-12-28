import test from 'node:test'
import assert from 'node:assert/strict'
import { W, H, EMPTY, WALL, CRATE, FUSE, FIRE, ROUND_TIME, SPIRAL, at, cellOf, createRound, placeBomb, move, step } from './rules.mjs'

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
