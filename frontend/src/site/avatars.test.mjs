import test from 'node:test'
import assert from 'node:assert/strict'
import { BLANK, COLORS, FACES, INKS, SIZE, drawLine, fillArea, frameAllowed, parseAvatar, runsOf, samplePixels, validAvatar, writeAvatar } from './avatars.mjs'

const dot = 'k' + BLANK.slice(1)

test('nhận ảnh con vật cũ và tranh tự vẽ, từ chối chuỗi sai', () => {
  for (const good of ['3-1', '3-1-5', `px:${dot}-0`, `px:${dot}-2`]) assert.ok(validAvatar(good), good)
  for (const bad of [undefined, null, 5, '', '99-1', '3-9', '3-1-9', `px:${BLANK}-0`, `px:${dot}`, `px:${dot}-9`, `px:${dot}k-0`, `px:${dot.slice(1)}-0`, `px:${'z' + dot.slice(1)}-0`, `px:${dot}-0\n`, `px:${'<' + dot.slice(1)}-0`])
    assert.equal(validAvatar(bad), false, String(bad))
})

test('khung của tranh tự vẽ vẫn cần đủ sao', () => {
  assert.ok(frameAllowed(`px:${dot}-0`, 0))
  assert.equal(frameAllowed(`px:${dot}-1`, 4), false)
  assert.ok(frameAllowed(`px:${dot}-1`, 5))
  assert.ok(frameAllowed('3-1', 0))
  assert.equal(frameAllowed('3-1-2', 14), false)
})

test('đọc rồi ghi lại không đổi, chưa có ảnh thì theo mã bạn bè', () => {
  for (const value of ['3-1-2', `px:${dot}-1`]) assert.equal(writeAvatar(parseAvatar(value)), value)
  assert.deepEqual(parseAvatar(null, '123456'), { face: 123456 % FACES.length, color: 123456 % COLORS.length, frame: 0, pixels: '' })
})

test('kéo nét liền, đổ màu dừng ở biên', () => {
  const line = drawLine(BLANK, 0, SIZE * SIZE - 1, 'a')
  assert.equal([...line].filter(c => c === 'a').length, SIZE)
  const wall = drawLine(BLANK, 5, SIZE * (SIZE - 1) + 5, 'a')
  const filled = fillArea(wall, 0, 'k')
  assert.equal([...filled].filter(c => c === 'k').length, 5 * SIZE)
  assert.equal(filled[6], '.')
  assert.equal(fillArea(filled, 0, 'k'), filled)
})

test('gộp ô không tràn sang hàng sau', () => {
  const runs = runsOf('a'.repeat(SIZE + 2) + BLANK.slice(SIZE + 2))
  assert.deepEqual(runs.map(r => [r.x, r.y, r.w]), [[0, 0, SIZE], [0, 1, 2]])
})

test('tranh mẫu nào cũng hợp lệ, ký tự màu không trùng', () => {
  assert.equal(new Set(INKS.map(ink => ink[0])).size, INKS.length)
  for (let i = 0; i < 200; i++) assert.ok(validAvatar(`px:${samplePixels()}-0`))
})
