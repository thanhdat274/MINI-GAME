const {randomInt,randomUUID}=require('node:crypto')
const {keep,ending}=require('../../site/rooms')
const {won,addBot,dropBot,act,tick,lobby,join,view,channel,canSpeak}=require('../../../frontend/src/games/wolves/rules.mjs')
module.exports=db=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS wolf_rooms(code TEXT PRIMARY KEY,data TEXT,rev INTEGER,touched INTEGER)')
 db.exec('CREATE TABLE IF NOT EXISTS wolf_signal(session TEXT,src INTEGER,dest INTEGER,sdp TEXT,ts INTEGER,PRIMARY KEY(session,src,dest))')
 const save=db.prepare('INSERT OR REPLACE INTO wolf_signal VALUES(?,?,?,?,?)')
 const signals=db.prepare('SELECT src,sdp FROM wolf_signal WHERE session=? AND dest=? AND ts>?')
 const clean=db.prepare('DELETE FROM wolf_signal WHERE ts<?')
 const insert=db.prepare('INSERT OR IGNORE INTO wolf_rooms VALUES(?,?,0,?)')
 const read=db.prepare('SELECT * FROM wolf_rooms WHERE code=?')
 const update=db.prepare('UPDATE wolf_rooms SET data=?,rev=rev+1,touched=? WHERE code=? AND rev=?')
 const remove=db.prepare('DELETE FROM wolf_rooms WHERE code=? AND rev=?')
 const bot=id=>id.startsWith('bot:')
 // Chủ phòng luôn là người: ghế đầu là máy thì đưa người đầu tiên lên.
 function lead(r){
  const i=r.ids.findIndex(id=>!bot(id))
  if(i>0)for(const list of [r.ids,r.game.names])list.unshift(...list.splice(i,1))
 }
 return (op,d,guest,send)=>{
  if(!guest)return send({},403)
  const now=Date.now(),cutoff=now-86400000
  let code=String(d.code)
  const mic=r=>r.voice?.step===r.game.step&&r.voice.exp>now?r.voice:null
  const reply=(r,i)=>{
   const voice=channel(r.game,i)==='public'?mic(r):null
   send({...view(r.game,i),code,now,voice,signals:voice?signals.all(voice.id,i,now-30000):[]})
  }
  try{
   if(op==='create'){
    const r={game:lobby([d.name],d.talk,false,d.o),ids:[guest],public:d.public===true}
    db.prepare('DELETE FROM wolf_rooms WHERE touched<?').run(cutoff)
    do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),now).changes)
    return reply(r,0)
   }
   for(let attempt=0;attempt<8;attempt++){
    const row=read.get(code)
    if(!row||row.touched<cutoff)return send({error:'Phòng không tồn tại hoặc đã hết hạn.'},404)
    const r=JSON.parse(row.data),g=r.game
    if(!g.o)return send({error:'Phòng cũ đã hết hạn.'},404)
    const ended=g.phase==='end'
    let i=r.ids.indexOf(guest)
    if(i<0){
     if(op!=='join')return send({error:'Bạn chưa vào phòng.'},403)
     join(g,d.name);i=r.ids.push(guest)-1
    }else if(op==='leave'&&g.phase==='lobby'){
     g.names.splice(i,1);r.ids.splice(i,1)
     lead(r)
     if(r.ids.every(bot)){
      if(remove.run(code,row.rev).changes)return send({left:true})
      continue
     }
    }else if(op==='leave')return send({error:'Ván đã bắt đầu.'},409)
    else if(g.phase==='lobby'&&op==='bot'){
     if(i)return send({error:'Chỉ chủ phòng thêm được máy.'},403)
     if(d.value>0){addBot(g);r.ids.push('bot:'+g.names.at(-1))}
     else{const k=dropBot(g);if(k>=0)r.ids.splice(k,1)}
    }else if(g.phase==='lobby'&&['sync','join'].includes(op)){
     if(!keep(r,g.names,guest,now))return reply(r,i)
     lead(r)
     i=r.ids.indexOf(guest)
    }else if(!tick(g,now,randomInt)){
     if(op==='sync'||op==='join')return reply(r,i)
     if(g.step!==d.step)return send({error:'Đã chuyển lượt.'},409)
     if(op==='mic'){
      if(!canSpeak(g,i)||mic(r)&&r.voice.i!==i)return send({error:'Chưa đến lượt nói.'},403)
      clean.run(now-30000)
      r.voice=d.value?{i,step:g.step,id:mic(r)?.id||randomUUID(),exp:now+12000}:null
     }else if(op==='signal'){
      const v=mic(r),{to,id,sdp}=d
      if(!v||v.id!==id||!Number.isInteger(to)||!g.names[to]||to===i||
       channel(g,i)!=='public'||channel(g,to)!=='public'||(v.i!==i&&v.i!==to)||
       typeof sdp!=='string'||sdp.length>14000)return send({},403)
      save.run(id,i,to,sdp,now)
      return send({ok:true})
     }else act(g,i,op,d.value,now,randomInt)
    }
    if(update.run(JSON.stringify(r),now,code,row.rev).changes){
     const seats=r.ids.map((_,k)=>k).filter(k=>!bot(r.ids[k]))
     // Một người chơi với toàn máy thì không tính vào bảng xếp hạng.
     if(!ended&&g.phase==='end'&&seats.length>1)record('wolves',code,seats.map(k=>'guest:'+r.ids[k]),seats.map(k=>g.names[k]),seats.map(k=>won(g,k)?1:-1),now)
     return op==='leave'?send({left:true}):reply(r,i)
    }
   }
   return send({error:'Phòng đang bận, hãy thử lại.'},409)
  }catch(e){
   if(e.constructor!==Error||e.code)throw e
   return send({error:e.message},400)
  }
 }
}
