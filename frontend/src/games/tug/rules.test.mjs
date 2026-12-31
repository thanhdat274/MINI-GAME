import test from 'node:test'
import assert from 'node:assert/strict'
import { EDGE, END, advance, beatTime, fresh, gap, nextRound, press } from './rules.mjs'

const after = n => beatTime(n) + 200
function seeded(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
}

test('nhịp nhanh dần rồi giữ ở 0,6 giây', () => {
  assert.equal(gap(0), 1000)
  assert.equal(gap(200), 600)
  assert.equal(beatTime(1) - beatTime(0), 1000)
})

test('chấm độ lệch: Chuẩn, Được, trượt chân', () => {
  const game = fresh('local')
  const at = off => press(game, 0, beatTime(0) + off).hits[0][0]
  assert.deepEqual([0, -75, 75, 76, -160, 161, -300].map(at),
    ['perfect', 'perfect', 'perfect', 'good', 'good', 'slip', 'slip'])
  assert.equal(press(game, 0, 100), game) // Còn đếm ngược thì không phạt.
})

test('mỗi nhịp chỉ tính lần bấm đầu, bấm loạn không kéo được', () => {
  let game = fresh('local')
  for (let time = 0; time < 20000 && game.status === 'play'; time += 90) {
    game = advance(press(game, 0, time), time)
    assert.ok(game.rope >= 0)
  }
  const once = press(fresh('local'), 0, beatTime(0) - 250)
  assert.equal(press(once, 0, beatTime(0)), once)
})

test('đội kéo đúng thắng hiệp, thắng hai hiệp là xong', () => {
  let game = fresh('local')
  for (let r = 0; r < 2; r++) {
    if (r) game = nextRound(game)
    for (let n = 0; game.status === 'play'; n++) game = advance(press(game, 1, beatTime(n)), after(n))
    assert.equal(game.rope, EDGE)
    assert.equal(game.winner, 1)
  }
  assert.equal(game.status, 'over')
  assert.deepEqual(game.wins, [0, 2])
})

test('hết giờ thì đội đang lợi thắng, không ai kéo thì hòa hiệp', () => {
  const lead = advance(press(fresh('local'), 0, beatTime(0)), END + 1000)
  assert.equal(lead.winner, 0)
  assert.equal(lead.status, 'between')
  const idle = advance(fresh('local'), END + 30000)
  assert.equal(idle.status, 'between')
  assert.equal(idle.winner, null)
  assert.deepEqual(idle.wins, [0, 0])
})

test('cả đội cùng Chuẩn thì có Hò dô', () => {
  const game = advance(press(fresh('bot', 'easy'), 0, beatTime(0)), after(0), () => 0)
  assert.deepEqual(game.cheer, [true, true])
})

test('chưa tới lúc chốt nhịp thì ván giữ nguyên', () => {
  const game = fresh('local')
  assert.equal(advance(game, beatTime(0) + 100), game)
})

test('độ khó: bấm càng chuẩn càng dễ thắng, mức Khó khó hơn mức Dễ', () => {
  function rate(level, spread) {
    const random = seeded(7)
    let won = 0
    for (let i = 0; i < 300; i++) {
      let game = fresh('bot', level)
      for (let n = 0; game.status === 'play'; n++) {
        const off = (random() + random() + random() - 1.5) / 1.5 * spread
        game = advance(press(game, 0, beatTime(n) + off), after(n), random)
      }
      won += game.winner === 0
    }
    return won / 300
  }
  const table = ['easy', 'medium', 'hard'].map(level => [90, 150, 250, 400].map(s => rate(level, s)))
  if (process.env.SHOW) console.table(table)
  assert.ok(table[0][2] > .6, 'người mới thắng được mức Dễ')
  assert.ok(table[2][0] > .6, 'người giỏi thắng được mức Khó')
  assert.ok(table[2][2] < .4, 'mức Khó không thắng nổi nếu bấm lệch')
})

test('sân: cát phạt cú Được, bùn kéo nặng và lôi người trượt, băng còn trôi theo đà', async () => {
  const { cleanGround, grounds, resolve } = await import('./rules.mjs')
  assert.deepEqual([undefined, 'toString', 'ice'].map(cleanGround), ['yard', 'yard', 'ice'])
  const one = (ground, red, blue = 'miss') => resolve(fresh('local', null, 0, ground), [[red], [blue]])
  assert.deepEqual(Object.keys(grounds).map(id => one(id, 'perfect').rope), [-12, -12, -9, -8.4])
  assert.deepEqual(Object.keys(grounds).map(id => one(id, 'good').rope), [-4, -1.2, -3, -2.8])
  assert.deepEqual(Object.keys(grounds).map(id => one(id, 'slip').rope), [0, 0, 6, 2.8])
  const glide = resolve(one('ice', 'perfect'), [['miss'], ['miss']])
  assert.equal(glide.rope, -12.6)
  assert.equal(resolve(one('yard', 'perfect'), [['miss'], ['miss']]).rope, -12)
  const next = nextRound({ ...glide, status: 'between' })
  assert.deepEqual([next.ground, next.drift, next.rope], ['ice', 0, 0])
})

test('sân nào cũng công bằng: bấm đều thì thắng, bấm bừa thì thua', async () => {
  const { grounds } = await import('./rules.mjs')
  function rate(ground, level, spread) {
    const random = seeded(11)
    let won = 0, beats = 0
    for (let i = 0; i < 200; i++) {
      let game = fresh('bot', level, 0, ground)
      for (let n = 0; game.status === 'play'; n++) {
        const off = (random() + random() + random() - 1.5) / 1.5 * spread
        game = advance(press(game, 0, beatTime(n) + off), after(n), random)
      }
      won += game.winner === 0; beats += game.beat
    }
    return [won / 200, beats / 200]
  }
  for (const id of Object.keys(grounds)) {
    const [easy, medium, hard, wild] = [['easy', 200], ['medium', 120], ['hard', 80], ['hard', 300]].map(([l, s]) => rate(id, l, s))
    if (process.env.SHOW) console.log(id, easy, medium, hard, wild)
    assert.ok(easy[0] > .6 && hard[0] > .6, id + ' thắng được: ' + easy[0] + ', ' + hard[0])
    assert.ok(wild[0] < .4, id + ' bấm bừa: ' + wild[0])
  }
})

test('Nhịp đặc biệt: giữ, đôi, bung sức', async () => {
  const { BURST, CHARGE, HOLD, burst, kindAt, release } = await import('./rules.mjs')
  const plain = fresh('local', null), game = fresh('local', null, 5)
  assert.ok(Array.from({ length: 80 }, (_, n) => kindAt(plain, n)).every(k => k === 'tap'))
  const kinds = Array.from({ length: 80 }, (_, n) => kindAt(game, n))
  assert.ok(kinds.includes('hold') && kinds.includes('double'))
  assert.ok(kinds.every((k, n) => k === 'tap' || kinds[n + 1] === 'tap'))
  const hold = kinds.indexOf('hold'), double = kinds.indexOf('double')
  const at = n => ({ ...game, beat: n })
  const held = press(at(hold), 0, beatTime(hold))
  assert.equal(held.hits[0][0], null)
  assert.equal(press(held, 0, beatTime(hold) + 50), held)
  assert.equal(release(held, 0, beatTime(hold) + HOLD).hits[0][0], 'perfect')
  assert.equal(release(held, 0, beatTime(hold) + 20).hits[0][0], 'slip')
  assert.equal(advance(held, beatTime(hold) + 300).beat, hold)
  assert.equal(advance(held, beatTime(hold) + 401).last[0][0], 'miss')
  const two = press(press(at(double), 0, beatTime(double) + 100), 0, beatTime(double) + HOLD)
  assert.equal(two.hits[0][0], 'good')
  const full = { ...game, charge: [CHARGE, 0] }
  assert.equal(burst(game, 0), game)
  const on = burst(full, 0)
  assert.deepEqual([on.charge[0], on.burst[0]], [0, BURST])
  const pulled = g => advance(press(g, 0, beatTime(0)), beatTime(0) + 201)
  assert.equal(pulled(on).rope, 2 * pulled(game).rope)
  assert.equal(pulled(on).burst[0], BURST - 1)
})

test('Giải làng: đội sau mạnh hơn, người chơi đều tay thắng được', async () => {
  const { cupNext, foes } = await import('./rules.mjs')
  assert.deepEqual(cupNext({ step: 1, lost: 0 }, true), { step: 2, lost: 0 })
  assert.deepEqual(cupNext({ step: 1, lost: 0 }, false), { step: 1, lost: 1 })
  assert.ok(foes.every((f, i) => !i || f.perfect > foes[i - 1].perfect))
})

test('đếm nhịp chuẩn từng bên và đặt lại khi sang hiệp', () => {
  let game = fresh('local')
  game = advance(press(game, 0, beatTime(0)), after(0))
  assert.deepEqual(game.perfects, [1,0])
  game = advance(press(game, 1, beatTime(1)), after(1))
  assert.deepEqual(game.perfects, [1,1])
  assert.deepEqual(nextRound(game).perfects, [0,0])
})
