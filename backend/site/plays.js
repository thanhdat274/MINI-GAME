// Gộp kết quả của mọi trò thành một danh sách. Mỗi trò vẫn ghi vào bảng của mình.
const { DAY_CAP, RANKED_GAMES, RANK_POINTS, XP, achievementsOf, dayOf, dayStart, levelOf, prevSeasonOf, rankOf, seasonOf, streakOf, streakStars } = require('../../frontend/src/progress.mjs')

// Trò nào tự tính điểm hạng thì ghi vào game_ranks, còn lại theo thắng, hòa, thua.
const rpExpr = `coalesce(rp,CASE WHEN res=1 THEN ${RANK_POINTS.win} WHEN res=0 THEN ${RANK_POINTS.draw} ELSE ${RANK_POINTS.loss} END)`
const sources = {
  game_results: "SELECT src,game,player,name,res,online,finished,0,CASE src WHEN 'typhu' THEN (SELECT rp FROM game_ranks k WHERE k.src=r.src AND k.game=r.game AND k.player=r.player) END FROM game_results r",
  snake_scores: "SELECT 'snake',id,player_id,player_name,CASE won WHEN 1 THEN 1 ELSE -1 END,difficulty='online',played_at,0,NULL FROM snake_scores",
  sudoku_games: "SELECT 'sudoku',game,player,name,1,0,finished,0,NULL FROM sudoku_games WHERE finished IS NOT NULL",
  memory_results: "SELECT 'memory' AS src,game,player,name,1 AS res,0 AS online,finished,size%100 AS pairs,NULL FROM memory_results",
  caro_scores: "SELECT 'caro',game,player,name,outcome,mode='room',finished,0,NULL FROM caro_scores WHERE player NOT LIKE 'local:%'",
  reversi_scores: "SELECT 'reversi',game,player,name,outcome,mode='room',finished,0,NULL FROM reversi_scores WHERE player NOT LIKE 'local:%'",
  chain_scores: "SELECT 'chain',game,player,name,CASE won WHEN 1 THEN 1 ELSE -1 END,mode='room',finished,0,NULL FROM chain_scores WHERE player NOT LIKE 'local:%'",
  ship_scores: "SELECT 'ship',game,player,name,CASE won WHEN 1 THEN 1 ELSE -1 END,mode='room',finished,0,NULL FROM ship_scores",
  ludo_scores: "SELECT 'ludo',game,player,name,CASE won WHEN 1 THEN 1 ELSE -1 END,mode='room',finished,0,NULL FROM ludo_scores",
  chess_scores: "SELECT 'chess',game,player,name,outcome,1,finished,0,NULL FROM chess_scores",
  xiangqi_scores: "SELECT 'xiangqi',game,player,name,outcome,1,finished,0,NULL FROM xiangqi_scores",
  chess_bots: "SELECT 'chess',game,player,'',outcome,0,finished,0,NULL FROM chess_bots",
  mandarin_scores: "SELECT 'mandarin',game,player,name,outcome,1,finished,0,NULL FROM mandarin_scores",
  marbles_scores: "SELECT 'marbles',game,player,name,outcome,1,finished,0,NULL FROM marbles_scores",
  bowling_scores: "SELECT 'bowling',game,player,name,outcome,1,finished,0,NULL FROM bowling_scores",
  archery_scores: "SELECT 'archery',game,player,name,outcome,1,finished,0,NULL FROM archery_scores",
  tug_scores: "SELECT 'tug',game,player,name,outcome,1,finished,0,NULL FROM tug_scores",
  chicken_scores: "SELECT 'chicken',game,player,name,outcome,online,finished,0,NULL FROM chicken_scores",
  rebus_scores: "SELECT 'rebus',game,player,name,outcome,1,finished,0,NULL FROM rebus_scores",
  daily_runs: "SELECT 'daily',day||':'||kind,player,name,CASE WHEN kind IN ('memory','words','watersort') OR score>0 THEN 1 ELSE -1 END,0,finished,0,NULL FROM daily_runs WHERE finished IS NOT NULL"
}
const ready = new WeakMap()

function build(db) {
  const has = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(t => t.name))
  const parts = Object.entries(sources).filter(([table]) => has.has(table)).map(([, sql]) => sql)
  // Tên cột phải có ở nhánh đầu, dù nhánh đó là bảng nào.
  db.exec(`CREATE TEMP VIEW IF NOT EXISTS plays(src,game,player,name,res,online,finished,pairs,rp) AS ${parts.join(' UNION ALL ')}`)
  require('./stars')(db)
  const shop = require('./shop')(db)
  const days = db.prepare('SELECT DISTINCT (finished+25200000)/86400000 AS day FROM plays WHERE player=? ORDER BY day DESC') // Ngày Việt Nam.
  const xpOf = `CASE WHEN src='memory' THEN pairs*${XP.pair} WHEN res=1 THEN ${XP.win} WHEN res=0 THEN ${XP.draw} ELSE ${XP.loss} END`
  const daysXp = `SELECT player,(finished+25200000)/86400000 AS day,min(${DAY_CAP},sum(${xpOf})) AS xp FROM plays`
  const total = db.prepare(`SELECT coalesce(sum(xp),0) AS n FROM (${daysXp} WHERE player=? GROUP BY day)`)
  const top = db.prepare(`WITH w AS (SELECT player,sum(xp) AS xp FROM (${daysXp} WHERE finished>=? AND player NOT LIKE 'local:%' GROUP BY player,day) GROUP BY player),
    r AS (SELECT player,xp,rank() OVER (ORDER BY xp DESC) AS position FROM w)
    SELECT * FROM r WHERE position<=5 OR player=? ORDER BY position,player LIMIT 12`)
  const today = db.prepare('SELECT src,res,online FROM plays WHERE player=? AND finished>=?')
  const summaryRows = db.prepare(`SELECT src,count(*) AS games,count(DISTINCT (finished+25200000)/86400000) AS days,sum(res=1) AS wins,sum(online) AS online,sum(${xpOf}) AS xp FROM plays WHERE player=? GROUP BY src`)
  const grantBadges = db.prepare("INSERT OR IGNORE INTO site_stars(player,day,mission) SELECT ?,0,value FROM json_each(?)")
  const achDone = db.prepare('SELECT mission FROM site_stars WHERE player=? AND day=0')
  const rankedIn = RANKED_GAMES.map(g => `'${g}'`).join(',')
  const seasonPlayer = db.prepare(`SELECT src,finished>=?2 AS cur,count(*) AS games,sum(res=1) AS wins,sum(res=-1) AS losses,sum(${rpExpr}) AS rp
    FROM plays WHERE player=?1 AND online AND src IN (${rankedIn}) AND finished>=?3 AND finished<?4 GROUP BY src,cur`)
  const seasonLog = db.prepare(`SELECT src,res,${rpExpr} AS delta,finished FROM plays
    WHERE player=?1 AND online AND src IN (${rankedIn}) AND finished>=?2 AND finished<?3 ORDER BY finished DESC LIMIT 12`)
  const seasonAllRp = db.prepare(`SELECT player,max(0,sum(${rpExpr})) AS rp FROM plays
    WHERE online AND src IN (${rankedIn}) AND finished>=?1 AND finished<?2 GROUP BY player`)
  const seasonTop = db.prepare(`WITH s AS (
    SELECT player,name,max(finished) AS latest,count(*) AS games,sum(res=1) AS wins,sum(res=-1) AS losses,max(0,sum(${rpExpr})) AS rp
    FROM plays WHERE online AND src IN (${rankedIn}) AND finished>=?1 AND finished<?2 AND player NOT LIKE 'local:%' GROUP BY player
  ), r AS (
    SELECT *,rank() OVER (ORDER BY rp DESC,wins DESC,losses) AS position,
      row_number() OVER (ORDER BY rp DESC,wins DESC,losses,player) AS n FROM s
  ) SELECT player,name,player=?3 AS mine,player NOT LIKE 'user:%' AS guest,rp,wins,losses,games,position FROM r WHERE n<=20 OR mine ORDER BY n`)
  const streakStar = db.prepare('INSERT OR IGNORE INTO site_stars VALUES(?,?,?)')
  const streak = (player, now) => streakOf(days.all(player).map(row => row.day), dayOf(now))
  function seasonRank(player, now) {
    const cur = seasonOf(now), prev = prevSeasonOf(now)
    const rows = seasonPlayer.all(player, cur.start, prev.start, cur.end)
    let curRp = 0, curWins = 0, curGames = 0, prevRp = 0, prevGames = 0
    const byGame = []
    for (const r of rows) {
      if (r.cur) {
        const grp = Math.max(0, Number(r.rp) || 0)
        curRp += grp; curWins += Number(r.wins) || 0; curGames += Number(r.games) || 0
        byGame.push({ game: r.src, games: Number(r.games) || 0, wins: Number(r.wins) || 0, rp: grp, tier: rankOf(grp) })
      } else {
        prevRp += Math.max(0, Number(r.rp) || 0); prevGames += Number(r.games) || 0
      }
    }
    byGame.sort((a, b) => b.rp - a.rp)
    let previous = null
    if (prevGames > 0) {
      const tier = rankOf(prevRp)
      previous = { id: prev.id, label: prev.label, rp: prevRp, games: prevGames, tier }
      for (let n = 1; n <= tier.stars; n++) streakStar.run(player, 0, `season:${prev.id}:${n}`)
    }
    shop.trophy(player,previous)
    shop.trophy(player,{...cur,rp:curRp})
    return {
      current: { id: cur.id, label: cur.label, end: cur.end, rp: curRp, wins: curWins, games: curGames, tier: rankOf(curRp), byGame },
      previous,
      history: seasonLog.all(player, cur.start, cur.end).map(r => ({ game: r.src, res: r.res, delta: Number(r.delta) || 0, finished: r.finished }))
    }
  }
  function achievements(player, now, friends = 0, precomputedGames = null) {
    const rows = precomputedGames || summaryRows.all(player)
    let games = 0, winningGames = 0, onlineGames = 0, masters = 0
    let wins = 0, online = 0, distinct = 0, maxLevel = 0, dailyCount = 0
    for (const r of rows) {
      const src = r.src ?? r.game
      if (src === 'daily') { dailyCount += Number(r.games) || 0; continue }
      distinct++
      games += Number(r.games) || 0
      if (r.wins > 0) winningGames++
      if (r.online > 0) onlineGames++
      wins += Number(r.wins) || 0
      online += Number(r.online) || 0
      const lvl = r.level ?? levelOf(Number(r.xp) || 0).level
      if (lvl >= 5) masters++
      if (lvl > maxLevel) maxLevel = lvl
    }
    let best = 0, run = 0, previous
    for (const {day} of days.all(player)) {
      run = previous === day + 1 ? run + 1 : 1
      best = Math.max(best, run)
      previous = day
    }
    const byGame = new Map(rows.map(r=>[r.src ?? r.game,r]))
    const pending = []
    const list = achievementsOf({ byGame, games, winningGames, onlineGames, masters, wins, online, distinct, maxLevel, streak: best, friends, dailyCount })
    const got = new Set(achDone.all(player).map(r => r.mission))
    for (const a of list) {
      if (got.has('ach:' + a.id + ':1')) { a.done = true; a.value = a.goal }
      if (!a.done) continue
      for (let n = 1; n <= a.stars; n++) {
        const key = `ach:${a.id}:${n}`
        if (!got.has(key)) pending.push(key)
      }
    }
    if (pending.length) grantBadges.run(player,JSON.stringify(pending))
    return list
  }
  return {
    streak,
    achievements,
    seasonRank,
    seasonBoard: (now, player) => {
      const s = seasonOf(now)
      return { season: s, rows: seasonTop.all(s.start, s.end, player) }
    },
    seasonRpMap: now => {
      const s = seasonOf(now)
      return new Map(seasonAllRp.all(s.start, s.end).map(r => [r.player, Number(r.rp) || 0]))
    },
    // Sao chuỗi ngày chỉ trao một lần mỗi ngày, dù chơi trò nào.
    rewardStreak(player, now) {
      const list = days.all(player)
      if (list[0]?.day !== dayOf(now)) return null
      const count = streak(player, now)
      let stars = 0
      for (let n = 1; n <= streakStars(count); n++) stars += Number(streakStar.run(player, dayOf(now), 'streak' + n).changes)
      return stars ? { days: count, stars } : null
    },
    // Cả bàn cùng hết ván: một câu đọc và một câu ghi cho mọi người.
    rewardStreaks(players, now) {
      const today = dayOf(now), daysOf = new Map(players.map(p => [p, []])), rows = []
      const list = db.prepare(`SELECT DISTINCT player,(finished+25200000)/86400000 AS day FROM plays WHERE player IN (${players.map(() => '?')}) ORDER BY day DESC`).all(...players)
      for (const { player, day } of list) daysOf.get(player).push(day)
      for (const [player, days] of daysOf)
        if (days[0] === today) for (let n = 1; n <= streakStars(streakOf(days, today)); n++) rows.push([player, 'streak' + n])
      if (rows.length) db.prepare("INSERT OR IGNORE INTO site_stars SELECT json_extract(value,'$[0]'),?1,json_extract(value,'$[1]') FROM json_each(?2)").run(today, JSON.stringify(rows))
    },
    playedToday: (player, now) => days.get(player)?.day === dayOf(now),
    xp: player => total.get(player).n,
    top: (since, player) => top.all(since, player),
    today: (player, now) => today.all(player, dayStart(now))
  }
}

// Dựng khi dùng lần đầu, lúc bảng của mọi trò đã có.
module.exports = db => {
  if (!ready.has(db)) ready.set(db, build(db))
  return ready.get(db)
}
module.exports.tables = Object.keys(sources)
module.exports.rpExpr = rpExpr
