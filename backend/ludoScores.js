const { dayOf, dayStart, gradeOf, HATS, missionsOf, streakOf, streakStars, weekStart } = require('../frontend/src/games/ludo/progress.mjs')

module.exports = function createScores(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS ludo_scores (
      game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL,
      mode TEXT NOT NULL, won INTEGER NOT NULL CHECK(won IN (0,1)), points INTEGER NOT NULL,
      kicks INTEGER NOT NULL, kicked INTEGER NOT NULL, sixes INTEGER NOT NULL, homes INTEGER NOT NULL,
      finished INTEGER NOT NULL, PRIMARY KEY(game,player)
    );
    CREATE INDEX IF NOT EXISTS ludo_mode_player ON ludo_scores(mode,player);
    CREATE INDEX IF NOT EXISTS ludo_player ON ludo_scores(player,finished);
    CREATE TABLE IF NOT EXISTS ludo_stars (
      player TEXT NOT NULL, day INTEGER NOT NULL, mission TEXT NOT NULL, PRIMARY KEY(player,day,mission)
    );
    CREATE TABLE IF NOT EXISTS ludo_hats (player TEXT PRIMARY KEY, hat TEXT NOT NULL);
  `)
  const add = db.prepare(`INSERT OR IGNORE INTO ludo_scores(game,player,name,mode,won,points,kicks,kicked,sixes,homes,finished)
    VALUES(?,?,?,?,?,?,?,?,?,?,?)`)
  const ranking = db.prepare(`
    WITH stats AS (
      SELECT player, name, count(*) AS games, sum(won) AS wins, sum(1-won) AS losses, sum(points) AS points,
        sum(kicks) AS kicks, max(rowid) AS latest
      FROM ludo_scores WHERE mode=? AND finished>=? GROUP BY player
    ), ranked AS (
      SELECT player, name, player=? AS mine, player NOT LIKE 'user:%' AS guest, games, wins, losses, points, kicks,
        rank() OVER (ORDER BY points DESC,losses) AS position
      FROM stats
    )
    SELECT name, mine, guest, games, wins, losses, points, kicks, position,
      (SELECT sum(points) FROM ludo_scores s WHERE s.player=ranked.player) AS career
    FROM ranked WHERE position<=10 OR mine ORDER BY position,name
  `)
  const career = db.prepare('SELECT coalesce(sum(points),0) AS n FROM ludo_scores WHERE player=?')
  const today = db.prepare('SELECT * FROM ludo_scores WHERE player=? AND finished>=?')
  const stars = db.prepare('SELECT count(*) AS n FROM ludo_stars WHERE player=?')
  const earned = db.prepare('SELECT mission FROM ludo_stars WHERE player=? AND day=?')
  const award = db.prepare('INSERT OR IGNORE INTO ludo_stars VALUES(?,?,?)')
  const worn = db.prepare('SELECT hat FROM ludo_hats WHERE player=?')
  const wear = db.prepare('INSERT INTO ludo_hats VALUES(?,?) ON CONFLICT(player) DO UPDATE SET hat=excluded.hat')
  const played = db.prepare('SELECT DISTINCT (finished+25200000)/86400000 AS day FROM ludo_scores WHERE player=? ORDER BY day DESC') // Vietnam days.

  const streak = (player,now) => streakOf(played.all(player).map(row=>row.day),dayOf(now))
  const look = player => ({points:career.get(player).n,hat:worn.get(player)?.hat || 'none'})
  const progress = (player,now) => {
    const rows = today.all(player,dayStart(now))
    return missionsOf(dayOf(now)).map(({key,label,goal,value})=>({key,label,goal,value:Math.min(goal,value(rows))}))
  }

  return {
    look,
    // Each result is {id,name,won,points,kicks,kicked,sixes,homes}. Returns what the player gained.
    record(game,mode,{id,name,won,points,kicks,kicked,sixes,homes},time) {
      const before = career.get(id).n
      if (!add.run(game,id,name,mode,Number(won),points,kicks,kicked,sixes,homes,time).changes) return null
      const day = dayOf(time)
      const missions = progress(id,time).filter(m=>m.value>=m.goal && award.run(id,day,m.key).changes).map(m=>m.key)
      const days = streak(id,time)
      let extra = 0
      for (let n=1;n<=streakStars(days);n++) extra += award.run(id,day,'streak'+n).changes
      return {points,missions,streak:extra ? {days,stars:extra} : null,promoted:gradeOf(before+points)>gradeOf(before)}
    },
    list(mode,player,now,weekly) { return ranking.all(mode,weekly ? weekStart(now) : 0,player) },
    profile(player,now) {
      const done = earned.all(player,dayOf(now)).map(row=>row.mission)
      return {...look(player),stars:stars.get(player).n,streak:streak(player,now),playedToday:played.get(player)?.day===dayOf(now),
        missions:progress(player,now).map(m=>({...m,done:done.includes(m.key)}))}
    },
    wear(player,key) {
      const hat = HATS.find(h=>h.key===key)
      if (!hat || stars.get(player).n<hat.stars) return false
      wear.run(player,key)
      return true
    }
  }
}
