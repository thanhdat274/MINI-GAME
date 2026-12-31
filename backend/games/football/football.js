const {cleanWeather}=require('../../../frontend/src/climate.mjs')
const {randomInt}=require('node:crypto')
const who=require('../../core/who')
const {ending}=require('../../site/rooms')
const {create,advance,secret,pitches,heroes}=require('../../../frontend/src/games/headers/rules.mjs')
module.exports=db=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS football_rooms(code TEXT PRIMARY KEY,data TEXT,rev INTEGER,touched INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO football_rooms VALUES(?,?,0,?)')
 const get=db.prepare('SELECT * FROM football_rooms WHERE code=?')
 const update=db.prepare('UPDATE football_rooms SET data=?,rev=rev+1,touched=? WHERE code=? AND rev=?')
 const remove=db.prepare('DELETE FROM football_rooms WHERE code=? AND rev=?')
 return (op,d,guest,send)=>{
  const me=who(d,null,guest)
  if(me.error)return send(me,me.status)
  let code=String(d.code)
  const now=Date.now(),cutoff=now-3600000
  const hero=heroes[d.hero]?Number(d.hero):0
  const reply=(r,i)=>send({code,pitch:r.pitch||0,weather:r.weather||0,seat:i,names:r.names,game:secret(r.game,i),shootout:!!r.shootout,seconds:r.seconds,keys:r.game?.pens?r.keys.map((k,j)=>j===i?k:{}):r.keys})
  if(op==='create'){
   db.prepare('DELETE FROM football_rooms WHERE touched<?').run(cutoff)
   const r={names:[me.name],ids:[me.id],public:d.public===true,keys:[{},{}],heroes:[hero],pitch:pitches[d.pitch]?Number(d.pitch):0,weather:cleanWeather(d.weather),shootout:d.shootout===true,seconds:[60,90,120].includes(d.seconds)?d.seconds:60,game:null}
   do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),now).changes)
   return reply(r,0)
  }
  if(!['sync','join','leave','again'].includes(op))return send({},404)
  for(let attempt=0;attempt<6;attempt++){
   const row=get.get(code)
   if(!row||row.touched<cutoff)return send({error:'Phòng không tồn tại hoặc đã hết hạn.'},404)
   const r=JSON.parse(row.data)
   if(op==='again'&&r.game?.end){
    Object.assign(r,{ids:[],names:[],heroes:[],keys:[{},{}],seen:null,game:null})
   }
   let i=r.ids.indexOf(me.id)
   if(i<0){
    if(!['join','again'].includes(op)||r.game)return send({error:'Phòng đã đủ hai người.'},403)
    r.names.push(me.name);r.heroes.push(hero);i=r.ids.push(me.id)-1
    if(i){r.game=create(r.seconds,0,r.pitch,r.heroes,!!r.shootout,r.weather);r.at=now;r.seen=[now,now]}
   }else if(!r.game){
    if(op==='leave'){
     if(remove.run(code,row.rev).changes)return send({left:true})
     continue
    }
    // Lưu lại đều đặn để sảnh biết chủ phòng còn chờ.
    if(now-row.touched<15000)return reply(r,i)
   }else{
    if(r.game.end)return reply(r,i)
    const elapsed=Math.max(0,now-r.at)/1000
    if(elapsed>1)r.keys=[{},{}]
    const kicks=()=>r.game.pens?.shots.flat().length||0,taken=kicks()
    advance(r.game,r.keys,Math.min(15,elapsed))
    const last=r.keys[i]
    // Không đổi phím thì chỉ đọc, lần sau tính lại từ mốc đã lưu.
    // Vừa có cú sút luân lưu thì phải lưu, vì hướng của người không chọn là ngẫu nhiên.
    if(op==='sync'&&!r.game.end&&kicks()===taken&&elapsed<.7&&now-r.seen[i]<5000&&now-r.seen[1-i]<=15000&&(last.dir||0)===([1,-1].includes(d.dir)?d.dir:0)&&!!last.jump===(d.jump===true)&&!!last.kick===(d.kick===true))return reply(r,i)
    r.at=Math.max(now,r.at);r.seen[i]=now
    if(!r.game.end&&(op==='leave'||now-r.seen[1-i]>15000)){
     r.game.end=true;r.game.winner=op==='leave'?1-i:i;r.game.forfeit=true
    }
    r.keys[i]={dir:[1,-1].includes(d.dir)?d.dir:0,jump:d.jump===true,kick:d.kick===true}
   }
   if(update.run(JSON.stringify(r),now,code,row.rev).changes){
    if(r.game?.end)record('football',code,r.ids,r.names,[0,1].map(k=>k===r.game.winner?1:-1),now)
    return reply(r,i)
   }
  }
  return send({error:'Đang đồng bộ trận đấu.'},409)
 }
}
