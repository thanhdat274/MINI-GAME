const {cleanWeather}=require('../../../frontend/src/climate.mjs')
const {randomInt}=require('node:crypto')
const {start,advance,hit}=require('../../../frontend/src/games/badminton/rules.mjs')
const {keep,attend,away,regroup,ending,settle,configure}=require('../../site/rooms')
module.exports=(db,clock=Date.now)=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS badminton_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const read=db.prepare('SELECT * FROM badminton_rooms WHERE code=?')
 const add=db.prepare('INSERT OR IGNORE INTO badminton_rooms VALUES(?,?,?,0)')
 const save=db.prepare('UPDATE badminton_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  let code=String(d.code)
  const now=clock(),cut=now-3600000,name=String(d.nick||d.name||'Khách').slice(0,24)
  const reply=r=>send({phase:r.game?.phase||"lobby",code,now,names:r.names,me:r.ids.indexOf(id),host:r.host??0,game:r.game,size:r.size,goal:r.goal,sets:r.sets||1,court:r.court,weather:r.weather||0})
  if(op==='create'){
   const r={ids:[id],names:[name],public:d.public===true,size:d.size===4?4:2,goal:[5,11,21].includes(d.goal)?d.goal:5,sets:d.sets===3?3:1,court:[1,2].includes(d.court)?d.court:0,weather:cleanWeather(d.weather)}
   keep(r,r.names,id,now)
   db.prepare('DELETE FROM badminton_rooms WHERE touched<?').run(cut)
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
    i=r.ids.push(id)-1;r.names.push(name);dirty=true
   }
   dirty=(g?attend(r,id,now):keep(r,r.names,id,now))||dirty
   i=r.ids.indexOf(id)
   const ended=g?.phase==='end'
   if(g&&!ended){
    if(advance(g,now))dirty=true
    const missing=r.ids.findIndex(x=>away(r,x,now))
    if(missing>=0&&g.phase!=='end'){
     g.phase='end';g.winner=1-missing%2;g.reason='Mất kết nối';dirty=true
    }
   }
   if(op==='leave'){
    if(r.ids.every((x,j)=>j===i||away(r,x,now))){
     if(!db.prepare('DELETE FROM badminton_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)continue
     if(g&&!ended)settle(record,'badminton',code,r,g.winner??-1,now,j=>j%2)
     return send({left:true})
    }
    if(!g){r.ids.splice(i,1);r.names.splice(i,1)}
    else{
     if(!ended){
      if(g.phase!=='end'){
       g.phase='end';g.winner=1-i%2;g.reason='Bỏ cuộc'
      }
      ;(r.quit??=[]).push([id,r.names[i],-1,i])
     }
     r.ids[i]='bot:'+i
     if(i===(r.host??0))r.host=r.ids.findIndex(x=>!away(r,x,now))
    }
    dirty=true
   }else if(op==='configure'&&!g&&i===(r.host??0)){
    dirty=configure(r,d,{size:[2,4].filter(n=>n>=r.ids.length),goal:[5,11,21],sets:[1,3],court:[0,1,2],weather:[0,1,2,3]})||dirty
   }else if(op==='start'&&i===(r.host??0)&&(!g||ended)&&r.ids.length===r.size){
    if(ended)regroup(r,now)
    if(r.ids.length===r.size)r.game=start(r.size,r.goal,1,[],now,(r.match||0)+1,false,r.sets||1,r.weather)
    dirty=true
   }else if(op==='move'&&g){
    if(hit(g,i,d,now))dirty=true
   }else if(!['sync','join','watch'].includes(op))return send({error:'Cần chủ phòng và đủ người.'},409)
   if(!dirty)return reply(r)
   if(save.run(JSON.stringify(r),now,code,row.rev).changes){
    if(!ended&&g?.phase==='end')settle(record,'badminton',code,r,g.winner,now,j=>j%2)
    return op==='leave'?send({left:true}):reply(r)
   }
  }
  send({error:'Phòng đang bận.'},409)
 }
}
