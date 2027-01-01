import test from 'node:test'
import assert from 'node:assert/strict'
import { CX, CY, LAUNCH_R, newGame, remainingCount, simulateShot, soloStars, winner } from './rules.mjs'
import { chooseShot } from './ai.mjs'
import { LEVELS } from './levels.mjs'

test('bắn thẳng tâm đẩy bi ra khỏi vòng và mô phỏng tất định giống hệt nhau', () => {
  const game = newGame({ count: 9, ringFoul: true })
  const shot = { x: CX, y: CY + LAUNCH_R, angle: -Math.PI / 2, power: 0.95 }
  const a = simulateShot(game, shot)
  const b = simulateShot(game, shot, { record: true })
  assert.ok(a && b)
  assert.deepEqual(a.next, b.next)
  assert.ok(b.frames.length > 5)
  assert.ok(a.eaten >= 1, 'Cú bắn mạnh thẳng tâm phải đẩy ít nhất 1 bi ra khỏi vòng')
  assert.equal(a.next.scores[0], a.eaten)
})

test('ăn bi và bi cái không chết vòng thì được bắn tiếp, ngược lại đổi lượt', () => {
  const game = newGame({ count: 9, ringFoul: true })
  // Bắn trượt hoàn toàn sang trái
  const miss = simulateShot(game, { x: CX, y: CY + LAUNCH_R, angle: Math.PI, power: 0.4 })
  assert.equal(miss.eaten, 0)
  assert.equal(miss.keepTurn, false)
  assert.equal(miss.next.turn, 1)
})

test('từ chối cú bắn không hợp lệ', () => {
  const game = newGame()
  assert.equal(simulateShot(game, null), null)
  assert.equal(simulateShot(game, { angle: NaN, power: 0.5 }), null)
  assert.equal(simulateShot(game, { angle: 0, power: 0.01 }), null)
  assert.equal(simulateShot(game, { angle: 0, power: 2 }), null)
})

test('chế độ vượt màn tính sao chính xác', () => {
  const level = LEVELS[0]
  const game = newGame({ mode: 'solo', level })
  const shot = { x: CX, y: CY + LAUNCH_R, angle: -Math.PI / 2, power: 0.95 }
  const res = simulateShot(game, shot)
  assert.ok(res.eaten >= 1)
  const cleared = { ...res.next, targets: res.next.targets.map(t => ({ ...t, out: true })), done: true, turns: level.par }
  assert.equal(remainingCount(cleared), 0)
  assert.equal(winner(cleared), 1)
  assert.equal(soloStars(cleared), 3)
})

test('máy tính được cú bắn hợp lệ và ăn được bi ở mức khó', () => {
  const game = newGame({ count: 9 })
  const shot = chooseShot(game, 'hard', () => 0.5)
  assert.ok(shot)
  const res = simulateShot(game, shot)
  assert.ok(res)
  assert.ok(res.eaten >= 1, 'Bot mức khó phải tìm ra cú bắn ăn được bi trên bàn mở màn')
})

test('mọi màn và màn mỗi ngày: bi nằm trong vòng, không chồng nhau, không đè gạch', async () => {
  const { LEVELS, dailyLevel } = await import('./levels.mjs')
  const days = Array.from({ length: 90 }, (_, i) => dailyLevel(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)))
  assert.equal(LEVELS.length, 40)
  assert.deepEqual(dailyLevel('2027-01-05'), dailyLevel('2027-01-05'))
  assert.notDeepEqual(days[0].targets, days[1].targets)
  for (const lv of [...LEVELS, ...days]) {
    assert.ok(lv.targets.length >= 3 && lv.par > 0 && lv.maxShots > lv.par, String(lv.id))
    lv.targets.forEach((t, i) => {
      assert.ok(Math.hypot(t.x - 400, t.y - 300) < 155, `màn ${lv.id} viên ${i} ngoài vòng`)
      for (const u of lv.targets.slice(i + 1)) assert.ok(Math.hypot(t.x - u.x, t.y - u.y) >= 27.9, `màn ${lv.id} chồng bi`)
      for (const o of lv.obstacles || []) assert.ok(t.x < o.x - 13 || t.x > o.x + o.w + 13 || t.y < o.y - 13 || t.y > o.y + o.h + 13, `màn ${lv.id} bi đè gạch`)
    })
  }
})

test('Ringer: 13 viên chữ thập, ăn 7 thắng, trượt thì nhặt bi cái, máy vẫn chơi hết ván', () => {
  let game = newGame({ count: 13, ringFoul: true })
  assert.equal(game.targets.length, 13)
  assert.equal(game.goal, 7)
  assert.equal(game.ringFoul, false)
  assert.ok(game.targets.every(t => t.x === CX || t.y === CY))
  const miss = simulateShot(game, { x: CX, y: CY + LAUNCH_R, angle: 0, power: 0.1 })
  assert.equal(miss.eaten, 0)
  assert.equal(miss.next.shooters[0].placed, false)
  for (let i = 0; i < 80 && !game.done; i++) game = simulateShot(game, chooseShot(game, 'hard')).next
  assert.ok(game.done)
})
