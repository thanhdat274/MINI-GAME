const {replay, computerMove} = require('../../../frontend/src/games/reversi/rules.mjs')
const modes = ['easy','medium','hard','local']

module.exports = function createScores(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS reversi_scores (
      game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL,
      mode TEXT NOT NULL, outcome INTEGER NOT NULL CHECK(outcome IN (-1,0,1)),
      finished INTEGER NOT NULL, PRIMARY KEY(game,player)
    );
    CREATE INDEX IF NOT EXISTS reversi_mode_player ON reversi_scores(mode,player);
  `)
  const add = db.prepare('INSERT INTO reversi_scores VALUES(?,?,?,?,?,?)')
  const seen = db.prepare('SELECT 1 FROM reversi_scores WHERE game=?')
  const ranking = db.prepare(`
    WITH stats AS (
      SELECT player, name, count(*) AS games, sum(outcome=1) AS wins,
        sum(outcome=-1) AS losses, sum(outcome=0) AS draws, max(rowid) AS latest
      FROM reversi_scores WHERE ?='all' OR mode=? GROUP BY player
    ), ranked AS (
      SELECT name, player=? AS mine, player NOT LIKE 'user:%' AS guest,
        games,wins,losses,draws,wins*3+draws AS points,
        rank() OVER (ORDER BY wins*3+draws DESC,wins DESC,losses) AS position
      FROM stats
    )
    SELECT * FROM ranked WHERE position<=10 OR mine ORDER BY position,name
  `)

  // Room updates already run inside the same transaction as these inserts.
  function record(id,mode,players,winner) { // winner: 'B', 'W' hoặc '' khi hòa.
    if (seen.get(id)) return
    const time = Date.now()
    players.forEach(({id:player,name,mark})=>add.run(id,player,name,mode,!winner ? 0 : winner===mark ? 1 : -1,time))
  }

  function finish(body,player,send) {
    const {mode,moves,seed,opponent,side} = body
    const invalid = () => send({error:'Ván cờ không hợp lệ.'},400)
    if (!modes.includes(mode) || !Array.isArray(moves) || moves.length>60 || !['B','W'].includes(side) ||
        typeof seed!=='string' || !/^[a-f0-9]{32}$/.test(seed)) return invalid()
    const players = [{...player,mark:side}]
    if (mode==='local') {
      if (typeof opponent!=='string' || !opponent.trim() || opponent.length>20) return invalid()
      players.push({id:'local:'+JSON.stringify([player.id,opponent.trim().normalize().toLowerCase()]),name:opponent.trim(),mark:side==='B' ? 'W' : 'B'})
    }
    const id = 'local:'+player.id+':'+seed
    if (seen.get(id)) return send({saved:true})
    const history = replay(moves), game = history?.at(-1)
    if (!game?.done) return invalid()
    // Máy đi giống hệt nhau với cùng seed nên đi lại được để biết ván có thật.
    if (mode!=='local' && moves.some((move,i)=>history[i].turn!==side && computerMove(history[i],mode,seed)!==move)) return invalid()
    db.exec('BEGIN IMMEDIATE')
    try {
      record(id,mode,players,game.winner)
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
