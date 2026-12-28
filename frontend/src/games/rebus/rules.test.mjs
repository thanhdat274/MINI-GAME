import test from 'node:test'
import assert from 'node:assert/strict'
import { art } from './art.mjs'
import { iconsUsed, sceneNames, sceneOf } from './puzzles.mjs'
import { AHEAD, DEFAULT_ROOM, ROOM, autoOpen, blitzPoints, blitzQueue, board, byId, cleanProgress, cleanSettings, extraTiles, fold, isRight, levels, openIds, openOrder,
  packOf, puzzles, roomPoints, roomQueue, starsFor, totalStars, unitAt, unitsOf } from './rules.mjs'

test('Kho câu đố đủ 60 câu mỗi bậc, không trùng đáp án và không thiếu mảnh', () => {
  for (const l of levels) assert.equal(packOf(l.id).length, 60)
  assert.equal(new Set(puzzles.map(p => fold(p.answer))).size, puzzles.length)
  assert.equal(byId.size, puzzles.length)
  for (const p of puzzles) {
    assert.ok(p.hint && p.parts.length > 1, p.answer)
    for (const part of p.parts) assert.ok(part.icon && part.word && !/\s/.test(part.icon), p.answer)
    assert.ok(p.answer === p.answer.normalize('NFC') && !fold(p.hint).includes(fold(p.answer)), 'gợi ý lộ đáp án: ' + p.answer)
  }
})
test('Mỗi cảnh vẽ thuộc về một câu', () => {
  assert.equal(puzzles.filter(p => p.scene).length, sceneNames.length)
  for (const p of puzzles.filter(p => p.scene)) { assert.equal(sceneNames[p.scene - 1], p.answer); assert.ok(sceneOf(p.scene).items.length) }
})
test('Hình nào dùng trong câu đố cũng có trong bộ hình', () => {
  assert.deepEqual(iconsUsed().filter(icon => !art[icon]), [])
})
test('Chấm không phân biệt hoa thường, dấu, khoảng trắng và nhận cách nói khác', () => {
  const find = answer => puzzles.find(p => p.answer === answer)
  for (const text of ['ếch ngồi đáy giếng', 'ECH NGOI DAY GIENG', ' ech-ngoi  đáy giếng! ']) assert.ok(isRight(find('ếch ngồi đáy giếng'), text))
  assert.ok(isRight(find('mò kim đáy bể'), 'mò kim đáy biển'))
  for (const text of ['ếch ngồi', '', '???']) assert.ok(!isRight(find('ếch ngồi đáy giếng'), text))
})
test('Bộ mảnh luôn ghép được đáp án, gợi ý mở đúng ô và bỏ đúng mảnh thừa', () => {
  for (const p of puzzles) {
    const { byLetter, sizes, tiles } = board(p), total = sizes.reduce((a, b) => a + b, 0)
    const order = openOrder(p)
    assert.deepEqual([...order].sort((a, b) => a - b), Array.from({ length: total }, (_, i) => i))
    assert.ok(isRight(p, Array.from({ length: total }, (_, i) => unitAt(p, i)).join(byLetter ? '' : ' ')))
    const extra = extraTiles(p, tiles)
    assert.ok(extra.length >= 3)
    assert.deepEqual(tiles.filter((_, i) => !extra.includes(i)).sort(), unitsOf(p).groups.flat().sort())
  }
})
test('Vượt ải mở sẵn ba câu chưa giải, dữ liệu hỏng bị bỏ', () => {
  assert.equal(openIds('de', {}).size, AHEAD)
  assert.deepEqual([...openIds('de', { 'de-2': 3 })], ['de-1', 'de-2', 'de-3', 'de-4'])
  assert.deepEqual([0, 1, 2, 5].map(starsFor), [3, 2, 1, 1])
  assert.equal(totalStars({ 'de-1': 3, 'de-2': 0, 'vua-1': 2 }, 'de'), 3)
  assert.deepEqual(cleanProgress('{"de-1":2,"de-2":9,"xx":1}'), { 'de-1': 2 })
  for (const bad of ['hỏng', null, 'null', '5']) assert.deepEqual(cleanProgress(bad), {})
})
test('Tính giờ: đủ mọi câu, bắt đầu bằng câu dễ, combo có trần', () => {
  const queue = blitzQueue()
  assert.equal(new Set(queue).size, puzzles.length)
  assert.ok(queue.slice(0, 5).every(p => p.level === 'de'))
  assert.equal(blitzPoints('de', 0), 10)
  assert.equal(blitzPoints('kho', 99), 30)
})
test('Phòng: cài đặt, bộ câu, điểm và ô tự mở', () => {
  assert.deepEqual(cleanSettings(), DEFAULT_ROOM)
  for (const bad of [{ rounds: 7 }, { seconds: '30' }, { level: 'x' }, { open: 1 }]) assert.equal(cleanSettings(bad), null)
  for (const rounds of ROOM.rounds) for (const level of ['mix', 'de', 'kho']) {
    const ids = roomQueue({ rounds, level })
    assert.equal(new Set(ids).size, rounds)
    if (level !== 'mix') assert.ok(ids.every(id => byId.get(id).level === level))
  }
  assert.deepEqual([[30, 30], [15, 30], [.1, 30], [0, 30]].map(a => roomPoints(...a)), [10, 8, 6, 5])
  assert.deepEqual([0, 15, 23, 30].map(s => autoOpen(s, 30, 6)), [0, 1, 2, 2])
  assert.equal(autoOpen(30, 30, 2), 1)
})
