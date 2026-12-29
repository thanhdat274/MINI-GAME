const {emptyGame, place, computerMove} = require('../../../frontend/src/games/caro/rules.mjs')
const modes = ['easy','medium','hard','local']

module.exports = function createScores(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS caro_scores (
      game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL,
      mode TEXT NOT NULL, outcome INTEGER NOT NULL CHECK(outcome IN (-1,0,1)),
      finished INTEGER NOT NULL, PRIMARY KEY(game,player)
    );
    CREATE INDEX IF NOT EXISTS caro_mode_player ON caro_scores(mode,player);
  `)
  const add = db.prepare('INSERT INTO caro_scores VALUES(?,?,?,?,?,?)')
  const seen = db.prepare('SELECT 1 FROM caro_scores WHERE game=?')
  const ranking = db.prepare(`
    WITH stats AS (
      SELECT player, name, count(*) AS games, sum(outcome=1) AS wins,
        sum(outcome=-1) AS losses, sum(outcome=0) AS draws, max(rowid) AS latest
      FROM caro_scores WHERE ?='all' OR mode=? GROUP BY player
    ), ranked AS (
      SELECT name, player=? AS mine, player NOT LIKE 'user:%' AS guest,
        games,wins,losses,draws,wins*3+draws AS points,
        rank() OVER (ORDER BY wins*3+draws DESC,wins DESC,losses) AS position
      FROM stats
    )
    SELECT * FROM ranked WHERE position<=10 OR mine ORDER BY position,name
  `)

  // Room updates already run inside the same transaction as these inserts.
  function record(id,mode,players,game,outcome) { // outcome: 1 là X thắng, dùng khi có người bỏ ván.
    if (seen.get(id)) return
    const result = outcome ?? (game.line.length ? (game.cells[game.last]==='X' ? 1 : -1) : 0)
    const time = Date.now()
    players.forEach(({id:player,name},i)=>add.run(id,player,name,mode,i ? -result : result,time))
  }

  function finish(body,player,send) {
    const {mode,moves,seed,opponent,block} = body
    const invalid = () => send({error:'Ván cờ không hợp lệ.'},400)
    if (!modes.includes(mode) || !Array.isArray(moves) || moves.length<9 || moves.length>225 ||
        typeof seed!=='string' || !/^[a-f0-9]{32}$/.test(seed)) return invalid()
    const players = [player]
    if (mode==='local') {
      if (typeof opponent!=='string' || !opponent.trim() || opponent.length>20) return invalid()
      players.push({id:'local:'+JSON.stringify([player.id,opponent.trim().normalize().toLowerCase()]),name:opponent.trim()})
    }
    const id = 'local:'+player.id+':'+seed
    if (seen.get(id)) return send({saved:true})
    let game=emptyGame(block===true)
    for (const index of moves) {
      if (mode!=='local' && game.turn==='O' && computerMove(game,mode,seed)!==index) return invalid()
      game=place(game,index)
      if (!game) return invalid()
    }
    if (!game.done) return invalid()
    db.exec('BEGIN IMMEDIATE')
    try {
      record(id,mode,players,game)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    return send({saved:true})
  }

  function list(mode,player,send) {
    if (![...modes,'room','all'].includes(mode)) return send({},400)
    return send(ranking.all(mode,mode,player))
  }
  return {record,finish,list}
}
