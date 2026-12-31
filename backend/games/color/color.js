const {randomInt}=require('node:crypto')
const {picture,inLevel,levels,styles,startMatch,applyOps,tickMatch,finishMatch,boardOf,scoresOf}=require('../../../frontend/src/games/color/rules.mjs')
const {keep,ending,attend,away,regroup,outcome,settle,configure}=require('../../site/rooms')
// Cỡ tranh Tự động: đông người tô chung thì tranh to hơn. Đua tranh mỗi người một bàn nên dùng cỡ nhỏ.
const sizeFor=(style,n)=>style==='race'||n<3?'small':n<4?'medium':'large'
const SEATS=4,HOUR=3600000
module.exports=db=>{
 const record=ending(db)
 db.exec('CREATE TABLE IF NOT EXISTS color_rooms(code TEXT PRIMARY KEY,data TEXT,touched INTEGER,rev INTEGER)')
 const insert=db.prepare('INSERT OR IGNORE INTO color_rooms VALUES(?,?,?,0)')
 const update=db.prepare('UPDATE color_rooms SET data=?,touched=?,rev=rev+1 WHERE code=? AND rev=?')
 const read=db.prepare('SELECT * FROM color_rooms WHERE code=?')
 const remove=db.prepare('DELETE FROM color_rooms WHERE code=? AND rev=?')
 // Ván hợp tác không xếp hạng nên không ghi kết quả.
 const finish=(code,r,g,now)=>{if(g.style!=='coop')settle(record,'color',code,r,g.winner,now)}
 // Tranh ngẫu nhiên thì tránh đúng tranh vừa chơi.
 function choose(r){
  const list=inLevel(r.level==='auto'?sizeFor(r.style,r.ids.length):r.level).filter(pic=>pic.id!==r.last)
  return picture(r.pic)||list[randomInt(list.length)]
 }
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=Date.now(),cut=now-HOUR
  let code=String(d.code)
  const name=String(d.nick||d.name||'Khách').slice(0,24)
  const reply=(r,i)=>{
   const g=r.game
   send({code,now,me:i,host:r.host??0,names:r.names,style:g?.style||r.style,level:r.level,pic:g?.pic||r.pic,phase:g?.phase||'lobby',
    ...g&&{match:g.match,start:g.start,until:g.until,winner:g.winner,done:g.done,board:boardOf(g,i),scores:scoresOf(g),misses:g.misses,
     hold:g.hold[i],gone:r.ids.map(x=>x.startsWith('bot:'))}})
  }
  if(op==='create'){
   const pic=picture(d.pic),level=pic?.level||(levels.some(l=>l.id===d.level)?d.level:'small')
   const r={ids:[id],names:[name],public:d.public===true,style:styles.some(s=>s[0]===d.style)?d.style:'claim',level,pic:pic?.id||''}
   db.prepare('DELETE FROM color_rooms WHERE touched<?').run(cut)
   do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),now).changes)
   return reply(r,0)
  }
  if(!['sync','join','start','leave','configure'].includes(op))return send({},404)
  for(let tries=0;tries<8;tries++){
   const row=read.get(code)
   if(!row||row.touched<cut)return send({error:'Phòng không tồn tại hoặc đã hết hạn.'},404)
   const r=JSON.parse(row.data)
   let i=r.ids.indexOf(id),dirty=false
   if(i<0&&op==='join'&&r.game?.phase==='end')regroup(r,now)
   const g=r.game,ended=g?.phase==='end'
   if(i<0){
    if(op!=='join')return send({error:'Bạn chưa vào phòng.'},403)
    if(g||r.ids.length>=SEATS)return send({error:'Phòng đã đầy hoặc đang chơi.'},409)
    i=r.ids.push(id)-1;r.names.push(name);dirty=true
   }
   if(g)dirty=attend(r,id,now)||dirty
   else{dirty=keep(r,r.names,id,now)||dirty;i=r.ids.indexOf(id)}
   if(g&&tickMatch(g,now))dirty=true
   if(op==='leave'){
    if(r.ids.every((x,j)=>j===i||away(r,x,now))){
     if(!remove.run(code,row.rev).changes)continue
     if(g&&!ended)finish(code,r,g,now)
     return send({left:true})
    }
    if(!g){r.ids.splice(i,1);r.names.splice(i,1)}
    else{
     if(!ended)(r.quit??=[]).push([id,r.names[i],g.phase==='end'?outcome(g.winner,i):-1,i])
     r.ids[i]='bot:'+i
     if(i===(r.host??0))r.host=r.ids.findIndex(x=>!away(r,x,now))
    }
    dirty=true
   }else if(op==='configure'){
    if(g||i!==(r.host??0))return send({error:'Chỉ chủ phòng đổi được trước khi bắt đầu.'},409)
    // Đổi cỡ tranh thì bỏ tranh đã chọn, để trận sau bốc ngẫu nhiên trong cỡ mới.
    if(configure(r,d,{level:['auto',...levels.map(l=>l.id)]})){r.pic='';dirty=true}
    dirty=configure(r,d,{style:styles.map(s=>s[0]),pic:['',...inLevel(r.level).map(p=>p.id)]})||dirty
   }else if(op==='start'){
    if(i!==(r.host??0)||g&&!ended||!g&&r.ids.length<2)return send({error:'Chưa thể bắt đầu.'},409)
    if(ended){r.last=g.pic;regroup(r,now)}
    // Mọi người đã đi hết thì ở lại phòng chờ đợi người mới.
    if(r.ids.length>1){r.game=startMatch(r.style,choose(r),r.ids.length,now,(r.match||0)+1);r.quit=[]}
    i=r.ids.indexOf(id);dirty=true
   }else if(op==='sync'&&g&&d.match===g.match&&applyOps(g,i,d.ops,now))dirty=true
   // Các đối thủ đã bỏ đi thì người ở lại thắng luôn.
   if(g?.phase==='play'&&g.style!=='coop'){
    const here=r.ids.flatMap((x,j)=>away(r,x,now)?[]:[j])
    if(here.length===1){finishMatch(g,here[0]);dirty=true}
   }
   if(!dirty)return reply(r,i)
   if(update.run(JSON.stringify(r),now,code,row.rev).changes){
    if(g&&!ended&&g.phase==='end')finish(code,r,g,now)
    return op==='leave'?send({left:true}):reply(r,i)
   }
  }
  send({error:'Phòng đang bận, hãy thử lại.'},409)
 }
}
