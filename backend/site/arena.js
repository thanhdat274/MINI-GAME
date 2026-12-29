const {randomInt,randomUUID}=require('node:crypto')
const who=require('../core/who')
const games=require('./cupGames')
const {weekStart,dayOf}=require('../../frontend/src/progress.mjs')
const phrases=['👏','😄','❤️','🔥','Chào mọi người!','Chúc may mắn!','Nước hay quá!','Cảm ơn!','Hẹn đấu lại!']
const week=7*86400000, turn=120000
const fail=(error,status=409)=>[{error},status]
const makeCode=()=>String(randomInt(10000000,100000000))

module.exports=(db,clock=Date.now)=>{
  const record=require('../games/caro/caroScores')(db).record
  const result=require('./results').recorder(db)
  require('./plays')(db)
  db.exec(`CREATE TABLE IF NOT EXISTS clubs(code TEXT PRIMARY KEY,title TEXT);
    CREATE TABLE IF NOT EXISTS captains(club TEXT PRIMARY KEY,player TEXT);
    CREATE TABLE IF NOT EXISTS expelled(club TEXT,player TEXT,PRIMARY KEY(club,player));
    CREATE TABLE IF NOT EXISTS roster(player TEXT PRIMARY KEY,club TEXT,name TEXT,since INTEGER);
    CREATE INDEX IF NOT EXISTS club_players ON roster(club);
    CREATE TABLE IF NOT EXISTS cups(code TEXT PRIMARY KEY,state TEXT,updated INTEGER);
    CREATE INDEX IF NOT EXISTS cup_expiry ON cups(updated)`)
  const member=db.prepare('SELECT club,title FROM roster JOIN clubs ON code=club WHERE player=?')
  const club=db.prepare('SELECT * FROM clubs WHERE code=?')
  const create=db.prepare('INSERT INTO clubs VALUES(?,?)')
  const join=db.prepare('INSERT INTO roster VALUES(?,?,?,?)')
  const leave=db.prepare('DELETE FROM roster WHERE player=?')
  const clean=db.prepare('DELETE FROM clubs WHERE code=?1 AND NOT EXISTS(SELECT 1 FROM roster WHERE club=?1)')
  const size=db.prepare('SELECT count(*) n FROM roster WHERE club=?')
  const chief=db.prepare('SELECT player FROM captains WHERE club=?')
  const appoint=db.prepare('INSERT OR REPLACE INTO captains VALUES(?,?)')
  const successor=db.prepare('SELECT player FROM roster WHERE club=? ORDER BY since,rowid LIMIT 1')
  const target=db.prepare('SELECT player FROM roster WHERE club=? AND rowid=?')
  const ban=db.prepare('INSERT OR IGNORE INTO expelled VALUES(?,?)')
  const blocked=db.prepare('SELECT 1 FROM expelled WHERE club=? AND player=?')
  const rename=db.prepare('UPDATE clubs SET title=? WHERE code=?')
  const board=db.prepare(`WITH matches AS (
    SELECT player,finished,count(*) OVER(PARTITION BY src,game) n FROM plays
    WHERE online AND finished BETWEEN ?1 AND ?2
  ), scores AS (
    SELECT r.club,c.title,count(m.player) games,count(DISTINCT r.player) members,
      count(DISTINCT m.player) contributors
    FROM roster r JOIN clubs c ON c.code=r.club LEFT JOIN matches m
    ON m.player=r.player AND m.n>1 AND m.finished>=r.since GROUP BY r.club
  ), ranked AS (SELECT *,rank() OVER(ORDER BY games DESC,contributors DESC) place FROM scores)
  SELECT title,games,members,contributors,place,club=?3 mine FROM ranked
    WHERE games>0 OR club=?3 ORDER BY mine DESC,place,title LIMIT 11`)
  function captain(code){
    const leader=chief.get(code)||successor.get(code)
    if(leader&&!chief.get(code))appoint.run(code,leader.player)
    return leader?.player
  }
  const progress=db.prepare(`WITH matches AS (
    SELECT src,game,player,finished,count(*) OVER(PARTITION BY src,game) n
    FROM plays WHERE online AND finished BETWEEN ?1 AND ?2
  )
  SELECT r.rowid slot,r.name,r.player=?3 mine,r.player=?5 leader,count(m.game) games FROM roster r LEFT JOIN matches m
    ON m.player=r.player AND m.finished>=r.since AND m.n>1
    WHERE r.club=?4 GROUP BY r.player ORDER BY games DESC,r.since`)
  const reward=db.prepare('INSERT OR IGNORE INTO site_stars VALUES(?,?,?)')
  const earned=db.prepare("SELECT mission FROM site_stars WHERE player=? AND day=? AND mission LIKE 'club:%'")
  const get=db.prepare('SELECT state FROM cups WHERE code=? AND updated>=?')
  const save=db.prepare('INSERT OR REPLACE INTO cups VALUES(?,?,?)')
  const purge=db.prepare('DELETE FROM cups WHERE updated<?')
  const count=db.prepare("SELECT count(*) n FROM cups WHERE json_extract(state,'$.players[0].id')=? AND updated>?")
  function guild(action,b,{id,name},now){
    let mine=member.get(id)
    if(action==='found'||action==='enlist'){
      if(mine) return fail('Bạn đã có bang hội.')
      let code=b.code
      if(action==='found'){
        const title=typeof b.title==='string' && b.title.trim()
        if(!title||title.length>24) return fail('Tên bang cần từ 1 đến 24 ký tự.')
        do {code=makeCode()} while(club.get(code))
        create.run(code,title)
      } else if(typeof code!=='string'||!club.get(code)) return fail('Mã bang không đúng.')
      if(blocked.get(code,id))return fail('Bạn đã bị loại khỏi bang này.',403)
      if(size.get(code).n>=30) return fail('Bang đã đủ 30 người.')
      join.run(id,code,name,now)
      mine=member.get(id)
    }
    const leader=mine&&captain(mine.club)
    if(['rename','kick','transfer'].includes(action)){
      if(!mine||leader!==id)return fail('Chỉ bang chủ được quản lý bang.',403)
      if(action==='rename'){
        const title=typeof b.title==='string'&&b.title.trim()
        if(!title||title.length>24)return fail('Tên bang cần từ 1 đến 24 ký tự.')
        rename.run(title,mine.club)
        mine.title=title
      }else{
        const other=Number.isInteger(b.slot)&&target.get(mine.club,b.slot)
        if(!other||other.player===id)return fail('Hãy chọn thành viên khác.')
        if(action==='transfer')appoint.run(mine.club,other.player)
        else{ban.run(mine.club,other.player);leave.run(other.player)}
      }
    }
    const ranking=code=>board.all(weekStart(now),now,code||'').sort((a,b)=>a.place-b.place)
      .filter((r,i)=>i<10||r.mine)
    if(action==='quit' && mine){
      leave.run(id)
      if(leader===id){
        db.prepare('DELETE FROM captains WHERE club=?').run(mine.club)
        if(!captain(mine.club))db.prepare('DELETE FROM expelled WHERE club=?').run(mine.club)
      }
      clean.run(mine.club)
      return [{guild:null,ranking:ranking()}]
    }
    if(!mine) return [{guild:null,ranking:ranking()}]
    const start=weekStart(now),day=dayOf(start)
    const players=progress.all(start,now,id,mine.club,captain(mine.club))
    const total=players.reduce((s,p)=>s+p.games,0)
    const contributors=players.filter(p=>p.games>0).length
    const active=players.some(p=>p.mine&&p.games)
    const got=earned.all(id,day).map(r=>r.mission)
    const goals=[5,15].map((goal,i)=>{
      const stars=i?5:2,key='club:'+goal+':'
      let done=got.includes(key+1)
      if(!done && active && contributors>=2 && total>=goal){
        for(let n=1;n<=stars;n++) reward.run(id,day,key+n)
        done=true
      }
      return {goal,stars,done}
    })
    return [{ranking:ranking(mine.club),guild:{...mine,players,total,contributors,goals}}]
  }
  function round(c,seats,now){
    const number=(c.games.at(-1)?.round||0)+1
    for(let i=0;i<seats.length;i+=2)
      c.games.push(games.setup(c,{round:number,seats:seats.slice(i,i+2),moves:[],until:now+turn}))
  }
  function advance(c,now){
    const last=c.games.at(-1)?.round
    if(!last||c.champion!=null)return false
    const current=c.games.filter(g=>g.round===last && !g.draw)
    let changed=false
    for(const g of current) if(g.winner==null && now>=g.until){
      g.winner=g.seats[1-games.side(g)]
      g.timeout=true
      changed=true
    }
    if(current.every(g=>g.winner!=null)){
      if(current.length===1)c.champion=current[0].winner
      else round(c,current.map(g=>g.winner),now)
      changed=true
    }
    return changed
  }
  function run(action,b,me,now){
    if(['guild','found','enlist','quit','rename','kick','transfer'].includes(action))return guild(action,b,me,now)
    let code=b.code,c,changed=false
    if(action==='create'){
      purge.run(now-week)
      if(count.get(me.id,now-3600000).n>=8)return fail('Bạn đã tạo 8 giải trong một giờ. Thử lại sau.')
      do {code=makeCode()} while(get.get(code,0))
      if(b.kind!==undefined&&!games.kinds.includes(b.kind))return fail('Không hỗ trợ trò này.',400)
      c={kind:b.kind||'caro',id:randomUUID(),players:[me],games:[],chat:[]}
      changed=true
    }else{
      const row=typeof code==='string' && get.get(code,now-week)
      if(!row)return fail('Giải không tồn tại hoặc đã hết hạn.',404)
      c=JSON.parse(row.state)
    }
    let seat=c.players.findIndex(p=>p.id===me.id)
    if(advance(c,now))changed=true
    if(action==='join' && seat<0){
      if(c.games.length||c.players.length>=8)return fail('Giải đã bắt đầu hoặc đủ người. Bạn có thể xem.')
      seat=c.players.push(me)-1
      changed=true
    }else if(action==='start'){
      if(seat!==0||c.games.length||![2,4,8].includes(c.players.length))return fail('Chủ giải cần 2, 4 hoặc 8 người để bắt đầu.')
      round(c,c.players.map((_,i)=>i),now)
      changed=true
    }else if(action==='move'){
      const g=Number.isInteger(b.table)&&c.games[b.table]
      const signal=c.kind==='prism'&&['shout','catch'].includes(b.action)
      if(!g||g.draw||g.winner!=null||(!signal&&g.seats[games.side(g)]!==seat)||g.moves.length!==b.ply)
        return fail('Sai lượt hoặc bàn đã thay đổi.',403)
      const outcome=games.move(c,g,b,seat,now)
      if(outcome.error)return fail(outcome.error)
      if(!outcome.keepClock)g.until=now+turn
      if(outcome.winner!==undefined){
        const key='cup:'+c.id+':'+b.table
        const players=g.seats.map(i=>c.players[i])
        if(outcome.board)record(key,'room',players,outcome.board)
        else players.forEach((p,i)=>result(c.kind,key,p,outcome.winner===null?0:i===outcome.winner?1:-1,true,now))
        if(outcome.winner!==null)g.winner=g.seats[outcome.winner]
        else{
          g.draw=true
          c.games.push(games.setup(c,{round:g.round,seats:[...g.seats].reverse(),moves:[],until:now+turn}))
        }
        advance(c,now)
      }
      changed=true
    }else if(action==='say'){
      if(!phrases.includes(b.text)||c.chat.some(m=>m.id===me.id&&now-m.time<2500))
        return fail('Chọn lời nhắn có sẵn và chờ 3 giây giữa hai lần gửi.',429)
      c.chat.push({...me,time:now,text:b.text})
      c.chat=c.chat.slice(-12)
      changed=true
    }else if(!['create','join','view'].includes(action))return fail('Yêu cầu không hợp lệ.',400)
    if(changed)save.run(code,JSON.stringify(c,(_,v)=>ArrayBuffer.isView(v)?Array.from(v):v),now)
    return [{code,seat,names:c.players.map(p=>p.name),kind:c.kind||'caro',games:c.games.map(g=>games.view(c,g,seat,now)),champion:c.champion,phrases,
      chat:c.chat.map(({name,text})=>({name,text})),now}]
  }
  return (action,body,member,send,guest)=>{
    const me=who(body,member,guest)
    if(me.error)return send({error:me.error},me.status)
    db.exec('BEGIN IMMEDIATE')
    let answer
    try{answer=run(action,body,me,clock());db.exec('COMMIT')}
    catch(e){db.exec('ROLLBACK');throw e}
    return send(...answer)
  }
}
