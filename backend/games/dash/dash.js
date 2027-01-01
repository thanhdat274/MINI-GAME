const {randomInt}=require('node:crypto')
const {start,startOwn,setOwn,input,advance}=require('../../../frontend/src/games/dash/rules.mjs')
const {keep,ending,attend,away,regroup,outcome,settle}=require('../../site/rooms')
const {decode,toCourse}=require('../../../frontend/src/games/dash/own.mjs')
// Đường tự vẽ đi kèm phòng dưới dạng mã trong link.
const codeOf=text=>decode(text)?.code||''
module.exports=db=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS dash_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO dash_rooms VALUES(?,?,?,0)')
 const update=db.prepare('UPDATE dash_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 const read=db.prepare('SELECT * FROM dash_rooms WHERE code=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=Date.now(),cut=now-3600000
  let code=String(d.code)
  const name=String(d.nick||d.name||'Khách').slice(0,24)
  const skin=Number.isInteger(d.skin)&&d.skin>=0&&d.skin<6?d.skin:0
  const reply=(r,i)=>{
   const g=r.game
   send({...g,phase:g?.phase||'lobby',names:r.names,me:i,code,now,host:r.host??0,course:r.own||'',
    skins:r.ids.map(id=>r.skins[id]||0)})
  }
  if(op==='create'){
   const r={skins:{[id]:skin},ids:[id],names:[name],public:d.public===true,own:codeOf(d.own)}
   db.prepare('DELETE FROM dash_rooms WHERE touched<?').run(cut)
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
   if(r.own)setOwn(toCourse(decode(r.own).draft))
   if(i<0){
    if(op!=='join')return send({error:'Bạn chưa vào phòng.'},403)
    if(g||r.ids.length>=30)return send({error:'Phòng đã đầy hoặc đang chơi.'},409)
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
     if(!db.prepare('DELETE FROM dash_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)continue
     if(g&&!ended)settle(record,'dash',code,r,g.winner??-1,now)
     return send({left:true})
    }
    if(!g){r.ids.splice(i,1);r.names.splice(i,1)}
    else{
     if(!ended)(r.quit??=[]).push([id,r.names[i],g.phase==='end'?outcome(g.winner,i):-1])
     if(!g.bots.includes(i))g.bots.push(i)
     r.ids[i]='bot:'+i;r.names[i]='Máy '+(i+1)
     if(i===(r.host??0))r.host=r.ids.findIndex(x=>!away(r,x,now))
    }
    dirty=true
   }else if(op==='start'&&i===(r.host??0)&&(ended||!g&&r.ids.length>=2)){
    if(ended)regroup(r,now)
    // Mọi người đã đi hết thì ở lại phòng chờ đợi người mới.
    if(r.ids.length>=2){
     while(r.ids.length<6){r.names.push('Máy '+(r.ids.length+1));r.ids.push('bot:'+r.ids.length)}
     const bots=r.ids.flatMap((x,j)=>x.startsWith('bot:')?[j]:[])
     for(const j of bots)r.skins[r.ids[j]]=j%6
     r.game=(r.own?startOwn:start)(r.ids.length,now,bots,(r.match||0)+1);r.quit=[]
    }
    i=r.ids.indexOf(id);dirty=true
   }else if(op==='configure'&&i===(r.host??0)&&!g){
    r.own=codeOf(d.own);dirty=true
   }else if(op==='sync'&&g&&g.round===d.round&&g.match===d.match){
    const b=g.runners.find(b=>b.i===i)
    if(b&&(b.lane!==d.lane||b.jump!==d.jump||b.dive!==d.dive)&&input(g,i,d.lane,d.jump,d.dive))dirty=true
   }else if(!['sync','join'].includes(op))return send({error:'Cần chủ phòng và ít nhất hai người.'},409)
   if(!dirty)return reply(r,i)
   if(update.run(JSON.stringify(r),now,code,row.rev).changes){
    if(!ended&&g?.phase==='end')settle(record,'dash',code,r,g.winner,now)
    return op==='leave'?send({left:true}):reply(r,i)
   }
  }
  send({error:'Phòng đang bận.'},409)
 }
}
