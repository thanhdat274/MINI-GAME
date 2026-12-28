const { createGame, play, result, WHITE, BLACK } = require('../../../frontend/src/games/chess/rules.mjs')
const { BOTS, rival } = require('../../../frontend/src/games/chess/ai.mjs')
const { BOARDS, PIECES, START_RATING, newRating } = require('../../../frontend/src/games/chess/looks.mjs')
const { dayOf } = require('../../../frontend/src/games/ship/progress.mjs')

module.exports = function createScores(db) {
  const stars = require('../../site/stars')(db)
  db.exec(`
    CREATE TABLE IF NOT EXISTS chess_scores (
      game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL,
      outcome INTEGER NOT NULL CHECK(outcome IN (-1,0,1)),
      finished INTEGER NOT NULL, PRIMARY KEY(game,player)
    );
    CREATE INDEX IF NOT EXISTS chess_player ON chess_scores(player);
    CREATE TABLE IF NOT EXISTS chess_ratings (
      player TEXT PRIMARY KEY, name TEXT NOT NULL, rating INTEGER NOT NULL,
      wins INTEGER NOT NULL, losses INTEGER NOT NULL, draws INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS chess_bots (
      game TEXT PRIMARY KEY, player TEXT NOT NULL, rival TEXT NOT NULL,
      outcome INTEGER NOT NULL CHECK(outcome IN (-1,0,1)), fair INTEGER NOT NULL, finished INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS chess_bot_player ON chess_bots(player);
    CREATE TABLE IF NOT EXISTS chess_looks (player TEXT PRIMARY KEY, board TEXT NOT NULL, pieces TEXT NOT NULL);
  `)
  const add = db.prepare('INSERT INTO chess_scores VALUES(?,?,?,?,?)')
  const rated = db.prepare('SELECT * FROM chess_ratings WHERE player=?')
  const rate = db.prepare('INSERT OR REPLACE INTO chess_ratings VALUES(?,?,?,?,?,?)')
  const ranking = db.prepare(`
    WITH ranked AS (
      SELECT name, player=? AS mine, player NOT LIKE 'user:%' AS guest, wins+losses+draws AS games,
        wins, losses, draws, rating, rank() OVER (ORDER BY rating DESC, wins DESC, losses) AS position
      FROM chess_ratings
    )
    SELECT * FROM ranked WHERE position<=10 OR mine ORDER BY position,name
  `)
  const award = db.prepare('INSERT OR IGNORE INTO chess_stars VALUES(?,?,?)')
  const addBot = db.prepare('INSERT OR IGNORE INTO chess_bots VALUES(?,?,?,?,?,?)')
  const beaten = db.prepare('SELECT DISTINCT rival FROM chess_bots WHERE player=? AND outcome=1 AND fair=1')
  const look = db.prepare('SELECT board,pieces FROM chess_looks WHERE player=?')
  const wear = db.prepare('INSERT OR REPLACE INTO chess_looks VALUES(?,?,?)')

  const ratingOf = player => rated.get(player)?.rating ?? START_RATING
  // Hai người của một ván, `outcomes` theo cùng thứ tự. Trả về điểm Elo thay đổi.
  function update(players, outcomes) {
    const rows = players.map(({ id }) => rated.get(id) || { rating: START_RATING, wins: 0, losses: 0, draws: 0 })
    return players.map(({ id, name }, i) => {
      const { rating, wins, losses, draws } = rows[i], outcome = outcomes[i]
      const next = newRating(rating, rows[1 - i].rating, outcome, wins + losses + draws)
      rate.run(id, name, next, wins + (outcome === 1), losses + (outcome === -1), draws + (outcome === 0))
      return next - rating
    })
  }

  // Ván đã chơi trước khi có Elo được tính lại theo đúng thứ tự.
  if (!db.prepare('SELECT 1 FROM chess_ratings LIMIT 1').get()) {
    const games = Map.groupBy(db.prepare('SELECT * FROM chess_scores ORDER BY rowid').all(), row => row.game)
    if (games.size) {
      db.exec('BEGIN IMMEDIATE')
      for (const rows of games.values()) if (rows.length === 2)
        update(rows.map(row => ({ id: row.player, name: row.name })), rows.map(row => row.outcome))
      db.exec('COMMIT')
    }
  }

  const firstWin = (player, now) => award.run(player, dayOf(now), 'win').changes
  function profile(player) {
    const { board = 'violet', pieces = 'classic' } = look.get(player) || {}
    const row = rated.get(player)
    return { stars: stars(player), beaten: beaten.all(player).map(r => r.rival).filter(id => Object.hasOwn(BOTS, id)), board, pieces,
      rating: row?.rating ?? null }
  }

  return {
    ratingOf, profile,
    list: player => ranking.all(player),
    // Gọi trong giao dịch của nước đi cuối.
    record(game, players, outcomes, now) {
      players.forEach(({ id, name }, i) => {
        add.run(game, id, name, outcomes[i], now)
        if (outcomes[i] === 1) firstWin(id, now)
      })
      return update(players, outcomes)
    },
    // Máy chủ chỉ kiểm tra được ván hợp lệ, không chắc nước của máy là thật. Vì vậy ván này không vào xếp hạng.
    finishBot(player, { seed, rival: id, side, moves, resigned, fair }, now) {
      if (typeof seed !== 'string' || !/^[a-f0-9]{32}$/.test(seed) || typeof id !== 'string' || !rival(id) || ![WHITE, BLACK].includes(side) ||
        !Array.isArray(moves) || moves.length < 4 || moves.length > 1200) return null
      let game = createGame()
      for (const move of moves) {
        if (!Array.isArray(move)) return null
        const next = play(game, { from: move[0], to: move[1], promo: move[2] })
        if (next === game) return null
        game = next
      }
      const over = result(resigned === true ? { ...game, resigned: side } : game)
      if (!over) return null
      const order = Object.keys(BOTS), at = order.indexOf(id), before = profile(player)
      if (at > 0 && !before.beaten.includes(order[at - 1])) return null
      const outcome = Math.sign(over.winner * side)
      const added = addBot.run(player + ':' + seed, player, id, outcome, Number(fair === true), now).changes
      if (added && outcome === 1 && fair === true) {
        firstWin(player, now)
        if (at >= 0) for (const n of [1, 2]) award.run(player, 0, `bot:${id}:${n}`)
      }
      const after = profile(player)
      return { ...after, gained: after.stars - before.stars, unlocked: added && at >= 0 && !before.beaten.includes(id) && after.beaten.includes(id) ? order[at + 1] || 'all' : null }
    },
    wear(player, { board, pieces }) {
      const have = stars(player)
      if (!Object.hasOwn(BOARDS, board) || !Object.hasOwn(PIECES, pieces) || BOARDS[board].stars > have || PIECES[pieces].stars > have) return null
      wear.run(player, board, pieces)
      return profile(player)
    }
  }
}
