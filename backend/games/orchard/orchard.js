const {randomInt}=require('node:crypto')
const who=require('../../core/who')
const {ending}=require('../../site/rooms')
const {create,run,boxes,tools,duelTicks,countdown}=require('../../../frontend/src/games/orchard/rules.mjs')
// Thao tác gửi trễ hơn LATE nhịp (8 giây) bị bỏ, người mất mạng quá GONE bị xử thua.
const LATE=960, GONE=15000
const names=['drop',...Object.keys(tools)]
module.exports=db=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS orchard_rooms(code TEXT PRIMARY KEY,data TEXT,rev INTEGER,touched INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO orchard_rooms VALUES(?,?,0,?)')
 const get=db.prepare('SELECT * FROM orchard_rooms WHERE code=?')
 const update=db.prepare('UPDATE orchard_rooms SET data=?,rev=rev+1,touched=? WHERE code=? AND rev=?')
 const remove=db.prepare('DELETE FROM orchard_rooms WHERE code=? AND rev=?')
 const finish=(game,winner,forfeit)=>Object.assign(game,{end:true,winner,forfeit:!!forfeit})
 // Tràn trước thì thua: chỉ chốt khi hộp kia đã chạy qua nhịp tràn. Hết giờ so điểm.
 function judge(game){
  const [a,b]=game.boards,over=game.boards.map(g=>g.end?g.tick:Infinity)
  if(Math.min(...over)<Infinity){
   if(over[0]!==over[1]&&game.boards.every((g,i)=>g.tick>=Math.min(...over)))finish(game,over[0]>over[1]?0:1)
   else if(over[0]===over[1])finish(game,a.score===b.score?-1:Number(b.score>a.score))
  }else if(a.tick>=duelTicks&&b.tick>=duelTicks)finish(game,a.score===b.score?-1:Number(b.score>a.score))
 }
 return (op,d,guest,send)=>{
  const me=who(d,null,guest)
  if(me.error)return send(me,me.status)
  let code=String(d.code)
  const now=Date.now(),cutoff=now-3600000
  // full: gửi kèm cả hộp của mình, khi vào lại trang hoặc khi hộp ở trình duyệt đã lệch.
  const reply=(r,i,full)=>{
   const game=r.game&&{elapsed:now-r.game.start,end:!!r.game.end,winner:r.game.winner,forfeit:r.game.forfeit,scores:r.game.boards.map(g=>g.score),
    tick:r.game.boards[i].tick,over:r.game.boards.map(g=>g.end),rival:r.game.boards[1-i].balls.map(b=>[b.k,Math.round(b.x),Math.round(b.y)]),...full&&{board:r.game.boards[i]}}
   return send({code,box:r.box,seat:i,names:r.names,game:game||null})
  }
  if(op==='create'){
   db.prepare('DELETE FROM orchard_rooms WHERE touched<?').run(cutoff)
   const r={names:[me.name],ids:[me.id],public:d.public===true,box:boxes[d.box]?Number(d.box):0,game:null}
   do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),now).changes)
   return reply(r,0)
  }
  if(!['sync','join','leave','again'].includes(op))return send({},404)
  for(let attempt=0;attempt<6;attempt++){
   const row=get.get(code)
   if(!row||row.touched<cutoff)return send({error:'Phòng không tồn tại hoặc đã hết hạn.'},404)
   const r=JSON.parse(row.data)
   if(op==='again'&&r.game?.end)Object.assign(r,{ids:[],names:[],seen:null,game:null})
   let i=r.ids.indexOf(me.id),full=op!=='sync'
   if(i<0){
    if(!['join','again'].includes(op)||r.game)return send({error:'Phòng đã đủ hai người.'},403)
    r.names.push(me.name);i=r.ids.push(me.id)-1
    if(i){
     const duel=randomInt(1,2**32)
     r.game={start:now+countdown,boards:[0,1].map(()=>create({box:r.box,duel}))};r.seen=[now,now];full=true
    }
   }else if(!r.game){
    if(op==='leave'){
     if(remove.run(code,row.rev).changes)return send({left:true})
     continue
    }
    if(now-row.touched<15000)return reply(r,i)
   }else{
    if(r.game.end)return reply(r,i,full)
    const game=r.game,mine=game.boards[i],time=Math.max(0,Math.floor((now-game.start)*.12))
    r.seen[i]=now
    if(op==='sync'){
     const tick=Math.max(mine.tick,Math.min(Number.isInteger(d.tick)?d.tick:0,time+120))
     const ops=(Array.isArray(d.ops)?d.ops.slice(0,200):[]).filter(o=>Array.isArray(o)&&Number.isInteger(o[0])&&names.includes(o[1])&&(o[1]!=='drop'||Number.isFinite(o[2]))&&o[0]<tick).sort((a,b)=>a[0]-b[0])
     // Có thao tác tới muộn nên không tính được nữa: trả lại hộp thật để trình duyệt chạy lại.
     full=d.full===true||ops.some(o=>o[0]<mine.tick)
     run(mine,ops,tick)
    }
    for(const g of game.boards)run(g,[],time-LATE)
    judge(game)
    if(!game.end&&op==='leave')finish(game,1-i,true)
    if(!game.end&&now-r.seen[1-i]>GONE)finish(game,i,true)
   }
   if(update.run(JSON.stringify(r),now,code,row.rev).changes){
    if(r.game?.end)record('orchard',code,r.ids,r.names,[0,1].map(k=>r.game.winner<0?0:k===r.game.winner?1:-1),now)
    return reply(r,i,full)
   }
  }
  return send({error:'Đang đồng bộ trận đấu.'},409)
 }
}
