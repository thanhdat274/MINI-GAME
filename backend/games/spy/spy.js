const {randomInt}=require('node:crypto')
const {lobby,add,act,view}=require('../../../frontend/src/games/spy/rules.mjs')

module.exports=db=>{
  db.exec('CREATE TABLE IF NOT EXISTS spy_rooms(code TEXT PRIMARY KEY, state TEXT, rev INTEGER, touched INTEGER)')
  const read=db.prepare('SELECT * FROM spy_rooms WHERE code=?')
  const insert=db.prepare('INSERT OR IGNORE INTO spy_rooms VALUES(?,?,0,?)')
  const update=db.prepare('UPDATE spy_rooms SET state=?,rev=rev+1,touched=? WHERE code=? AND rev=?')
  const ttl=86400000
  return (action,d,guest,send)=>{
    if(!guest)return send({},403)
    let code=String(d.code)
    const reply=(r,i)=>send({...view(r.game,i),code,now:Date.now()})
    try{
      if(action==='create'){
        const game=lobby([d.name],d.options||{})
        if(game.mode==='local')return send({},400)
        db.prepare('DELETE FROM spy_rooms WHERE touched<?').run(Date.now()-ttl)
        const r={game,keys:[guest]}
        do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),Date.now()).changes)
        return reply(r,0)
      }
      for(let attempt=0;attempt<6;attempt++){
        const row=read.get(code)
        if(!row||row.touched<Date.now()-ttl)return send({error:'Phòng không tồn tại hoặc đã hết hạn.'},404)
        const r=JSON.parse(row.state), s=r.game
        let i=r.keys.indexOf(guest)
        if(i<0&&action==='join'){
          add(s,d.name)
          i=r.keys.push(guest)-1
        }else if(i<0)return send({error:'Bạn chưa vào phòng.'},403)
        else if(action==='leave'&&s.phase==='wait'){
          r.keys.splice(i,1)
          s.names.splice(i,1)
          if(!r.keys.length){
            if(db.prepare('DELETE FROM spy_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)return send({left:true})
          }else if(update.run(JSON.stringify(r),Date.now(),code,row.rev).changes)return send({left:true})
          continue
        }
        else if(s.until&&Date.now()>=s.until)act(s,i,'tick')
        else if(action==='poll'||action==='join')return reply(r,i)
        else if(action==='tick'||d.step!==s.step)return send({error:'Đã chuyển lượt.'},409)
        else act(s,i,action,d.value)
        if(update.run(JSON.stringify(r),Date.now(),code,row.rev).changes)return reply(r,i)
      }
      return send({error:'Phòng đang bận, thử lại nhé.'},409)
    }catch(e){
      if(e.constructor!==Error||e.code)throw e
      return send({error:e.message},400)
    }
  }
}
