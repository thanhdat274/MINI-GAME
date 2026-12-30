const { dayOf, weekStart } = require('../../frontend/src/progress.mjs')
const day = 86400000
const gifts = [1,1,2,1,2,2,5]
const festivals = [
  ['Thử tài trí nhớ','memory','link','mines','sudoku'],
  ['Đấu trí bàn cờ','caro','chess','xiangqi','mandarin','typhu'],
  ['Ngày hội dân gian','tug','marbles','mandarin','ludo'],
  ['Đại hội phản xạ','bomb','snake','archery','bowling','prism','stars','chicken','ship'],
  ['Vui cùng con chữ','chain','guess','rebus']
]

// hub giữ giao dịch ghi trong suốt lượt xem hoặc điểm danh.
module.exports = db => {
  const stamp = db.prepare("SELECT count(*) n,max(day) last FROM site_stars WHERE player=? AND mission='stamp:1'")
  const grant = db.prepare('INSERT OR IGNORE INTO site_stars VALUES(?,?,?)')
  const milestones = db.prepare("SELECT max(CASE mission WHEN 'duoBonus:1' THEN 3 ELSE 1 END) n FROM site_stars WHERE player=? AND day=? AND mission IN ('duo:1','duoBonus:1')")
  const games = db.prepare('SELECT DISTINCT src FROM plays WHERE player=? AND finished BETWEEN ? AND ?')
  const together = db.prepare(`WITH peers AS (
    SELECT CASE WHEN sender=?1 THEN target ELSE sender END peer,time FROM friends
    WHERE ok=1 AND (sender=?1 OR target=?1)
  ), matches AS (
    SELECT DISTINCT src,game,player,finished FROM plays WHERE online AND finished BETWEEN ?2 AND ?3
  )
  SELECT count(*) n FROM (
    SELECT DISTINCT a.src,a.game FROM matches a JOIN matches b USING(src,game)
    JOIN peers ON b.player=peer WHERE a.player=?1 AND a.finished>=time AND b.finished>=time
  )`)
  const board = db.prepare(`WITH verified AS (
    SELECT *,count(*) OVER(PARTITION BY src,game) participants FROM plays
    WHERE online AND finished>=?1 AND finished<?2 AND player NOT LIKE 'local:%'
  ), rounds AS (
    SELECT player,name,res,row_number() OVER(PARTITION BY player ORDER BY finished,src,game) seq
    FROM verified WHERE participants>=2
  ), totals AS (
    SELECT player,max(CASE WHEN seq=1 THEN name END) name,count(*) games,
      sum(CASE res WHEN 1 THEN 3 WHEN 0 THEN 1 ELSE 0 END) score
    FROM rounds WHERE seq<=10 GROUP BY player
  ), ranked AS (
    SELECT *,rank() OVER(ORDER BY score DESC) place FROM totals
  )
  SELECT coalesce(nullif(p.name,''),nullif(r.name,''),'Người chơi') name,
    games,score,r.place,r.player=?3 mine FROM ranked r LEFT JOIN people p USING(player)
    ORDER BY mine DESC,r.place,r.player LIMIT 11`)
  const standings = (id,start,end) => {
    const rows = board.all(start,end,id)
    const mine = rows.find(r=>r.mine)
    return {mine,top:rows.sort((a,b)=>a.place-b.place).slice(0,10)}
  }
  return (id,now,check) => {
    const today = dayOf(now), start = weekStart(now), monday = dayOf(start)
    const end = start+7*day, weekend = start+5*day
    let added = 0
    function award(date,key,n) {
      for(let i=1;i<=n;i++) added += Number(grant.run(id,date,key+':'+i).changes)
    }
    const {n,last} = stamp.get(id)
    const index = last===today ? (n-1)%7 : n%7
    if(check && last!==today) award(today,'stamp',gifts[index])
    const [title,...pool] = festivals[Math.floor(monday/7)%festivals.length]
    const played = games.all(id,start,now).map(r=>r.src).filter(src=>pool.includes(src))
    if(played.length>=2) award(monday,'festival',4)
    const shared = Math.max(together.get(id,start,now).n,milestones.get(id,monday).n || 0)
    if(shared>=1) award(monday,'duo',1)
    if(shared>=3) award(monday,'duoBonus',3)
    // Chỉ nhận thưởng trong thời gian diễn ra, dựa trên ván có đối thủ riêng biệt.
    const local=new Date(now+25200000),quarter=Math.floor(local.getUTCMonth()/3)
    const boundary=q=>Date.UTC(local.getUTCFullYear(),3*q,1)-25200000
    const season={title:['Xuân khai hội','Hè tranh tài','Thu chinh phục','Đông hội ngộ'][quarter],
      start:boundary(quarter),end:boundary(quarter+1),goal:3,stars:8}
    season.progress=db.prepare(`SELECT count(DISTINCT a.src) n FROM plays a
      WHERE a.player=?1 AND a.online AND a.res=1 AND a.finished BETWEEN ?2 AND ?3
      AND EXISTS(SELECT 1 FROM plays b WHERE b.src=a.src AND b.game=a.game AND b.player<>a.player
        AND b.online AND b.finished BETWEEN ?2 AND ?3)`).get(id,season.start,now).n
    if(season.progress>=season.goal)award(dayOf(season.start),'seasonal',season.stars)
    const campaigns=db.prepare("SELECT 1 FROM sqlite_master WHERE name='campaigns'").get() ?
      db.prepare(`SELECT id,title,src,start,end,goal,stars FROM campaigns
        WHERE stopped IS NULL AND start<=?1 AND end>?1 ORDER BY end`).all(now) : []
    for(const event of campaigns){
      const {n}=db.prepare(`WITH rounds AS (
        SELECT game,player FROM plays WHERE src=?1 AND online AND finished BETWEEN ?2 AND ?3
      ) SELECT count(*) n FROM (SELECT game FROM rounds GROUP BY game HAVING
        count(DISTINCT player)>1 AND max(player=?4)=1)`).get(event.src,event.start,now,id)
      event.progress=Math.min(n,event.goal)
      if(n>=event.goal)award(dayOf(event.start),'campaign:'+event.id,event.stars)
    }
    const previous = standings(id,start-2*day,start)
    const result = previous.mine
    const prize = result?.score>0 ? [0,8,5,3][result.place] || 0 : 0
    award(monday-7,'cup',prize)
    return {season,campaigns,today,gifts,index,checked:check||last===today,added,title,pool,played,shared,
      weekend,end,previous,prize,current:now>=weekend ? standings(id,weekend,now+1) : null}
  }
}
