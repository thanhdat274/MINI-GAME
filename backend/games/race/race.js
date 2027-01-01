const {randomInt}=require('node:crypto')
const who=require('../../core/who')
const {keep,ending,configure}=require('../../site/rooms')
const {create,advance,order,cars,tracks,OWN}=require('../../../frontend/src/games/racing/rules.mjs')
const {lay}=require('../../../frontend/src/games/racing/own.mjs')
module.exports=db=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS race_rooms(code TEXT PRIMARY KEY,data TEXT,rev INTEGER,touched INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO race_rooms VALUES(?,?,0,?)')
 const get=db.prepare('SELECT * FROM race_rooms WHERE code=?')
 const save=db.prepare('UPDATE race_rooms SET data=?,rev=rev+1,touched=? WHERE code=? AND rev=?')
 const close=db.prepare('DELETE FROM race_rooms WHERE code=? AND rev=?')
 return (op,d,guest,send)=>{
  const me=who(d,null,guest)
  if(me.error)return send(me,me.status)
  const user={name:me.name,car:Number.isInteger(d.car)&&cars[d.car]?d.car:0}
  const now=Date.now(),cutoff=now-3600000
  let code=String(d.code)
  const reply=(r,i)=>send({code,seat:i,users:r.users,track:r.track,own:r.own||'',game:r.game,keys:r.keys})
  const fail=(error,status=400)=>send({error},status)
  if(op==='create'){
   db.prepare('DELETE FROM race_rooms WHERE touched<?').run(cutoff)
   const r={users:[user],ids:[me.id],public:d.public===true,own:lay(d.own),track:Number.isInteger(d.track)&&tracks[d.track]?d.track:0,game:null}
   if(d.track===OWN&&r.own)r.track=OWN
   do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),now).changes)
   return reply(r,0)
  }
  if(!['join','sync','start','configure','leave','again'].includes(op))return fail('Yêu cầu không hợp lệ.')
  for(let tries=0;tries<8;tries++){
   const row=get.get(code)
   if(!row||row.touched<cutoff)return fail('Phòng đã đóng hoặc hết hạn.',404)
   const r=JSON.parse(row.data)
   if(r.own)lay(r.own)
   if(op==='again'&&r.game?.end){
    Object.assign(r,{ids:[],users:[],seen:{},game:null,keys:null})
   }
   let i=r.ids.indexOf(me.id)
   if(i<0){
    if(!['join','again'].includes(op)||r.game||r.ids.length>=8)return fail('Phòng đã đầy hoặc đang đua.',403)
    r.ids.push(me.id);r.users.push(user);i=r.ids.length-1
   }else if(op==='leave'&&!r.game){
    r.ids.splice(i,1);r.users.splice(i,1)
    if(!r.ids.length){
     if(close.run(code,row.rev).changes)return send({left:true})
     continue
    }
   }else if(op==='configure'){
    if(i!==0||r.game)return fail('Chỉ chủ phòng đổi được trước khi bắt đầu.',403)
    r.own=lay(d.own)||r.own
    configure(r,d,{track:[...tracks.keys(),...r.own?[OWN]:[]]})
   }else if(op==='start'){
    if(r.game||i!==0||r.ids.length<2)return fail('Chủ phòng cần ít nhất 2 người để bắt đầu.')
    r.game=create(r.track,r.users);r.at=now;r.keys=r.users.map(()=>({}))
   }else if(op==='join'&&!r.game)r.users[i]=user
   else if(!r.game){
    if(!keep(r,r.users,me.id,now))return reply(r,i)
    i=r.ids.indexOf(me.id)
   }else if(r.game.end)return reply(r,i)
   else{
    const g=r.game,p=g.drivers[i]
    if(p.left)return fail('Bạn đã rời cuộc đua.',403)
    advance(g,r.keys,Math.min(180,(now-r.at)/1000))
    const last=r.keys[i]
    // Không đổi phím thì chỉ đọc, lần sau tính lại từ mốc đã lưu.
    if(op==='sync'&&!g.end&&now-r.at<900&&!d.boost&&!d.item&&(last.dir||0)===([1,-1].includes(d.dir)?d.dir:0)&&!!last.drift===(d.drift===true)&&!!last.brake===(d.brake===true))return reply(r,i)
    r.at=Math.max(now,r.at)
    for(const k of r.keys){k.item=false;k.boost=false}
    if(op==='leave'){
     if(!p.done)p.left=true
     if(g.drivers.filter(q=>!q.left).length<=1)g.end=true
    }else{
     r.keys[i]={dir:[1,-1].includes(d.dir)?d.dir:0,drift:d.drift===true,brake:d.brake===true,boost:d.boost===true,item:d.item===true}
    }
   }
   if(save.run(JSON.stringify(r),now,code,row.rev).changes){
    if(r.game?.end){
     const first=order(r.game)[0]
     record('race',code,r.ids,r.users.map(u=>u.name),r.game.drivers.map(p=>p===first&&!p.left?1:-1),now)
    }
    return op==='leave'?send({left:true}):reply(r,i)
   }
  }
  return fail('Đang đồng bộ cuộc đua.',409)
 }
}
