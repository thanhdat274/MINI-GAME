const {randomInt}=require('node:crypto')
const {SEATS,clean,start,advance,claim,swap,ready,replace,view}=require('../../../frontend/src/games/loto/rules.mjs')
const {keep,ending,attend,away,regroup,settle}=require('../../site/rooms')
const rnd=()=>randomInt(2**40)/2**40
const plays=['claim','swap','ready']
const sized=n=>Number.isInteger(n)&&n>=2&&n<=SEATS
module.exports=(db,clock=Date.now)=>{
 const record=ending(db)
 // Nhiều người cùng Kinh thì đều được tính thắng.
 const close=(r,code,now)=>settle(record,'loto',code,r,r.game.winners[0]??-1,now,i=>r.game.winners.includes(i)?r.game.winners[0]:i)
 db.exec('CREATE TABLE IF NOT EXISTS loto_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO loto_rooms VALUES(?,?,?,0)')
 const update=db.prepare('UPDATE loto_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 const read=db.prepare('SELECT * FROM loto_rooms WHERE code=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=clock(),cut=now-3600000
  let code=String(d.code)
  const name=String(d.nick||d.name||'Khách').slice(0,24)
  const reply=(r,i,note)=>{
   const g=r.game
   send({...r.config,...(g?view(g,i,now):{phase:'lobby'}),size:r.size,names:r.names,wins:r.ids.map(x=>r.wins?.[x]||0),me:i,code,now,host:r.host??0,note})
  }
  if(op==='create'){
   const r={config:clean(d),size:sized(d.size)?d.size:2,ids:[id],names:[name],public:d.public===true}
   db.prepare('DELETE FROM loto_rooms WHERE touched<?').run(cut)
   do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),now).changes)
   return reply(r,0)
  }
  for(let tries=0;tries<8;tries++){
   const row=read.get(code)
   if(!row||row.touched<cut)return send({error:'Phòng đã hết hạn.'},404)
   const r=JSON.parse(row.data)
   let i=r.ids.indexOf(id),dirty=false,note
   // Khách đến lúc ván đã xong: đưa cả phòng về phòng chờ để chơi chung ván sau.
   if(i<0&&op==='join'&&r.game?.phase==='end')regroup(r,now)
   const g=r.game
   if(i<0){
    if(op!=='join')return send({error:'Bạn chưa vào phòng.'},403)
    if(g||r.ids.length>=SEATS)return send({error:g?'Phòng đang chơi. Hãy chờ hết ván.':'Phòng đã đủ 30 người.'},409)
    i=r.ids.push(id)-1;r.names.push(name);dirty=true
   }
   if(!g){
    dirty=keep(r,r.names,id,now)||dirty
    i=r.ids.indexOf(id)
   }else dirty=attend(r,id,now)||dirty
   const ended=g?.phase==='end'
   if(g&&advance(g,now))dirty=true
   if(op==='leave'){
    // Không còn ai khác đang ở phòng: ghi kết quả ván dở rồi xóa phòng.
    if(r.ids.every((x,j)=>j===i||away(r,x,now))){
     if(!db.prepare('DELETE FROM loto_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)continue
     if(g&&!ended)close(r,code,now)
     return send({left:true})
    }
    if(!g){r.ids.splice(i,1);r.names.splice(i,1)}
    else{
     if(!ended){(r.quit??=[]).push([id,r.names[i],g.winners.includes(i)?1:-1,i]);replace(g,i,now)}
     r.ids[i]='bot:'+i;r.names[i]='Máy '+(i+1)
     if(i===(r.host??0))r.host=r.ids.findIndex(x=>!away(r,x,now))
    }
    dirty=true
   }else if(op==='configure'&&!g&&i===(r.host??0)){
    r.config=clean({...r.config,...d});if(sized(d.size))r.size=d.size
    dirty=true
   }else if(op==='start'&&i===(r.host??0)&&(ended||!g&&r.ids.length>=2)){
    if(ended)regroup(r,now)
    // Mọi người đã đi hết thì ở lại phòng chờ đợi người mới.
    if(r.ids.length>=2){
     while(r.ids.length<r.size){r.names.push('Máy '+(r.ids.length+1));r.ids.push('bot:'+r.ids.length)}
     const bots=r.ids.flatMap((x,j)=>x.startsWith('bot:')?[j]:[])
     r.game=start(r.ids.length,r.config,bots,now,(r.match||0)+1,rnd);r.quit=[]
    }
    i=r.ids.indexOf(id);dirty=true
   }else if(op==='lobby'&&i===(r.host??0)&&ended){
    // Về phòng chờ để đổi luật mà không phải mở phòng mới.
    regroup(r,now);i=r.ids.indexOf(id);dirty=true
   }else if(g&&plays.includes(op)){
    // Lệnh của ván trước tới trễ thì bỏ qua.
    if(d.match===g.match){
     if(op==='claim'){note=claim(g,i,d.marks,now)||undefined;dirty=note==='win'||note==='false'||dirty}
     else if(op==='swap')dirty=swap(g,i,now,rnd)||dirty
     else dirty=ready(g,i,now,j=>!away(r,r.ids[j],now))||dirty
    }
   }else if(!['sync','join'].includes(op))return send({error:'Cần chủ phòng và ít nhất hai người.'},409)
   if(!dirty)return reply(r,i,note)
   const closing=!ended&&g?.phase==='end'
   if(closing){
    r.wins??={}
    for(const w of g.winners)if(!r.ids[w].startsWith('bot:'))r.wins[r.ids[w]]=(r.wins[r.ids[w]]||0)+1
   }
   if(update.run(JSON.stringify(r),now,code,row.rev).changes){
    if(closing)close(r,code,now)
    return op==='leave'?send({left:true}):reply(r,i,note)
   }
  }
  send({error:'Phòng đang bận.'},409)
 }
}
