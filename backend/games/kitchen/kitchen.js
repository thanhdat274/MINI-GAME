const {randomInt,randomUUID}=require('node:crypto')
const who=require('../../core/who')
const {keep,ending,configure}=require('../../site/rooms')
const {shops,shifts,create,advance,act}=require('../../../frontend/src/games/kitchen/rules.mjs')
module.exports=db=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS kitchen_rooms(code TEXT PRIMARY KEY,data TEXT,rev INTEGER,touched INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO kitchen_rooms VALUES(?,?,0,?)')
 const get=db.prepare('SELECT * FROM kitchen_rooms WHERE code=?')
 const save=db.prepare('UPDATE kitchen_rooms SET data=?,rev=rev+1,touched=? WHERE code=? AND rev=?')
 const remove=db.prepare('DELETE FROM kitchen_rooms WHERE code=? AND rev=?')
 return (op,d,guest,send)=>{
  const me=who(d,null,guest)
  if(me.error)return send(me,me.status)
  const now=Date.now(),cutoff=now-3600000
  let code=String(d.code)
  const reply=(r,i,notice='')=>send({code,seat:i,names:r.names,shop:r.shop,shift:r.shift||0,game:r.game,token:r.token,away:r.away,notice})
  const fail=(error,status=400)=>send({error},status)
  if(op==='create'){
   // Phòng nào cũng dùng bếp tiêu chuẩn, không nhận cấp nâng do trình duyệt gửi lên.
   const levels=[1,1,1]
   const shop=Number.isInteger(d.shop)&&shops[d.shop]?d.shop:0
   const r={names:[me.name],ids:[me.id],public:d.public===true,shop,shift:shifts[d.shift]?Number(d.shift):0,levels,game:null,away:[],token:randomUUID()}
   db.prepare('DELETE FROM kitchen_rooms WHERE touched<?').run(cutoff)
   do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),now).changes)
   return reply(r,0)
  }
  if(!['join','sync','start','configure','leave','act','again'].includes(op))return fail('Lệnh không hợp lệ.')
  for(let tries=0;tries<8;tries++){
   const row=get.get(code)
   if(!row||row.touched<cutoff)return fail('Phòng đã hết hạn hoặc không tồn tại.',404)
   const r=JSON.parse(row.data)
   if(op==='again'&&r.game?.end){
    Object.assign(r,{ids:[],names:[],away:[],seen:{},game:null,token:randomUUID()})
   }
   let i=r.ids.indexOf(me.id),notice=''
   if(i<0){
    if(!['join','again'].includes(op)||r.game||r.ids.length>=4)return fail('Phòng đang chơi hoặc đã đủ người.',403)
    r.ids.push(me.id);r.names.push(me.name);i=r.ids.length-1
   }else if(op==='leave'&&!r.game){
    r.ids.splice(i,1);r.names.splice(i,1)
    if(!r.ids.length){
     if(remove.run(code,row.rev).changes)return send({left:true})
     continue
    }
   }else if(op==='configure'){
    if(i!==0||r.game)return fail('Chỉ chủ phòng đổi được trước khi bắt đầu.',403)
    configure(r,d,{shop:shops.map((_,j)=>j),shift:shifts.map((_,j)=>j)})
   }else if(op==='start'){
    if(i!==0||r.game||r.ids.length<2)return fail('Chủ phòng cần ít nhất 2 người để mở cửa.')
    r.game=create(r.shop,r.levels,r.names,r.shift);r.at=now
   }else if(!r.game){
    if(!keep(r,r.names,me.id,now))return reply(r,i)
    i=r.ids.indexOf(me.id)
   }else if(r.game.end)return reply(r,i)
   else{
    const before=r.game.orders.map(o=>o?.id)
    advance(r.game,(now-r.at)/1000)
    const changed=before.some((id,index)=>id!==r.game.orders[index]?.id)
    if(r.away.includes(i))return fail('Bạn đã rời ca.',403)
    if(!changed&&!r.game.end&&op==='sync'&&now-r.at<2000)return reply(r,i)
    r.at=Math.max(now,r.at)
    if(op==='leave')r.away.push(i)
    if(op==='act'&&!r.game.end)notice=act(r.game,i,d)
   }
   if(save.run(JSON.stringify(r),now,code,row.rev).changes){
    if(r.game?.end)record('kitchen',code,r.ids,r.names,r.ids.map((_,k)=>r.game.served>=r.game.goal&&!r.away.includes(k)?1:-1),now)
    return op==='leave'?send({left:true}):reply(r,i,notice)
   }
  }
  return fail('Bếp đang bận. Thử lại nhé.',409)
 }
}
