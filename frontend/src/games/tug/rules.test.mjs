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
