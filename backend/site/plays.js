// Gộp kết quả của mọi trò thành một danh sách. Mỗi trò vẫn ghi vào bảng của mình.
const { DAY_CAP, XP, dayOf, dayStart, streakOf, streakStars } = require('../../frontend/src/progress.mjs')

const sources = {
  game_results: "SELECT src,game,player,name,res,online,finished,0 FROM game_results",
  sudoku_games: "SELECT 'sudoku',game,player,name,1,0,finished,0 FROM sudoku_games WHERE finished IS NOT NULL",
  memory_results: "SELECT 'memory' AS src,game,player,name,1 AS res,0 AS online,finished,size AS pairs FROM memory_results",
  caro_scores: "SELECT 'caro',game,player,name,outcome,mode='room',finished,0 FROM caro_scores WHERE mode<>'local'",
  chain_scores: "SELECT 'chain',game,player,name,CASE won WHEN 1 THEN 1 ELSE -1 END,mode='room',finished,0 FROM chain_scores WHERE mode<>'local'",
  ship_scores: "SELECT 'ship',game,player,name,CASE won WHEN 1 THEN 1 ELSE -1 END,mode='room',finished,0 FROM ship_scores",
  ludo_scores: "SELECT 'ludo',game,player,name,CASE won WHEN 1 THEN 1 ELSE -1 END,mode='room',finished,0 FROM ludo_scores",
  chess_scores: "SELECT 'chess',game,player,name,outcome,1,finished,0 FROM chess_scores",
  xiangqi_scores: "SELECT 'xiangqi',game,player,name,outcome,1,finished,0 FROM xiangqi_scores",
  chess_bots: "SELECT 'chess',game,player,'',outcome,0,finished,0 FROM chess_bots",
  mandarin_scores: "SELECT 'mandarin',game,player,name,outcome,1,finished,0 FROM mandarin_scores",
  marbles_scores: "SELECT 'marbles',game,player,name,outcome,1,finished,0 FROM marbles_scores",
  tug_scores: "SELECT 'tug',game,player,name,outcome,1,finished,0 FROM tug_scores",
  rebus_scores: "SELECT 'rebus',game,player,name,outcome,1,finished,0 FROM rebus_scores",
  daily_runs: "SELECT 'daily',day||':'||kind,player,name,CASE WHEN kind IN ('memory','words') OR score>0 THEN 1 ELSE -1 END,0,finished,0 FROM daily_runs WHERE finished IS NOT NULL"
}
const ready = new WeakMap()

function build(db) {
  const has = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(t => t.name))
  const parts = Object.entries(sources).filter(([table]) => has.has(table)).map(([, sql]) => sql)
  // Tên cột phải có ở nhánh đầu, dù nhánh đó là bảng nào.
  db.exec(`CREATE TEMP VIEW IF NOT EXISTS plays(src,game,player,name,res,online,finished,pairs) AS ${parts.join(' UNION ALL ')}`)
  require('./stars')(db)
  const days = db.prepare('SELECT DISTINCT (finished+25200000)/86400000 AS day FROM plays WHERE player=? ORDER BY day DESC') // Ngày Việt Nam.
  const xpOf = `CASE WHEN src='memory' THEN pairs*${XP.pair} WHEN res=1 THEN ${XP.win} WHEN res=0 THEN ${XP.draw} ELSE ${XP.loss} END`
  const daysXp = `SELECT player,(finished+25200000)/86400000 AS day,min(${DAY_CAP},sum(${xpOf})) AS xp FROM plays`
  const total = db.prepare(`SELECT coalesce(sum(xp),0) AS n FROM (${daysXp} WHERE player=? GROUP BY day)`)
  const top = db.prepare(`WITH w AS (SELECT player,sum(xp) AS xp FROM (${daysXp} WHERE finished>=? AND player NOT LIKE 'local:%' GROUP BY player,day) GROUP BY player),
    r AS (SELECT player,xp,rank() OVER (ORDER BY xp DESC) AS position FROM w)
    SELECT * FROM r WHERE position<=5 OR player=? ORDER BY position,player LIMIT 12`)
  const today = db.prepare('SELECT src,res,online FROM plays WHERE player=? AND finished>=?')
  const streakStar = db.prepare('INSERT OR IGNORE INTO site_stars VALUES(?,?,?)')
  const streak = (player, now) => streakOf(days.all(player).map(row => row.day), dayOf(now))
  return {
    streak,
    // Sao chuỗi ngày chỉ trao một lần mỗi ngày, dù chơi trò nào.
    rewardStreak(player, now) {
      const list = days.all(player)
      if (list[0]?.day !== dayOf(now)) return null
      const count = streak(player, now)
      let stars = 0
      for (let n = 1; n <= streakStars(count); n++) stars += Number(streakStar.run(player, dayOf(now), 'streak' + n).changes)
      return stars ? { days: count, stars } : null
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
