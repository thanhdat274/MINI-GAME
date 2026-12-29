const { START_RATING, newRating } = require('../../../frontend/src/games/chess/looks.mjs')

module.exports = function createScores(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS xiangqi_scores (
      game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL,
      outcome INTEGER NOT NULL CHECK(outcome IN (-1,0,1)),
      finished INTEGER NOT NULL, PRIMARY KEY(game,player)
    );
    CREATE INDEX IF NOT EXISTS xiangqi_player ON xiangqi_scores(player);
    CREATE TABLE IF NOT EXISTS xiangqi_ratings (
      player TEXT PRIMARY KEY, name TEXT NOT NULL, rating INTEGER NOT NULL,
      wins INTEGER NOT NULL, losses INTEGER NOT NULL, draws INTEGER NOT NULL
    );
  `)
  const add = db.prepare('INSERT INTO xiangqi_scores VALUES(?,?,?,?,?)')
  const rated = db.prepare('SELECT * FROM xiangqi_ratings WHERE player=?')
  const rate = db.prepare('INSERT OR REPLACE INTO xiangqi_ratings VALUES(?,?,?,?,?,?)')
  const ranking = db.prepare(`
    WITH ranked AS (
      SELECT name, player=? AS mine, player NOT LIKE 'user:%' AS guest, wins+losses+draws AS games,
        wins, losses, draws, rating, rank() OVER (ORDER BY rating DESC, wins DESC, losses) AS position
      FROM xiangqi_ratings
    )
    SELECT * FROM ranked WHERE position<=10 OR mine ORDER BY position,name
  `)

  return {
    ratingOf: player => rated.get(player)?.rating ?? START_RATING,
    list: player => ranking.all(player),
    // Gọi trong giao dịch của nước đi cuối. `outcomes` cùng thứ tự với `players`; trả về điểm Elo thay đổi.
    record(game, players, outcomes, now) {
      const rows = players.map(({ id }) => rated.get(id) || { rating: START_RATING, wins: 0, losses: 0, draws: 0 })
      return players.map(({ id, name }, i) => {
        const { rating, wins, losses, draws } = rows[i], outcome = outcomes[i]
        const next = newRating(rating, rows[1 - i].rating, outcome, wins + losses + draws)
        add.run(game, id, name, outcome, now)
        rate.run(id, name, next, wins + (outcome === 1), losses + (outcome === -1), draws + (outcome === 0))
        return next - rating
      })
    }
  }
}
