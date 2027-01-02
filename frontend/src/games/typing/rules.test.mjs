import test from 'node:test'
import assert from 'node:assert/strict'
import {
  EMP_MAX,
  calcAccuracy,
  calcWpm,
  createGame,
  spawnMeteor,
  stepGame,
  triggerEmp,
  typeChar,
} from './rules.mjs'

test('Khởi tạo game và sinh thiên thạch theo ngôn ngữ', () => {
  let g = createGame('en', 'normal')
  assert.equal(g.hp, 5)
  assert.equal(g.wave, 1)
  g = spawnMeteor(g, () => 0.1)
  assert.equal(g.meteors.length, 1)
  assert.ok(g.meteors[0].word.length >= 3)
})

test('Khóa mục tiêu và phá hủy thiên thạch khi gõ đúng từng chữ cái', () => {
  let g = createGame('vi_plain', 'easy')
  g = {
    ...g,
    meteors: [{ id: 1, word: 'hoa', typed: 0, x: 50, y: 20, speed: 5, boss: false }],
  }

  let r = typeChar(g, 'h')
  assert.equal(r.event, 'hit')
  assert.equal(r.state.lockedId, 1)
  assert.equal(r.state.combo, 1)

  // Typing wrong char resets combo and keeps lock
  r = typeChar(r.state, 'z')
  assert.equal(r.event, 'miss')
  assert.equal(r.state.combo, 0)
  assert.equal(r.state.lockedId, 1)

  r = typeChar(r.state, 'o')
  assert.equal(r.event, 'hit')
  r = typeChar(r.state, 'a')
  assert.equal(r.event, 'destroy')
  assert.equal(r.state.meteors.length, 0)
  assert.equal(r.state.lockedId, null)
  assert.equal(r.state.destroyed, 1)
  assert.ok(r.state.score > 0)
})

test('Thiên thạch chạm đất trừ máu thành phố và kết thúc khi hết máu', () => {
  let g = createGame('en', 'hard')
  g = {
    ...g,
    hp: 1,
    meteors: [{ id: 1, word: 'star', typed: 0, x: 40, y: 92, speed: 20, boss: false }],
  }
  g = stepGame(g, 500)
  assert.equal(g.hp, 0)
  assert.equal(g.over, true)
  assert.equal(g.meteors.length, 0)
})

test('Tính WPM và độ chính xác %', () => {
  // 50 chars in 30 seconds = 10 words / 0.5 min = 20 WPM
  assert.equal(calcWpm(50, 30000), 20)
  assert.equal(calcWpm(5, 500), 0)
  assert.equal(calcAccuracy(0, 0), 100)
  assert.equal(calcAccuracy(9, 10), 90)
})

test('Sóng EMP sạc sau 8 từ và tiêu diệt thiên thạch thường, gây sát thương lớn lên Boss', () => {
  let g = createGame('en', 'normal')
  // Chưa đủ năng lượng thì không kích hoạt
  assert.equal(triggerEmp(g).fired, false)

  g = {
    ...g,
    empCharge: EMP_MAX,
    meteors: [
      { id: 1, word: 'sun', typed: 0, x: 20, y: 30, speed: 10, boss: false },
      { id: 2, word: 'moon', typed: 0, x: 60, y: 40, speed: 10, boss: false },
      { id: 3, word: 'supernova', typed: 0, x: 50, y: 20, speed: 6, boss: true },
    ],
  }
  const res = triggerEmp(g)
  assert.equal(res.fired, true)
  assert.equal(res.cleared, 2)
  assert.equal(res.bossHit, 1)
  assert.equal(res.state.empCharge, 0)
  assert.equal(res.state.meteors.length, 1)
  assert.equal(res.state.meteors[0].boss, true)
  assert.ok(res.state.meteors[0].typed >= 4)
})
