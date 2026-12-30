const {randomInt,timingSafeEqual}=require('node:crypto')
const {fresh,play}=require('../../../frontend/src/games/farm/rules.mjs')
// Mã khôi phục: mã trại và 10 ký tự ngẫu nhiên, bỏ các chữ dễ nhầm.
const letters='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const secret=()=>Array.from({length:10},()=>letters[randomInt(letters.length)]).join('')
const same=(a,b)=>a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
module.exports=(db,clock=Date.now)=>{
 db.exec('CREATE TABLE IF NOT EXISTS farms(owner TEXT PRIMARY KEY,code TEXT UNIQUE,data TEXT,visits TEXT,version INTEGER);CREATE TABLE IF NOT EXISTS farm_links(guest TEXT PRIMARY KEY,code TEXT NOT NULL)')
 const mine=db.prepare('SELECT *,1 AS linked FROM farms WHERE code=COALESCE((SELECT code FROM farm_links WHERE guest=?1),(SELECT code FROM farms WHERE owner=?1))')
 const byCode=db.prepare('SELECT *,EXISTS(SELECT 1 FROM farm_links l WHERE l.guest=?2 AND l.code=farms.code) AS linked FROM farms WHERE code=?1')
 // Máy nhập đúng mã khôi phục được nối với trại cũ. Trại riêng của máy đó vẫn còn nguyên.
 const link=db.prepare('INSERT INTO farm_links VALUES(?,?) ON CONFLICT(guest) DO UPDATE SET code=excluded.code')
 const unlink=db.prepare('DELETE FROM farm_links WHERE guest=?')
 const create=db.prepare("INSERT OR IGNORE INTO farms VALUES(?,?,?,'[]',0)")
 const save=db.prepare('UPDATE farms SET data=?,visits=?,version=version+1 WHERE code=? AND version=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=clock()
  const name=String(d.nick||d.name||'Nông dân').trim().slice(0,20)||'Nông dân'
  if(op==='restore'){
   const [,code,word]=String(d.key||'').toUpperCase().replace(/[^A-Z0-9]/g,'').match(/^(\d{6})([A-Z0-9]{10})$/)||[]
   const row=code&&byCode.get(code,id)
   if(!row||!same(JSON.parse(row.data).key||'',word))return send({error:'Mã khôi phục không đúng.'},404)
   if(row.owner===id)unlink.run(id)
   else link.run(id,code)
   op='sync';d={...d,code}
  }else if(op==='unlink'){
   unlink.run(id);op='sync';d={...d,code:''}
  }
  for(let attempt=0;attempt<10;attempt++){
   let row=d.code?byCode.get(String(d.code),id):mine.get(id)
   if(!row){
    if(d.code||op!=='sync')return send({error:'Không tìm thấy nông trại.'},404)
    create.run(id,String(randomInt(100000,1000000)),JSON.stringify(fresh(name)))
    continue
   }
   const f=JSON.parse(row.data),owner=row.owner===id||!!row.linked
   const visits=JSON.parse(row.visits)
   const guests=visits.filter(v=>v.at>now-45000)
   const here=guests.find(v=>v.id===id)
   let dirty=guests.length!==visits.length,message=''
   if(op==='leave'){
    if(!here||save.run(row.data,JSON.stringify(guests.filter(v=>v!==here)),row.code,row.version).changes)return send({left:true})
    continue
   }
   if(owner){
    if(!f.key){f.key=secret();dirty=true}
    // Hai máy chung một trại có thể khác tên, nên chỉ đổi tên khi có thao tác.
    if(op!=='sync')f.name=name
   }else if(!here){
    if(guests.length>=7)return send({error:'Trại đã đủ 7 khách. Hãy quay lại sau.'},409)
    guests.push({id,name,at:now});dirty=true
   }else if(now-here.at>=12000){here.at=now;dirty=true}
   if(op!=='sync'){
    if(f.rev!==d.rev)return send({error:'Trại vừa thay đổi. Vui lòng thử lại.'},409)
    try{message=play(f,op,d.i,d.seed,now,owner)}
    catch(e){return send({error:e.message},400)}
    f.rev++;dirty=true
   }
   if(dirty&&!save.run(JSON.stringify(f),JSON.stringify(guests),row.code,row.version).changes)continue
   const {name:host,xp,plots,pens,built,rev}=f
   return send({farm:owner?f:{name:host,xp,plots,pens,built,rev},code:row.code,guests:guests.map(v=>v.name),owner,linked:owner&&row.owner!==id,now,message})
  }
  return send({error:'Trại đang bận. Hãy thử lại.'},409)
 }
}
