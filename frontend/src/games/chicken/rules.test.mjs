import test from 'node:test'
import assert from 'node:assert/strict'
import { ALL_WAVES, DRUM, DT, H, LEVELS, MAX_POWER, W, bumped, createGame, isBoss, isOver, outcomeOf, shotsFor, step, strike, timesOf, waveTitle } from './rules.mjs'
import { pilot } from './pilot.mjs'

const run = (s, seconds, key = () => ({})) => { for (let i = 0; i < seconds * 60 && !isOver(s); i++) step(s, s.ships.map(key)) }
const alone = options => { const s = createGame(options); s.phase = 'fight'; s.cornClock = 99; s.ships.forEach(p => { p.safe = 0 }); return s }
const bird = more => ({ id: 900, type: 'cock', x: 200, y: 200, r: 22, hp: 1, max: 1, look: 0, move: 'fall', vx: 0, vy: 0, a: 0, spin: 0, flash: 0, ...more })
test('cùng hạt giống và cùng phím thì ván giống hệt', () => {
  const a = createGame({ seed: 7 }), b = createGame({ seed: 7 })
  for (const s of [a, b]) run(s, 20, pilot(s))
  assert.deepEqual(a, b)
})

test('mỗi chặng có bốn đợt gà rồi tới trùm', () => {
  const s = createGame(), bosses = []
  for (s.wave = 0; s.wave < ALL_WAVES; s.wave++) if (isBoss(s)) bosses.push(waveTitle(s).main)
  assert.deepEqual(bosses, ['Gà Trống Đồng', 'Cặp Gà Chọi', 'Gà Đèn Kéo Quân', 'Phượng Tò He'])
})

test('nón không ra khỏi bàn, đi chéo không nhanh hơn', () => {
  const s = createGame()
  const from = { ...s.ships[0] }
  step(s, [{ x: 1, y: -1 }])
  assert.ok(Math.abs(Math.hypot(s.ships[0].x - from.x, s.ships[0].y - from.y) - 370 * DT) < 1e-6)
  for (let i = 0; i < 300; i++) step(s, [{ to: { x: 9999, y: 9999 } }])
  assert.deepEqual([s.ships[0].x, s.ships[0].y], [W - 26, H - 34])
})

test('trúng bắp mất mạng, giảm sức mạnh, đứt chuỗi rồi được bất tử một lúc', () => {
  const s = alone(), p = s.ships[0]
  s.foes.push(bird()); p.power = 3; s.chain = 30
  s.corn.push({ id: 1, x: p.x, y: p.y, vx: 0, vy: 0, r: 7, kind: 'corn', fuse: 0 })
  step(s, [{}])
  assert.deepEqual([p.lives, p.power, s.chain, s.corn.length], [LEVELS.medium.lives - 1, 2, 0, 0])
  run(s, 1.2)
  assert.ok(p.safe > 2 && !p.down)
  strike(s, p)
  assert.equal(p.lives, LEVELS.medium.lives - 1)
})

test('chuỗi hạ gà nhân điểm, tối đa năm lần', () => {
  const kill = chain => { const s = alone({ level: 'easy' }); s.chain = chain; s.foes.push(bird(), bird({ id: 901, x: 60 })); s.shots.push({ id: 5, x: 200, y: 205, vx: 0, vy: 0, r: 5, dmg: 1, owner: 0, kind: 'rice' }); step(s, [{}]); return s.score }
  assert.deepEqual([kill(0), kill(23), kill(500)], [100, 300, 500])
})

test('bắp nổ bung thành năm hạt, bưởi to vỡ thành hai', () => {
  const s = alone()
  s.foes.push(bird({ x: 40 }), bird({ id: 901, type: 'pomelo', big: true, r: 27, max: 3 }))
  s.corn.push({ id: 1, x: 400, y: 200, vx: 0, vy: 0, r: 10, kind: 'pop', fuse: .01 })
  s.shots.push({ id: 5, x: 200, y: 205, vx: 0, vy: 0, r: 5, dmg: 1, owner: 0, kind: 'rice' })
  step(s, [{}]); step(s, [{}])
  assert.equal(s.corn.filter(c => c.kind === 'puff').length, 5)
  assert.deepEqual(s.foes.filter(f => f.type === 'pomelo').map(f => f.big), [false, false])
})

test('trống hội cần đủ sao, xóa bắp và làm đau cả đàn', () => {
  const s = alone(), p = s.ships[0]
  s.foes.push(bird({ hp: 99, max: 99 }))
  s.corn.push({ id: 1, x: 100, y: 300, vx: 0, vy: 0, r: 7, kind: 'corn', fuse: 0 })
  step(s, [{ drum: true }]); assert.equal(s.rings.length, 0)
  p.drum = DRUM
  step(s, [{ drum: true }]); run(s, 1)
  assert.equal(p.drum, 0); assert.equal(s.corn.length, 0); assert.ok(s.foes[0].hp < 99)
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
  s.corn.push({ id: 1, x: s.ships[1].x, y: s.ships[1].y, vx: 0, vy: 0, r: 7, kind: 'corn', fuse: 0 })
  step(s, [{}, { fire: true }])
  assert.equal(s.ships[1].lives, LEVELS.medium.lives); assert.equal(s.shots.length, 0)
  s.ships[0].lives = 1; strike(s, s.ships[0]); step(s, [{}, {}])
  assert.equal(s.phase, 'over')
})

test('người chơi từ xa tự báo khi trúng', () => {
  const s = alone({ players: 2 }), p = s.ships[1]; s.foes.push(bird()); p.remote = true
  s.corn.push({ id: 1, x: p.x, y: p.y, vx: 0, vy: 0, r: 7, kind: 'corn', fuse: 0 })
  step(s, [{}, {}])
  assert.equal(p.lives, LEVELS.medium.lives); assert.ok(bumped(s, p))
})

test('ba loại đạn đều mạnh dần', () => {
  for (const weapon of ['rice', 'note', 'spark']) {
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
