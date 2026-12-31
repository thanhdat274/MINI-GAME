const {randomInt}=require('node:crypto')
const {fresh,tick,act}=require('../../../frontend/src/games/market/rules.mjs')
module.exports=(db,clock=Date.now)=>{
 db.exec('CREATE TABLE IF NOT EXISTS markets(owner TEXT PRIMARY KEY,code TEXT UNIQUE,data TEXT,version INTEGER)')
 const mine=db.prepare('SELECT * FROM markets WHERE owner=?')
 const find=db.prepare('SELECT * FROM markets WHERE code=?')
 const insert=db.prepare('INSERT OR IGNORE INTO markets VALUES(?,?,?,0)')
 const save=db.prepare('UPDATE markets SET data=?,version=version+1 WHERE code=? AND version=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=clock(),name=String(d.nick||d.name||'Chủ tiệm').slice(0,20)
  for(let attempt=0;attempt<10;attempt++){
   const row=d.code?find.get(String(d.code)):mine.get(id)
   if(!row){
    if(d.code||op!=='sync')return send({error:'Không tìm thấy siêu thị.'},404)
    insert.run(id,String(randomInt(100000,1000000)),JSON.stringify({g:fresh(name,now),guests:[]}))
    continue
   }
   const r=JSON.parse(row.data),{g}=r,owner=id===row.owner
   const prev=r.guests.length
   r.guests=r.guests.filter(v=>v.seen>now-30000&&!(op==='leave'&&id===v.id))
   let dirty=prev!==r.guests.length,message=''
   if(op==='leave'){
    if(!dirty||save.run(JSON.stringify(r),row.code,row.version).changes)return send({left:true})
    continue
   }
   if(owner){
    if(g.name!==name){g.name=name;dirty=true}
   }else{
    const seat=r.guests.find(v=>v.id===id)
    if(!seat){
     if(r.guests.length>=3)return send({error:'Siêu thị đã đủ 4 người.'},409)
     if(op!=='sync')return send({error:'Hãy kết nối lại cửa hàng.'},409)
     r.guests.push({id,name,seen:now});dirty=true
    }else if(now-seat.seen>8000){seat.seen=now;dirty=true}
   }
   if(op!=='sync'){
    // Scans and payments only depend on the reserved basket, not shelf edits.
    const sameBill=g.bill&&d.bill===g.bill.id&&(op==='pay'||op==='scan'&&d.i===g.bill.scanned)
    if(g.rev!==d.rev&&!sameBill)return send({error:'Cửa hàng vừa thay đổi. Hãy thử lại.'},409)
    try{message=act(g,{...d,op},now)}catch(e){return send({error:e.message},400)}
    dirty=true
   }
   if(tick(g,now)||op!=='sync'){g.rev++;dirty=true}
   if(dirty&&!save.run(JSON.stringify(r),row.code,row.version).changes)continue
   return send({g,code:row.code,owner,guests:r.guests.map(v=>v.name),now,message})
  }
  send({error:'Cửa hàng đang bận.'},409)
 }
}
