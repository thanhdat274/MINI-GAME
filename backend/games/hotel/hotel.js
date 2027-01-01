const {randomInt}=require('node:crypto')
const {start,act,advance,side,online,whole}=require('../../../frontend/src/games/hotel/rules.mjs')
const {keep,ending,attend,away,regroup,outcome,settle}=require('../../site/rooms')
const SIZE=4
// Trình duyệt tự tính tiếp ván từ trạng thái nhận được, nên máy chủ chỉ lưu khi có lệnh,
// khi báo còn trong phòng (15 giây một lần) hoặc khi ván kết thúc.
module.exports=(db,clock=Date.now)=>{
 const record=ending(db)
 const close=(r,code,now)=>settle(record,'hotel',code,r,r.game.winner??-1,now,i=>side(r.game,i))
 db.exec('CREATE TABLE IF NOT EXISTS hotel_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO hotel_rooms VALUES(?,?,?,0)')
 const update=db.prepare('UPDATE hotel_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 const read=db.prepare('SELECT * FROM hotel_rooms WHERE code=?')
 const setup=d=>({mode:online.includes(d.mode)?d.mode:2,level:whole(d.level,3)?d.level:1,group:whole(d.group,2)?d.group:0,season:whole(d.season,4)?d.season:-1})
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=clock(),cut=now-3600000
  let code=String(d.code),note=''
  const name=String(d.nick||d.name||'Khách').slice(0,24)
  const reply=(r,i)=>send({game:r.game||null,phase:r.game?.phase||'lobby',mode:r.mode,level:r.level,group:r.group,season:r.season??-1,
   names:r.names,bots:r.ids.map(x=>x.startsWith('bot:')),me:i,code,now,host:r.host??0,note})
  if(op==='create'){
   const r={...setup(d),ids:[id],names:[name],public:d.public===true}
   db.prepare('DELETE FROM hotel_rooms WHERE touched<?').run(cut)
   do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),now).changes)
   return reply(r,0)
  }
  for(let tries=0;tries<8;tries++){
   const row=read.get(code)
   if(!row||row.touched<cut)return send({error:'Phòng đã hết hạn.'},404)
   const r=JSON.parse(row.data)
   let i=r.ids.indexOf(id),dirty=false
   note=''
   // Khách đến lúc ván đã xong: đưa cả phòng về phòng chờ để chơi chung ván sau.
   if(i<0&&op==='join'&&r.game?.phase==='end')regroup(r,now)
   const g=r.game
   if(i<0){
    if(op!=='join')return send({error:'Bạn chưa vào phòng.'},403)
    if(g||r.ids.length>=SIZE)return send({error:'Phòng đã đầy hoặc đang chơi.'},409)
    i=r.ids.push(id)-1;r.names.push(name);dirty=true
   }
   if(!g){
    dirty=keep(r,r.names,id,now)||dirty
    i=r.ids.indexOf(id)
   }else dirty=attend(r,id,now)||dirty
   const ended=g?.phase==='end'
   if(g&&!ended){advance(g,now);if(g.phase==='end')dirty=true}
   if(op==='leave'){
    // Không còn ai khác đang ở phòng: ghi kết quả ván dở rồi xóa phòng.
    if(r.ids.every((x,j)=>j===i||away(r,x,now))){
     if(!db.prepare('DELETE FROM hotel_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)continue
     if(g&&!ended)close(r,code,now)
     return send({left:true})
    }
    if(!g){r.ids.splice(i,1);r.names.splice(i,1)}
    else{
     if(!ended)(r.quit??=[]).push([id,r.names[i],g.phase==='end'?outcome(g.winner,side(g,i)):-1,i])
     if(!g.bots.includes(i))g.bots.push(i)
     r.ids[i]='bot:'+i;r.names[i]='Máy '+(i+1)
     if(i===(r.host??0))r.host=r.ids.findIndex(x=>!away(r,x,now))
    }
    dirty=true
   }else if(op==='configure'&&!g&&i===(r.host??0)){
    Object.assign(r,setup(d));dirty=true
   }else if(op==='start'&&i===(r.host??0)&&(ended||!g&&r.ids.length>=2)){
    if(ended)regroup(r,now)
    // Mọi người đã đi hết thì ở lại phòng chờ đợi người mới.
    if(r.ids.length>=2){
     if(r.mode===3||r.mode===4)while(r.ids.length<SIZE){r.names.push('Máy '+(r.ids.length+1));r.ids.push('bot:'+r.ids.length)}
     const bots=r.ids.flatMap((x,j)=>x.startsWith('bot:')?[j]:[])
     r.game=start({mode:r.mode,level:r.level,group:r.group,season:r.season>=0?r.season:undefined,bots,players:r.ids.length,now,match:(r.match||0)+1,seed:randomInt(1,2**31-1)})
     r.quit=[]
    }
    i=r.ids.indexOf(id);dirty=true
   }else if(op==='sync'){
    if(g&&!ended&&g.match===d.match&&g.phase==='play'&&now>=g.begin&&Array.isArray(d.acts))for(const a of d.acts.slice(0,12)){
     const said=a&&typeof a==='object'?act(g,i,a):'Lệnh không hợp lệ.'
     if(said)note=said
     else dirty=true
    }
   }else if(op!=='join')return send({error:'Cần chủ phòng và ít nhất hai người.'},409)
   if(!dirty)return reply(r,i)
   if(update.run(JSON.stringify(r),now,code,row.rev).changes){
    if(!ended&&g?.phase==='end')close(r,code,now)
    return op==='leave'?send({left:true}):reply(r,i)
   }
  }
  send({error:'Phòng đang bận.'},409)
 }
}
