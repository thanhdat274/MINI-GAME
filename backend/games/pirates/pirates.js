const {randomInt}=require('node:crypto')
const {start,input,advance,side,valid}=require('../../../frontend/src/games/pirates/rules.mjs')
const {keep,ending,attend,away,regroup,outcome,settle}=require('../../site/rooms')
const sizeOK=(m,n)=>m===3?[4,6,10,20].includes(n):valid(n,21)&&n>=2
const roundsOK=v=>[1,3,5].includes(v)
const modeOK=m=>[2,3,4,5].includes(m)
module.exports=(db,clock=Date.now)=>{
 const record=ending(db)
 const close=(r,code,now)=>settle(record,'pirates',code,r,r.game.winner??-1,now,i=>side(r.game,i))
 db.exec('CREATE TABLE IF NOT EXISTS pirates_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO pirates_rooms VALUES(?,?,?,0)')
 const update=db.prepare('UPDATE pirates_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 const read=db.prepare('SELECT * FROM pirates_rooms WHERE code=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=clock(),cut=now-3600000
  let code=String(d.code)
  const ship=valid(d.ship,3)?d.ship:0
  const name=String(d.nick||d.name||'Khách').slice(0,24)
  const reply=(r,i)=>{
   const g=r.game
   send({fleet:r.ids.map(x=>r.fleet[x]??0),...g,phase:g?.phase||'lobby',mode:r.mode,map:r.map,size:r.size,rounds:r.rounds||1,names:r.names,me:i,code,now,host:r.host??0})
  }
  if(op==='create'){
   const r={mode:modeOK(d.mode)?d.mode:2,map:valid(d.map,2)?d.map:0,size:sizeOK(d.mode,d.size)?d.size:4,rounds:roundsOK(d.rounds)?d.rounds:1,fleet:{[id]:ship},ids:[id],names:[name],public:d.public===true}
   db.prepare('DELETE FROM pirates_rooms WHERE touched<?').run(cut)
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
    if(g||r.ids.length>=r.size)return send({error:'Phòng đã đầy hoặc đang chơi.'},409)
    i=r.ids.push(id)-1;r.names.push(name);r.fleet[id]=ship;dirty=true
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
     if(!db.prepare('DELETE FROM pirates_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)continue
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
   }else if(!g&&op==='configure'&&i===(r.host??0)&&modeOK(d.mode)&&valid(d.map,2)&&sizeOK(d.mode,d.size)&&d.size>=r.ids.length){
    r.mode=d.mode;r.map=d.map;r.size=d.size;if(roundsOK(d.rounds))r.rounds=d.rounds;dirty=true
   }else if(!g&&op==='pick'){
    r.fleet[id]=ship;dirty=true
   }else if(op==='start'&&i===(r.host??0)&&(ended||!g&&r.ids.length>=2)){
    if(ended)regroup(r,now)
    // Mọi người đã đi hết thì ở lại phòng chờ đợi người mới.
    if(r.ids.length>=2){
     while(r.ids.length<r.size){r.names.push('Máy '+(r.ids.length+1));r.ids.push('bot:'+r.ids.length)}
     const bots=r.ids.flatMap((x,j)=>x.startsWith('bot:')?[j]:[])
     r.game=start(r.ids.length,r.mode,r.map,bots,now,(r.match||0)+1,r.ids.map(x=>r.fleet[x]),0,r.rounds);r.quit=[]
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
