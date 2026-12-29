// Chỉ gửi số đếm và mã màn hình đã được kiểm tra ở safety.js.
module.exports=function alerts(db,url=process.env.ALERT_WEBHOOK,send=fetch){
  db.exec('CREATE TABLE IF NOT EXISTS alert_state(area TEXT,kind TEXT,since INTEGER,hits INTEGER,attempt INTEGER,state TEXT,PRIMARY KEY(area,kind))')
  const status=db.prepare('SELECT area,kind,attempt,state FROM alert_state WHERE attempt>0 ORDER BY attempt DESC LIMIT 8')
  const hit=db.prepare(`INSERT INTO alert_state VALUES(?1,?2,?3,1,0,'idle')
    ON CONFLICT(area,kind) DO UPDATE SET hits=CASE WHEN since<=?3-300000 THEN 1 ELSE hits+1 END,
    since=CASE WHEN since<=?3-300000 THEN ?3 ELSE since END`)
  const claim=db.prepare(`UPDATE alert_state SET attempt=?3,state='pending'
    WHERE area=?1 AND kind=?2 AND hits>=?4 AND (attempt=0 OR attempt<=?3-900000) RETURNING hits`)
  const finish=db.prepare('UPDATE alert_state SET state=? WHERE area=? AND kind=? AND attempt=?')
  const configured=URL.canParse(url||'')&&new URL(url).protocol==='https:'
  async function notify(area,kind,now){
    if(!configured)return
    try{
      hit.run(area,kind,now)
      const row=claim.get(area,kind,now,kind==='server'?1:5)
      if(!row)return
      let state='failed'
      try{
        const response=await send(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(4000),
          headers:{'Content-Type':'application/json'},body:JSON.stringify({text:'Chơi Vui · '+area+' · '+kind+' · '+row.hits+' lỗi trong 5 phút',area,kind,hits:row.hits,time:now})})
        if(response.ok)state='sent'
        await response.body?.cancel()
      }catch{}
      finish.run(state,area,kind,now)
      if(state==='failed')console.error('Không gửi được cảnh báo')
    }catch{console.error('Không lưu được trạng thái cảnh báo')}
  }
  return {notify,summary:()=>({configured,history:status.all()})}
}
