const {randomInt}=require('node:crypto')
const {ARENAS,start,tick,move,live,bot}=require('../../../frontend/src/games/penguin/rules.mjs')
const {keep,ending,attend,away,regroup,outcome,settle,configure}=require('../../site/rooms')
module.exports=db=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS penguin_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO penguin_rooms VALUES(?,?,?,0)')
 const update=db.prepare('UPDATE penguin_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 const read=db.prepare('SELECT * FROM penguin_rooms WHERE code=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=Date.now(),cut=now-3600000
  let code=String(d.code)
  const name=String(d.nick||d.name||'Khách').slice(0,24)
  const reply=(r,i)=>{
   const g=r.game
   send({...g,phase:g?.phase||'lobby',arena:g?.arena||r.arena||'classic',names:r.names,me:i,code,now,host:r.host??0,
    ready:Object.keys(g?.moves||{}).length,moves:g?.phase==='slide'?g.moves:{[i]:g?.moves[i]}})
  }
  if(op==='create'){
   const r={ids:[id],names:[name],public:d.public===true,arena:ARENAS.some(v=>v[0]===d.arena)?d.arena:'classic'}
   db.prepare('DELETE FROM penguin_rooms WHERE touched<?').run(cut)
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
    if(g||r.ids.length>=16)return send({error:'Phòng đã đầy hoặc đang chơi.'},409)
    i=r.ids.push(id)-1;r.names.push(name);dirty=true
   }
   if(!g){
    dirty=keep(r,r.names,id,now)||dirty
    i=r.ids.indexOf(id)
   }
   else dirty=attend(r,id,now)||dirty
   const ended=g?.phase==='end'
   if(op==='leave'){
    if(g&&tick(g,now))dirty=true
    // Không còn ai khác đang ở phòng: ghi kết quả ván dở rồi xóa phòng.
    if(r.ids.every((x,j)=>j===i||away(r,x,now))){
     if(!db.prepare('DELETE FROM penguin_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)continue
     if(g&&!ended)settle(record,'penguin',code,r,g.winner??-1,now)
     return send({left:true})
    }
    if(!g){r.ids.splice(i,1);r.names.splice(i,1)}
    else{
     if(!ended)(r.quit??=[]).push([id,r.names[i],g.phase==='end'?outcome(g.winner,i):-1])
     r.ids[i]='bot:'+i;r.names[i]='Máy '+(i+1)
     if(i===(r.host??0))r.host=r.ids.findIndex(x=>!away(r,x,now))
    }
    dirty=true
   }else if(op==='configure'&&!g&&i===(r.host??0)){
    dirty=configure(r,d,{arena:ARENAS.map(a=>a[0])})||dirty
   }else if(op==='start'&&i===(r.host??0)&&(ended||!g&&r.ids.length>=2)){
    if(ended)regroup(r,now)
    // Mọi người đã đi hết thì ở lại phòng chờ đợi người mới.
    if(r.ids.length>=2){
     r.game=start(r.ids.length,now,(r.match||0)+1,r.arena);r.quit=[]
    }
    i=r.ids.indexOf(id);dirty=true
   }else if(op==='move'&&g&&g.round===d.round&&g.match===d.match&&now<g.until){
    try{move(g,i,d.a,d.p)}catch(e){return send({error:e.message},409)}
    dirty=true
   }else if(!['sync','join','move'].includes(op))return send({error:'Chưa thể bắt đầu.'},409)
   if(r.game?.phase==='aim')for(const b of live(r.game)){
    if(r.ids[b.i].startsWith('bot:')&&!r.game.moves[b.i]){bot(r.game,b.i);dirty=true}
   }
   if(r.game&&tick(r.game,now))dirty=true
   if(!dirty)return reply(r,i)
   if(update.run(JSON.stringify(r),now,code,row.rev).changes){
    if(!ended&&g?.phase==='end')settle(record,'penguin',code,r,g.winner,now)
    return op==='leave'?send({left:true}):reply(r,i)
   }
  }
  send({error:'Phòng đang bận.'},409)
 }
}
