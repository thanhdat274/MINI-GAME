const {randomInt}=require('node:crypto')
const {fresh,advance,act,addMissing}=require('../../../frontend/src/games/town/rules.mjs')
module.exports=(db,clock=Date.now)=>{
 const wallet=require('../../site/businessWallet')(db,'towns')
 const mine=db.prepare('SELECT '+wallet.columns+' FROM towns WHERE owner=?')
 const visit=db.prepare('SELECT '+wallet.columns+' FROM towns WHERE code=?')
 const create=db.prepare('INSERT OR IGNORE INTO towns VALUES(?,?,?,0)')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=clock(),name=String(d.nick||d.name||'Thị trưởng').slice(0,22)
  for(let k=0;k<8;k++){
   const row=d.code?visit.get(String(d.code)):mine.get(id)
   if(!row){
    if(d.code||op!=='sync')return send({error:'Không tìm thấy thị trấn.'},404)
    create.run(id,String(randomInt(100000,1000000)),JSON.stringify(fresh(name,now)))
    continue
   }
   const g=JSON.parse(row.data),owner=row.owner===id
   const account=wallet.open(row,g,owner)
   const placed=addMissing(g)
   let dirty=advance(g,now)||placed,message=''
   if(owner&&g.name!==name){g.name=name;dirty=true}
   if(op!=='sync'){
    if(!owner)return send({error:'Chỉ thị trưởng được thay đổi thị trấn.'},403)
    if(d.rev!==g.rev)return send({error:'Thị trấn đã thay đổi. Hãy thử lại.'},409)
    try{message=act(g,{...d,op})}catch(e){return send({error:e.message},400)}
    g.rev++;dirty=true
   }
   if(dirty&&!account.save())continue
   if(!owner){delete g.coins;delete g.tax;delete g.rent}
   return send({g,now,owner,code:row.code,message})
  }
  send({error:'Thị trấn đang bận.'},409)
 }
}
