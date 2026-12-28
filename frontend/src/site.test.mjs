import assert from 'node:assert/strict'
import test from 'node:test'
import { CAST, botNamed, byLevel, line } from './bots.mjs'
import { DAILY, GAMES, roomLink } from './progress.mjs'

test('mỗi nhân vật máy có đủ lời thoại và tên riêng', () => {
  assert.equal(new Set(Object.values(CAST).map(b => b.name)).size, Object.keys(CAST).length)
  for (const id of Object.keys(CAST)) {
    assert.equal(botNamed(CAST[id].name), id)
    for (const mood of ['start', 'play', 'good', 'bad', 'win', 'lose', 'draw']) for (const beat of [0, 1, 7]) assert.ok(line(id, mood, beat))
  }
  for (const id of Object.values(byLevel)) assert.ok(CAST[id])
})
test('link phòng đọc lại được đúng trò và mã', () => {
  for (const game of Object.keys(GAMES)) assert.match(roomLink(game, '123456'), new RegExp(`^/${GAMES[game].path}\\?(phong|room)=123456$`))
  assert.deepEqual(Object.keys(DAILY), ['mate', 'xiangqi', 'memory', 'words', 'rebus'])
})
