const {randomInt}=require('node:crypto')
const {start,advance,act,view,leave}=require('../../../frontend/src/games/auction/rules.mjs')
const {keep,attend,away,regroup,ending,settle,configure}=require('../../site/rooms')
module.exports=(db,clock=Date.now)=>{
 const record=ending(db)
 const close=(r,code,now)=>{
  const winners=r.game.winners||[]
  settle(record,'auction',code,r,winners[0]??99,now,i=>winners.includes(i)?winners[0]:i)
 }
 db.exec('CREATE TABLE IF NOT EXISTS auction_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const read=db.prepare('SELECT * FROM auction_rooms WHERE code=?')
 const add=db.prepare('INSERT OR IGNORE INTO auction_rooms VALUES(?,?,?,0)')
 const save=db.prepare('UPDATE auction_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  let code=String(d.code)
  const now=clock(),cut=now-3600000,name=String(d.nick||d.name||'Khách').slice(0,24)

  let rejected=false
  const reply=r=>send({rejected,phase:r.game?.phase||'lobby',code,now,names:r.names,me:r.ids.indexOf(id),host:r.host??0,game:view(r.game,r.ids.indexOf(id)),mode:r.mode,days:r.days})
  if(op==='create'){
   const r={ids:[id],names:[name],public:d.public===true,mode:[4,5,6].includes(d.mode)?d.mode:3,days:[3,5,10].includes(d.days)?d.days:5}
   keep(r,r.names,id,now)
   db.prepare('DELETE FROM auction_rooms WHERE touched<?').run(cut)
   do{code=String(randomInt(100000,1000000))}while(!add.run(code,JSON.stringify(r),now).changes)
   return reply(r)
  }
  for(let tries=0;tries<8;tries++){
   const row=read.get(code)
   if(!row||row.touched<cut)return send({error:'Phòng đã hết hạn.'},404)
   const r=JSON.parse(row.data),g=r.game
   let i=r.ids.indexOf(id),dirty=false
   if(i<0){
    if(['watch','sync'].includes(op)||(g||r.ids.length>=12)&&op==='join')return reply(r)
    if(op!=='join')return send({error:'Bạn chưa vào phòng.'},403)
    i=r.ids.push(id)-1;r.names.push(name);dirty=true
   }
   dirty=(g?attend(r,id,now):keep(r,r.names,id,now))||dirty
   i=r.ids.indexOf(id)
   const ended=g?.phase==='end'
   if(g&&!ended){
    if(advance(g,now))dirty=true
    r.ids.forEach((x,j)=>{
     if(!g.players[j].out&&away(r,x,now)&&g.phase!=='end'){leave(g,j,now);dirty=true}
    })
   }
   if(op==='leave'){
    if(r.ids.every((x,j)=>j===i||away(r,x,now))){
     if(!db.prepare('DELETE FROM auction_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)continue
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
    dirty=configure(r,d,{mode:[3,4,5,6],days:[3,5,10]})||dirty
   }else if(op==='start'&&i===(r.host??0)&&(!g||ended)&&r.ids.length>=2){
    if(ended)regroup(r,now)
    if(r.ids.length>=2)r.game=start(r.ids.length,r.mode,now,(r.match||0)+1,1,r.days,true)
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
