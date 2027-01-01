const {randomInt}=require('node:crypto')
const {MODES,TIMES,callSam,deal,legalMoves,pass,play,seatView,viewOf,whyNot}=require('../../../frontend/src/games/tienlen/rules.mjs')
const {botCall,botMove}=require('../../../frontend/src/games/tienlen/bot.mjs')
const phom=require('../../../frontend/src/games/tienlen/phom.mjs')
const {keep,configure,ending,attend,away,regroup,settle}=require('../../site/rooms')
const rnd=()=>randomInt(2**40)/2**40
const RULES={law:Object.keys(phom.ROOM_LAWS),mode:Object.keys(MODES),stack:[true,false],instant:[true,false],level:[0,1,2],time:TIMES,size:[2,3,4]}
const BOT=1000,ABSENT=2000,GRACE=1200
const isBot=id=>id.startsWith('bot:')
const isPhom=g=>g?.kind==='phom'
// Người này đã xong phần mình trong ván chưa.
const finished=(g,i)=>isPhom(g)?g.turns[i]===phom.TURNS:g.out.includes(i)
module.exports=(db,clock=Date.now)=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS tienlen_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO tienlen_rooms VALUES(?,?,?,0)')
 const update=db.prepare('UPDATE tienlen_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 const read=db.prepare('SELECT * FROM tienlen_rooms WHERE code=?')
 // Về nhất là thắng. Ván đã đóng thì lấy kết quả, đang dở thì chưa ai thắng.
 const close=(r,code,now)=>settle(record,'tienlen',code,r,r.game.result?.winner??-1,now)
 // Hạn của lượt này. Người vắng lâu thì máy đánh thay sớm, khỏi bắt cả bàn chờ.
 const due=(r,now)=>{
  const id=r.ids[r.game.turn]
  return r.begin+(isBot(id)?r.ids.every((x,i)=>isBot(x)||finished(r.game,i))?BOT/2:BOT:away(r,id,now)?ABSENT:r.config.time*1000)
 }
 const put=(r,cards,now)=>{
  const {match,thrown}=r.game
  if(isPhom(r.game)){
   r.game=typeof cards==='number'?phom.drop(r.game,cards):phom[cards](r.game)
   r.game.match=match;r.begin=now
   return
  }
  r.game=cards==='sam'?callSam(r.game):cards?play(r.game,cards):pass(r.game)
  Object.assign(r.game,{match,thrown:Array.isArray(cards)?[...thrown,...cards]:thrown})
  r.begin=now
 }
 // Mỗi yêu cầu đi nhiều nhất một nước thay cho máy hoặc người hết giờ, tính lại hạn từ lúc đi.
 const step=(r,now)=>{
  const g=r.game,id=r.ids[g.turn],bot=isBot(id)
  if(now<due(r,now)+(bot?0:GRACE))return false
  if(isPhom(g)){
   const view=phom.viewOf(g),level=bot?r.config.level:1
   put(r,g.stage==='take'?bot?phom.botTake(view,level,rnd):'draw':phom.botDrop(view,level,rnd),now)
   return true
  }
  const view=viewOf(g,g.turn,g.thrown)
  put(r,view.asking?bot&&botCall(view,r.config.level)?'sam':null:bot?botMove(view,r.config.level,rnd):g.top?null:legalMoves(g).find(m=>m.kind==='single').cards,now)
  return true
 }
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=clock(),cut=now-3600000
  let code=String(d.code)
  const name=String(d.nick||d.name||'Khách').slice(0,24)
  const reply=(r,i)=>{
   const g=r.game,n=r.ids.length,turn=x=>(x-i+n)%n,order=r.ids.map((_,j)=>g?(i+j)%n:j)
   // Trong ván, mọi số ghế đều xoay để người nhận là ghế 0, nên không lộ gì ngoài phần được thấy.
   send({...r.config,code,phase:!g?'lobby':g.phase==='over'?'end':'play',names:order.map(j=>r.names[j]),bots:order.map(j=>isBot(r.ids[j])),
    points:order.map(j=>r.points?.[r.ids[j]]||0),me:g?0:i,host:g?turn(r.host??0):r.host??0,
    ...(g&&{match:g.match,game:isPhom(g)?phom.seatPhom(g,i):seatView(g,i),thrown:isPhom(g)?[]:g.thrown,left:g.phase==='play'?Math.max(0,due(r,now)-now):0})})
  }
  if(op==='create'){
   const r={config:{law:'nam',mode:'rank',stack:true,instant:true,level:1,time:30,size:4},ids:[id],names:[name],public:d.public===true}
   configure(r.config,d,RULES)
   db.prepare('DELETE FROM tienlen_rooms WHERE touched<?').run(cut)
   do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),now).changes)
   return reply(r,0)
  }
  for(let tries=0;tries<8;tries++){
   const row=read.get(code)
   if(!row||row.touched<cut)return send({error:'Phòng đã hết hạn.'},404)
   const r=JSON.parse(row.data)
   let i=r.ids.indexOf(id),dirty=false
   // Khách đến lúc ván đã xong: đưa cả phòng về phòng chờ để chơi chung ván sau.
   if(i<0&&op==='join'&&r.game?.phase==='over')regroup(r,now)
   if(i<0){
    if(op!=='join')return send({error:'Bạn chưa vào phòng.'},403)
    if(!r.game){keep(r,r.names,'',now);delete r.seen['']}
    if(r.game||r.ids.length>=r.config.size)return send({error:r.game?'Phòng đang chơi. Hãy chờ hết ván.':'Phòng đã đủ người.'},409)
    i=r.ids.push(id)-1;r.names.push(name);dirty=true
   }
   if(!r.game){
    dirty=keep(r,r.names,id,now)||dirty
    i=r.ids.indexOf(id)
   }else dirty=attend(r,id,now)||dirty
   const host=i===(r.host??0)
   let live=r.game?.phase==='play'
   const ended=r.game?.phase==='over'
   if(op==='leave'){
    // Không còn ai khác đang ở phòng: ghi kết quả ván dở rồi xóa phòng.
    if(r.ids.every((x,j)=>j===i||away(r,x,now))){
     if(!db.prepare('DELETE FROM tienlen_rooms WHERE code=? AND rev=?').run(code,row.rev).changes)continue
     if(live){(r.quit??=[]).push([id,r.names[i],-1,i]);r.ids[i]='bot:'+i;close(r,code,now)}
     return send({left:true})
    }
    if(!r.game){r.ids.splice(i,1);r.names.splice(i,1)}
    else{
     // Rời giữa ván là thua, trừ khi đã về nhất. Máy đánh nốt tay bài.
     if(live)(r.quit??=[]).push([id,r.names[i],r.game.out?.[0]===i?1:-1,i])
     r.ids[i]='bot:'+i;r.names[i]='Máy '+(i+1)
     if(host)r.host=r.ids.findIndex(x=>!away(r,x,now))
     if(live&&r.game.turn===i)r.begin=now
    }
    if(r.points)delete r.points[id]
    dirty=true
   }else if(op==='configure'&&!r.game&&host){
    const size=r.config.size
    dirty=configure(r.config,d,RULES)||dirty
    if(r.config.size<r.ids.length)r.config.size=size
   }else if(op==='start'&&host&&(ended||!r.game&&r.ids.length>=2)){
    if(ended)regroup(r,now)
    // Mọi người đã đi hết thì ở lại phòng chờ đợi người mới.
    if(r.ids.length>=2){
     while(r.ids.length<r.config.size){r.names.push('Máy '+(r.ids.length+1));r.ids.push('bot:'+r.ids.length)}
     const match=(r.match||0)+1,leader=r.ids.indexOf(r.leader)
     const scores=r.ids.map(x=>r.points?.[x]||0)
     r.game=r.config.law==='phom'?phom.deal(r.ids.length,{random:rnd,scores,first:leader<0?randomInt(r.ids.length):leader,round:match}):deal(r.ids.length,{law:r.config.law,mode:r.config.mode,stack:r.config.stack,instant:r.config.instant},
      {random:rnd,scores,leader:leader<0?null:leader,round:match})
     Object.assign(r.game,{match},isPhom(r.game)?{}:{thrown:[]});r.begin=now;r.quit=[]
     live=true
    }
    i=r.ids.indexOf(id);dirty=true
   }else if(op==='lobby'&&host&&ended){
    regroup(r,now);i=r.ids.indexOf(id);dirty=true
   }else if(isPhom(r.game)&&['play','eat','draw'].includes(op)){
    const g=r.game
    if(live&&d.match===g.match&&d.move===g.move&&g.turn===i){
     const card=Array.isArray(d.cards)?d.cards[0]:null
     const wrong=op==='play'?phom.canDrop(g,card,i)?'':'Không đánh được lá này.':g.stage!=='take'?'Hãy đánh một lá.':op==='eat'&&!phom.canEat(g,i)?'Lá này không ghép được phỏm.':''
     if(wrong)return send({error:wrong},400)
     put(r,op==='play'?card:op,now);dirty=true
    }
   }else if(!isPhom(r.game)&&['play','pass','sam'].includes(op)&&r.game){
    // Lệnh tới trễ, sau khi đã hết giờ hoặc sang ván mới, thì bỏ qua.
    const g=r.game
    if(live&&d.match===g.match&&d.move===g.move&&g.turn===i){
     const asking=(g.asking??null)!==null,cards=op==='sam'?'sam':op==='play'?Array.isArray(d.cards)?d.cards.slice(0,14):[]:null
     const wrong=op==='sam'?asking?'':'Hết lúc báo sâm.':cards?whyNot(g,cards,i):g.top||asking?'':'Bạn được ra bài, không thể bỏ lượt.'
     if(wrong)return send({error:wrong},400)
     put(r,cards,now);dirty=true
    }
   }else if(!['sync','join'].includes(op))return send({error:'Cần chủ phòng và ít nhất hai người.'},409)
   if(live&&r.game.phase==='play'&&step(r,now))dirty=true
   if(!dirty)return reply(r,i)
   const closing=live&&r.game.phase==='over'
   if(closing){
    r.points=Object.fromEntries(r.ids.map((x,j)=>[x,r.game.scores[j]]))
    r.leader=r.ids[r.game.result.winner]
   }
   if(update.run(JSON.stringify(r),now,code,row.rev).changes){
    if(closing)close(r,code,now)
    return op==='leave'?send({left:true}):reply(r,i)
   }
  }
  send({error:'Phòng đang bận.'},409)
 }
}
