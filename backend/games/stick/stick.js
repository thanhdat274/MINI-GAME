const {randomInt}=require('node:crypto')
const {start,input,advance,side,valid,maps}=require('../../../frontend/src/games/stick/rules.mjs')
const {keep,ending,attend,away,regroup,outcome,settle}=require('../../site/rooms')
module.exports=db=>{
 const record=ending(db)
 const close=(r,code,now)=>settle(record,'stick',code,r,r.game.winner??-1,now,i=>side(r.game,i))
 db.exec('CREATE TABLE IF NOT EXISTS stick_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO stick_rooms VALUES(?,?,?,0)')
 const update=db.prepare('UPDATE stick_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 const read=db.prepare('SELECT * FROM stick_rooms WHERE code=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=Date.now(),cut=now-3600000
  let code=String(d.code)
  const name=String(d.nick||d.name||'Khách').slice(0,24)
  const skin=Number.isInteger(d.skin)&&d.skin>=0&&d.skin<4?d.skin:0
  const reply=(r,i)=>{
   const g=r.game
   send({...g,phase:g?.phase||'lobby',mode:r.mode,map:r.map,size:r.size,names:r.names,me:i,code,now,host:r.host??0,
    skins:r.ids.map(id=>r.skins[id]||0)})
  }
  if(op==='create'){
   const r={mode:valid(d.mode,3)?d.mode:0,map:valid(d.map,maps.length)?d.map:0,size:valid(d.size,9)&&d.size>=2?d.size:2,skins:{[id]:skin},ids:[id],names:[name],public:d.public===true}
   db.prepare('DELETE FROM stick_rooms WHERE touched<?').run(cut)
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
    if(g||r.ids.length>=8)return send({error:'Phòng đã đầy hoặc đang chơi.'},409)
    r.skins[id]=skin;i=r.ids.push(id)-1;r.names.push(name);dirty=true
   }
   if(!g){
    dirty=keep(r,r.names,id,now)||dirty
    i=r.ids.indexOf(id)
   }
   else dirty=attend(r,id,now)||dirty
   const ended=g?.phase==='end'
   if(g&&advance(g,now))dirty=true
   if(op==='leave'){
    // Không còn ai khác đang ở phòng: ghi kết quả ván dở rồi xóa phòng.
    if(r.ids.every((x,j)=>j===i||away(r,x,now))){
     if(!db.prepare('DELETE FROM stick_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)continue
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
   }else if(!g&&op==='configure'&&i===(r.host??0)&&valid(d.mode,3)&&valid(d.map,maps.length)&&valid(d.size,9)&&d.size>=2){
    r.mode=d.mode;r.map=d.map;r.size=d.size;dirty=true
   }else if(op==='start'&&i===(r.host??0)&&(ended||!g&&r.ids.length>=2)){
    if(ended)regroup(r,now)
    // Mọi người đã đi hết thì ở lại phòng chờ đợi người mới.
    if(r.ids.length>=2){
     while(r.ids.length<r.size){r.names.push('Máy '+(r.ids.length+1));r.ids.push('bot:'+r.ids.length)}
     const bots=r.ids.flatMap((x,j)=>x.startsWith('bot:')?[j]:[])
     for(const j of bots)r.skins[r.ids[j]]=j%4
     r.game=start(r.ids.length,r.mode,r.map,r.ids.map(x=>r.skins[x]||0),bots,now,(r.match||0)+1);r.quit=[]
    }
    i=r.ids.indexOf(id);dirty=true
   }else if(op==='sync'&&g&&g.match===d.match){
    if(input(g,i,d.keys))dirty=true
   }else if(!['sync','join'].includes(op))return send({error:'Cần chủ phòng và ít nhất hai người.'},409)
   if(!dirty)return reply(r,i)
   if(update.run(JSON.stringify(r),now,code,row.rev).changes){
    if(!ended&&g?.phase==='end')close(r,code,now)
    return op==='leave'?send({left:true}):reply(r,i)
   }
  }
  send({error:'Phòng đang bận.'},409)
 }
}
