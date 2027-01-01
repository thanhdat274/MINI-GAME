const transfer=require('./supply')
const {randomInt,timingSafeEqual}=require('node:crypto')
const {fresh,play,upgrade,day,products}=require('../../../frontend/src/games/farm/rules.mjs')
// Mã khôi phục: mã trại và 10 ký tự ngẫu nhiên, bỏ các chữ dễ nhầm.
const letters='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const secret=()=>Array.from({length:10},()=>letters[randomInt(letters.length)]).join('')
const same=(a,b)=>a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
module.exports=(db,clock=Date.now)=>{
 const wallet=require('../../site/businessWallet')(db,'farms')
 db.exec('CREATE TABLE IF NOT EXISTS farm_links(guest TEXT PRIMARY KEY,code TEXT NOT NULL)')
 const mine=db.prepare('SELECT '+wallet.columns+',1 AS linked FROM farms WHERE code=COALESCE((SELECT code FROM farm_links WHERE guest=?1),(SELECT code FROM farms WHERE owner=?1))')
 const byCode=db.prepare('SELECT '+wallet.columns+',EXISTS(SELECT 1 FROM farm_links l WHERE l.guest=?2 AND l.code=farms.code) AS linked FROM farms WHERE code=?1')
 // Máy nhập đúng mã khôi phục được nối với trại cũ. Trại riêng của máy đó vẫn còn nguyên.
 const link=db.prepare('INSERT INTO farm_links VALUES(?,?) ON CONFLICT(guest) DO UPDATE SET code=excluded.code')
 const unlink=db.prepare('DELETE FROM farm_links WHERE guest=?')
 const create=db.prepare("INSERT OR IGNORE INTO farms VALUES(?,?,?,'[]',0)")
 const save=db.prepare('UPDATE farms SET data=?,visits=?,version=version+1 WHERE code=? AND version=?')
 const offers=db.prepare(`SELECT code, json_extract(data,'$.name') AS name, json_extract(data,'$.offer') AS offer
  FROM farms WHERE json_extract(data,'$.offer') IS NOT NULL AND code<>? ORDER BY rowid DESC LIMIT 50`)
 const members=db.prepare(`SELECT code,json_extract(data,'$.name') AS name,json_extract(data,'$.donation') AS donation
  FROM farms WHERE json_extract(data,'$.club')=?`)
 const group=(club,now)=>members.all(club).map(({code,name,donation})=>{
  const gift=JSON.parse(donation)
  return {code,name,n:gift?.day===day(now)?gift.n:0}
 })
 function trade(row,f,d,id,account){
  const seller=byCode.get(String(d.i),id)
  if(!seller||seller.owner===id||seller.linked||seller.code===row.code)throw Error('Không thể mua hàng của mình.')
  const other=upgrade(JSON.parse(seller.data)),o=other.offer
  if(!o||o.token!==d.seed)throw Error('Tin rao không còn hiệu lực.')
  if(f.coins<o.cost)throw Error('Chưa đủ xu.')
  f.coins-=o.cost;f.bag[o.i]++;other.coins+=o.cost;other.rev++;delete other.offer
  db.exec('BEGIN IMMEDIATE')
  try{
   if(!save.run(JSON.stringify(other),seller.visits,seller.code,seller.version).changes||
      !account.save(row.visits))throw Error('Trại vừa thay đổi. Hãy thử lại.')
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  return 'Đã mua '+products[o.i][1]
 }
 function social(f,row,op,d,now){
  const today=day(now),given=f.donation?.day===today?f.donation.n:0
  if(op==='club'){
   if(given)throw Error('Đã góp hàng, hãy đổi hội ngày mai.')
   const code=String(d.i||'')
   if(code&&code!==row.code){
    const host=byCode.get(code,'')
    if(!host||JSON.parse(host.data).club!==code)throw Error('Không tìm thấy hợp tác xã.')
   }
   if(f.club===row.code&&group(f.club,now).length>1)throw Error('Chủ hội cần ở lại khi còn thành viên.')
   f.club=code
   return code?'Đã vào hợp tác xã '+code:'Đã rời hội.'
  }
  if(!f.club)throw Error('Chưa vào hợp tác xã.')
  if(op==='donate'){
   if(!Number.isInteger(d.i)||!products[d.i]||!f.bag[d.i]||given>=6)throw Error('Mỗi trại góp tối đa 6 món/ngày.')
   f.bag[d.i]--;f.donation={day:today,n:given+1}
   return 'Cảm ơn bạn đã góp hàng!'
  }
  if(!given||f.claim===today||group(f.club,now).reduce((a,v)=>a+v.n,0)<10)throw Error('Chưa đủ điều kiện nhận thưởng.')
  f.claim=today;f.coins+=120;f.xp+=20
  return 'Thưởng hợp tác xã · +120 xu · +20 KN'
 }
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
   const f=upgrade(JSON.parse(row.data)),owner=row.owner===id||!!row.linked
   const account=wallet.open(row,f,row.owner===id)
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
    try{
     if(owner&&op==='transfer')message=transfer(db,row,f,id,d.i,d.seed,now,account)
     else if(owner&&op==='trade'){
      f.rev++
      message=trade(row,f,d,id,account)
     }else if(owner&&['club','donate','claim'].includes(op))message=social(f,row,op,d,now)
     else message=play(f,op,d.i,d.seed,now,owner)
    }
    catch(e){return send({error:e.message},400)}
    if(op==='trade'||op==='transfer')dirty=false
    else {f.rev++;dirty=true}
   }
   if(dirty&&!account.save(JSON.stringify(guests)))continue
   const {name:host,xp,plots,pens,built,rev}=f
   const market=owner&&d.social?offers.all(row.code).map(v=>({...v,offer:JSON.parse(v.offer)})):[]
   const coop=owner&&d.social&&f.club?group(f.club,now):[]
   return send({market,coop,farm:owner?f:{name:host,xp,plots,pens,built,rev,yard:f.yard,trees:f.trees},code:row.code,guests:guests.map(v=>v.name),owner,linked:owner&&row.owner!==id,now,message})
  }
  return send({error:'Trại đang bận. Hãy thử lại.'},409)
 }
}
