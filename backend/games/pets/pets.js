const {randomInt}=require('node:crypto')
const {start,advance,hit,valid}=require('../../../frontend/src/games/pets/rules.mjs')
const {keep,attend,away,regroup,ending,settle,configure}=require('../../site/rooms')
module.exports=(db,clock=Date.now)=>{
 const record=ending(db)
 const close=(r,code,now)=>settle(record,'pets',code,r,r.game.winner===-2?99:r.game.winner??-1,now,i=>r.game.raid?0:i)
 db.exec('CREATE TABLE IF NOT EXISTS pets_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const read=db.prepare('SELECT * FROM pets_rooms WHERE code=?')
 const add=db.prepare('INSERT OR IGNORE INTO pets_rooms VALUES(?,?,?,0)')
 const save=db.prepare('UPDATE pets_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  let code=String(d.code)
  const now=clock(),cut=now-3600000,name=String(d.nick||d.name||'Khách').slice(0,24)
  const pet=valid(d.pet)?d.pet:0
  const reply=r=>send({phase:r.game?.phase||"lobby",code,now,names:r.names,me:r.ids.indexOf(id),host:r.host??0,game:r.game&&{...r.game,orders:r.game.orders.map(k=>k!==null)},size:r.size,pets:r.ids.map(x=>r.pets[x])})
  if(op==='create'){
   const r={ids:[id],names:[name],public:d.public===true,size:d.size===10?10:2,pets:{[id]:pet}}
   keep(r,r.names,id,now)
   db.prepare('DELETE FROM pets_rooms WHERE touched<?').run(cut)
   do{code=String(randomInt(100000,1000000))}while(!add.run(code,JSON.stringify(r),now).changes)
   return reply(r)
  }
  for(let tries=0;tries<8;tries++){
   const row=read.get(code)
   if(!row||row.touched<cut)return send({error:'Phòng đã hết hạn.'},404)
   const r=JSON.parse(row.data),g=r.game
   let i=r.ids.indexOf(id),dirty=false
   if(i<0){
    if(['watch','sync'].includes(op)||(g||r.ids.length>=r.size)&&op==='join')return reply(r)
    if(op!=='join')return send({error:'Bạn chưa vào phòng.'},403)
    i=r.ids.push(id)-1;r.names.push(name);r.pets[id]=pet;dirty=true
   }
   dirty=(g?attend(r,id,now):keep(r,r.names,id,now))||dirty
   i=r.ids.indexOf(id)
   const ended=g?.phase==='end'
   if(g&&!ended){
    if(advance(g,now))dirty=true
    const missing=r.ids.findIndex((x,j)=>g.players[j].hp&&away(r,x,now))
    if(missing>=0&&g.phase!=='end'){
     g.players[missing].hp=0
     if(!g.raid||!g.players.some(p=>p.hp)){g.phase='end';g.winner=g.raid?-2:1-missing}
     g.log='Có người mất kết nối.';dirty=true
    }
   }
   if(op==='leave'){
    if(r.ids.every((x,j)=>j===i||away(r,x,now))){
     if(!db.prepare('DELETE FROM pets_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)continue
     if(g&&!ended)close(r,code,now)
     return send({left:true})
    }
    if(!g){r.ids.splice(i,1);r.names.splice(i,1)}
    else{
     if(!ended){
      if(g.phase!=='end'){
       g.players[i].hp=0
       if(!g.raid||!g.players.some(p=>p.hp)){g.phase='end';g.winner=g.raid?-2:1-i}
       g.log='Có người rời trận.'
      }
      ;(r.quit??=[]).push([id,r.names[i],-1,i])
     }
     r.ids[i]='bot:'+i
     if(i===(r.host??0))r.host=r.ids.findIndex(x=>!away(r,x,now))
    }
    dirty=true
   }else if(!g&&op==='pick'){
    r.pets[id]=pet;dirty=true
   }else if(op==='configure'&&!g&&i===(r.host??0)){
    dirty=configure(r,d,{size:[2,10].filter(n=>n>=r.ids.length)})||dirty
   }else if(op==='start'&&i===(r.host??0)&&(!g||ended)&&r.ids.length>=2){
    if(ended)regroup(r,now)
    if(r.ids.length>=2)r.game=start(r.ids.map(x=>r.pets[x]),r.size===10,now,(r.match||0)+1)
    dirty=true
   }else if(op==='move'&&g){
    if(hit(g,i,d)){advance(g,now);dirty=true}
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
