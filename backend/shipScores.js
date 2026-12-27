const { dayOf, dayStart, gradeOf, missionsOf, skins, streakOf, streakStars, weekStart } = require('../frontend/src/games/ship/progress.mjs')

module.exports = function createScores(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS ship_scores (
      game TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL,
      mode TEXT NOT NULL, won INTEGER NOT NULL CHECK(won IN (0,1)),
      finished INTEGER NOT NULL, PRIMARY KEY(game,player)
    );
    CREATE INDEX IF NOT EXISTS ship_mode_player ON ship_scores(mode,player);
    CREATE INDEX IF NOT EXISTS ship_player ON ship_scores(player,finished);
    CREATE TABLE IF NOT EXISTS ship_stars (
      player TEXT NOT NULL, day INTEGER NOT NULL, mission TEXT NOT NULL, PRIMARY KEY(player,day,mission)
    );
    CREATE TABLE IF NOT EXISTS ship_campaign (
      player TEXT NOT NULL, stage INTEGER NOT NULL, stars INTEGER NOT NULL, PRIMARY KEY(player,stage)
    );
    CREATE TABLE IF NOT EXISTS ship_skins (player TEXT PRIMARY KEY, skin TEXT NOT NULL);
  `)
  // Matches saved before statistics existed keep their 3 points per win.
  const columns = db.prepare('PRAGMA table_info(ship_scores)').all().map(column=>column.name)
  if (!columns.includes('points')) db.exec(`BEGIN;
    ${['points','shots','hits','sunk','combo','remaining'].map(name=>`ALTER TABLE ship_scores ADD COLUMN ${name} INTEGER NOT NULL DEFAULT 0;`).join('')}
    UPDATE ship_scores SET points=won*3; COMMIT;`)

  const add = db.prepare(`INSERT OR IGNORE INTO ship_scores(game,player,name,mode,won,finished,points,shots,hits,sunk,combo,remaining)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`)
  const ranking = db.prepare(`
    WITH stats AS (
      SELECT player, name, count(*) AS games, sum(won) AS wins, sum(1-won) AS losses, sum(points) AS points, max(rowid) AS latest
      FROM ship_scores WHERE mode=? AND finished>=? GROUP BY player
    ), ranked AS (
      SELECT player, name, player=? AS mine, player NOT LIKE 'user:%' AS guest, games, wins, losses, points,
        rank() OVER (ORDER BY points DESC,losses) AS position
      FROM stats
    )
    SELECT name, mine, guest, games, wins, losses, points, position,
      (SELECT sum(points) FROM ship_scores s WHERE s.player=ranked.player) AS career
    FROM ranked WHERE position<=10 OR mine ORDER BY position,name
  `)
  const career = db.prepare('SELECT coalesce(sum(points),0) AS n FROM ship_scores WHERE player=?')
  const today = db.prepare('SELECT * FROM ship_scores WHERE player=? AND finished>=?')
  const stars = db.prepare('SELECT count(*) AS n FROM ship_stars WHERE player=?')
  const earned = db.prepare('SELECT mission FROM ship_stars WHERE player=? AND day=?')
  const award = db.prepare('INSERT OR IGNORE INTO ship_stars VALUES(?,?,?)')
  const worn = db.prepare('SELECT skin FROM ship_skins WHERE player=?')
  const wear = db.prepare('INSERT INTO ship_skins VALUES(?,?) ON CONFLICT(player) DO UPDATE SET skin=excluded.skin')

  const played = db.prepare('SELECT DISTINCT (finished+25200000)/86400000 AS day FROM ship_scores WHERE player=? ORDER BY day DESC') // Vietnam days.
  const stagesWon = db.prepare('SELECT stage,stars FROM ship_campaign WHERE player=? ORDER BY stage')
  const conquer = db.prepare('INSERT INTO ship_campaign VALUES(?,?,?) ON CONFLICT(player,stage) DO UPDATE SET stars=max(stars,excluded.stars)')

  const streak = (player,now) => streakOf(played.all(player).map(row=>row.day),dayOf(now))
  const campaign = player => stagesWon.all(player).map(({stage,stars})=>({stage,stars}))
  const look = player => ({points:career.get(player).n,skin:worn.get(player)?.skin || 'classic'})
  const progress = (player,now) => {
    const rows = today.all(player,dayStart(now))
    return missionsOf(dayOf(now)).map(({key,label,goal,value})=>({key,label,goal,value:Math.min(goal,value(rows))}))
  }

  return {
    look,
    campaign,
    conquer(player,stage,stars) { conquer.run(player,stage,stars) },
    // Returns what each player gained, in the same order as `players`.
    record(game,mode,players,winner,time,points,stats) {
      return players.map(({id,name},seat)=>{
        const won = seat===winner, s = stats[seat], before = career.get(id).n
        if (!add.run(game,id,name,mode,Number(won),time,won ? points : 0,s.shots,s.hits,s.sunk,s.combo,s.remaining).changes) return null
        const missions = progress(id,time).filter(m=>m.value>=m.goal && award.run(id,dayOf(time),m.key).changes).map(m=>m.key)
        const days = streak(id,time), bonus = streakStars(days)
        let extra = 0
        for (let n=1;n<=bonus;n++) extra += award.run(id,dayOf(time),'streak'+n).changes
        const after = career.get(id).n
        return {points:after-before,missions,streak:extra ? {days,stars:extra} : null,promoted:gradeOf(after)>gradeOf(before)}
      })
    },
    list(mode,player,now,weekly) { return ranking.all(mode,weekly ? weekStart(now) : 0,player) },
    profile(player,now) {
      const done = earned.all(player,dayOf(now)).map(row=>row.mission)
      return {...look(player),stars:stars.get(player).n,streak:streak(player,now),playedToday:played.get(player)?.day===dayOf(now),campaign:campaign(player),
        missions:progress(player,now).map(m=>({...m,done:done.includes(m.key)}))}
    },
    wear(player,key) {
      const skin = skins.find(s=>s.key===key)
      if (!skin || stars.get(player).n<skin.stars || campaign(player).reduce((sum,s)=>sum+s.stars,0)<(skin.campaign || 0)) return false
      wear.run(player,key)
      return true
    }
  }
}
