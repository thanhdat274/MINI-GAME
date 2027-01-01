const {randomInt}=require('node:crypto')
const {fresh,advance,act}=require('../../../frontend/src/games/bistro/rules.mjs')
module.exports=(db,clock=Date.now)=>{
 const wallet=require('../../site/businessWallet')(db,'bistros')
 const byCode=db.prepare('SELECT '+wallet.columns+' FROM bistros WHERE code=?')
 const mine=db.prepare('SELECT '+wallet.columns+' FROM bistros WHERE owner=?')
 const create=db.prepare('INSERT OR IGNORE INTO bistros VALUES(?,?,?,0)')

 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const name=String(d.nick||d.name||'Chủ quán').slice(0,24)
  const now=clock()
  for(let j=0;j<8;j++){
   const row=d.code?byCode.get(String(d.code)):mine.get(id)
   if(!row){
    if(d.code||op!=='sync')return send({error:'Không tìm thấy quán.'},404)
    create.run(id,String(randomInt(100000,1000000)),JSON.stringify(fresh(name,now)))
    continue
   }
   const owner=row.owner===id,f=JSON.parse(row.data)
   const account=wallet.open(row,f,owner)
   f.residents=row.residents
   advance(f,now)
   if(op!=='sync'){
    if(d.rev!==f.rev)return send({error:'Quán vừa thay đổi, hãy thử lại.'},409)
    try{act(f,op,d,owner)}catch(e){return send({error:e.message},400)}
    f.rev++
    if(!owner)f.helper=name
   }
   if(owner)f.name=name
   if(!account.save())continue
   return send({f,code:row.code,owner,now})
  }
  send({error:'Quán đang bận.'},409)
 }
}
