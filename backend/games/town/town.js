const {randomInt}=require('node:crypto')
const {fresh,advance,act,addMissing}=require('../../../frontend/src/games/town/rules.mjs')
const {survey}=require('../../../frontend/src/games/town/chain.mjs')
const others={farm:'farms',factory:'factories',freight:'freights',bistro:'bistros',market:'markets',port:'ports',tailor:'tailors',recycle:'recycles',energy:'energies',build:'builders',garage:'garages',airport:'airports',furniture:'furnitures'}
module.exports=(db,clock=Date.now)=>{
 const wallet=require('../../site/businessWallet')(db,'towns')
 const finance=require('../../site/finance')(db)
 // Một câu đọc đủ thị trấn, ví và dữ liệu mười ba cơ sở để dựng kho chung, xe, tàu và việc cần làm.
 const mine=db.prepare('SELECT '+wallet.columns+','+Object.entries(others).map(([k,t])=>`(SELECT o.data FROM ${t} o WHERE o.owner=towns.owner) AS s_${k}`).join(',')+' FROM towns WHERE owner=?')
 const visit=db.prepare('SELECT '+wallet.columns+' FROM towns WHERE code=?')
 const create=db.prepare('INSERT OR IGNORE INTO towns VALUES(?,?,?,0)')
 function chain(row,g,now){
  const states={}
  for(const k of Object.keys(others)){
   const data=row['s_'+k]&&JSON.parse(row['s_'+k])
   states[k]=data?k==='market'?data.g:data:null
  }
  return survey(states,g,now)
 }
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=clock(),name=String(d.nick||d.name||'Thị trưởng').slice(0,22)
  if(op==='finance')return send(finance(id,now))
  for(let k=0;k<8;k++){
   // Mã của chính mình cũng đi đường `mine` để có đủ dữ liệu chuỗi.
   let row=d.code?visit.get(String(d.code)):mine.get(id)
   if(row&&d.code&&row.owner===id)row=mine.get(id)
   if(!row){
    if(d.code||op!=='sync')return send({error:'Không tìm thấy thị trấn.'},404)
    create.run(id,String(randomInt(100000,1000000)),JSON.stringify(fresh(name,now)))
    continue
   }
   const g=JSON.parse(row.data),owner=row.owner===id
   const account=wallet.open(row,g,owner)
   const old=g.v!==2
   let dirty=advance(g,now)||old,message=''
   if(addMissing(g))dirty=true
   if(owner&&g.name!==name){g.name=name;dirty=true}
   if(op!=='sync'){
    if(!owner)return send({error:'Chỉ thị trưởng được thay đổi thị trấn.'},403)
    if(d.rev!==g.rev)return send({error:'Thị trấn đã thay đổi. Hãy thử lại.'},409)
    try{message=act(g,{...d,op})}catch(e){return send({error:e.message},400)}
    g.rev++;dirty=true
   }
   if(dirty&&!account.save())continue
   if(!owner){
    for(const key of ['coins','tax','rent','goal','hidden','quest','sent'])delete g[key]
    return send({g,now,owner,code:row.code,message})
   }
   return send({g,now,owner,code:row.code,message,chain:chain(row,g,now)})
  }
  send({error:'Thị trấn đang bận.'},409)
 }
}
