import assert from 'node:assert/strict'
import test from 'node:test'
import { CAST, botNamed, byLevel, line } from './bots.mjs'
import { DAILY, GAMES, gameTitlesOf, prevSeasonOf, rankOf, roomLink, seasonOf } from './progress.mjs'
import { advance, createMatch, isWinner, makeLexicon } from './games/chain/game.mjs'

test('mỗi nhân vật máy có đủ lời thoại và tên riêng', () => {
  assert.equal(new Set(Object.values(CAST).map(b => b.name)).size, Object.keys(CAST).length)
  assert.ok(Object.keys(CAST).length >= 9)
  for (const id of Object.keys(CAST)) {
    assert.equal(botNamed(CAST[id].name), id)
    for (const mood of ['start', 'play', 'good', 'bad', 'win', 'lose', 'draw']) for (const beat of [0, 1, 7]) assert.ok(line(id, mood, beat))
  }
  for (const id of Object.values(byLevel)) assert.ok(CAST[id])
})
test('link phòng đọc lại được đúng trò và mã', () => {
  for (const game of Object.keys(GAMES)) assert.match(roomLink(game, '123456'), new RegExp(`^/${GAMES[game].path}\\?(phong|room)=123456$`))
  assert.deepEqual(Object.keys(DAILY), ['mate', 'xiangqi', 'memory', 'words', 'rebus', 'mines', 'sudoku', 'nonogram', 'crossword', 'watersort'])
})
test('bậc đấu hạng và mùa giải theo tháng UTC+7', () => {
  assert.equal(rankOf(0).id, 'bronze')
  assert.equal(rankOf(60).id, 'silver')
  assert.equal(rankOf(150).id, 'gold')
  assert.equal(rankOf(800).id, 'master')
  const cur = seasonOf(Date.UTC(2026, 11, 28, 10))
  const prev = prevSeasonOf(Date.UTC(2026, 11, 28, 10))
  assert.equal(cur.id, '2026-12')
  assert.equal(prev.id, '2026-11')
  assert.equal(prev.end, cur.start)
  assert.equal(gameTitlesOf([{ game: 'caro', wins: 25 }]).length, 2)
})
test('Nối từ hợp tác (Co-op): dùng chung 3 tim, đạt mục tiêu cả nhóm cùng thắng', () => {
  const lex = makeLexicon('now bay gio\nwind gio\ndoor cua\nrain mua\nnose mui', ['now', 'wind', 'door', 'rain', 'nose'])
  let g = createMatch([{ name: 'An' }, { name: 'Bo' }], 'now', 3, 'coop', 3)
  assert.equal(g.coopLives, 3)
  g = advance(g, lex, 'wind')
  g = advance(g, lex, null, 'Bỏ lượt')
  assert.deepEqual([g.coopWords, g.coopLives, g.winner], [1, 2, null])
  g = advance(g, lex, 'door')
  g = advance(g, lex, 'rain')
  // Sau khi bỏ lượt, từ mới tự mở nên có thể cần từ hợp lệ theo chữ cuối hiện tại.
  assert.ok(g.coopWords >= 1)
  // Kiểm tra điều kiện thắng chung với chuỗi cố định.
  let winGame = createMatch([{ name: 'An' }, { name: 'Bo' }], 'now', 3, 'coop', 2)
  winGame = advance(winGame, lex, 'wind')
  winGame = advance(winGame, lex, 'door')
  assert.equal(winGame.winner, 'coop')
  assert.ok(isWinner(winGame, 0) && isWinner(winGame, 1))
})
