// Sao của mọi trò cộng chung. Mỗi trò vẫn ghi vào bảng của mình.
const tables = ['ship_stars','ludo_stars','chess_stars','site_stars']

module.exports = function stars(db) {
  for (const table of tables) db.exec(`CREATE TABLE IF NOT EXISTS ${table} (
    player TEXT NOT NULL, day INTEGER NOT NULL, mission TEXT NOT NULL, PRIMARY KEY(player,day,mission))`)
  const total = db.prepare('SELECT '+tables.map(table=>`(SELECT count(*) FROM ${table} WHERE player=?1)`).join('+')+' AS n')
  return player => total.get(player).n
}
