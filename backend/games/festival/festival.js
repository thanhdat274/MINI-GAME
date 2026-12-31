const {randomInt}=require('node:crypto')
const {start,batch,advance,view,valid}=require('../../../frontend/src/games/festival/rules.mjs')
const {keep,ending,attend,away,regroup,settle}=require('../../site/rooms')
const result=(g,i)=>!g.winners?.length?0:g.winners.includes(i)?1:-1
module.exports=(db,clock=Date.now)=>{
 const record=ending(db)
 const close=(r,code,now)=>settle(record,'festival',code,r,r.game.winners?.[0]??-1,now,i=>r.game.winners?.includes(i)?r.game.winners[0]:i)
 db.exec('CREATE TABLE IF NOT EXISTS festival_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO festival_rooms VALUES(?,?,?,0)')
 const update=db.prepare('UPDATE festival_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 const read=db.prepare('SELECT * FROM festival_rooms WHERE code=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=clock(),cut=now-3600000
  let code=String(d.code)
  const name=String(d.nick||d.name||'Khách').slice(0,24)
  const reply=(r,i)=>{
   const g=r.game
   send({...(g?view(g,i,now):{}),phase:g?.phase||'lobby',mode:r.mode,size:r.size,names:r.names,me:i,code,now,host:r.host??0})
  }
  if(op==='create'){
   const r={mode:valid(d.mode,3)?d.mode:0,size:valid(d.size,31)&&d.size>=2?d.size:2,ids:[id],names:[name],public:d.public===true}
   db.prepare('DELETE FROM festival_rooms WHERE touched<?').run(cut)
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
    if(g||r.ids.length>=30)return send({error:'Phòng đã đầy hoặc đang chơi.'},409)
    i=r.ids.push(id)-1;r.names.push(name);dirty=true
   }
   if(!g){
    dirty=keep(r,r.names,id,now)||dirty
    i=r.ids.indexOf(id)
   }
   else dirty=attend(r,id,now)||dirty
   const ended=g?.phase==='end'
   // Chấm trước khi hết vòng, để lần bấm sát giờ tới trễ vẫn được tính.
   if(g&&op==='answer'&&batch(g,i,d,now))dirty=true
   if(g&&advance(g,now))dirty=true
   if(op==='leave'){
    // Không còn ai khác đang ở phòng: ghi kết quả ván dở rồi xóa phòng.
    if(r.ids.every((x,j)=>j===i||away(r,x,now))){
     if(!db.prepare('DELETE FROM festival_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)continue
     if(g&&!ended)close(r,code,now)
     return send({left:true})
    }
    if(!g){r.ids.splice(i,1);r.names.splice(i,1)}
    else{
     if(!ended)(r.quit??=[]).push([id,r.names[i],g.phase==='end'?result(g,i):-1,i])
     if(!g.bots.includes(i)){g.bots.push(i);g.players[i].next=Math.max(g.begin,now)+700}
     r.ids[i]='bot:'+i;r.names[i]='Máy '+(i+1)
     if(i===(r.host??0))r.host=r.ids.findIndex(x=>!away(r,x,now))
    }
    dirty=true
   }else if(!g&&op==='configure'&&i===(r.host??0)&&valid(d.mode,3)&&valid(d.size,31)&&d.size>=2){
    r.mode=d.mode;r.size=d.size;dirty=true
   }else if(op==='start'&&i===(r.host??0)&&(ended||!g&&r.ids.length>=2)){
    if(ended)regroup(r,now)
    // Mọi người đã đi hết thì ở lại phòng chờ đợi người mới.
    if(r.ids.length>=2){
     while(r.ids.length<r.size){r.names.push('Máy '+(r.ids.length+1));r.ids.push('bot:'+r.ids.length)}
     const bots=r.ids.flatMap((x,j)=>x.startsWith('bot:')?[j]:[])
     r.game=start(r.ids.length,r.mode,bots,now,(r.match||0)+1);r.quit=[]
    }
    i=r.ids.indexOf(id);dirty=true
   }else if(!['sync','join'].includes(op)&&!(op==='answer'&&g))return send({error:'Cần chủ phòng và ít nhất hai người.'},409)
   if(!dirty)return reply(r,i)
   if(update.run(JSON.stringify(r),now,code,row.rev).changes){
    if(!ended&&g?.phase==='end')close(r,code,now)
    return op==='leave'?send({left:true}):reply(r,i)
   }
  }
  send({error:'Phòng đang bận.'},409)
 }
}
