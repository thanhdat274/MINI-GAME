module.exports = function createScores(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS ship_scores (
      game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL,
      mode TEXT NOT NULL, won INTEGER NOT NULL CHECK(won IN (0,1)),
      finished INTEGER NOT NULL, PRIMARY KEY(game,player)
    );
    CREATE INDEX IF NOT EXISTS ship_mode_player ON ship_scores(mode,player);
  `)
  const add = db.prepare('INSERT OR IGNORE INTO ship_scores VALUES(?,?,?,?,?,?)')
  const ranking = db.prepare(`
    WITH stats AS (
      SELECT player, name, count(*) AS games, sum(won) AS wins, sum(1-won) AS losses, max(rowid) AS latest
      FROM ship_scores WHERE mode=? GROUP BY player
    ), ranked AS (
      SELECT name, player=? AS mine, player NOT LIKE 'user:%' AS guest, games, wins, losses, wins*3 AS points,
        rank() OVER (ORDER BY wins DESC,losses) AS position
      FROM stats
    )
    SELECT * FROM ranked WHERE position<=10 OR mine ORDER BY position,name
  `)
  return {
    record(game,mode,players,winner,time) {
      players.forEach(({id,name},seat)=>add.run(game,id,name,mode,Number(seat===winner),time))
    },
    list(mode,player) { return ranking.all(mode,player) }
  }
}
