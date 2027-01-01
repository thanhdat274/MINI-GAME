const {randomUUID}=require('node:crypto')
const {fresh,advance,act}=require('../../../frontend/src/games/factory/rules.mjs')
const {upgrade}=require('../../../frontend/src/games/farm/rules.mjs')
module.exports=(db,clock=Date.now)=>{
 const wallet=require('../../site/businessWallet')(db,'factories')
 const read=db.prepare('SELECT '+wallet.columns+' FROM factories WHERE owner=?')
 const create=db.prepare('INSERT OR IGNORE INTO factories VALUES(?,?,?,0)')
 const farm=db.prepare('SELECT data FROM farms WHERE owner=?')
 const update=db.prepare('UPDATE farms SET data=?,version=version+1 WHERE owner=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=clock(),write=op!=='sync'
  if(write)db.exec('BEGIN IMMEDIATE')
  let result
  try{
   let row=read.get(id)
   if(!row){
    create.run(id,randomUUID(),JSON.stringify(fresh(String(d.nick||d.name||'Chủ xưởng').slice(0,24))))
    row=read.get(id)
   }
   const g=JSON.parse(row.data),account=wallet.open(row,g,true)
   const source=farm.get(id),f=source&&upgrade(JSON.parse(source.data))
   const changed=advance(g,now)
   let message=''
   if(write){
    if(g.rev!==d.rev)throw Object.assign(Error('Nhà máy vừa thay đổi. Hãy thử lại.'),{status:409})
    message=act(g,{op,i:d.i,recipe:d.recipe,count:d.count},now,f?.bag)
    g.rev++
    if(op==='import'){
     f.rev++
     update.run(JSON.stringify(f),id)
    }
   }
   if((write||changed)&&!account.save())throw Object.assign(Error('Kho vừa thay đổi, hãy thử lại.'),{status:409})
   if(write)db.exec('COMMIT')
   result={g,now,bag:f?.bag||[],message}
  }catch(e){
   if(write)db.exec('ROLLBACK')
   return send({error:e.message},e.status||400)
  }
  send(result)
 }
}
