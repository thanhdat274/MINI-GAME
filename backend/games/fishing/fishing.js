const {randomInt,randomUUID}=require('node:crypto')
const who=require('../../core/who')
const {keep,ending,configure}=require('../../site/rooms')
const {angler,play,tick,waters,skies}=require('../../../frontend/src/games/fishing/rules.mjs')
module.exports=db=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS fishing_rooms(code TEXT PRIMARY KEY,data TEXT,rev INTEGER,touched INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO fishing_rooms VALUES(?,?,0,?)')
 const get=db.prepare('SELECT * FROM fishing_rooms WHERE code=?')
 const save=db.prepare('UPDATE fishing_rooms SET data=?,rev=rev+1,touched=? WHERE code=? AND rev=?')
 const remove=db.prepare('DELETE FROM fishing_rooms WHERE code=? AND rev=?')
 return (op,d,guest,send)=>{
  const me=who(d,null,guest)
  if(me.error)return send(me,me.status)
  const now=Date.now(),cutoff=now-3600000
  let code=String(d.code)
  function reply(r,seat){
   const p=r.players[seat]
   tick(p,now)
   const left=r.end?Math.max(0,r.end-now):null
   return send({code,seat,water:r.water,sky:r.sky||0,token:r.token,left,
    players:r.players.map(v=>({name:v.name,score:v.score,count:v.log.length,left:v.left})),
    self:{phase:p.phase,seq:p.seq,log:p.log,ms:p.phase==='bite'?p.until-now:0}})
  }
  const fail=(error,status=400)=>send({error},status)
  if(op==='create'){
   const water=Number.isInteger(d.water)&&waters[d.water]?d.water:0
   const r={players:[angler(me.name)],ids:[me.id],public:d.public===true,water,token:randomUUID(),end:null}
   db.prepare('DELETE FROM fishing_rooms WHERE touched<?').run(cutoff)
   do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),now).changes)
   return reply(r,0)
  }
  if(!['join','sync','start','configure','leave','cast','pull','again'].includes(op))return fail('Lệnh không hợp lệ.')
  for(let tries=0;tries<8;tries++){
   const row=get.get(code)
   if(!row||row.touched<cutoff)return fail('Phòng đã đóng hoặc hết hạn.',404)
   const r=JSON.parse(row.data)
   if(op==='again'&&r.end&&now>=r.end){
    Object.assign(r,{ids:[],players:[],seen:{},end:null,done:false,token:randomUUID()})
   }
   let i=r.ids.indexOf(me.id)
   if(i<0){
    if(!['join','again'].includes(op)||r.end||r.ids.length>=8)return fail('Phòng đã đầy hoặc đang thi.',403)
    r.ids.push(me.id);r.players.push(angler(me.name));i=r.ids.length-1
   }else if(r.players[i].left)return fail('Bạn đã rời cuộc thi.',403)
   else if(op==='leave'&&!r.end){
    r.ids.splice(i,1);r.players.splice(i,1)
    if(!r.ids.length){
     if(remove.run(code,row.rev).changes)return send({left:true})
     continue
    }
   }else if(op==='configure'){
    if(i!==0||r.end)return fail('Chỉ chủ phòng đổi được trước khi bắt đầu.',403)
    configure(r,d,{water:waters.map((_,j)=>j)})
   }else if(op==='start'){
    if(i!==0||r.end||r.ids.length<2)return fail('Chủ phòng cần ít nhất 2 người để bắt đầu.')
    r.end=now+90000;r.sky=randomInt(skies.length)
   }else if(!r.end){
    if(!keep(r,r.players,me.id,now))return reply(r,i)
    i=r.ids.indexOf(me.id)
   }else if(now>=r.end){
    if(r.done)return reply(r,i)
    r.done=true
   }else if(['sync','join','again'].includes(op))return reply(r,i)
   else if(op==='leave'){
    r.players[i].left=true
    if(r.players.filter(p=>!p.left).length<2){r.end=now;r.done=true}
   }else{
    const p=r.players[i]
    if(p.seq!==d.seq||!play(p,op,now,r.water,[0,0],Math.random,r.sky))return reply(r,i)
   }
   if(save.run(JSON.stringify(r),now,code,row.rev).changes){
    if(r.done){
     const top=Math.max(...r.players.filter(p=>!p.left).map(p=>p.score))
     record('fishing',code,r.ids,r.players.map(p=>p.name),r.players.map(p=>!p.left&&p.score===top?1:-1),now)
    }
    return op==='leave'?send({left:true}):reply(r,i)
   }
  }
  return fail('Đang đồng bộ phòng.',409)
 }
}
