const {randomInt}=require('node:crypto')
const who=require('../../core/who')
const {ending}=require('../../site/rooms')
const {maps,levels,won,weekGame,create,advance,act}=require('../../../frontend/src/games/tower/rules.mjs')
const {weekOf}=require('../../../frontend/src/weekly.mjs')
module.exports=db=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS tower_rooms(code TEXT PRIMARY KEY,data TEXT,rev INTEGER,touched INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO tower_rooms VALUES(?,?,0,?)')
 const get=db.prepare('SELECT * FROM tower_rooms WHERE code=?')
 const save=db.prepare('UPDATE tower_rooms SET data=?,rev=rev+1,touched=? WHERE code=? AND rev=?')
 const remove=db.prepare('DELETE FROM tower_rooms WHERE code=? AND rev=?')
 return (op,d,guest,send)=>{
  const me=who(d,null,guest)
  if(me.error)return send(me,me.status)
  const now=Date.now(),cutoff=now-3600000
  let code=String(d.code)
  const reply=(r,i,notice='')=>send({code,seat:i,names:r.names,game:r.game,away:r.away,notice})
  const fail=(error,status=400)=>send({error},status)
  if(op==='create'){
   const id=Number.isInteger(d.map)&&maps[d.map]?d.map:0
   const week=d.weekly===true&&weekGame(weekOf(now))
   const r={names:[me.name],ids:[me.id],public:d.public===true,game:week?create(week.map,week):create(id,{hard:Number.isInteger(d.hard)&&levels[d.hard]?d.hard:0,endless:d.endless===true}),away:[],at:now}
   db.prepare('DELETE FROM tower_rooms WHERE touched<?').run(cutoff)
   do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),now).changes)
   return reply(r,0)
  }
  if(!['join','sync','leave','act','again'].includes(op))return fail('Lệnh không hợp lệ.')
  for(let tries=0;tries<6;tries++){
   const row=get.get(code)
   if(!row||row.touched<cutoff)return fail('Phòng đã đóng hoặc hết hạn.',404)
   const r=JSON.parse(row.data),over=()=>['win','loss'].includes(r.game.phase)
   if(op==='again'&&over())Object.assign(r,{ids:[],names:[],away:[],game:create(r.game.map,r.game),at:now})
   const g=r.game
   let i=r.ids.indexOf(me.id),notice=''
   if(i<0){
    if(!['join','again'].includes(op)||r.ids.length>=4)return fail('Phòng đã đầy hoặc bạn chưa vào phòng.',403)
    r.ids.push(me.id);r.names.push(me.name);i=r.ids.length-1
   }else if(op==='leave'&&r.ids.length===1){
    if(remove.run(code,row.rev).changes)return send({left:true})
    continue
   }else if(r.ids.length===1&&op!=='act'){
    if(now-row.touched<15000)return reply(r,i)
   }else{
    if(over())return op==='leave'?send({left:true}):reply(r,i)
    if(r.away.includes(i))return fail('Bạn đã rời trận.',403)
    const before=g.phase
    advance(g,(now-r.at)/1000)
    if(op==='leave')r.away.push(i)
    else if(op==='act'){
     if(r.ids.length<2)return fail('Đang chờ đồng đội.')
     notice=act(g,d)
    }else if(before===g.phase&&(before!=='fight'||now-r.at<1200))return reply(r,i)
   }
   r.at=Math.max(now,r.at)
   if(save.run(JSON.stringify(r),now,code,row.rev).changes){
    if(over())record('tower',code,r.ids,r.names,r.ids.map((_,k)=>won(g)&&!r.away.includes(k)?1:-1),now)
    return op==='leave'?send({left:true}):reply(r,i,notice)
   }
  }
  return fail('Đang đồng bộ phòng.',409)
 }
}
