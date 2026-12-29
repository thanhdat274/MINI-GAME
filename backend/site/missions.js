const { dayOf, weekStart, missionsOf, weeklyMissions, GAME_GROUPS: choices, GAME_IDS: games } = require('../../frontend/src/progress.mjs')

const dayMs = 86400000
// Chạy trong giao dịch của hub hoặc profile. Khóa (player,day,mission) giữ từng sao duy nhất.
module.exports = db => {
  db.exec('CREATE TABLE IF NOT EXISTS mission_visits(player TEXT PRIMARY KEY, day INTEGER NOT NULL)')
  const last = db.prepare('SELECT day FROM mission_visits WHERE player=?')
  const visit = db.prepare('INSERT OR REPLACE INTO mission_visits VALUES(?,?)')
  const plays = db.prepare(`SELECT src,res,online,(finished+25200000)/86400000 AS day
    FROM plays WHERE player=? AND finished>=? AND finished<=?`)
  const earned = db.prepare('SELECT day,mission FROM site_stars WHERE player=? AND day>=?')
  const grant = db.prepare(`INSERT OR IGNORE INTO site_stars(player,day,mission)
    SELECT ?,json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?)`)

  return (id, now) => {
    const day = dayOf(now), monday = dayOf(weekStart(now))
    const previous = last.get(id)?.day
    const since = weekStart(Math.min(previous ?? day,day)*dayMs)
    const rows = plays.all(id,since,now)
    const got = new Set(earned.all(id,dayOf(since)).map(r=>r.day+'/'+r.mission))
    const pending = []
    function award(date,key) {
      if (!got.has(date+'/'+key)) pending.push([date,key])
    }
    // Nhiệm vụ thêm, độc lập với thưởng trọn bộ và chỉ nhận một lần mỗi tuần.
    function revisit(date,records) {
      const days = new Map()
      for (const r of records) {
        if (!games.includes(r.src)) continue
        if (!days.has(r.src)) days.set(r.src,new Set())
        days.get(r.src).add(r.day)
      }
      const options = [...days].sort((a,b)=>b[1].size-a[1].size || Number(a[1].has(day))-Number(b[1].has(day)) || a[0].localeCompare(b[0]))
      const [game,dates] = options[0] || [games[Math.floor(date/7)%games.length],new Set()]
      const done = dates.size>=2 || got.has(date+'/return:1')
      if (done) {
        award(date,'return:1')
        award(date,'return:2')
      }
      return {game,done,value:done?2:dates.size,goal:2,stars:2,playedToday:dates.has(day),lastDay:day===date+6}
    }
    function period(date,week,records) {
      const stars = week ? 2 : 1, bonus = week ? 3 : 1
      const tasks = (week ? weeklyMissions : missionsOf(date)).map(({key,label,goal,value})=>{
        const amount = Math.min(goal,value(records))
        const first = week ? 'week:'+key+':1' : key
        const done = amount===goal || got.has(date+'/'+first)
        if (done) {
          award(date,first)
          if (week) award(date,'week:'+key+':2')
        }
        const seen = new Set(records.filter(r=>key!=='victories'||r.res===1).map(r=>r.src))
        const pool = choices[key] || games
        const offset = date%pool.length
        const rotated = [...pool.slice(offset),...pool.slice(0,offset)]
        const game = key==='daily' ? 'daily' : key==='online' ? 'prism' :
          rotated.find(g=>!seen.has(g)) || rotated[0]
        return {key,label,goal,value:done?goal:amount,done,stars,game,playedToday:key==='visits' && records.some(r=>r.day===day)}
      })
      const complete = tasks.every(t=>t.done)
      if (complete) for(let n=1;n<=bonus;n++) award(date,(week?'week':'day')+':bonus:'+n)
      return {tasks,complete,bonus,end:(date+(week?7:1))*dayMs-25200000}
    }
    const byDay = new Map(), byWeek = new Map()
    for (const r of rows) {
      const start = dayOf(weekStart(r.day*dayMs))
      if (!byWeek.has(start)) byWeek.set(start,[])
      if (!byDay.has(r.day)) byDay.set(r.day,[])
      byDay.get(r.day).push(r)
      byWeek.get(start).push(r)
    }
    // Chốt cả kỳ vừa qua nếu người chơi kết thúc ván rồi đóng trang.
    for (const [d,list] of byDay) if (d<day) period(d,false,list)
    for (const [w,list] of byWeek) if (w<monday) { period(w,true,list); revisit(w,list) }
    const daily = period(day,false,byDay.get(day)||[])
    const weekly = period(monday,true,byWeek.get(monday)||[])
    const comeback = revisit(monday,byWeek.get(monday)||[])
    if (pending.length) grant.run(id,JSON.stringify(pending))
    if (day!==previous) visit.run(id,day)
    return {daily,weekly,comeback}
  }
}
