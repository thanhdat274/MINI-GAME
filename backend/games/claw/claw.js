const {randomInt}=require('node:crypto')
const {start,advance,act,leave}=require('../../../frontend/src/games/claw/rules.mjs')
const {keep,attend,away,regroup,ending,settle,configure}=require('../../site/rooms')
module.exports=(db,clock=Date.now)=>{
 const record=ending(db)
 const close=(r,code,now)=>{
  const winners=r.game.winners||[]
  settle(record,'claw',code,r,winners[0]??99,now,i=>winners.includes(i)?winners[0]:i)
 }
 db.exec('CREATE TABLE IF NOT EXISTS claw_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const read=db.prepare('SELECT * FROM claw_rooms WHERE code=?')
 const add=db.prepare('INSERT OR IGNORE INTO claw_rooms VALUES(?,?,?,0)')
 const save=db.prepare('UPDATE claw_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  let code=String(d.code)
  const now=clock(),cut=now-3600000,name=String(d.nick||d.name||'Khách').slice(0,24)

  let rejected=false
  const reply=r=>send({rejected,phase:r.game?.phase||'lobby',code,now,names:r.names,me:r.ids.indexOf(id),host:r.host??0,game:r.game,theme:r.theme,rounds:r.rounds})
  if(op==='create'){
   const r={ids:[id],names:[name],public:d.public===true,theme:[1,2].includes(d.theme)?d.theme:0,rounds:[3,5,8].includes(d.rounds)?d.rounds:3}
   keep(r,r.names,id,now)
   db.prepare('DELETE FROM claw_rooms WHERE touched<?').run(cut)
   do{code=String(randomInt(100000,1000000))}while(!add.run(code,JSON.stringify(r),now).changes)
   return reply(r)
  }
  for(let tries=0;tries<8;tries++){
   const row=read.get(code)
   if(!row||row.touched<cut)return send({error:'Phòng đã hết hạn.'},404)
   const r=JSON.parse(row.data),g=r.game
   let i=r.ids.indexOf(id),dirty=false
   if(i<0){
    if(['watch','sync'].includes(op)||(g||r.ids.length>=8)&&op==='join')return reply(r)
    if(op!=='join'&&op!=='seat')return send({error:'Bạn chưa vào phòng.'},403)
    if(op==='join'){i=r.ids.push(id)-1;r.names.push(name);dirty=true}
   }
   if(i>=0)dirty=(g?attend(r,id,now):keep(r,r.names,id,now))||dirty
   i=r.ids.indexOf(id)
   const ended=g?.phase==='end'
   if(g&&!ended){
    if(advance(g,now))dirty=true
    r.ids.forEach((x,j)=>{
     if(!g.players[j].out&&away(r,x,now)&&g.phase!=='end'){leave(g,j,now);dirty=true}
    })
   }
   if(op==='seat'){
    // Người xem xin ngồi vào ván sau khi ván này đã xong.
    if(!ended||i>=0)return reply(r)
    regroup(r,now)
    if(r.ids.length>=8)return send({error:'Phòng đã đủ người.'},409)
    r.ids.push(id);r.names.push(name);r.seen[id]=now
    dirty=true
   }else if(op==='leave'){
    if(r.ids.every((x,j)=>j===i||away(r,x,now))){
     if(!db.prepare('DELETE FROM claw_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)continue
     if(g&&!ended)close(r,code,now)
     return send({left:true})
    }
    if(!g){r.ids.splice(i,1);r.names.splice(i,1)}
    else{
     if(!ended){
      leave(g,i,now)
      ;(r.quit??=[]).push([id,r.names[i],-1,i])
     }
     r.ids[i]='bot:'+i
     if(i===(r.host??0))r.host=r.ids.findIndex(x=>!away(r,x,now))
    }
    dirty=true
   }else if(op==='configure'&&!g&&i===(r.host??0)){
    dirty=configure(r,d,{theme:[0,1,2],rounds:[3,5,8]})||dirty
   }else if(op==='start'&&i===(r.host??0)&&(!g||ended)&&r.ids.length>=2){
    if(ended)regroup(r,now)
    if(r.ids.length>=2)r.game=start(r.ids.length,6,now,(r.match||0)+1,r.rounds,r.theme)
    dirty=true
   }else if(op==='move'&&g){
    rejected=!act(g,i,d,now)
    if(!rejected)dirty=true
   }else if(!['sync','join','watch'].includes(op))return send({error:'Cần chủ phòng và đủ người.'},409)
   if(!dirty)return reply(r)
   if(save.run(JSON.stringify(r),now,code,row.rev).changes){
    if(!ended&&g?.phase==='end')close(r,code,now)
    return op==='leave'?send({left:true}):reply(r)
   }
  }
  send({error:'Phòng đang bận.'},409)
 }
}
