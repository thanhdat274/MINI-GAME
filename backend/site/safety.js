const {GAMES,dayStart}=require('../../frontend/src/progress.mjs')
const day=86400000
const reasons=['spam','conduct','profile','cheating']
const screens=new Set([...Object.values(GAMES).map(g=>g.path),'home','ho-so','su-kien','dau-truong','cua-hang','ban-be','dem-hoi','quan-tri','thu-thach','bang-xep-hang','huong-dan','other'])
const instances=new WeakMap()
module.exports=db=>{
  if(instances.has(db))return instances.get(db)
  db.exec(`CREATE TABLE IF NOT EXISTS reports(
    id INTEGER PRIMARY KEY AUTOINCREMENT,author TEXT,target TEXT,code TEXT,label TEXT,bio TEXT,
    reason TEXT,note TEXT,created INTEGER,status TEXT DEFAULT 'open',reviewer TEXT,reviewed INTEGER,until INTEGER);
    CREATE INDEX IF NOT EXISTS reports_by_author ON reports(author,created);
    CREATE INDEX IF NOT EXISTS restrictions ON reports(target,until);
    CREATE TABLE IF NOT EXISTS incidents(day INTEGER,area TEXT,kind TEXT,hits INTEGER,last INTEGER,
      PRIMARY KEY(day,area,kind))`)
  const active=db.prepare("SELECT max(until) expiry FROM reports WHERE target=? AND status='limit' AND until>?")
  const recent=db.prepare('SELECT target,status FROM reports WHERE author=? AND created>?')
  const pending=db.prepare("SELECT 1 FROM reports WHERE author=? AND target=? AND status='open'")
  const add=db.prepare('INSERT INTO reports(author,target,code,label,bio,reason,note,created) VALUES(?,?,?,?,?,?,?,?)')
  const incident=db.prepare(`INSERT INTO incidents VALUES(?,?,?,1,?)
    ON CONFLICT(day,area,kind) DO UPDATE SET hits=hits+1,last=excluded.last`)
  const list=db.prepare(`SELECT id,code,label,bio,reason,note,created,status,reviewer,reviewed,until FROM reports
    ORDER BY (status='open') DESC,(until>? AND status='limit') DESC,created DESC LIMIT 100`)
  const errors=db.prepare('SELECT area,kind,sum(hits) hits,max(last) last FROM incidents WHERE day>=? GROUP BY area,kind ORDER BY last DESC LIMIT 40')
  const find=db.prepare('SELECT * FROM reports WHERE id=?')
  const review=db.prepare('UPDATE reports SET status=?,reviewer=?,reviewed=?,until=? WHERE id=? AND status=?')
  const limited=(player,now)=>active.get(player,now).expiry
  function report(author,target,bio,body,now){
    const note=typeof body.note==='string'?body.note.trim():''
    if(author===target.player||!reasons.includes(body.reason)||!note||note.length>300)
      return [{error:'Chọn lý do và mô tả trong 1–300 ký tự.'},400]
    if(pending.get(author,target.player))return [{error:'Báo cáo trước đang chờ xem xét.'},409]
    if(recent.all(author,now-day).length>=5)return [{error:'Đã đạt giới hạn 5 báo cáo trong 24 giờ.'},429]
    add.run(author,target.player,target.code,target.name,bio,body.reason,note,now)
    db.prepare("DELETE FROM reports WHERE status<>'open' AND reviewed<?").run(now-90*day)
    return [{ok:true}]
  }
  function decide({id,decision},name,now){
    if(!Number.isSafeInteger(id)||!['dismiss','limit','release'].includes(decision))return false
    db.exec('BEGIN IMMEDIATE')
    try{
      const row=find.get(id)
      const valid=row && row.target!=='user:'+name && (decision==='release'?
        row.status==='limit'&&row.until>now:row.status==='open')
      if(valid){
        review.run(decision,name,now,decision==='limit'?now+day:null,id,row.status)
        if(decision==='limit'&&row.reason==='profile'){
          db.prepare("UPDATE profiles SET bio='' WHERE player=? AND bio=?").run(row.target,row.bio)
          // Tranh tự vẽ có thể là nội dung bị báo cáo, trả về hình mặc định.
          db.prepare("UPDATE profiles SET avatar=NULL WHERE player=? AND avatar LIKE 'px:%'").run(row.target)
        }
      }
      db.exec('COMMIT')
      return !!valid
    }catch(e){db.exec('ROLLBACK');throw e}
  }
  const alerts=require('./alerts')(db)
  const seen=new Map()
  function log(area,kind){
    const now=Date.now()
    try{
      incident.run(dayStart(now),area,kind,now)
      const delivery=alerts.notify(area,kind,now)
      db.prepare('DELETE FROM incidents WHERE day<?').run(now-30*day)
      return delivery
    }catch{console.error('Không lưu được thống kê lỗi')}
  }
  async function fault(player,{area,kind},send){
    if(!player||!screens.has(area)||!['script','promise','render','asset'].includes(kind))
      return send({error:'Dữ liệu không hợp lệ.'},400)
    const now=Date.now()
    if((seen.get(player)||0)>now-30000)return send({ok:true})
    if(seen.size>=3000)seen.delete(seen.keys().next().value)
    seen.set(player,now)
    await log(area,kind)
    return send({ok:true})
  }
  const result={report,decide,limited,log,fault,summary:now=>({alerts:alerts.summary(),reports:list.all(now),incidents:errors.all(dayStart(now)-6*day)})}
  instances.set(db,result)
  return result
}
