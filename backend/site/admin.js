const {dayStart,RANKED_GAMES}=require('../../frontend/src/progress.mjs')
const day=86400000
module.exports=db=>{
  db.exec(`CREATE TABLE IF NOT EXISTS admins(name TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS campaigns(
      id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,src TEXT NOT NULL,
      start INTEGER NOT NULL,end INTEGER NOT NULL,goal INTEGER NOT NULL,stars INTEGER NOT NULL,
      creator TEXT NOT NULL,stopped INTEGER,operator TEXT);
    CREATE INDEX IF NOT EXISTS campaign_dates ON campaigns(end,start);
    CREATE TABLE IF NOT EXISTS rejected_scores(player TEXT,day INTEGER,count INTEGER,PRIMARY KEY(player,day))`)
  const allowed=db.prepare('SELECT 1 FROM admins WHERE name=?')
  const isAdmin=name=>!!name&&!!allowed.get(name)
  const recent=db.prepare('SELECT * FROM campaigns ORDER BY id DESC LIMIT 50')
  const add=db.prepare('INSERT INTO campaigns(title,src,start,end,goal,stars,creator) VALUES(?,?,?,?,?,?,?)')
  const stop=db.prepare('UPDATE campaigns SET stopped=?1,operator=?2 WHERE id=?3 AND stopped IS NULL AND end>?1')
  const totals=db.prepare(`SELECT (SELECT count(*) FROM users) accounts,
    (SELECT count(*) FROM people WHERE seen>=?1) connected,
    (SELECT count(DISTINCT player) FROM plays WHERE finished BETWEEN ?2 AND ?4) today,
    (SELECT count(DISTINCT player) FROM plays WHERE finished BETWEEN ?3 AND ?4) active,
    (SELECT coalesce(sum(count),0) FROM rejected_scores WHERE day>=?3) rejected`)
  const breakdown=db.prepare(`SELECT src,count(DISTINCT CASE WHEN src='daily' THEN player||':'||game ELSE game END) games,count(DISTINCT player) players,
    count(DISTINCT CASE WHEN online THEN game END) online FROM plays WHERE finished BETWEEN ? AND ?
    GROUP BY src ORDER BY games DESC,src`)
  // First active day in the baseline week, including returning players.
  // Exclude today so everyone has seven complete days of follow-up.
  const retention=db.prepare(`WITH daily AS (
    SELECT src,player,CAST((finished-?1)/86400000 AS INTEGER) d,count(DISTINCT game) n
    FROM plays WHERE finished>=?1 AND finished<?2 AND src!='daily'
    GROUP BY src,player,d
  ), tracked AS (
    SELECT *,min(d) OVER (PARTITION BY src,player) firstDay FROM daily
  )
  SELECT src,sum(d=firstDay) players,sum(d=firstDay AND n>=2) replay,
    sum(d=firstDay+1) tomorrow,sum(d=firstDay+7) week
    FROM tracked WHERE firstDay<7 GROUP BY src ORDER BY players DESC,src`)
  function handle(action,body,name,send){
    if(!isAdmin(name))return send({error:'Bạn chưa có quyền quản trị.'},403)
    const now=Date.now(),today=dayStart(now),since=today-6*day
    const safety=require('./safety')(db)
    if(action==='review'){
      if(!safety.decide(body,name,now))return send({error:'Không thể xử lý báo cáo này. Hãy làm mới.'},409)
    }else if(action==='create'){
      const {title,src,start,end,goal,stars}=body
      if(typeof title!=='string'||!title.trim()||title.length>60||!RANKED_GAMES.includes(src)||
        ![start,end,goal,stars].every(Number.isSafeInteger)||goal<1||goal>100||stars<1||stars>20||
        start<now-120000||start>now+90*day||end<=Math.max(start,now)||end-start>31*day)
        return send({error:'Kiểm tra tên, trò chơi, thời gian và mức thưởng.'},400)
      const from=Math.max(now,start)
      db.exec('BEGIN IMMEDIATE')
      try{
        const exists=db.prepare('SELECT 1 FROM campaigns WHERE src=? AND stopped IS NULL AND start<? AND end>?').get(src,end,from)
        if(!exists)add.run(title.trim(),src,from,end,goal,stars,name)
        db.exec('COMMIT')
        if(exists)return send({error:'Trò này đã có sự kiện trùng thời gian.'},409)
      }catch(e){db.exec('ROLLBACK');throw e}
    }else if(action==='stop'){
      if(!Number.isSafeInteger(body.id)||!stop.run(now,name,body.id).changes)return send({error:'Sự kiện không còn hoạt động.'},409)
    }else if(action!=='stats')return send({error:'Yêu cầu không hợp lệ.'},400)
    const baseline=today-14*day
    return send({now,...safety.summary(now),totals:totals.get(now-50000,today,since,now),games:breakdown.all(since,now),campaigns:recent.all(),
      baseline,retention:retention.all(baseline,today)})
  }
  return {isAdmin,handle}
}
