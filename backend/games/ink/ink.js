const {randomInt}=require('node:crypto')
const {start,tick,control,team}=require('../../../frontend/src/games/ink/rules.mjs')
const {keep,ending,attend,away,regroup,outcome,settle}=require('../../site/rooms')
module.exports=db=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS ink_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO ink_rooms VALUES(?,?,?,0)')
 const update=db.prepare('UPDATE ink_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 const read=db.prepare('SELECT * FROM ink_rooms WHERE code=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=Date.now(),cut=now-3600000
  let code=String(d.code)
  const name=String(d.nick||d.name||'Khách').slice(0,24)
  const reply=(r,i)=>{
   const g=r.game
   send({...g,phase:g?.phase||'lobby',size:r.mode,map:r.map,names:r.names,me:i,code,host:r.host??0})
  }
  if(op==='create'){
   const r={ids:[id],names:[name],public:d.public===true,mode:[0,2,3,4].includes(d.mode)?d.mode:2,map:[0,1,2,3].includes(d.map)?d.map:0}
   db.prepare('DELETE FROM ink_rooms WHERE touched<?').run(cut)
   do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),now).changes)
   return reply(r,0)
  }
  for(let tries=0;tries<8;tries++){
   const row=read.get(code)
   if(!row||row.touched<cut)return send({error:'Phòng đã hết hạn.'},404)
   const r=JSON.parse(row.data)
   let i=r.ids.indexOf(id),dirty=false
   // Khách đến lúc ván đã xong: đưa cả phòng về phòng chờ để chơi chung ván sau.
   if(i<0&&op==='join'&&r.game?.phase==='end')regroup(r,now)
   const g=r.game
   if(i<0){
    if(op!=='join')return send({error:'Bạn chưa vào phòng.'},403)
    if(g||r.ids.length>=(r.mode*2||12))return send({error:'Phòng đã đầy hoặc đang chơi.'},409)
    i=r.ids.push(id)-1;r.names.push(name);dirty=true
   }
   if(!g){
    dirty=keep(r,r.names,id,now)||dirty
    i=r.ids.indexOf(id)
   }
   else dirty=attend(r,id,now)||dirty
   const ended=g?.phase==='end'
   const side=j=>team(r.mode,j)
   if(g&&!ended){
    const before=g.t
    tick(g,now,r.ids.map(x=>away(r,x,now)))
    dirty ||= before!==g.t
   }
   if(op==='leave'){

    // Không còn ai khác đang ở phòng: ghi kết quả ván dở rồi xóa phòng.
    if(r.ids.every((x,j)=>j===i||away(r,x,now))){
     if(!db.prepare('DELETE FROM ink_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)continue
     if(g&&!ended)settle(record,'ink',code,r,g.winner??-1,now,side)
     return send({left:true})
    }
    if(!g){r.ids.splice(i,1);r.names.splice(i,1)}
    else{
     if(!ended)(r.quit??=[]).push([id,r.names[i],g.phase==='end'?outcome(g.winner,side(i)):-1,i])
     r.ids[i]='bot:'+i;r.names[i]='Máy '+(i+1)
     if(i===(r.host??0))r.host=r.ids.findIndex(x=>!away(r,x,now))
    }
    dirty=true
   }else if(op==='start'&&i===(r.host??0)&&(ended||!g)){
    if(ended)regroup(r,now)
    if(r.ids.length>=2){
     while(r.ids.length<r.mode*2){
      r.ids.push('bot:'+r.ids.length)
      r.names.push('Máy '+r.ids.length)
     }
     r.game=start(r.mode,r.map,r.ids.length,now,(r.match||0)+1)
    }
    i=r.ids.indexOf(id)
    dirty=true
   }else if(op==='sync'&&g?.phase==='play'&&d.match===g.match){
    control(g.players[i],d,g.t)
    dirty=true
   }else if(!['sync','join'].includes(op))return send({error:'Chưa thể bắt đầu.'},409)
   if(!dirty)return reply(r,i)
   if(update.run(JSON.stringify(r),now,code,row.rev).changes){
    if(!ended&&g?.phase==='end')settle(record,'ink',code,r,g.winner,now,side)
    return op==='leave'?send({left:true}):reply(r,i)
   }
  }
  send({error:'Phòng đang bận.'},409)
 }
}
