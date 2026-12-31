const {randomInt}=require('node:crypto')
const who=require('../../core/who')
const {keep,ending,configure}=require('../../site/rooms')
const {create,advance,control,ranking}=require('../../../frontend/src/games/ocean/rules.mjs')
module.exports=db=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS ocean_rooms(code TEXT PRIMARY KEY,data TEXT,rev INTEGER,touched INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO ocean_rooms VALUES(?,?,0,?)')
 const get=db.prepare('SELECT * FROM ocean_rooms WHERE code=?')
 const save=db.prepare('UPDATE ocean_rooms SET data=?,rev=rev+1,touched=? WHERE code=? AND rev=?')
 const close=db.prepare('DELETE FROM ocean_rooms WHERE code=? AND rev=?')
 return (op,d,guest,send)=>{
  const me=who(d,null,guest)
  if(me.error)return send(me,me.status)
  const user={name:me.name,skin:[0,1,2].includes(d.skin)?d.skin:0}
  const now=Date.now(),ttl=3600000
  let code=String(d.code)
  const reply=(r,i)=>send({code,seat:i,users:r.users,map:r.map,game:r.game})
  const fail=(error,status=400)=>send({error},status)
  if(op==='create'){
   db.prepare('DELETE FROM ocean_rooms WHERE touched<?').run(now-ttl)
   const r={users:[user],ids:[me.id],public:d.public===true,map:[0,1,2,3,4].includes(d.map)?d.map:0,game:null}
   do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),now).changes)
   return reply(r,0)
  }
  if(!['join','sync','start','configure','leave','again'].includes(op))return fail('Yêu cầu không hợp lệ.')
  for(let tries=0;tries<8;tries++){
   const row=get.get(code)
   if(!row||row.touched<now-ttl)return fail('Phòng không tồn tại hoặc đã hết hạn.',404)
   const r=JSON.parse(row.data)
   if(op==='again'&&r.game?.end){
    Object.assign(r,{ids:[],users:[],seen:{},game:null})
   }
   let i=r.ids.indexOf(me.id)
   if(i<0){
    if(!['join','again'].includes(op)||r.game||r.ids.length>=20)return fail('Phòng đã đầy hoặc đang chơi.',403)
    r.ids.push(me.id);r.users.push(user);i=r.ids.length-1
   }else if(op==='leave'&&!r.game){
    r.ids.splice(i,1);r.users.splice(i,1)
    if(!r.ids.length){
     if(close.run(code,row.rev).changes)return send({left:true})
     continue
    }
   }else if(op==='configure'){
    if(i!==0||r.game)return fail('Chỉ chủ phòng đổi được trước khi bắt đầu.',403)
    configure(r,d,{map:[0,1,2,3,4]})
   }else if(op==='start'){
    if(r.game||i!==0||r.ids.length<2)return fail('Chủ phòng có thể bắt đầu khi có ít nhất 2 người.')
    r.game=create(r.map,r.users,true);r.at=now
   }else if(op==='join'&&!r.game)r.users[i]=user
   else if(!r.game){
    if(!keep(r,r.users,me.id,now))return reply(r,i)
    i=r.ids.indexOf(me.id)
   }else if(r.game.end||op==='join'||op==='again')return reply(r,i)
   else{
    const g=r.game
    advance(g,(now-r.at)/1000)
    r.at=Math.max(now,r.at)
    const p=g.players[i]
    if(op==='leave'){
     p.left=true
     if(g.players.filter(v=>!v.left).length<=1)g.end=true
    }else if(!g.end){
     const x=Number.isFinite(d.x)?d.x:0,y=Number.isFinite(d.y)?d.y:0
     if(!d.use&&p.dx===x&&p.dy===y&&now-row.touched<900)return reply(r,i)
     control(g,i,x,y,d.use===true)
    }
   }
   if(save.run(JSON.stringify(r),now,code,row.rev).changes){
    if(r.game?.end){
     const top=ranking(r.game)[0]?.score
     record('ocean',code,r.ids,r.users.map(u=>u.name),r.game.players.map(p=>!p.left&&p.score===top?1:-1),now)
    }
    return op==='leave'?send({left:true}):reply(r,i)
   }
  }
  return fail('Đang đồng bộ phòng.',409)
 }
}
