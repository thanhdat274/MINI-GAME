const {randomInt}=require('node:crypto')
const {stages,start,advance,control}=require('../../../frontend/src/games/rail/rules.mjs')
const {keep,attend,away,regroup,ending,settle,configure}=require('../../site/rooms')
module.exports=(db,clock=Date.now)=>{
 const record=ending(db)
 // Cả đội chung một kết quả. Vô tận luôn dừng khi hết tim nên không tính thắng thua.
 const finish=(code,r,g,now)=>{if(g.goal)settle(record,'rail',code,r,g.stars?0:1,now,()=>0)}

 db.exec('CREATE TABLE IF NOT EXISTS rail_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const read=db.prepare('SELECT * FROM rail_rooms WHERE code=?')
 const add=db.prepare('INSERT OR IGNORE INTO rail_rooms VALUES(?,?,?,0)')
 const save=db.prepare('UPDATE rail_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  let code=String(d.code)
  const now=clock(),cut=now-3600000,name=String(d.nick||d.name||'Khách').slice(0,24)
  const reply=r=>send({phase:r.game?.phase||"lobby",code,now,names:r.names,me:r.ids.indexOf(id),host:r.host??0,game:r.game,mode:r.mode,seconds:r.seconds})
  if(op==='create'){
   const r={ids:[id],names:[name],public:d.public===true,mode:Number.isInteger(d.mode)&&d.mode>=1&&d.mode<=stages.length?d.mode:1}
   keep(r,r.names,id,now)
   db.prepare('DELETE FROM rail_rooms WHERE touched<?').run(cut)
   do{code=String(randomInt(100000,1000000))}while(!add.run(code,JSON.stringify(r),now).changes)
   return reply(r)
  }
  for(let tries=0;tries<8;tries++){
   const row=read.get(code)
   if(!row||row.touched<cut)return send({error:'Phòng đã hết hạn.'},404)
   const r=JSON.parse(row.data),g=r.game
   let i=r.ids.indexOf(id),dirty=false
   if(i<0){
    if(['watch','sync'].includes(op)||(g||r.ids.length>=4)&&op==='join')return reply(r)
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
     if(!db.prepare('DELETE FROM rail_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)continue
     if(g&&!ended)finish(code,r,g,now)
     return send({left:true})
    }
    if(!g){r.ids.splice(i,1);r.names.splice(i,1)}
    else{
     if(!ended){
      ;(r.quit??=[]).push([id,r.names[i],-1,i])
     }
     r.ids[i]='bot:'+i
     if(i===(r.host??0))r.host=r.ids.findIndex(x=>!away(r,x,now))
    }
    dirty=true
   }else if(op==='configure'&&!g&&i===(r.host??0)){
    dirty=configure(r,d,{mode:Array.from({length:stages.length},(_,i)=>i+1)})||dirty
   }else if(op==='start'&&i===(r.host??0)&&(!g||ended)&&r.ids.length>=2){
    if(ended){regroup(r,now);delete r.game}
    if(r.ids.length>=2)r.game=start(r.mode,r.ids.length,now,r.match=(r.match||0)+1)
    dirty=true
   }else if(!['sync','join','watch','move'].includes(op))return send({error:'Cần chủ phòng và ít nhất hai người.'},409)
   if(!dirty)return reply(r)
   if(save.run(JSON.stringify(r),now,code,row.rev).changes){
    if(!ended&&g?.phase==='end')finish(code,r,g,now)
    return op==='leave'?send({left:true}):reply(r)
   }
  }
  send({error:'Phòng đang bận.'},409)
 }
}
