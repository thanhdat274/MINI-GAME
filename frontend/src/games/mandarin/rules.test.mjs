import assert from 'node:assert/strict'
import test from 'node:test'
import { SEATS, computerMove, isQuan, moves, newGame, play, points, rowOf, winner, turned } from './rules.mjs'

const seeded = seed => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const sum = list => list.reduce((a, b) => a + b, 0)
const total = g => sum(g.dan) + sum(g.quan) * 10 + points(g.taken[0]) + points(g.taken[1])
// Dựng thế: chỉ ghi các ô có dân, mặc định còn hai quan.
const board = (dan, more = {}) => ({ ...newGame(), dan: Array.from({ length: 12 }, (_, i) => dan[i] || 0), ...more })

test('nước mở đầu: rải, bốc rải tiếp rồi ăn', () => {
  const frames = [], g = play(newGame(), 3, 1, frames)
  assert.deepEqual(g.dan, [1, 6, 6, 0, 0, 6, 1, 6, 6, 0, 6, 6])
  assert.deepEqual(g.taken, [{ quan: 0, dan: 6 }, { quan: 0, dan: 0 }])
  assert.equal(g.turn, 1)
  assert.deepEqual(frames.map(f => f.kind), ['pick', ...Array(5).fill('drop'), 'pick', ...Array(5).fill('drop'), 'capture'])
  assert.equal(frames.at(-1).gain, 6)
})

test('gặp ô quan thì dừng, không bốc quan', () => {
  const g = play(board({ 4: 1, 1: 1, 9: 3 }), 4, 1)
  assert.deepEqual([g.dan[5], g.dan[6], g.quan[6], g.taken[0].dan], [1, 0, 1, 0])
})

test('ăn liên tiếp khi cách một ô trống, hai ô trống thì dừng', () => {
  const g = play(board({ 1: 1, 4: 3, 8: 4, 11: 1 }, { quan: [1, ...Array(11).fill(0)] }), 1, 1)
  // Rải vào ô 2, ô 3 trống, ăn ô 4; ô 5 và 6 đều trống nên dừng.
  assert.deepEqual([g.taken[0].dan, g.dan[8]], [3, 4])
  const frames = []
  const h = play(board({ 1: 1, 4: 3, 6: 2, 8: 4, 11: 1 }, { quan: [1, ...Array(11).fill(0)] }), 1, 1, frames)
  assert.deepEqual(frames.filter(f => f.gain).map(f => f.chain), [1, 2, 3])
  assert.match(frames.at(-1).reason, /Hai ô trống/)
  assert.equal(h.taken[0].dan, 9)
})

test('quan non chỉ được ăn khi tắt luật cấm; đủ 5 dân thì ăn được', () => {
  const near = dan => ({ 3: 1, 6: dan, 1: 1, 9: 2 })
  assert.equal(play(board(near(4)), 3, 1).taken[0].quan, 0)
  assert.deepEqual(play(board(near(5)), 3, 1).taken[0], { quan: 1, dan: 5 })
  assert.deepEqual(play(board(near(4), { protect: false }), 3, 1).taken[0], { quan: 1, dan: 4 })
})

test('hết dân trên hàng thì rải lại, thiếu thì nợ', () => {
  const g = play(board({ 2: 1, 5: 1 }), 2, -1)
  assert.deepEqual(rowOf(1).map(i => g.dan[i]), [1, 1, 1, 1, 1])
  assert.equal(g.taken[1].dan, -5)
})

test('hết hai ô quan thì tàn ván, dân còn lại về chủ hàng', () => {
  const g = play(board({ 3: 1, 1: 2, 6: 5, 9: 4 }, { quan: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0] }), 3, 1)
  assert.equal(g.done, true)
  // Ăn ô quan 6 (15), ô 7 và 8 trống nên dừng; thu thêm dân nhà.
  assert.deepEqual(g.taken.map(points), [18, 4])
  assert.equal(winner(g), 1)
  assert.deepEqual(moves(g), [])
})

test('từ chối nước đi sai', () => {
  const g = newGame()
  for (const [at, dir] of [[0, 1], [6, 1], [7, 1], [3, 0], [3, 2], [12, 1], [undefined, 1]]) assert.equal(play(g, at, dir), null)
  assert.equal(play(board({ 1: 1 }), 2, 1), null)
})

test('ván ngẫu nhiên luôn kết thúc, giữ đủ 70 điểm, khung hình khớp kết quả', () => {
  for (let seed = 1; seed <= 400; seed++) {
    const random = seeded(seed)
    let g = newGame({ first: seed % 2, protect: seed % 3 > 0 })
    while (!g.done) {
      const list = moves(g), frames = []
      assert.ok(list.length)
      const before = JSON.stringify(g)
      const next = play(g, ...list[Math.floor(random() * list.length)], frames)
      assert.equal(JSON.stringify(g), before)
      for (const f of frames) assert.equal(total(f) + f.hand, 70)
      assert.deepEqual([frames.at(-1).dan, frames.at(-1).quan, frames.at(-1).taken], [next.dan, next.quan, next.taken])
      g = next
    }
    assert.equal(total(g), 70)
    assert.ok(g.dan.every((n, i) => isQuan(i) || !n))
  }
})

test('bàn 3 và 4 người: đủ quân, đủ lượt, xoay bàn đúng, máy mạnh thắng nhiều hơn', () => {
  for (const seats of SEATS.slice(1)) {
    const all = seats * 35
    let turns = 0, capped = 0
    for (let seed = 1; seed <= 120; seed++) {
      const random = seeded(seed)
      let g = newGame({ first: seed % seats, protect: seed % 3 > 0, seats })
      while (!g.done) {
        const list = moves(g), frames = [], [from, dir] = list[Math.floor(random() * list.length)]
        assert.ok(list.length && list.every(([at]) => Math.floor(at / 6) === g.turn))
        const next = play(g, from, dir, frames)
        for (const f of frames) assert.equal(sum(f.dan) + sum(f.quan) * 10 + sum(f.taken.map(points)) + f.hand, all)
        if (!next.done) assert.equal(next.turn, (g.turn + 1) % seats)
        for (let side = 1; side < seats; side++) {
          const at = turned.at(from, side, seats)
          assert.equal(turned.back(at, side, seats), from)
          assert.deepEqual(play(turned(g, side), at, dir), turned(next, side))
        }
        g = next
      }
      turns += g.turns; capped += g.turns >= 200
      assert.ok(g.taken.filter((_, i) => winner(g, i) > 0).length <= 1)
    }
    let wins = 0
    for (let i = 0; i < 40; i++) {
      const random = seeded(i + 1), me = i % seats
      let g = newGame({ seats })
      while (!g.done) g = play(g, ...computerMove(g, g.turn === me ? 'medium' : 'easy', { random, budget: 8 }))
      wins += winner(g, me) > 0
    }
    console.log(seats, 'người: trung bình', turns / 120, 'lượt, chạm trần', capped, 'vừa thắng', wins, '/40')
    assert.ok(wins > 40 / seats)
  }
})

test('máy mức cao hơn thắng nhiều hơn', () => {
  const duel = (strong, weak, rounds) => {
    let score = 0
    for (let i = 0; i < rounds; i++) {
      const random = seeded(i + 1), me = i % 2
      let g = newGame()
      while (!g.done) g = play(g, ...computerMove(g, g.turn === me ? strong : weak, { random, budget: 8 }))
      score += winner(g) * (me ? -1 : 1)
    }
    return score / rounds
  }
  const a = duel('medium', 'easy', 60), b = duel('hard', 'medium', 30)
  console.log('vừa–dễ', a, 'khó–vừa', b)
  assert.ok(a > .2 && b > .2)
})

test('xoay bàn cho người ngồi trên: đi trên bàn xoay cho cùng kết quả', () => {
  let game = newGame()
  for (let n = 0; n < 60 && !game.done; n++) {
    const all = moves(game), [from, dir] = all[n * 7 % all.length], next = play(game, from, dir)
    assert.deepEqual(play(turned(game, 1), turned.at(from, 1), dir), turned(next, 1))
    assert.equal(turned.at(turned.at(from, 1), 1), from)
    game = next
  }
})
