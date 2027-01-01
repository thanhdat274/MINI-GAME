import test from 'node:test'
import assert from 'node:assert/strict'
import { ALL_WAVES, DT, H, LEGS, LEVELS, MAX_ROCKETS, MAX_POWER, W, bumped, createGame, isBoss, isOver, outcomeOf, shotsFor, step, strike, timesOf, waveTitle, WEEKLY } from './rules.mjs'
import { pilot } from './pilot.mjs'

const run = (s, seconds, key = () => ({})) => { for (let i = 0; i < seconds * 60 && !isOver(s); i++) step(s, s.ships.map(key)) }
const alone = options => { const s = createGame(options); s.phase = 'fight'; s.eggClock = 99; s.ships.forEach(p => { p.safe = 0 }); return s }
const bird = more => ({ id: 900, type: 'cock', x: 200, y: 200, r: 22, hp: 1, max: 1, look: 0, move: 'fall', vx: 0, vy: 0, a: 0, spin: 0, flash: 0, ...more })
test('cùng hạt giống và cùng phím thì ván giống hệt', () => {
  const a = createGame({ seed: 7 }), b = createGame({ seed: 7 })
  for (const s of [a, b]) run(s, 20, pilot(s))
  assert.deepEqual(a, b)
})

test('mỗi chặng có bốn đợt gà rồi tới trùm', () => {
  const s = createGame(), bosses = []
  for (s.wave = 0; s.wave < ALL_WAVES; s.wave++) if (isBoss(s)) bosses.push(waveTitle(s).main)
  assert.deepEqual(bosses, ['Gà Vệ Tinh', 'Song Kê Sao Chổi', 'Gà Mẹ Trạm Ấp', 'Nữ Hoàng Lông Vũ', 'Gà Máy Hố Đen'])
})

test('tàu không ra khỏi bàn, đi chéo không nhanh hơn', () => {
  const s = createGame()
  const from = { ...s.ships[0] }
  step(s, [{ x: 1, y: -1 }])
  assert.ok(Math.abs(Math.hypot(s.ships[0].x - from.x, s.ships[0].y - from.y) - 370 * DT) < 1e-6)
  for (let i = 0; i < 300; i++) step(s, [{ to: { x: 9999, y: 9999 } }])
  assert.deepEqual([s.ships[0].x, s.ships[0].y], [W - 26, H - 34])
})

test('trúng trứng mất mạng, giảm sức mạnh, đứt chuỗi rồi được bất tử một lúc', () => {
  const s = alone(), p = s.ships[0]
  s.foes.push(bird()); p.power = 3; s.chain = 30
  s.eggs.push({ id: 1, x: p.x, y: p.y, vx: 0, vy: 0, r: 7, kind: 'egg', fuse: 0 })
  step(s, [{}])
  assert.deepEqual([p.lives, p.power, s.chain, s.eggs.length], [LEVELS.medium.lives - 1, 2, 0, 0])
  run(s, 1.2)
  assert.ok(p.safe > 2 && !p.down)
  strike(s, p)
  assert.equal(p.lives, LEVELS.medium.lives - 1)
})

test('chuỗi hạ gà nhân điểm, tối đa năm lần', () => {
  const kill = chain => { const s = alone({ level: 'easy' }); s.chain = chain; s.foes.push(bird(), bird({ id: 901, x: 60 })); s.shots.push({ id: 5, x: 200, y: 205, vx: 0, vy: 0, r: 5, dmg: 1, owner: 0, kind: 'ion' }); step(s, [{}]); return s.score }
  assert.deepEqual([kill(0), kill(23), kill(500)], [100, 300, 500])
})

test('trứng nổ bung thành năm mảnh, thiên thạch to vỡ thành hai', () => {
  const s = alone()
  s.foes.push(bird({ x: 40 }), bird({ id: 901, type: 'rock', big: true, r: 27, max: 3 }))
  s.eggs.push({ id: 1, x: 400, y: 200, vx: 0, vy: 0, r: 10, kind: 'bomb', fuse: .01 })
  s.shots.push({ id: 5, x: 200, y: 205, vx: 0, vy: 0, r: 5, dmg: 1, owner: 0, kind: 'ion' })
  step(s, [{}]); step(s, [{}])
  assert.equal(s.eggs.filter(c => c.kind === 'bit').length, 5)
  assert.deepEqual(s.foes.filter(f => f.type === 'rock').map(f => f.big), [false, false])
})

test('tên lửa bay lên rồi nổ, xóa trứng và làm đau cả đàn', () => {
  const s = alone(), p = s.ships[0]
  s.foes.push(bird({ hp: 99, max: 99 }))
  s.eggs.push({ id: 1, x: 100, y: 300, vx: 0, vy: 0, r: 7, kind: 'egg', fuse: 0 })
  p.rockets = 0
  step(s, [{ rocket: true }]); assert.equal(s.rings.length, 0)
  p.rockets = 2
  step(s, [{ rocket: true }]); run(s, .3)
  assert.deepEqual([p.rockets, s.eggs.length, s.foes[0].hp], [1, 1, 99])
  run(s, .7)
  assert.equal(s.eggs.length, 0); assert.ok(s.foes[0].hp < 99)
})

test('đủ 25 đùi gà được một tên lửa, có trần', () => {
  const s = alone(), p = s.ships[0]; s.foes.push(bird())
  const eat = n => { for (let i = 0; i < n; i++) { s.drops.push({ id: 100 + i, kind: 'leg', x: p.x, y: p.y, vx: 0, vy: 0, r: 12, hops: 0 }); step(s, [{}]) } }
  eat(LEGS - 1); assert.deepEqual([p.legs, p.rockets], [LEGS - 1, 1])
  eat(1); assert.deepEqual([p.legs, p.rockets], [0, 2])
  p.rockets = MAX_ROCKETS; eat(LEGS + 5); assert.deepEqual([p.legs, p.rockets], [LEGS - 1, MAX_ROCKETS])
})

test('đùi gà nảy ở đáy vài lần rồi mới mất', () => {
  const s = alone(); s.foes.push(bird({ x: 40 }))
  s.ships[0].x = 60; s.drops.push({ id: 5, kind: 'leg', x: 400, y: 500, vx: 0, vy: 0, r: 12, hops: 0 })
  const leg = s.drops[0]
  run(s, 2); assert.ok(leg.hops >= 1 && s.drops.length === 1)
  run(s, 6); assert.equal(leg.hops, 4); assert.equal(s.drops.length, 0)
})

test('tia xuyên trúng cả hàng, mỗi con một lần', () => {
  const s = alone(); s.foes.push(bird({ y: 300, hp: 50, max: 50 }), bird({ id: 901, y: 200, hp: 50, max: 50 }))
  s.shots.push({ id: 5, x: 200, y: 400, vx: 0, vy: -1100, r: 8, dmg: 2, owner: 0, kind: 'beam', hit: [] })
  run(s, .3)
  assert.deepEqual(s.foes.map(f => f.hp), [48, 48])
})

test('đợt lao cảm tử có gà lao xuống rồi quay lại đội hình', () => {
  const s = createGame({ level: 'easy' }); s.wave = 3; s.clock = 0
  let dives = 0, back = false
  for (let i = 0; i < 60 * 20; i++) { s.ships[0].safe = 9; step(s, [{}]); dives += s.events.splice(0).filter(e => e.type === 'dive').length; back ||= s.foes.some(f => !f.dash && f.sy === -60) }
  assert.ok(dives > 5 && back); assert.equal(s.foes.length, 21)
})

test('hết mạng thì đồng đội qua đợt sẽ cứu, một mình thì hết ván', () => {
  const two = alone({ players: 2 })
  two.ships[1].lives = 1; strike(two, two.ships[1])
  assert.equal(two.ships[1].alive, false)
  run(two, 1.6)
  assert.deepEqual([two.wave, two.ships[1].alive, two.ships[1].lives], [1, true, 1])
  const one = alone(); one.foes.push(bird()); one.ships[0].lives = 1; strike(one, one.ships[0]); step(one, [{}])
  assert.equal(one.phase, 'over')
})

test('người vắng mặt không bị trúng và không giữ ván sống một mình', () => {
  const s = alone({ players: 2 }); s.foes.push(bird()); s.ships[1].away = true
  s.eggs.push({ id: 1, x: s.ships[1].x, y: s.ships[1].y, vx: 0, vy: 0, r: 7, kind: 'egg', fuse: 0 })
  step(s, [{}, { fire: true }])
  assert.equal(s.ships[1].lives, LEVELS.medium.lives); assert.equal(s.shots.length, 0)
  s.ships[0].lives = 1; strike(s, s.ships[0]); step(s, [{}, {}])
  assert.equal(s.phase, 'over')
})

test('người chơi từ xa tự báo khi trúng', () => {
  const s = alone({ players: 2 }), p = s.ships[1]; s.foes.push(bird()); p.remote = true
  s.eggs.push({ id: 1, x: p.x, y: p.y, vx: 0, vy: 0, r: 7, kind: 'egg', fuse: 0 })
  step(s, [{}, {}])
  assert.equal(p.lives, LEVELS.medium.lives); assert.ok(bumped(s, p))
})

test('ba loại đạn đều mạnh dần', () => {
  for (const weapon of ['ion', 'fan', 'beam']) {
    const force = Array.from({ length: MAX_POWER }, (_, i) => shotsFor({ weapon, power: i + 1 }).reduce((sum, shot) => sum + shot.dmg, 0))
    for (let i = 1; i < force.length; i++) assert.ok(force[i] > force[i - 1], weapon + force)
  }
})

test('vô tận đi tiếp sau trùm cuối và tính thắng khi qua hai chặng', () => {
  const s = alone({ mode: 'endless' }); s.wave = ALL_WAVES - 1
  run(s, 4)
  assert.equal(s.wave, ALL_WAVES); assert.equal(s.phase, 'intro')
  assert.deepEqual([outcomeOf('endless', 9), outcomeOf('endless', 10), timesOf({ chain: 999 })], [-1, 1, 5])
})

test('xưởng tàu: mua đủ tiền mới được, nâng cấp có tác dụng và không vượt giới hạn', async () => {
  const { buy, PRICES, UPGRADES, cleanGear, MAX_LIVES } = await import('./rules.mjs')
  assert.equal(buy({ legs: PRICES[0] - 1, gear: {} }, 'gun'), null)
  let yard = { legs: UPGRADES.length * PRICES.reduce((a, b) => a + b), gear: {} }
  for (const { id } of UPGRADES) for (const _ of PRICES) yard = buy(yard, id)
  assert.equal(yard.legs, 0)
  assert.equal(buy({ ...yard, legs: 9999 }, 'gun'), null)
  const [p] = createGame({ level: 'easy', gear: yard.gear }).ships
  assert.ok(p.lives <= MAX_LIVES && p.power <= MAX_POWER && p.rockets <= MAX_ROCKETS)
  assert.ok(p.pull > 80 && p.shield > 3)
  assert.deepEqual(cleanGear({ gun: 99, life: -4, rocket: 'x' }), { life: 0, gun: 3, rocket: 0, magnet: 0 })
  const plain = createGame({ level: 'easy' }).ships[0]
  assert.equal(plain.lives, LEVELS.easy.lives)
})

test('thử thách tuần: mỗi luật đổi đúng một điều và chơi được', () => {
  const sizes = WEEKLY.map((_, rule) => createGame({ seed: 3, rule, week: 9 }))
  assert.deepEqual(sizes.map(s => s.ships[0].lives).filter(n => n > 4), [5, 7])
  assert.equal(sizes[2].ships[0].weapon, 'beam')
  for (const s of sizes) for (let i = 0; i < 1500; i++) step(s, [{}])
  assert.equal(sizes[2].ships[0].weapon, 'beam')
})
