const {randomInt}=require('node:crypto')
const who=require('../../core/who')
const {keep,ending,configure}=require('../../site/rooms')
const {create,advance,input,choose,weapons,maps,levels,won,weekGame}=require('../../../frontend/src/games/zombie/rules.mjs')
const {weekOf}=require('../../../frontend/src/weekly.mjs')
module.exports=db=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS zombie_rooms(code TEXT PRIMARY KEY,data TEXT,rev INTEGER,touched INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO zombie_rooms VALUES(?,?,0,?)')
 const get=db.prepare('SELECT * FROM zombie_rooms WHERE code=?')
 const save=db.prepare('UPDATE zombie_rooms SET data=?,rev=rev+1,touched=? WHERE code=? AND rev=?')
 const close=db.prepare('DELETE FROM zombie_rooms WHERE code=? AND rev=?')
 return (op,d,guest,send)=>{
  const me=who(d,null,guest)
  if(me.error)return send(me,me.status)
  const user={name:me.name,gun:Number.isInteger(d.gun)&&weapons[d.gun]?d.gun:0}
  const now=Date.now(),cutoff=now-3600000
  let code=String(d.code)
  const reply=(r,i)=>send({code,seat:i,users:r.users,rule:r.rule,game:r.game})
  const fail=(error,status=400)=>send({error},status)
  if(op==='create'){
   db.prepare('DELETE FROM zombie_rooms WHERE touched<?').run(cutoff)
   const r={users:[user],ids:[me.id],public:d.public===true,game:null,
    rule:{map:maps[d.map]?+d.map:0,level:levels[d.level]?+d.level:0,endless:d.endless===true,weekly:d.weekly===true}}
   do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),now).changes)
   return reply(r,0)
  }
  if(!['join','sync','start','configure','leave','again'].includes(op))return fail('Yêu cầu không hợp lệ.')
  for(let tries=0;tries<6;tries++){
   const row=get.get(code)
   if(!row||row.touched<cutoff)return fail('Không tìm thấy phòng.',404)
   const r=JSON.parse(row.data)
   if(op==='again'&&['win','loss'].includes(r.game?.phase)){
    Object.assign(r,{ids:[],users:[],seen:{},game:null})
   }
   let i=r.ids.indexOf(me.id)
   if(i<0){
    if(!['join','again'].includes(op)||r.game||r.ids.length>=4)return fail('Phòng đã đầy hoặc đang chơi.',403)
    r.ids.push(me.id);r.users.push(user);i=r.ids.length-1
   }else if(op==='leave'&&!r.game){
    r.ids.splice(i,1);r.users.splice(i,1)
    if(!r.ids.length){
     if(close.run(code,row.rev).changes)return send({left:true})
     continue
    }
   }else if(op==='configure'){
    if(i!==0||r.game)return fail('Chỉ chủ phòng đổi được trước khi bắt đầu.',403)
    configure(r.rule||={map:0,level:0,endless:false},d,{map:maps.map((_,j)=>j),level:levels.map((_,j)=>j),endless:[true,false],weekly:[true,false]})
   }else if(op==='start'){
    if(r.game||i!==0||r.ids.length<2)return fail('Chủ phòng cần ít nhất 2 người để bắt đầu.')
    const week=r.rule?.weekly&&weekGame(weekOf(now))
    r.game=week?create(r.users.map(u=>({...u,gun:week.gun})),week):create(r.users,r.rule);r.at=now
   }else if(op==='join'&&!r.game)r.users[i]=user
   else if(!r.game){
    if(!keep(r,r.users,me.id,now))return reply(r,i)
    i=r.ids.indexOf(me.id)
   }else if(['win','loss'].includes(r.game.phase))return reply(r,i)
   else{
    const g=r.game,p=g.players[i],before=g.phase
    if(p.left)return fail('Bạn đã rời trận.',403)
    advance(g,Math.min(30,(now-r.at)/1000))
    const size=Math.max(1,Math.hypot(+d.x||0,+d.y||0))
    // Không đổi hướng thì chỉ đọc, lần sau tính lại từ mốc đã lưu.
    if(op==='sync'&&before==='play'&&g.phase==='play'&&now-r.at<900&&Math.hypot((+d.x||0)/size-p.dx,(+d.y||0)/size-p.dy)<.05)return reply(r,i)
    r.at=Math.max(now,r.at)
    if(op==='leave'){
     if(g.phase==='upgrade')choose(g,i,0)
     p.left=true
     if(!g.players.some(q=>!q.left&&q.hp>0))g.phase='loss'
    }else{
     const x=Number.isFinite(d.x)?d.x:0,y=Number.isFinite(d.y)?d.y:0
     if(g.phase==='upgrade'&&g.level===d.level)choose(g,i,d.choice)
     input(g,i,x,y)
    }
   }
   if(save.run(JSON.stringify(r),now,code,row.rev).changes){
    if(['win','loss'].includes(r.game?.phase))
     record('zombie',code,r.ids,r.users.map(u=>u.name),r.game.players.map(p=>won(r.game)&&!p.left?1:-1),now)
    return op==='leave'?send({left:true}):reply(r,i)
   }
  }
  return fail('Đang đồng bộ trận.',409)
 }
}
