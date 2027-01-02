const {randomInt}=require('node:crypto')
const {stages,goals,goalOf,start,advance,control,size}=require('../../../frontend/src/games/volley/rules.mjs')
const {keep,attend,away,regroup,ending,settle,configure}=require('../../site/rooms')
module.exports=(db,clock=Date.now)=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS volley_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const read=db.prepare('SELECT * FROM volley_rooms WHERE code=?')
 const add=db.prepare('INSERT OR IGNORE INTO volley_rooms VALUES(?,?,?,0)')
 const save=db.prepare('UPDATE volley_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  let code=String(d.code)
  const now=clock(),cut=now-3600000,name=String(d.nick||d.name||'Khách').slice(0,24)
  const reply=r=>send({phase:r.game?.phase||"lobby",code,now,names:r.names,me:r.ids.indexOf(id),host:r.host??0,game:r.game,mode:r.mode,size:r.size,goal:goalOf(r.goal)})
  if(op==='create'){
   const r={size:size(d.size),goal:goalOf(d.goal),ids:[id],names:[name],public:d.public===true,mode:Number.isInteger(d.mode)&&d.mode>=1&&d.mode<=stages.length?d.mode:1}
   keep(r,r.names,id,now)
   db.prepare('DELETE FROM volley_rooms WHERE touched<?').run(cut)
   do{code=String(randomInt(100000,1000000))}while(!add.run(code,JSON.stringify(r),now).changes)
   return reply(r)
  }
  for(let tries=0;tries<8;tries++){
   const row=read.get(code)
   if(!row||row.touched<cut)return send({error:'Phòng đã hết hạn.'},404)
   const r=JSON.parse(row.data),g=r.game
   let i=r.ids.indexOf(id),dirty=false
   if(i<0){
    if(['watch','sync'].includes(op)||(g||r.ids.length>=6)&&op==='join')return reply(r)
    if(op!=='join')return send({error:'Bạn chưa vào phòng.'},403)
    i=r.ids.push(id)-1;r.names.push(name);dirty=true
   }
   dirty=(g?attend(r,id,now):keep(r,r.names,id,now))||dirty
   i=r.ids.indexOf(id)
   const ended=g?.phase==='end'
   if(g&&!ended){
    advance(g,now)
    if(op==='move'&&d.action!=='leave')control(g,i,d,now)
    if(op==='leave')control(g,i,{match:g.match,action:'leave'},now)
    dirty=true
   }
   if(op==='leave'){
    if(r.ids.every((x,j)=>j===i||away(r,x,now))){
     if(!db.prepare('DELETE FROM volley_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)continue
     if(g&&!ended)settle(record,'volley',code,r,g.winner,now,j=>j%2)
     return send({left:true})
    }
    if(!g){r.ids.splice(i,1);r.names.splice(i,1)}
    else{
     if(!ended){
      ;(r.quit??=[]).push([id,r.names[i],-1,i])
     }
     r.ids[i]='bot:'+i;r.names[i]='Máy '+(i+1)
     if(i===(r.host??0))r.host=r.ids.findIndex(x=>!away(r,x,now))
    }
    dirty=true
   }else if(op==='configure'&&!g&&i===(r.host??0)){
    dirty=configure(r,d,{size:[2,4,6],goal:goals,mode:Array.from({length:stages.length},(_,i)=>i+1)})||dirty
   }else if(op==='start'&&i===(r.host??0)&&(!g||ended)&&r.ids.length>=2){
    if(ended)regroup(r,now)
    if(r.ids.length>=2)r.game=start(r.mode,r.ids.length,now,(r.match||0)+1,r.size,undefined,r.goal)
    dirty=true
   }else if(!['sync','join','watch','move'].includes(op))return send({error:'Cần chủ phòng và ít nhất hai người.'},409)
   if(!dirty)return reply(r)
   if(save.run(JSON.stringify(r),now,code,row.rev).changes){
    if(!ended&&g?.phase==='end')settle(record,'volley',code,r,g.winner,now,j=>j%2)
    return op==='leave'?send({left:true}):reply(r)
   }
  }
  send({error:'Phòng đang bận.'},409)
 }
}
